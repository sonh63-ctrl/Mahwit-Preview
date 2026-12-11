import type { LocalOperationalRecord } from "./data-package";

export type MeasurementUnit =
  | "count" | "person" | "farmer" | "group" | "kg" | "ton" | "liter"
  | "hectare" | "currency_yer" | "currency_sar" | "percent" | "day" | "session";

export type IndicatorFormula = "count" | "sum" | "average" | "ratio_percent";
export interface IndicatorDefinition {
  code: string;
  nameAr: string;
  domain: "production" | "livestock" | "marketing" | "services" | "training" | "governance";
  unit: MeasurementUnit;
  formula: IndicatorFormula;
  numeratorSource: string;
  denominatorSource?: string;
  sourceRegisters: readonly string[];
  aggregation: "sum" | "weighted_ratio" | "average";
  version: number;
  definitionStatus: "approved_definition" | "proposed_definition";
}

/** Registry definitions are explicit; values with unlike units are never added. */
export const INDICATOR_DEFINITIONS: readonly IndicatorDefinition[] = [
  { code: "FARMERS_REGISTERED", nameAr: "عدد المزارعين المسجلين", domain: "production", unit: "farmer", formula: "count", numeratorSource: "FARMERS.id", sourceRegisters: ["FARMERS"], aggregation: "sum", version: 1, definitionStatus: "approved_definition" },
  { code: "GROUPS_ACTIVE", nameAr: "عدد المجموعات النشطة", domain: "governance", unit: "group", formula: "count", numeratorSource: "GROUPS.id where status=active", sourceRegisters: ["GROUPS"], aggregation: "sum", version: 1, definitionStatus: "approved_definition" },
  { code: "PRODUCTION_QUANTITY_KG", nameAr: "كمية الإنتاج", domain: "production", unit: "kg", formula: "sum", numeratorSource: "PRODUCTION_SALES.payload.quantity where unit=kg", sourceRegisters: ["PRODUCTION_SALES"], aggregation: "sum", version: 1, definitionStatus: "proposed_definition" },
  { code: "CULTIVATED_AREA_HA", nameAr: "المساحة المزروعة", domain: "production", unit: "hectare", formula: "sum", numeratorSource: "approved crop area records", sourceRegisters: ["VERTICAL_EXPANSION"], aggregation: "sum", version: 1, definitionStatus: "proposed_definition" },
  { code: "LIVESTOCK_HEADCOUNT", nameAr: "عدد رؤوس الثروة الحيوانية", domain: "livestock", unit: "count", formula: "sum", numeratorSource: "verified livestock inventory records", sourceRegisters: ["PRODUCT_ASSESSMENT"], aggregation: "sum", version: 1, definitionStatus: "proposed_definition" },
  { code: "SERVICE_ACTIVITIES", nameAr: "عدد الخدمات المنفذة", domain: "services", unit: "count", formula: "count", numeratorSource: "verified service delivery records", sourceRegisters: ["FOLLOW_UP_REFERRALS"], aggregation: "sum", version: 1, definitionStatus: "proposed_definition" },
  { code: "FOLLOWUP_COMPLETION_RATE", nameAr: "نسبة إكمال المتابعة", domain: "governance", unit: "percent", formula: "ratio_percent", numeratorSource: "completed follow-up records", denominatorSource: "all due follow-up records", sourceRegisters: ["FOLLOW_UP_REFERRALS"], aggregation: "weighted_ratio", version: 1, definitionStatus: "proposed_definition" },
  { code: "SALES_VALUE_YER", nameAr: "قيمة المبيعات بالريال اليمني", domain: "marketing", unit: "currency_yer", formula: "sum", numeratorSource: "PRODUCTION_SALES.payload.amount where currency=YER", sourceRegisters: ["PRODUCTION_SALES"], aggregation: "sum", version: 1, definitionStatus: "proposed_definition" },
  { code: "TRAINING_ATTENDANCE", nameAr: "عدد المشاركين في التدريب", domain: "training", unit: "person", formula: "sum", numeratorSource: "training attendance register", sourceRegisters: ["training"], aggregation: "sum", version: 1, definitionStatus: "proposed_definition" },
] as const;

