import type { OperationalRegisterType, RecordStatus } from "./index";

const REGISTER_TYPES = new Set<OperationalRegisterType>([
  "GROUPS", "FARMERS", "MEMBERS", "FACILITATORS", "VERTICAL_EXPANSION",
  "OFFICE_BUNDLING", "AWARENESS", "NEEDS", "FOLLOW_UP_REFERRALS",
  "PRODUCT_ASSESSMENT", "PRODUCTION_SALES", "CHANGES",
]);

export interface LocalOperationalRecord {
  id: string;
  registerType: OperationalRegisterType;
  schemaVersion: number;
  associationId: string | null;
  districtId: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  status: RecordStatus;
  sourceType: string | null;
  sourceReference: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface LocalDataPackage {
  format: "mahwit-local-data";
  formatVersion: 1;
  exportedAt: string;
  records: LocalOperationalRecord[];
}

const RECORD_STATUSES = new Set<RecordStatus>([
  "draft", "submitted", "under_review", "approved", "rejected", "cancelled",
]);

export function createLocalDataPackage(
  records: LocalOperationalRecord[],
  exportedAt = new Date().toISOString(),
): LocalDataPackage {
  return {
    format: "mahwit-local-data",
    formatVersion: 1,
    exportedAt,
    records,
  };
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isTimestamp(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && !Number.isNaN(Date.parse(value));
}

export function parseLocalDataPackage(input: string): LocalDataPackage {
  let value: unknown;
  try {
    value = JSON.parse(input);
  } catch {
    throw new Error("INVALID_JSON");
  }
  if (!value || typeof value !== "object") throw new Error("INVALID_PACKAGE");
  const candidate = value as Partial<LocalDataPackage>;
  if (
    candidate.format !== "mahwit-local-data" ||
    candidate.formatVersion !== 1 ||
    !isTimestamp(candidate.exportedAt) ||
    !Array.isArray(candidate.records)
  ) throw new Error("UNSUPPORTED_PACKAGE");

  const seen = new Set<string>();
  for (const raw of candidate.records) {
    if (!raw || typeof raw !== "object") throw new Error("INVALID_RECORD");
    const record = raw as LocalOperationalRecord;
    if (
      typeof record.id !== "string" || !record.id.trim() ||
      !REGISTER_TYPES.has(record.registerType) ||
      !Number.isInteger(record.schemaVersion) || record.schemaVersion < 1 ||
      !RECORD_STATUSES.has(record.status) ||
      !isTimestamp(record.createdAt) ||
      !isTimestamp(record.updatedAt) ||
      !(record.associationId === null || (typeof record.associationId === "string" && record.associationId.length > 0)) ||
      !(record.districtId === null || (typeof record.districtId === "string" && record.districtId.length > 0)) ||
      !(record.periodStart === null || isIsoDate(record.periodStart)) ||
      !(record.periodEnd === null || isIsoDate(record.periodEnd)) ||
      !(record.sourceType === null || typeof record.sourceType === "string") ||
      !(record.sourceReference === null || typeof record.sourceReference === "string") ||
      !record.payload || typeof record.payload !== "object" || Array.isArray(record.payload)
    ) throw new Error("INVALID_RECORD");
    if (seen.has(record.id)) throw new Error("DUPLICATE_RECORD_ID");
    seen.add(record.id);
    if (record.periodStart && record.periodEnd && record.periodEnd < record.periodStart) {
      throw new Error("INVALID_RECORD_PERIOD");
    }
  }
  return candidate as LocalDataPackage;
}

export interface LocalDataImportPlan {
  recordsToInsert: LocalOperationalRecord[];
  identicalRecordIds: string[];
  conflictingRecordIds: string[];
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * Plans a manual import without mutating storage. Repeated identical records
 * are safe to skip; reusing an ID for different content is a hard conflict.
 */
export function planLocalDataImport(
  incoming: LocalDataPackage,
  existingRecords: LocalOperationalRecord[],
): LocalDataImportPlan {
  const existingById = new Map(existingRecords.map((record) => [record.id, record]));
  const recordsToInsert: LocalOperationalRecord[] = [];
  const identicalRecordIds: string[] = [];
  const conflictingRecordIds: string[] = [];

  for (const record of incoming.records) {
    const existing = existingById.get(record.id);
    if (!existing) {
      recordsToInsert.push(record);
    } else if (stableJson(existing) === stableJson(record)) {
      identicalRecordIds.push(record.id);
    } else {
      conflictingRecordIds.push(record.id);
    }
  }

  return { recordsToInsert, identicalRecordIds, conflictingRecordIds };
}
