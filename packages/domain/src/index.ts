export const TECHNICAL_UNITS = [
  { code: "PLANT", nameAr: "الإنتاج النباتي" },
  { code: "ANIMAL", nameAr: "الإنتاج الحيواني" },
  { code: "CONTRACT_MARKETING", nameAr: "الزراعة التعاقدية والتسويق" },
  { code: "SERVICES", nameAr: "الخدمات" },
  { code: "MEAL", nameAr: "المتابعة والتقييم" },
] as const;

export type TechnicalUnitCode = (typeof TECHNICAL_UNITS)[number]["code"];

/** District names cross-checked against Yemen NIC; source IDs are provenance only. */
export const MAHWIT_DISTRICTS = [
  { code: "YE27-D293", sourceRecordId: "293", nameAr: "ملحان", nameEn: "Melhan", referenceStatus: "name_verified" },
  { code: "YE27-D294", sourceRecordId: "294", nameAr: "الخبت", nameEn: "Al-Khabt", referenceStatus: "name_verified" },
  { code: "YE27-D295", sourceRecordId: "295", nameAr: "الطويلة", nameEn: "Al-Tawilah", referenceStatus: "name_verified" },
  { code: "YE27-D296", sourceRecordId: "296", nameAr: "بني سعد", nameEn: "Bni Sa'd", referenceStatus: "name_verified" },
  { code: "YE27-D297", sourceRecordId: "297", nameAr: "الرجم", nameEn: "Al-Rojom", referenceStatus: "name_verified" },
  { code: "YE27-D298", sourceRecordId: "298", nameAr: "المحويت", nameEn: "Al-Mahweet", referenceStatus: "name_verified" },
  { code: "YE27-D299", sourceRecordId: "299", nameAr: "مدينة المحويت", nameEn: "Al-Mahweet City", referenceStatus: "name_verified" },
  { code: "YE27-D300", sourceRecordId: "300", nameAr: "شبام كوكبان", nameEn: "Shibam Kawkaban", referenceStatus: "name_verified" },
  { code: "YE27-D301", sourceRecordId: "301", nameAr: "حفاش", nameEn: "Hofash", referenceStatus: "name_verified" },
] as const;

export type MahwitDistrictCode = (typeof MAHWIT_DISTRICTS)[number]["code"];

export const OPERATIONAL_REGISTERS = [
  "GROUPS",
  "FARMERS",
  "MEMBERS",
  "FACILITATORS",
  "VERTICAL_EXPANSION",
  "OFFICE_BUNDLING",
  "AWARENESS",
  "NEEDS",
  "FOLLOW_UP_REFERRALS",
  "PRODUCT_ASSESSMENT",
  "PRODUCTION_SALES",
  "CHANGES",
] as const;

export type OperationalRegisterType =
  (typeof OPERATIONAL_REGISTERS)[number];

export type RecordStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "cancelled";

export interface LocalRecordEnvelope<TPayload = Record<string, unknown>> {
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
  payload: TPayload;
  createdAt: string;
  updatedAt: string;
}

export interface ValidationIssue {
  path: string;
  code: string;
  messageAr: string;
}

export function validatePeriod(
  start: string | null,
  end: string | null,
): ValidationIssue[] {
  if (start && end && end < start) {
    return [{
      path: "periodEnd",
      code: "PERIOD_END_BEFORE_START",
      messageAr: "تاريخ نهاية الفترة يجب ألا يسبق تاريخ بدايتها.",
    }];
  }
  return [];
}

export function isTechnicalUnitCode(value: string): value is TechnicalUnitCode {
  return TECHNICAL_UNITS.some((unit) => unit.code === value);
}

export function isOperationalRegisterType(
  value: string,
): value is OperationalRegisterType {
  return OPERATIONAL_REGISTERS.some((register) => register === value);
}

export * from "./data-package";
export * from "./core-normalization";

export * from "./analytics-workflows";