export interface MetricObservation {
  indicatorCode: string;
  value: number | null;
  unit: MeasurementUnit | null;
  period: string;
  geographyId: string;
  sourceRecordId: string;
  sourceType: "field" | "verified_import" | "demo" | "test" | "unknown";
  synthetic?: boolean;
  qualityFlags?: string[];
}

export interface IndicatorCalculation {
  value: number | null;
  unit: MeasurementUnit;
  warnings: AnalyticalWarning[];
  sourceRecordIds: string[];
}
export function calculateIndicator(
  definition: IndicatorDefinition,
  numerator: MetricObservation[],
  denominator: MetricObservation[] = [],
): IndicatorCalculation {
  const all = [...numerator, ...denominator];
  const warnings = auditAnalyticalObservations(all);
  const add = (code: AnalyticalWarning["code"], severity: AnalyticalWarning["severity"], messageAr: string) => {
    if (!warnings.some((w) => w.code === code)) warnings.push({ code, severity, messageAr, sourceRecordIds: all.map((r) => r.sourceRecordId) });
  };
  if (definition.definitionStatus !== "approved_definition") add("UNAPPROVED_INDICATOR", "warning", "تعريف المؤشر مسودة فنية ولم يعتمد نهائياً.");
  const expectedUnit = definition.formula === "ratio_percent" ? null : definition.unit;
  if (numerator.some((r) => r.unit === null)) add("MISSING_UNIT", "blocked", "وحدة قياس بعض القيم غير محددة.");
  if (expectedUnit && numerator.some((r) => r.unit !== expectedUnit)) add("UNIT_MISMATCH", "blocked", "وحدة قياس مصدر البيانات لا تطابق وحدة المؤشر.");
  if (new Set(all.map((r) => r.period)).size > 1) add("MIXED_PERIODS", "blocked", "لا يمكن جمع فترات زمنية مختلفة في قيمة واحدة.");
  if (new Set(all.map((r) => r.geographyId)).size > 1) add("MIXED_GEOGRAPHIES", "blocked", "لا يمكن جمع نطاقات جغرافية مختلفة دون تجميع صريح.");
  const blocked = warnings.some((w) => w.severity === "blocked");
  const validValues = numerator.map((r) => r.value);
  let value: number | null = null;
  if (!blocked && numerator.length) {
    if (definition.formula === "count") value = numerator.length;
    else if (validValues.every((v): v is number => v !== null && Number.isFinite(v))) {
      const total = validValues.reduce((sum, v) => sum + v, 0);
      if (definition.formula === "sum") value = total;
      if (definition.formula === "average") value = total / validValues.length;
      if (definition.formula === "ratio_percent") {
        const denominatorValues = denominator.map((r) => r.value);
        if (!denominator.length || !denominatorValues.every((v): v is number => v !== null && Number.isFinite(v))) {
          add("MISSING_VALUE", "blocked", "بيانات المقام غير مكتملة أو غير متاحة.");
        } else if (denominator.some((r) => r.unit === null || r.unit !== numerator[0]?.unit)) {
          add("UNIT_MISMATCH", "blocked", "وحدة البسط والمقام غير متطابقة.");
        } else {
          const divisor = denominatorValues.reduce((sum, v) => sum + v, 0);
          if (divisor === 0) add("MISSING_VALUE", "blocked", "المقام يساوي صفراً؛ لا يمكن حساب النسبة.");
          else value = (total / divisor) * 100;
        }
      }
    }
  }
  if (warnings.some((w) => w.severity === "blocked")) value = null;
  return { value, unit: definition.unit, warnings, sourceRecordIds: all.map((r) => r.sourceRecordId) };
}

