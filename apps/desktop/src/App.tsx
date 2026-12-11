import adminReference from "../../../data/reference/al-mahwit-admin.json";
import { useEffect, useState } from "react";
import { OPERATIONAL_REGISTERS, TECHNICAL_UNITS, INDICATOR_DEFINITIONS, VALUE_CHAIN_STAGES, analyticalWarningsFromRecords } from "@mahwit/domain";

type Association = { id: string; districtId: string; districtCode: string; districtName: string; officialName: string };
type Group = { id: string; associationId: string; name: string; districtId: string; groupType: string; formationDate: string; status: string; createdAt: string };

type Farmer = { id: string; associationId: string; districtId: string; fullName: string; phone: string; groupId: string; status: string; createdAt: string };

type District = {
  code: string;
  nameAr: string;
  nameEn: string;
  referenceOrder: number;
  referenceStatus: string;
};

const centers = [
  "مركز البيانات", "مركز التحليل", "مركز التخطيط", "مركز المشروعات",
  "مركز المتابعة والتقييم", "مركز التقارير", "مركز المعرفة", "الاجتماعات والقرارات",
];

export default function App() {
  const [districts, setDistricts] = useState<District[]>([]);
  const [geoStatus, setGeoStatus] = useState("جارٍ تحميل المرجع المحلي...");
  const [geoCounts, setGeoCounts] = useState({ districts: 0, subdistricts: 0, villages: 0 });
  const [recordCount, setRecordCount] = useState(0);
  const [qualityWarnings, setQualityWarnings] = useState<ReturnType<typeof analyticalWarningsFromRecords>>([]);
  const [transferStatus, setTransferStatus] = useState("تبادل البيانات يتم يدوياً بين الأجهزة.");
  const [associations, setAssociations] = useState<Association[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupName, setGroupName] = useState("");
  const [groupType, setGroupType] = useState("");
  const [formationDate, setFormationDate] = useState("");
  const [groupDistrictId, setGroupDistrictId] = useState("");
  const [groupStatus, setGroupStatus] = useState("");
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingGroupCreatedAt, setEditingGroupCreatedAt] = useState<string | null>(null);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [farmerName, setFarmerName] = useState("");
  const [farmerPhone, setFarmerPhone] = useState("");
  const [farmerAssociationId, setFarmerAssociationId] = useState("");
  const [farmerGroupId, setFarmerGroupId] = useState("");
  const [farmerStatus, setFarmerStatus] = useState("");
  const [editingFarmerId, setEditingFarmerId] = useState<string | null>(null);
  const [editingFarmerCreatedAt, setEditingFarmerCreatedAt] = useState<string | null>(null);
  const [memberships, setMemberships] = useState<Array<{ id: string; farmerId: string; farmerName: string; associationId: string; districtId: string; membershipNumber: string; startDate: string; endDate: string; status: string; createdAt: string }>>([]);
  const [membershipFarmerId, setMembershipFarmerId] = useState("");
  const [membershipNumber, setMembershipNumber] = useState("");
  const [membershipStartDate, setMembershipStartDate] = useState("");
  const [membershipEndDate, setMembershipEndDate] = useState("");
  const [membershipState, setMembershipState] = useState("pending");
  const [membershipMessage, setMembershipMessage] = useState("");
  const [editingMembershipId, setEditingMembershipId] = useState<string | null>(null);
  const [editingMembershipCreatedAt, setEditingMembershipCreatedAt] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (!window.mahwitPlatform) {
      setGeoCounts({ districts: 9, subdistricts: 115, villages: 1420 });
      setDistricts(adminReference.districts.map((district, index) => ({ code: district.code, nameAr: district.name_ar, nameEn: district.name_en, referenceOrder: index + 1, referenceStatus: "project_baseline" })));
      setGeoStatus("معاينة مرجع المنصة: 9 مديريات و115 عزلة و1,420 قرية؛ بيانات عرض فقط.");
      setTransferStatus("وضع معاينة للعرض فقط؛ لا توجد قاعدة تشغيل محلية في المتصفح.");
      return () => { active = false; };
    }
    window.mahwitPlatform?.getGeographyCounts().then((counts) => active && setGeoCounts(counts)).catch(() => undefined);
    window.mahwitPlatform?.listRecords().then((rows) => { if (active) { setRecordCount(rows.length); setQualityWarnings(analyticalWarningsFromRecords(rows)); } }).catch(() => undefined);
    window.mahwitPlatform?.listAssociations().then((rows) => { if (active) { setAssociations(rows); if (rows[0]) { setGroupDistrictId(rows[0].districtId); setFarmerAssociationId(rows[0].id); } } }).catch(() => undefined);
    window.mahwitPlatform?.listGroups().then((rows) => active && setGroups(rows)).catch(() => undefined);
    window.mahwitPlatform?.listFarmers().then((rows) => active && setFarmers(rows)).catch(() => undefined);
    window.mahwitPlatform?.listMemberships().then((rows) => active && setMemberships(rows)).catch(() => undefined);
    window.mahwitPlatform?.listDistricts()
      .then((rows) => {
        if (!active) return;
        setDistricts(rows);
        setGeoStatus(rows.length === 9 ? "قُرئت 9 مديريات من SQLite المحلية" : "بيانات المرجع المحلي غير مكتملة");
      })
      .catch(() => active && setGeoStatus("تعذر قراءة قاعدة البيانات المحلية"));
    return () => { active = false; };
  }, []);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-mark">م</div>
        <div className="brand-copy"><strong>منصة المحويت</strong><span>المعرفة والتحليل والتنمية الزراعية</span></div>
        <div className="sidebar-label">المراكز التشغيلية</div>
        <nav>{centers.map((center, index) => (
          <button className={index === 0 ? "nav-item active" : "nav-item"} key={center}>
            <span className="nav-index">{String(index + 1).padStart(2, "0")}</span>{center}
          </button>
        ))}</nav>
        <div className="sidebar-foot">الإصدار التأسيسي 0.1.0</div>
      </aside>
      <section className="workspace">
        <header className="topbar">
          <div><div className="eyebrow">الاتحاد التعاوني الزراعي · محافظة المحويت</div><h1>لوحة المنصة</h1></div>
          <div className="local-status"><span /> {window.mahwitPlatform ? "قاعدة بيانات محلية" : "وضع المعاينة"}</div>
        </header>
        <section className="welcome">
          <div><div className="eyebrow light">منظومة العمل التعاوني</div><h2>المعرفة التي تقود التنمية</h2>
            <p>بيئة موحدة لإدارة البيانات والتخطيط والتحليل والمتابعة على مستوى المحافظة.</p></div>
          <div className="welcome-seal">المحويت</div>
        </section>
        <div className="section-heading"><div><h2>المراكز التشغيلية</h2><p>اختر المركز للانتقال إلى وظائفه.</p></div><span className="count">08 مراكز</span></div>
        <div className="center-grid">{centers.map((center, index) => (
          <button className="center-card" key={center}><span className="card-number">{String(index + 1).padStart(2, "0")}</span><strong>{center}</strong><span className="card-arrow">←</span></button>
        ))}</div>
        <section className="geography-panel">
          <div className="section-heading geography-heading">
            <div><h2>المرجع الجغرافي المحلي</h2><p>{geoStatus} · {geoCounts.subdistricts} عزلة · {geoCounts.villages.toLocaleString("ar")} قرية</p></div>
            <span className="count">{districts.length} مديريات</span>
          </div>
          <div className="district-list">{districts.map((district) => (
            <span className="district-chip" key={district.code}>{district.nameAr}</span>
          ))}</div>
          <p className="geography-note">المرجع التشغيلي: 115 عزلة و1,420 قرية. بيانات العزل والقرى مرشحة من مصدر مفتوح وتحتاج اعتماداً ميدانياً. يوجد تعارض بين ترتيب المصدر (حماطة رقم 8) والترقيم المحلي المؤكد من المستخدم (رقم 12)، ولم يُعدّل ترتيب بقية العزل تلقائياً.</p>
        </section>
        <section className="foundation-strip">
          <div><strong>{OPERATIONAL_REGISTERS.length}</strong><span>سجلات تشغيلية</span></div>
          <div><strong>{TECHNICAL_UNITS.length}</strong><span>وحدات فنية</span></div>
          <div><strong>محلي</strong><span>تخزين بيانات التشغيل</span></div>
          <div><strong>يدوي</strong><span>تبادل البيانات بين الأجهزة</span></div>
        </section>
        <section className="groups-panel">
          <div className="section-heading"><div><h2>جودة البيانات للتحليلات والتقارير</h2><p>فحص مصادر السجلات ذات القيم التحليلية قبل اعتماد النتائج.</p></div><span className="count">{qualityWarnings.length} تنبيهات</span></div>
          {qualityWarnings.length === 0
            ? <p className="geography-note">لا توجد حالياً تحذيرات مصدر أو بيانات مكتشفة في السجلات ذات القيم التحليلية.</p>
            : qualityWarnings.map((warning) => <p className="geography-note" key={warning.code}>{warning.severity === "blocked" ? "يمنع الاعتماد: " : "تنبيه: "}{warning.messageAr} · {warning.sourceRecordIds.length} سجل</p>)}
        </section>
        <section className="groups-panel">
          <div className="section-heading"><div><h2>قاموس المؤشرات وسلاسل القيمة</h2><p>تعريف موحد للمعادلات والوحدات والمصادر قبل احتساب النتائج.</p></div><span className="count">{INDICATOR_DEFINITIONS.length} مؤشرات</span></div>
          <div className="group-list">{INDICATOR_DEFINITIONS.map((indicator) => <div className="group-row" key={indicator.code}>
            <strong>{indicator.nameAr}</strong><span>{indicator.code} · الوحدة: {indicator.unit} · المعادلة: {indicator.formula} · المصدر: {indicator.sourceRegisters.join("، ")}</span>
            <small>{indicator.definitionStatus === "approved_definition" ? "تعريف معتمد" : "تعريف مقترح للمراجعة"}</small>
          </div>)}</div>
          <p className="geography-note">التسويق يعرض كل وحدة قياس في سلسلة مستقلة؛ لا تُجمع الكميات مع قيم المبيعات أو العملات المختلفة.</p>
          <p className="geography-note">التنبؤ لا يُتاح افتراضياً إلا بعد 6 فترات صالحة واكتمال 80% على الأقل، ويعرض نطاق عدم يقين وتحذيراً من محدودية المنهج.</p>
          <div className="section-heading"><div><h2>مراحل سلسلة القيمة</h2><p>ربط كل مرحلة بالمنتج والكمية والوحدة والتاريخ والسجل المصدر.</p></div></div>
          <p className="geography-note">{VALUE_CHAIN_STAGES.join(" ← ")}</p>
          <div className="section-heading"><div><h2>دورة التدريب والخطط</h2><p>مسارات مراجعة واعتماد ومتابعة موثقة.</p></div></div>
          <p className="geography-note">التدريب: تحديد الاحتياج ← التصميم ← الاعتماد ← التنفيذ ← التقييم ← الإغلاق.</p>
          <p className="geography-note">الخطة: مسودة ← رفع ← مراجعة ← اعتماد/إرجاع ← تنفيذ ← إكمال.</p>
        </section>
        <section className="transfer-panel">
          <div><h2>نقل البيانات بين الأجهزة</h2><p>{recordCount} سجلاً محفوظاً محلياً · {transferStatus}</p></div>
          <div className="transfer-actions">
            <button className="transfer-button" onClick={async () => { const result = await window.mahwitPlatform?.exportData(); if (result && !result.canceled) setTransferStatus(`تم تجهيز حزمة تضم ${result.count ?? 0} سجلاً.`); }}>تصدير حزمة</button>
            <button className="transfer-button secondary" onClick={async () => {
              try {
                const result = await window.mahwitPlatform?.importData();
                if (result && !result.canceled) {
                  setTransferStatus(`أضيف ${result.inserted} وتُرك ${result.skipped} مطابقاً دون استبدال.`);
                  const rows = await window.mahwitPlatform?.listRecords();
                  setRecordCount(rows?.length ?? 0);
                }
              } catch (error) {
                const message = error instanceof Error ? error.message : "";
                setTransferStatus(message.includes("RECORD_CONFLICT")
                  ? "أُلغي الاستيراد: توجد سجلات بالمعرف نفسه ومحتوى مختلف. لم تتغير البيانات."
                  : "تعذر الاستيراد؛ لم تُستبدل السجلات الموجودة.");
              }
            }}>استيراد حزمة</button>
          </div>
        </section>
        <section className="groups-panel">
          <div className="section-heading"><div><h2>سجل المجموعات</h2><p>إنشاء مجموعة وربطها تلقائياً بجمعية المديرية المختارة.</p></div><span className="count">{groups.length} مجموعة</span></div>
          <form className="group-form" onSubmit={async (event) => { event.preventDefault(); setGroupStatus(""); const result = await window.mahwitPlatform?.saveGroup({ id: editingGroupId ?? crypto.randomUUID(), name: groupName, districtId: groupDistrictId, groupType, formationDate, ...(editingGroupCreatedAt ? { createdAt: editingGroupCreatedAt } : {}) }); if (result?.saved) { setGroupName(""); setGroupType(""); setFormationDate(""); setEditingGroupId(null); setEditingGroupCreatedAt(null); setGroupStatus("حُفظت المجموعة محلياً."); const rows = await window.mahwitPlatform?.listGroups(); setGroups(rows ?? []); const records = await window.mahwitPlatform?.listRecords(); setRecordCount(records?.length ?? 0); } else { setGroupStatus("لم يتم حفظ السجل؛ تحقق من الاسم والمديرية."); } }}>
            <label>المديرية والجمعية<select required value={groupDistrictId} onChange={(event) => setGroupDistrictId(event.target.value)}>{associations.map((item) => <option key={item.id} value={item.districtId}>{item.districtName} — {item.officialName}</option>)}</select></label>
            <label>اسم المجموعة<input required value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="اسم المجموعة" /></label>
            <label>نوع المجموعة (اختياري)<input value={groupType} onChange={(event) => setGroupType(event.target.value)} placeholder="يُدخل وفق التسمية المعتمدة محلياً" /></label>
            <label>تاريخ التأسيس (اختياري)<input type="date" value={formationDate} onChange={(event) => setFormationDate(event.target.value)} /></label>
            <button className="transfer-button" type="submit" disabled={!associations.length}>{editingGroupId ? "حفظ التعديلات" : "حفظ المجموعة محلياً"}</button>
            {editingGroupId && <button className="transfer-button secondary" type="button" onClick={() => { setEditingGroupId(null); setEditingGroupCreatedAt(null); setGroupName(""); setGroupType(""); setFormationDate(""); }}>إلغاء التعديل</button>}
            {groupStatus && <p className="group-status">{groupStatus}</p>}
          </form>
          <div className="group-list">{groups.map((group) => <button className="group-row" key={group.id} type="button" onClick={() => { setEditingGroupId(group.id); setEditingGroupCreatedAt(group.createdAt); setGroupName(group.name); setGroupType(group.groupType); setFormationDate(group.formationDate); setGroupDistrictId(group.districtId); setGroupStatus("يجري تعديل المجموعة المحددة."); }}><strong>{group.name}</strong><span>{associations.find((item) => item.districtId === group.districtId)?.districtName ?? "مديرية غير محددة"}{group.groupType ? ` · ${group.groupType}` : ""} · تعديل</span></button>)}</div>
        </section>

        <section className="groups-panel farmers-panel">
          <div className="section-heading"><div><h2>سجل المزارعين</h2><p>ملف أساسي للمزارع مرتبط بجمعيته، مع انتساب اختياري إلى مجموعة.</p></div><span className="count">{farmers.length} مزارع</span></div>
          <form className="group-form" onSubmit={async (event) => { event.preventDefault(); setFarmerStatus(""); const result = await window.mahwitPlatform?.saveFarmer({ id: editingFarmerId ?? crypto.randomUUID(), associationId: farmerAssociationId, fullName: farmerName, phone: farmerPhone, groupId: farmerGroupId, ...(editingFarmerCreatedAt ? { createdAt: editingFarmerCreatedAt } : {}) }); if (result?.saved) { setFarmerName(""); setFarmerPhone(""); setFarmerGroupId(""); setEditingFarmerId(null); setEditingFarmerCreatedAt(null); setFarmerStatus("حُفظ ملف المزارع محلياً."); const [rows, records] = await Promise.all([window.mahwitPlatform?.listFarmers(), window.mahwitPlatform?.listRecords()]); setFarmers(rows ?? []); setRecordCount(records?.length ?? 0); } else { setFarmerStatus("تعذر الحفظ؛ تحقق من الجمعية والمجموعة."); } }}>
            <label>الجمعية<select required value={farmerAssociationId} onChange={(event) => { setFarmerAssociationId(event.target.value); setFarmerGroupId(""); }}>{associations.map((item) => <option key={item.id} value={item.id}>{item.officialName}</option>)}</select></label>
            <label>اسم المزارع<input required value={farmerName} onChange={(event) => setFarmerName(event.target.value)} placeholder="الاسم الرباعي أو الاسم المعتمد في السجل" /></label>
            <label>رقم التواصل (اختياري)<input value={farmerPhone} onChange={(event) => setFarmerPhone(event.target.value)} placeholder="رقم الهاتف" /></label>
            <label>المجموعة (اختياري)<select value={farmerGroupId} onChange={(event) => setFarmerGroupId(event.target.value)}><option value="">غير منتسب إلى مجموعة</option>{groups.filter((item) => item.associationId === farmerAssociationId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <button className="transfer-button" type="submit" disabled={!associations.length}>{editingFarmerId ? "حفظ التعديلات" : "حفظ ملف المزارع"}</button>
            {editingFarmerId && <button className="transfer-button secondary" type="button" onClick={() => { setEditingFarmerId(null); setEditingFarmerCreatedAt(null); setFarmerName(""); setFarmerPhone(""); setFarmerGroupId(""); }}>إلغاء التعديل</button>}
            {farmerStatus && <p className="group-status">{farmerStatus}</p>}
          </form>
          <div className="group-list">{farmers.map((farmer) => <button className="group-row" key={farmer.id} type="button" onClick={() => { setEditingFarmerId(farmer.id); setEditingFarmerCreatedAt(farmer.createdAt); setFarmerName(farmer.fullName); setFarmerPhone(farmer.phone); setFarmerAssociationId(farmer.associationId); setFarmerGroupId(farmer.groupId); setFarmerStatus("يجري تعديل ملف المزارع المحدد."); }}><strong>{farmer.fullName}</strong><span>{associations.find((item) => item.id === farmer.associationId)?.districtName ?? "جمعية غير محددة"}{farmer.groupId ? " · عضو مجموعة" : ""} · تعديل</span></button>)}</div>
        </section>

        <section className="groups-panel memberships-panel">
          <div className="section-heading"><div><h2>سجل العضوية التعاونية</h2><p>طلب/قيد عضوية مستقل عن ملف المزارع وعن عضوية المجموعة.</p></div><span className="count">{memberships.length} قيد عضوية</span></div>
          <form className="group-form" onSubmit={async (event) => { event.preventDefault(); setMembershipMessage(""); const farmer = farmers.find((item) => item.id === membershipFarmerId); if (!farmer) { setMembershipMessage("اختر مزارعاً مسجلاً أولاً."); return; } const result = await window.mahwitPlatform?.saveMembership({ id: editingMembershipId ?? crypto.randomUUID(), farmerId: farmer.id, associationId: farmer.associationId, membershipNumber, startDate: membershipStartDate, endDate: membershipEndDate, membershipStatus: membershipState, ...(editingMembershipCreatedAt ? { createdAt: editingMembershipCreatedAt } : {}) }); if (result?.saved) { setMembershipNumber(""); setMembershipStartDate(""); setMembershipEndDate(""); setMembershipState("pending"); setEditingMembershipId(null); setEditingMembershipCreatedAt(null); setMembershipMessage("حُفظ قيد العضوية محلياً."); setMemberships(await window.mahwitPlatform?.listMemberships() ?? []); const rows = await window.mahwitPlatform?.listRecords(); setRecordCount(rows?.length ?? 0); } else setMembershipMessage("تعذر الحفظ؛ راجع المزارع والتواريخ والحالة."); }}>
            <label>المزارع<select required value={membershipFarmerId} onChange={(event) => setMembershipFarmerId(event.target.value)}><option value="">اختر المزارع</option>{farmers.map((farmer) => <option key={farmer.id} value={farmer.id}>{farmer.fullName} — {associations.find((item) => item.id === farmer.associationId)?.districtName ?? ""}</option>)}</select></label>
            <label>رقم العضوية (اختياري)<input value={membershipNumber} onChange={(event) => setMembershipNumber(event.target.value)} /></label>
            <label>تاريخ بدء العضوية<input type="date" value={membershipStartDate} onChange={(event) => setMembershipStartDate(event.target.value)} /></label>
            <label>تاريخ انتهاء العضوية<input type="date" value={membershipEndDate} onChange={(event) => setMembershipEndDate(event.target.value)} /></label>
            <label>حالة العضوية<select value={membershipState} onChange={(event) => setMembershipState(event.target.value)}><option value="pending">قيد الاعتماد</option><option value="active">سارية</option><option value="suspended">معلقة</option><option value="ended">منتهية</option></select></label>
            <button className="transfer-button" type="submit" disabled={!farmers.length}>{editingMembershipId ? "حفظ التعديلات" : "تسجيل العضوية"}</button>
            {editingMembershipId && <button className="transfer-button secondary" type="button" onClick={() => { setEditingMembershipId(null); setEditingMembershipCreatedAt(null); setMembershipNumber(""); setMembershipStartDate(""); setMembershipEndDate(""); setMembershipState("pending"); }}>إلغاء التعديل</button>}
            {membershipMessage && <p className="group-status">{membershipMessage}</p>}
          </form>
          <div className="group-list">{memberships.map((item) => <button className="group-row" key={item.id} type="button" onClick={() => { setEditingMembershipId(item.id); setEditingMembershipCreatedAt(item.createdAt); setMembershipFarmerId(item.farmerId); setMembershipNumber(item.membershipNumber); setMembershipStartDate(item.startDate); setMembershipEndDate(item.endDate); setMembershipState(item.status); setMembershipMessage("يجري تعديل قيد العضوية المحدد."); }}><strong>{item.farmerName}</strong><span>{item.membershipNumber ? "رقم " + item.membershipNumber + " · " : ""}{({pending:"قيد الاعتماد",active:"سارية",suspended:"معلقة",ended:"منتهية"} as Record<string,string>)[item.status] ?? item.status} · تعديل</span></button>)}</div>
        </section>
        <p className="disclaimer">قاعدة البيانات التشغيلية محلية على هذا الجهاز. لا تُرسل بيانات التشغيل إلى خادم الهوية.</p>
      </section>
    </main>
  );
}
