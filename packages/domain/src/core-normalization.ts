import type { LocalOperationalRecord } from "./data-package";

export interface NormalizedGroup {
  id: string;
  associationId: string;
  name: string;
  groupType: string | null;
  formationDate: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface NormalizedFarmer {
  id: string;
  associationId: string;
  displayName: string;
  contactValue: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface NormalizedMembership {
  id: string;
  farmerId: string;
  associationId: string;
  membershipNumber: string | null;
  startDate: string | null;
  endDate: string | null;
  status: string;
  createdAt: string;
}

export interface NormalizationWarning {
  recordId: string;
  code:
    | "MISSING_ASSOCIATION"
    | "MISSING_FARMER"
    | "ASSOCIATION_MISMATCH"
    | "GROUP_REFERENCE_UNRESOLVED"
    | "GROUP_MEMBERSHIP_START_DATE_REQUIRED"
    | "MISSING_GROUP_NAME"
    | "MISSING_FARMER_NAME"
    | "INVALID_FORMATION_DATE"
    | "INVALID_MEMBERSHIP_START_DATE"
    | "INVALID_MEMBERSHIP_END_DATE"
    | "INVALID_MEMBERSHIP_PERIOD";
}

export interface NormalizedCoreData {
  groups: NormalizedGroup[];
  farmers: NormalizedFarmer[];
  memberships: NormalizedMembership[];
  warnings: NormalizationWarning[];
}

/**
 * Creates a non-destructive normalized projection of legacy operational envelopes.
 * The source envelopes are never mutated or removed. Group membership links are
 * deliberately not emitted because the relational schema requires a real start date.
 */
export function projectNormalizedCoreData(
  records: LocalOperationalRecord[],
): NormalizedCoreData {
  const warnings: NormalizationWarning[] = [];
  const groups: NormalizedGroup[] = [];
  const farmers: NormalizedFarmer[] = [];
  const memberships: NormalizedMembership[] = [];

  const groupRecords = records.filter((record) => record.registerType === "GROUPS");
  const farmerRecords = records.filter((record) => record.registerType === "FARMERS");
  const membershipRecords = records.filter((record) => record.registerType === "MEMBERS");

  for (const record of groupRecords) {
    if (!record.associationId) {
      warnings.push({ recordId: record.id, code: "MISSING_ASSOCIATION" });
      continue;
    }
    const name = stringValue(record.payload.name);
    if (!name) {
      warnings.push({ recordId: record.id, code: "MISSING_GROUP_NAME" });
      continue;
    }
    const formationDate = validDateOrNull(record.payload.formationDate);
    if (stringValue(record.payload.formationDate) && formationDate === null) {
      warnings.push({ recordId: record.id, code: "INVALID_FORMATION_DATE" });
    }
    groups.push({
      id: record.id,
      associationId: record.associationId,
      name,
      groupType: nullableString(record.payload.groupType),
      formationDate,
      status: stringValue(record.payload.groupStatus) || "active",
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }

  const groupById = new Map(groups.map((group) => [group.id, group]));
  const farmerById = new Map<string, NormalizedFarmer>();

  for (const record of farmerRecords) {
    if (!record.associationId) {
      warnings.push({ recordId: record.id, code: "MISSING_ASSOCIATION" });
      continue;
    }
    const displayName = stringValue(record.payload.fullName);
    if (!displayName) {
      warnings.push({ recordId: record.id, code: "MISSING_FARMER_NAME" });
      continue;
    }
    const farmer: NormalizedFarmer = {
      id: record.id,
      associationId: record.associationId,
      displayName,
      contactValue: nullableString(record.payload.phone),
      status: stringValue(record.payload.farmerStatus) || "active",
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
    farmers.push(farmer);
    farmerById.set(farmer.id, farmer);

    const groupId = stringValue(record.payload.groupId);
    if (groupId) {
      const group = groupById.get(groupId);
      if (!group || group.associationId !== farmer.associationId) {
        warnings.push({ recordId: record.id, code: "GROUP_REFERENCE_UNRESOLVED" });
      } else {
        warnings.push({
          recordId: record.id,
          code: "GROUP_MEMBERSHIP_START_DATE_REQUIRED",
        });
      }
    }
  }

  for (const record of membershipRecords) {
    const farmerId = stringValue(record.payload.farmerId);
    const farmer = farmerById.get(farmerId);
    if (!farmer) {
      warnings.push({ recordId: record.id, code: "MISSING_FARMER" });
      continue;
    }
    if (record.associationId !== farmer.associationId) {
      warnings.push({ recordId: record.id, code: "ASSOCIATION_MISMATCH" });
      continue;
    }
    const rawStartDate = stringValue(record.payload.startDate);
    const rawEndDate = stringValue(record.payload.endDate);
    const startDate = validDateOrNull(rawStartDate);
    const endDate = validDateOrNull(rawEndDate);
    if (rawStartDate && startDate === null) {
      warnings.push({ recordId: record.id, code: "INVALID_MEMBERSHIP_START_DATE" });
      continue;
    }
    if (rawEndDate && endDate === null) {
      warnings.push({ recordId: record.id, code: "INVALID_MEMBERSHIP_END_DATE" });
      continue;
    }
    if (startDate && endDate && endDate < startDate) {
      warnings.push({ recordId: record.id, code: "INVALID_MEMBERSHIP_PERIOD" });
      continue;
    }
    memberships.push({
      id: record.id,
      farmerId: farmer.id,
      associationId: farmer.associationId,
      membershipNumber: nullableString(record.payload.membershipNumber),
      startDate,
      endDate,
      status: stringValue(record.payload.membershipStatus) || "pending",
      createdAt: record.createdAt,
    });
  }

  return { groups, farmers, memberships, warnings };
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function nullableString(value: unknown): string | null {
  const normalized = stringValue(value);
  return normalized || null;
}

function validDateOrNull(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    ? value
    : null;
}

export interface CoreMigrationPreview {
  sourceCounts: { groups: number; farmers: number; memberships: number };
  normalizedCounts: { groups: number; farmers: number; memberships: number };
  excludedCounts: { groups: number; farmers: number; memberships: number };
  warningCounts: Record<NormalizationWarning["code"], number>;
  warnings: NormalizationWarning[];
}

/**
 * Builds a read-only migration preview. It never writes to storage and makes
 * excluded source records and warning categories explicit for operator review.
 */
export function buildCoreMigrationPreview(
  records: LocalOperationalRecord[],
): CoreMigrationPreview {
  const projection = projectNormalizedCoreData(records);
  const sourceCounts = {
    groups: records.filter((record) => record.registerType === "GROUPS").length,
    farmers: records.filter((record) => record.registerType === "FARMERS").length,
    memberships: records.filter((record) => record.registerType === "MEMBERS").length,
  };
  const normalizedCounts = {
    groups: projection.groups.length,
    farmers: projection.farmers.length,
    memberships: projection.memberships.length,
  };
  const warningCounts = {} as CoreMigrationPreview["warningCounts"];
  for (const warning of projection.warnings) {
    warningCounts[warning.code] = (warningCounts[warning.code] ?? 0) + 1;
  }
  return {
    sourceCounts,
    normalizedCounts,
    excludedCounts: {
      groups: sourceCounts.groups - normalizedCounts.groups,
      farmers: sourceCounts.farmers - normalizedCounts.farmers,
      memberships: sourceCounts.memberships - normalizedCounts.memberships,
    },
    warningCounts,
    warnings: projection.warnings,
  };
}
export interface CoreMigrationPlan extends CoreMigrationPreview {
  missingAssociationIds: string[];
  canApply: boolean;
}

/**
 * Adds target-database reference checks to the read-only preview.
 * Applying is deliberately blocked for any excluded record, warning, or
 * association that does not exist in the local target database.
 */
export function buildCoreMigrationPlan(
  records: LocalOperationalRecord[],
  existingAssociationIds: string[],
): CoreMigrationPlan {
  const preview = buildCoreMigrationPreview(records);
  const knownAssociations = new Set(existingAssociationIds);
  const referencedAssociations = new Set<string>();
  for (const record of records) {
    if (
      (record.registerType === "GROUPS" ||
        record.registerType === "FARMERS" ||
        record.registerType === "MEMBERS") &&
      record.associationId
    ) referencedAssociations.add(record.associationId);
  }
  const missingAssociationIds = [...referencedAssociations]
    .filter((id) => !knownAssociations.has(id))
    .sort();
  const hasExcludedRecords = Object.values(preview.excludedCounts)
    .some((count) => count > 0);
  return {
    ...preview,
    missingAssociationIds,
    canApply:
      !hasExcludedRecords &&
      preview.warnings.length === 0 &&
      missingAssociationIds.length === 0,
  };
}
export interface CoreMigrationBackupReceipt {
  backupId: string;
  byteLength: number;
  verified: boolean;
}

export interface CoreMigrationStore {
  /** Must create and reopen/verify a durable device-local backup before writes. */
  createBackup(): Promise<CoreMigrationBackupReceipt>;
  listAssociationIds(): Promise<string[]>;
  /** The adapter must rollback the whole callback if it throws. */
  withTransaction<T>(operation: () => Promise<T>): Promise<T>;
  /** Insert missing IDs only; never overwrite a pre-existing core row. */
  insertProjectionIfAbsent(projection: NormalizedCoreData): Promise<void>;
  /** Return the rows for exactly the IDs in projection, in projection order. */
  readProjection(projection: NormalizedCoreData): Promise<NormalizedCoreData>;
}

export interface CoreMigrationResult {
  backup: CoreMigrationBackupReceipt;
  projectedCounts: { groups: number; farmers: number; memberships: number };
  verifiedCounts: { groups: number; farmers: number; memberships: number };
}

function sameProjection(
  expected: NormalizedCoreData,
  actual: NormalizedCoreData,
): boolean {
  return JSON.stringify(expected) === JSON.stringify(actual);
}

/**
 * Executes the guarded migration through a platform adapter.
 * This function is not wired to either app yet; each adapter must implement
 * durable backup, transaction rollback, insert-if-absent and read-back.
 */
export async function executeCoreMigration(
  records: LocalOperationalRecord[],
  store: CoreMigrationStore,
): Promise<CoreMigrationResult> {
  const associationIds = await store.listAssociationIds();
  const plan = buildCoreMigrationPlan(records, associationIds);
  if (!plan.canApply) {
    throw new Error("CORE_MIGRATION_PREFLIGHT_FAILED");
  }
  const projection = projectNormalizedCoreData(records);

  const backup = await store.createBackup();
  if (
    !backup ||
    typeof backup.backupId !== "string" ||
    backup.backupId.trim().length === 0 ||
    !Number.isSafeInteger(backup.byteLength) ||
    backup.byteLength <= 0 ||
    backup.verified !== true
  ) {
    throw new Error("CORE_MIGRATION_BACKUP_NOT_VERIFIED");
  }
  await store.withTransaction(async () => {
    await store.insertProjectionIfAbsent(projection);
    const actual = await store.readProjection(projection);
    if (!sameProjection(projection, actual)) {
      throw new Error("CORE_MIGRATION_READBACK_MISMATCH");
    }
  });

  const counts = {
    groups: projection.groups.length,
    farmers: projection.farmers.length,
    memberships: projection.memberships.length,
  };
  return {
    backup,
    projectedCounts: counts,
    verifiedCounts: counts,
  };
}