export interface AnalyticalWarning {
  code: "DEMO_DATA" | "TEST_DATA" | "SYNTHETIC_DATA" | "UNKNOWN_SOURCE" | "MISSING_VALUE" | "MISSING_UNIT" | "UNIT_MISMATCH" | "MIXED_PERIODS" | "MIXED_GEOGRAPHIES" | "UNAPPROVED_INDICATOR";
  severity: "info" | "warning" | "blocked";
  messageAr: string;
  sourceRecordIds: string[];
}

export function auditAnalyticalObservations(observations: MetricObservation[]): AnalyticalWarning[] {
  const warnings: AnalyticalWarning[] = [];
  const add = (code: AnalyticalWarning["code"], severity: AnalyticalWarning["severity"], messageAr: string, rows: MetricObservation[]) => {
    if (!warnings.some((w) => w.code === code)) warnings.push({ code, severity, messageAr, sourceRecordIds: rows.map((r) => r.sourceRecordId) });
  };
  const demo = observations.filter((r) => r.sourceType === "demo");
  const test = observations.filter((r) => r.sourceType === "test");
  const synthetic = observations.filter((r) => r.synthetic);
  const unknown = observations.filter((r) => r.sourceType === "unknown");
  const missing = observations.filter((r) => r.value === null || !Number.isFinite(r.value));
  const missingUnit = observations.filter((r) => r.unit === null);
  if (demo.length) add("DEMO_DATA", "blocked", "تتضمن النتائج بيانات تجريبية؛ لا يجوز عرضها كإنجاز فعلي أو استخدامها في قرار.", demo);
  if (test.length) add("TEST_DATA", "blocked", "تتضمن النتائج بيانات اختبار؛ استبعدها من المؤشرات والتقارير الرسمية.", test);
  if (synthetic.length) add("SYNTHETIC_DATA", "blocked", "تتضمن النتائج قيماً اصطناعية مولدة لأغراض الاختبار.", synthetic);
  if (unknown.length) add("UNKNOWN_SOURCE", "warning", "مصدر بعض القيم غير محدد أو غير موثق.", unknown);
  if (missing.length) add("MISSING_VALUE", "warning", "توجد قيم مفقودة؛ لا تعاملها كأصفار.", missing);
  if (missingUnit.length) add("MISSING_UNIT", "warning", "وحدة القياس غير محددة؛ لا تُجمع هذه القيم مع وحدات أخرى.", missingUnit);
  return warnings;
}

export interface UnitSeparatedSeries {
  unit: MeasurementUnit;
  observations: MetricObservation[];
  total: number | null;
}
export function separateMarketingMetrics(observations: MetricObservation[]): UnitSeparatedSeries[] {
  const grouped = new Map<MeasurementUnit, MetricObservation[]>();
  for (const row of observations) {
    if (row.unit === null) continue;
    const rows = grouped.get(row.unit) ?? [];
    rows.push(row);
    grouped.set(row.unit, rows);
  }
  return [...grouped.entries()].map(([unit, rows]) => ({
    unit, observations: rows,
    total: rows.some((r) => r.value === null || !Number.isFinite(r.value))
      ? null : rows.reduce((sum, r) => sum + (r.value ?? 0), 0),
  }));
}

