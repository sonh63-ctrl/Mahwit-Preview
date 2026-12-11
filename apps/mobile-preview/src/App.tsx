import { useState } from "react";
import { OPERATIONAL_REGISTERS, TECHNICAL_UNITS, INDICATOR_DEFINITIONS, VALUE_CHAIN_STAGES } from "@mahwit/domain";
import adminReference from "../../../data/reference/al-mahwit-admin.json";

type Tab = "home" | "geography" | "analytics" | "structure" | "transfer";

const centers = [
  "مركز البيانات", "مركز التحليل", "مركز التخطيط", "مركز المشروعات",
  "مركز المتابعة والتقييم", "مركز التقارير", "مركز المعرفة", "الاجتماعات والقرارات",
];

const tabLabels: Record<Tab, string> = {
  home: "الرئيسية", geography: "الجغرافيا", analytics: "التحليل", structure: "الهيكل", transfer: "النقل",
};

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const districts = adminReference.districts;

  return (
    <div className="mobile-shell" dir="rtl">
      <div className="preview-note">نسخة معاينة عامة للعرض فقط — لا تُدخل بيانات حقيقية</div>
      <header className="app-header">
        <div className="header-row">
          <div className="brand-symbol">م</div>
          <div className="brand-text"><strong>منصة المحويت</strong><span>المعرفة والتحليل والتنمية الزراعية</span></div>
          <span className="device-status"><i /> محلي</span>
        </div>
        <div className="header-caption">الاتحاد التعاوني الزراعي · محافظة المحويت</div>
      </header>

      <main className="screen">
        {tab === "home" && <>
          <section className="hero">
            <div className="hero-kicker">منظومة العمل التعاوني</div>
            <h1>المعرفة التي<br />تقود التنمية</h1>
            <p>بيئة موحدة لإدارة البيانات والتخطيط والتحليل والمتابعة على مستوى المحافظة.</p>
            <div className="hero-mark">المحويت</div>
          </section>
          <section className="quick-stats">
            <div><strong>{districts.length}</strong><span>مديريات</span></div>
            <div><strong>{OPERATIONAL_REGISTERS.length}</strong><span>سجلات تشغيلية</span></div>
            <div><strong>{TECHNICAL_UNITS.length}</strong><span>وحدات فنية</span></div>
          </section>
          <div className="section-title"><div><h2>المراكز التشغيلية</h2><p>البنية الرئيسية للمنصة</p></div><span>08 مراكز</span></div>
          <div className="center-list">
            {centers.map((center, index) => <div className="center-card" key={center}>
              <span className="center-index">{String(index + 1).padStart(2, "0")}</span>
              <strong>{center}</strong><span className="chevron">‹</span>
            </div>)}
          </div>
        </>}

        {tab === "geography" && <>
          <div className="page-heading"><span>مرجع المحافظة</span><h1>التقسيم الإداري</h1><p>المديريات المعتمدة في خط الأساس الداخلي للمنصة.</p></div>
          <div className="geo-summary"><strong>9 مديريات · 115 عزلة · 1,420 قرية</strong><span>خط أساس تشغيلي مرجعي يحتاج اعتماداً ميدانياً</span></div>
          <div className="district-list">{districts.map((district, index) => <div className="district-row" key={district.code}>
            <span>{String(index + 1).padStart(2, "0")}</span><strong>{district.name_ar}</strong><small>{district.name_en}</small>
          </div>)}</div>
          <p className="fine-print">الأعداد مرجعية تشغيلية وليست إحصاءً حكومياً نهائياً. يوجد تعارض في حفاش: المصدر المفتوح يضع حماطة في المرتبة 8، بينما الترقيم المحلي المؤكد من المستخدم هو 12؛ لم نعد ترقيم بقية العزل بالتخمين.</p>
        </>}

        {tab === "analytics" && <>
          <div className="page-heading"><span>محرك القياس والتحليل</span><h1>المؤشرات والتقارير</h1><p>قاموس موحد يربط التعريف والمعادلة والوحدة ومصدر البيانات.</p></div>
          <div className="unit-list">{INDICATOR_DEFINITIONS.map((indicator) => <div className="unit-card" key={indicator.code}>
            <span>{indicator.unit}</span><strong>{indicator.nameAr}</strong>
            <small>{indicator.code} · {indicator.formula} · {indicator.sourceRegisters.join("، ")}</small>
            <small>{indicator.definitionStatus === "approved_definition" ? "تعريف معتمد" : "تعريف مقترح للمراجعة"}</small>
          </div>)}</div>
          <div className="info-card"><strong>فصل وحدات التسويق</strong><p>تعرض كميات المنتجات وقيم المبيعات والعملات في سلاسل مستقلة. لا تجمع وحدات مختلفة أو عملات مختلفة.</p></div>
          <div className="info-card"><strong>ضوابط التنبؤ</strong><p>الحد الافتراضي 6 فترات صالحة واكتمال 80% على الأقل. إذا لم تكفِ البيانات يتوقف التنبؤ، وعند إتاحته يظهر نطاق عدم يقين وتحذير منهجي.</p></div>
          <div className="info-card"><strong>تنبيهات التقارير والتحليلات</strong><p>تُوسم البيانات التجريبية وبيانات الاختبار والبيانات الاصطناعية، ويُمنع عرضها كإنجاز فعلي أو استخدامها في قرار.</p></div>
          <div className="page-heading"><span>تتبع المنتج</span><h1>سلسلة القيمة</h1><p>{VALUE_CHAIN_STAGES.join(" ← ")}</p></div>
          <div className="info-card"><strong>اكتمال التتبع</strong><p>يرتبط كل حدث بمعرف السلسلة والمنتج والمرحلة والكمية ووحدتها والتاريخ والسجل المصدر. تظهر المراحل المفقودة ولا تُفسر تلقائياً بأنها لم تُنفذ.</p></div>
        </>}
        {tab === "structure" && <>
          <div className="page-heading"><span>الهيكل المؤسسي</span><h1>الوحدات الفنية</h1><p>التقسيم الفني المعتمد للعمل التعاوني في المديريات.</p></div>
          <div className="unit-list">{TECHNICAL_UNITS.map((unit, index) => <div className="unit-card" key={unit.nameAr}>
            <span>{String(index + 1).padStart(2, "0")}</span><strong>{String(unit)}</strong>
          </div>)}</div>
          <div className="info-card"><strong>التدريب وظيفة عابرة للوحدات</strong><p>يدمج التدريب ضمن خطط الوحدات الفنية ولا يُعامل كوحدة سادسة مستقلة. مساره: تحديد الاحتياج ← التصميم ← الاعتماد ← التنفيذ ← التقييم ← الإغلاق.</p></div>
          <div className="info-card"><strong>مراجعة الخطط الفنية</strong><p>مسار الخطة: مسودة ← رفع ← مراجعة ← اعتماد أو إرجاع بملاحظات ← تنفيذ ← إكمال. يتطلب الاعتماد مرجعاً موثقاً، ويتطلب الإرجاع ملاحظات.</p></div>
          <div className="section-title"><div><h2>المراكز التشغيلية</h2><p>ثمانية مراكز مترابطة</p></div></div>
          {centers.map((center, index) => <div className="simple-row" key={center}><span>{index + 1}</span>{center}</div>)}
        </>}

        {tab === "transfer" && <>
          <div className="page-heading"><span>إدارة البيانات</span><h1>نقل البيانات</h1><p>آلية نقل يدوية بين الأجهزة دون مزامنة تشغيلية مركزية.</p></div>
          <div className="transfer-card"><div className="transfer-icon">↑</div><h2>تصدير حزمة البيانات</h2><p>في التطبيق التشغيلي، تُجهز نسخة محلية من سجلات الجهاز لنقلها أو حفظها.</p><span className="disabled-action">متاح في التطبيق المحلي فقط</span></div>
          <div className="transfer-card"><div className="transfer-icon">↓</div><h2>استيراد حزمة البيانات</h2><p>يُستورد الملف يدوياً، مع تجنب تكرار السجلات وعدم استبدال البيانات القائمة تلقائياً.</p><span className="disabled-action">متاح في التطبيق المحلي فقط</span></div>
          <div className="info-card"><strong>خصوصية البيانات</strong><p>تبقى السجلات التشغيلية والخطط والمشروعات والقرارات والمرفقات والمؤشرات والتقارير في قاعدة SQLite المحلية على الجهاز.</p></div>
        </>}
      </main>

      <nav className="bottom-nav" aria-label="التنقل الرئيسي">
        {(Object.keys(tabLabels) as Tab[]).map((key) => <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
          <span className="nav-glyph">{key === "home" ? "⌂" : key === "geography" ? "⌖" : key === "analytics" ? "▤" : key === "structure" ? "▦" : "⇄"}</span>
          <span>{tabLabels[key]}</span>
        </button>)}
      </nav>
      <footer className="screen-footer">معاينة واجهة الجوال · لا توجد قاعدة تشغيل في هذه الصفحة</footer>
    </div>
  );
}