export interface ForecastAssessment {
  eligible: boolean;
  reasons: string[];
  validPeriods: number;
  completeness: number;
  estimate: number | null;
  lowerBound: number | null;
  upperBound: number | null;
  method: "naive_last_value" | null;
  disclaimer: string;
}
/** Conservative baseline only; no forecast is emitted for sparse or contaminated data. */
export function assessForecast(values: Array<number | null>, options: { minimumPeriods?: number; minimumCompleteness?: number } = {}): ForecastAssessment {
  const minimumPeriods = options.minimumPeriods ?? 6;
  const minimumCompleteness = options.minimumCompleteness ?? 0.8;
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  const completeness = values.length ? valid.length / values.length : 0;
  const reasons: string[] = [];
  if (valid.length < minimumPeriods) reasons.push(`يلزم ${minimumPeriods} فترات صالحة على الأقل؛ المتاح ${valid.length}.`);
  if (completeness < minimumCompleteness) reasons.push(`اكتمال البيانات ${Math.round(completeness * 100)}% وهو أقل من الحد ${Math.round(minimumCompleteness * 100)}%.`);
  if (valid.length && valid.every((v) => v === valid[0])) reasons.push("القيم ثابتة؛ لا تتوافر إشارة كافية لتقدير اتجاه.");
  const eligible = reasons.length === 0;
  if (!eligible) return { eligible, reasons, validPeriods: valid.length, completeness, estimate: null, lowerBound: null, upperBound: null, method: null, disclaimer: "لا يصدر تنبؤ؛ البيانات غير كافية أو لا تحقق شروط المنهج." };
  const estimate = valid[valid.length - 1]!;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  const variance = valid.reduce((a, b) => a + (b - mean) ** 2, 0) / valid.length;
  const spread = Math.sqrt(variance);
  return { eligible, reasons, validPeriods: valid.length, completeness, estimate, lowerBound: estimate - 1.96 * spread, upperBound: estimate + 1.96 * spread, method: "naive_last_value", disclaimer: "تقدير خط أساس مبسط وليس تنبؤاً سببياً؛ النطاق تقريبي ولا يمثل ضماناً." };
}

export const VALUE_CHAIN_STAGES = ["INPUTS", "PRODUCTION", "COLLECTION", "PROCESSING", "TRANSPORT", "MARKETING", "CONSUMPTION"] as const;
export type ValueChainStage = typeof VALUE_CHAIN_STAGES[number];
export interface ValueChainEvent { id: string; chainId: string; productId: string; stage: ValueChainStage; quantity: number; unit: MeasurementUnit; occurredOn: string; sourceRecordId: string }
export interface ValueChainAudit { chainId: string; completeStages: ValueChainStage[]; missingStages: ValueChainStage[]; warnings: string[]; traceable: boolean }
export function auditValueChain(events: ValueChainEvent[]): ValueChainAudit[] {
  const chains = new Map<string, ValueChainEvent[]>();
  for (const event of events) chains.set(event.chainId, [...(chains.get(event.chainId) ?? []), event]);
  return [...chains.entries()].map(([chainId, rows]) => {
    const productIds = new Set(rows.map((r) => r.productId));
    const units = new Set(rows.map((r) => r.unit));
    const stages = new Set(rows.map((r) => r.stage));
    const missingStages = VALUE_CHAIN_STAGES.filter((s) => !stages.has(s));
    const warnings: string[] = [];
    if (productIds.size !== 1) warnings.push("اختلاف المنتج بين مراحل السلسلة.");
    if (units.size !== 1) warnings.push("اختلاف وحدات القياس؛ يلزم تحويل موثق قبل مقارنة الكميات.");
    if (rows.some((r) => !Number.isFinite(r.quantity) || r.quantity < 0)) warnings.push("كمية غير صالحة.");
    if (new Set(rows.map((r) => r.stage)).size !== rows.length) warnings.push("تكرار مرحلة؛ يجب تمييز الدفعات أو الأحداث.");
    if (missingStages.length) warnings.push("السلسلة غير مكتملة؛ المراحل الناقصة لا تعني عدم تنفيذها.");
    return { chainId, completeStages: VALUE_CHAIN_STAGES.filter((s) => stages.has(s)), missingStages, warnings, traceable: warnings.length === 0 && missingStages.length === 0 };
  });
}

export type TrainingStatus = "need_identified" | "program_designed" | "approved" | "delivered" | "evaluated" | "closed";
export interface TrainingProgram { id: string; needIds: string[]; objectives: string[]; targetGroup: string; plannedSessions: number; status: TrainingStatus; evaluationScore?: number | null }
const TRAINING_TRANSITIONS: Record<TrainingStatus, TrainingStatus[]> = {
  need_identified: ["program_designed"], program_designed: ["approved"], approved: ["delivered"], delivered: ["evaluated"], evaluated: ["closed"], closed: [],
};
export function transitionTraining(program: TrainingProgram, next: TrainingStatus): TrainingProgram {
  if (!TRAINING_TRANSITIONS[program.status].includes(next)) throw new Error("INVALID_TRAINING_TRANSITION");
  if (next === "program_designed" && (!program.needIds.length || !program.objectives.length || !program.targetGroup.trim() || program.plannedSessions < 1)) throw new Error("TRAINING_DESIGN_INCOMPLETE");
  if (next === "evaluated" && (program.evaluationScore === undefined || program.evaluationScore === null || program.evaluationScore < 0 || program.evaluationScore > 100)) throw new Error("TRAINING_EVALUATION_REQUIRED");
  return { ...program, status: next };
}

export type PlanStatus = "draft" | "submitted" | "under_review" | "returned" | "approved" | "in_execution" | "completed" | "rejected";
export interface TechnicalPlan { id: string; unitCode: string; periodStart: string; periodEnd: string; activities: Array<{ id: string; name: string; target: number; unit: MeasurementUnit; dueDate: string }>; status: PlanStatus; reviewerNotes?: string; approvalReference?: string }
const PLAN_TRANSITIONS: Record<PlanStatus, PlanStatus[]> = {
  draft: ["submitted"], submitted: ["under_review"], under_review: ["approved", "returned", "rejected"], returned: ["submitted"], approved: ["in_execution"], in_execution: ["completed"], completed: [], rejected: [],
};
export function transitionTechnicalPlan(plan: TechnicalPlan, next: PlanStatus, metadata: { reviewerNotes?: string; approvalReference?: string } = {}): TechnicalPlan {
  if (!PLAN_TRANSITIONS[plan.status].includes(next)) throw new Error("INVALID_PLAN_TRANSITION");
  if (next === "submitted" && (!plan.unitCode || !plan.periodStart || !plan.periodEnd || plan.periodEnd < plan.periodStart || !plan.activities.length || plan.activities.some((a) => !a.name.trim() || a.target < 0 || !a.unit || !a.dueDate))) throw new Error("PLAN_INCOMPLETE");
  if (next === "returned" && !metadata.reviewerNotes?.trim()) throw new Error("REVIEW_NOTE_REQUIRED");
  if (next === "approved" && !metadata.approvalReference?.trim()) throw new Error("APPROVAL_REFERENCE_REQUIRED");
  return { ...plan, status: next, ...metadata };
}

export interface AnalyticalRecordSummary { recordId: string; registerType: string; sourceType: string | null; payload: Record<string, unknown> }
export function analyticalWarningsFromRecords(records: LocalOperationalRecord[]): AnalyticalWarning[] {
  const analyticalRecords = records.filter((record) =>
    typeof record.payload.indicatorCode === "string" ||
    typeof record.payload.value === "number" ||
    record.payload.synthetic === true ||
    record.sourceType === "demo" ||
    record.sourceType === "test"
  );
  const observations: MetricObservation[] = analyticalRecords.map((record) => ({
    indicatorCode: typeof record.payload.indicatorCode === "string" ? record.payload.indicatorCode : record.registerType,
    value: typeof record.payload.value === "number" ? record.payload.value : null,
    unit: typeof record.payload.unit === "string" && ["count","person","farmer","group","kg","ton","liter","hectare","currency_yer","currency_sar","percent","day","session"].includes(record.payload.unit)
      ? record.payload.unit as MeasurementUnit : null,
    period: record.periodStart ?? "", geographyId: record.districtId ?? "",
    sourceRecordId: record.id,
    sourceType: record.sourceType === "demo" ? "demo" : record.sourceType === "test" ? "test" : record.sourceType ? "field" : "unknown",
    synthetic: record.payload.synthetic === true,
  }));
  return auditAnalyticalObservations(observations);
}
