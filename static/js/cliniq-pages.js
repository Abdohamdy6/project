/* CliniQ Ranking — Apple-Design Client-Side Engine (EN/AR, Year Cards, Cohort Stats, Gap Badges, PDF) */
(function () {
  "use strict";

  const YEAR_MAXES = {
    "FIRST YEAR": 675,
    "SECOND YEAR": 650,
    "THIRD YEAR": 300,
    "FOURTH YEAR": 1655,
    "COMMUNICATION": 100,
    "PROFESSIONALISM": 100,
    "RESEARCH": 150,
    "OB/GYN (امراض النسا والتوليد)": 300,
    "PEDIATRICS (الاطفال)": 300,
    "ORTHOPEDICS (جراحة العظام)": 75,
    "ANESTHESIA & ICU (التخدير والطب الحرج)": 50,
    "OPHTHALMOLOGY (طب وجراحة العين)": 110,
    "ENT (انف واذن)": 110,
    "EMERGENCY & TOX (طوارئ وسموم)": 150,
    "FAMILY MEDICINE (طب الاسرة)": 150,
    "FIFTH YEAR": 1245,
  };

  const I18N = {
    en: {
      navSearch: "Student Search",
      navDistance: "How Far I Am",
      navNeed: "How Much I Need",
      navResidency: "Residency Matching",
      navPredict: "Residency Prediction",
      botSearch: "Search",
      botDist: "Gap",
      botNeed: "Target",
      botRes: "Residency",
      botPred: "Predict",
      heroSearchTitle: "Student Grade Search",
      heroSearchSub: "Inspect five-year academic grades, itemized 5th-year final results, cumulative class rank, and progress charts by Student ID.",
      heroDistTitle: "How Far I Am",
      heroDistSub: "Measure the exact point gap between your current cumulative rank and your target rank across the cohort.",
      heroNeedTitle: "How Much I Need",
      heroNeedSub: "Check how your final 5th-year score (out of 1245) and cumulative total (out of 4875) compare to any target percentage.",
      panelSearchTitle: "Look Up Academic Record",
      panelSearchSub: "Enter any cohort Student ID to load cumulative grades, itemized subjects, and interactive charts.",
      panelDistTitle: "Rank Distance Analysis",
      panelDistSub: "Compare your cumulative score against any target rank in the cohort.",
      panelNeedTitle: "Target Cumulative Calculator",
      panelNeedSub: "Enter your Student ID and desired cumulative percentage out of 4875 marks.",
      btnSearch: "Search Record",
      btnDist: "Calculate Distance",
      btnNeed: "Check Target",
      copyLink: "Copy Link",
      copied: "Copied!",
      printPdf: "Save PDF",
      academicBreakdown: "Academic Breakdown by Year",
      yr1: "First Year",
      yr2: "Second Year",
      yr3: "Third Year",
      yr4: "Fourth Year & Longitudinal Steps",
      yr5: "Fifth Year Final (8 Subjects)",
      rankLbl: "Rank",
      higherThan: "Higher Than",
      vsAvg: "Vs Average",
      gapTop: "Gap to #1",
      cohortDistTitle: "Cohort Score Distribution",
      cohortDistSub: "Privacy-safe breakdown across cumulative percentage brackets (no student names).",
      median: "Median",
      average: "Average",
      topScore: "Top Score",
      gapSafe: "above min",
      gapIn: "in range",
      gapShort: "below max",
      aboveMinSuffix: "pts",
      honorsExc: "Excellent with Honors",
      honorsVg: "Very Good with Honors",
      honorsMissed: "Not Eligible (Year < 75%)",
      honorsIneligible: "Not Eligible",
      honorsRowLabel: "Honors",
      honorsNoteEligible: "All 5 academic years and the Longitudinal Steps total are ≥ 75% (Very Good or higher).",
      honorsNoteMissed: "Cumulative grade is ≥ 75%, but Honors requires ≥ 75% in every year and in Longitudinal Steps. Below 75% in:",
      honorsNoteBelow: "Below 75%",
    },
    ar: {
      navSearch: "بحث الطالب",
      navDistance: "كم أبتعد",
      navNeed: "كم أحتاج",
      navResidency: "توزيع النيابات",
      navPredict: "توقع النيابة",
      botSearch: "بحث",
      botDist: "الفرق",
      botNeed: "المطلوب",
      botRes: "النيابات",
      botPred: "توقعات",
      heroSearchTitle: "نتائج وترتيب الطالب",
      heroSearchSub: "استعرض درجات السنوات الخمس، نتائج سنة خامسة النهائية، الترتيب التراكمي، والرسومات البيانية التفاعلية برقم الجلوس.",
      heroDistTitle: "كم أبتعد عن الترتيب",
      heroDistSub: "احسب فرق الدرجات الدقيق بين ترتيبك التراكمي الحالي والترتيب المستهدف داخل الدفعة.",
      heroNeedTitle: "كم أحتاج للهدف",
      heroNeedSub: "قارن درجتك النهائية في سنة خامسة (من 1245) والمجموع التراكمي (من 4875) بأي نسبة مئوية مستهدفة.",
      panelSearchTitle: "البحث عن سجل الطالب",
      panelSearchSub: "أدخل رقم الجلوس لعرض تفاصيل الدرجات للسنوات الخمس والرسومات التفاعلية المتوافقة مع الثيم.",
      panelDistTitle: "تحليل المسافة عن الترتيب",
      panelDistSub: "قارن مجموعك التراكمي بأي ترتيب مستهدف في الدفعة.",
      panelNeedTitle: "حاسبة النسبة التراكمية المستهدفة",
      panelNeedSub: "أدخل رقم الجلوس والنسبة التراكمية المطلوبة من إجمالي 4875 درجة.",
      btnSearch: "عرض النتيجة",
      btnDist: "احسب الفرق",
      btnNeed: "تحقق من الهدف",
      copyLink: "نسخ الرابط",
      copied: "تم النسخ!",
      printPdf: "حفظ PDF",
      academicBreakdown: "تفاصيل الدرجات حسب السنة",
      yr1: "السنة الأولى",
      yr2: "السنة الثانية",
      yr3: "السنة الثالثة",
      yr4: "السنة الرابعة والمواد الطولية",
      yr5: "السنة الخامسة (8 مواد)",
      rankLbl: "الترتيب",
      higherThan: "أعلى من",
      vsAvg: "عن المتوسط",
      gapTop: "الفرق عن الأول",
      cohortDistTitle: "توزيع الدفعة حسب النسبة",
      cohortDistSub: "ملخص إحصائي لشرائح المجاميع بدون عرض أسماء حفاظاً على الخصوصية.",
      median: "الوسيط",
      average: "المتوسط",
      topScore: "أعلى مجموع",
      gapSafe: "فوق الحد الأدنى",
      gapIn: "داخل النطاق",
      gapShort: "خارج النطاق",
      aboveMinSuffix: "مركز",
      honorsExc: "ممتاز مع مرتبة الشرف",
      honorsVg: "جيد جداً مع مرتبة الشرف",
      honorsMissed: "غير مستحق (بند أقل من 75%)",
      honorsIneligible: "غير مستحق",
      honorsRowLabel: "مرتبة الشرف",
      honorsNoteEligible: "جميع السنوات الخمس وإجمالي المواد الطولية ≥ 75% (جيد جداً فأعلى).",
      honorsNoteMissed: "التقدير التراكمي ≥ 75%، ولكن مرتبة الشرف تشترط ≥ 75% في كل سنة وفي إجمالي المواد الطولية. أقل من 75% في:",
      honorsNoteBelow: "أقل من 75%",
    },
  };

  let studentsCache = null;
  let residencyCache = null;

  function getLang() {
    try {
      return localStorage.getItem("cliniq.lang") === "ar" ? "ar" : "en";
    } catch {
      return "en";
    }
  }

  function t(key) {
    const lang = getLang();
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  function applyLangUI() {
    const lang = getLang();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll(".lang-toggle-opt").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.lang === lang);
    });
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.dataset.i18n;
      if (I18N[lang][k]) el.textContent = I18N[lang][k];
    });
    if (window.redrawCliniqCharts) window.redrawCliniqCharts();
  }

  window.toggleCliniqLang = function () {
    const next = getLang() === "ar" ? "en" : "ar";
    try { localStorage.setItem("cliniq.lang", next); } catch {}
    applyLangUI();
    window.dispatchEvent(new CustomEvent("cliniq:langchange", { detail: { lang: next } }));
  };

  function saveLastId(sid) {
    try { if (sid) localStorage.setItem("cliniq.lastId", sid); } catch {}
  }

  function getLastId() {
    try { return localStorage.getItem("cliniq.lastId") || ""; } catch { return ""; }
  }

  async function loadStudents() {
    if (!studentsCache) {
      const res = await fetch("/data/students.json");
      if (!res.ok) throw new Error("Failed to load students data");
      studentsCache = await res.json();
    }
    return studentsCache;
  }

  async function loadResidency() {
    if (!residencyCache) {
      const res = await fetch("/data/residency.json");
      if (!res.ok) throw new Error("Failed to load residency data");
      residencyCache = await res.json();
    }
    return residencyCache;
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtNum(v) {
    if (v === null || v === undefined || v === "") return "-";
    if (typeof v === "number") return Number.isInteger(v) ? String(v) : (Math.round(v * 100) / 100).toString();
    return String(v);
  }

  window.toggleYearCard = function (btn) {
    const card = btn.closest(".year-card");
    if (card) card.classList.toggle("is-open");
  };

  window.copyStudentLink = function (sid, mode, btn) {
    const url = `${window.location.origin}/?mode=${encodeURIComponent(mode)}&id=${encodeURIComponent(sid)}`;
    navigator.clipboard?.writeText(url).then(() => {
      const old = btn.innerHTML;
      btn.textContent = t("copied");
      setTimeout(() => { btn.innerHTML = old; }, 1600);
    }).catch(() => {});
  };

  /* ── Privacy-Safe Cohort Distribution Card (#5) ───────────────── */
  function renderCohortCard(data) {
    const host = document.getElementById("cohortDistributionCard");
    if (!host) return;
    const totals = data.valid_totals;
    const maxScale = data.constants.CURRENT_TOTAL_MAX;
    if (!totals.length) return;

    const sorted = [...totals].sort((a, b) => a - b);
    const avg = totals.reduce((a, b) => a + b, 0) / totals.length;
    const median = sorted[Math.floor(sorted.length / 2)];
    const top = sorted[sorted.length - 1];

    const brackets = [
      { label: "90% – 100%", min: 0.9, max: 1.1, cls: "is-top" },
      { label: "85% – 90%", min: 0.85, max: 0.9, cls: "is-high" },
      { label: "80% – 85%", min: 0.8, max: 0.85, cls: "" },
      { label: "75% – 80%", min: 0.75, max: 0.8, cls: "is-mid" },
      { label: "< 75%", min: 0, max: 0.75, cls: "is-low" },
    ];
    const counts = brackets.map((b) => totals.filter((v) => v / maxScale >= b.min && v / maxScale < b.max).length);
    const maxCnt = Math.max(...counts, 1);

    host.innerHTML = `
      <div class="panel-header">
        <div>
          <h2 class="panel-title">${esc(t("cohortDistTitle"))}</h2>
          <p class="panel-subtitle">${esc(t("cohortDistSub"))}</p>
        </div>
        <span class="mono-badge tabular">${totals.length} RANKED</span>
      </div>
      <div class="dist-grid">
        <div class="dist-bars">
          ${brackets.map((b, i) => `
            <div class="dist-row">
              <span class="tabular" dir="ltr" style="font-weight:700;">${b.label}</span>
              <div class="dist-track"><div class="dist-fill ${b.cls}" style="width:${(counts[i] / maxCnt * 100).toFixed(1)}%"></div></div>
              <span class="tabular" dir="ltr" style="text-align:end;opacity:.8;">${counts[i]} (${((counts[i] / totals.length) * 100).toFixed(1)}%)</span>
            </div>`).join("")}
        </div>
        <div class="cohort-stat-grid">
          <div class="cohort-stat-tile"><span class="cohort-stat-label">${esc(t("average"))}</span><span class="cohort-stat-val tabular">${avg.toFixed(1)}</span><span class="cohort-stat-sub tabular" dir="ltr">${((avg / maxScale) * 100).toFixed(1)}%</span></div>
          <div class="cohort-stat-tile"><span class="cohort-stat-label">${esc(t("median"))}</span><span class="cohort-stat-val tabular">${median.toFixed(1)}</span><span class="cohort-stat-sub tabular" dir="ltr">${((median / maxScale) * 100).toFixed(1)}%</span></div>
          <div class="cohort-stat-tile"><span class="cohort-stat-label">${esc(t("topScore"))}</span><span class="cohort-stat-val tabular">${top.toFixed(1)}</span><span class="cohort-stat-sub tabular" dir="ltr">${((top / maxScale) * 100).toFixed(1)}%</span></div>
          <div class="cohort-stat-tile"><span class="cohort-stat-label">Scale</span><span class="cohort-stat-val tabular">${maxScale}</span><span class="cohort-stat-sub tabular" dir="ltr">/ ${data.constants.GRAND_TOTAL_MAX}</span></div>
        </div>
      </div>`;
  }

  /* ── INDEX PAGE (Search / Distance / Need) ─────────────────────── */
  window.initCliniqIndex = async function () {
    applyLangUI();
    const params = new URLSearchParams(window.location.search);
    let mode = params.get("mode") || "search";
    if (!["search", "distance", "need"].includes(mode)) mode = "search";

    const modeIdx = mode === "distance" ? "1" : mode === "need" ? "2" : "0";
    const seg = document.getElementById("heroSegmented");
    if (seg) {
      seg.dataset.index = modeIdx;
      seg.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.mode === mode));
    }

    document.querySelectorAll(".nav-link[data-mode], .mobile-bottom-item[data-mode]").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.mode === mode);
    });

    function syncModeCopy() {
      const m = mode === "need" ? {
        ht: t("heroNeedTitle"), hs: t("heroNeedSub"),
        pt: t("panelNeedTitle"), ps: t("panelNeedSub"),
        badge: "5TH YEAR: 1245 PTS", btn: t("btnNeed"),
      } : mode === "distance" ? {
        ht: t("heroDistTitle"), hs: t("heroDistSub"),
        pt: t("panelDistTitle"), ps: t("panelDistSub"),
        badge: "SCALE 4875 PTS", btn: t("btnDist"),
      } : {
        ht: t("heroSearchTitle"), hs: t("heroSearchSub"),
        pt: t("panelSearchTitle"), ps: t("panelSearchSub"),
        badge: "ID LOOKUP", btn: t("btnSearch"),
      };
      document.title = `${m.ht} | CliniQ Ranking`;
      document.getElementById("heroTitle").textContent = m.ht;
      document.getElementById("heroSubtitle").textContent = m.hs;
      document.getElementById("panelTitle").textContent = m.pt;
      document.getElementById("panelSubtitle").textContent = m.ps;
      document.getElementById("panelBadge").textContent = m.badge;
      const btnText = document.getElementById("submitBtnText");
      if (btnText) btnText.textContent = m.btn;
    }
    syncModeCopy();

    const targetPctGroup = document.getElementById("targetPctGroup");
    const targetRankGroup = document.getElementById("targetRankGroup");
    const targetPctInput = document.getElementById("targetPct");
    const targetRankInput = document.getElementById("targetRank");
    targetPctGroup.style.display = mode === "need" ? "" : "none";
    targetRankGroup.style.display = mode === "distance" ? "" : "none";
    targetPctInput.required = mode === "need";
    targetRankInput.required = mode === "distance";

    const data = await loadStudents();
    const { constants, cohort_stats, valid_totals, students } = data;
    const sortedScores = [...valid_totals].sort((a, b) => b - a);
    const classAvg = valid_totals.reduce((a, b) => a + b, 0) / valid_totals.length;

    document.getElementById("statTotalStudents").textContent = cohort_stats.total_students;
    document.getElementById("statRankedStudents").textContent = cohort_stats.ranked_students;
    document.getElementById("statTopTotal").textContent = cohort_stats.top_total;
    const honorsEl = document.getElementById("statHonorsEligible");
    if (honorsEl) honorsEl.textContent = cohort_stats.honors_eligible ?? "-";

    renderCohortCard(data);

    const form = document.getElementById("lookupForm");
    const sidInput = document.getElementById("studentIdInput");
    const lastSaved = getLastId();
    if (!params.get("id") && lastSaved) sidInput.value = lastSaved;

    function renderError(msg) {
      const errBox = document.getElementById("errorBox");
      errBox.textContent = msg;
      errBox.style.display = "block";
    }

    function buildYearCard(opts) {
      const { title, cls, score, max, rank, open, subjects } = opts;
      const pct = typeof score === "number" && max > 0 ? Math.min(100, (score / max) * 100) : 0;
      const scoreTxt = typeof score === "number" ? `${fmtNum(score)} <small>/ ${max}</small>` : "-";
      const rankPill = typeof rank === "number" ? `<span class="year-pill-rank tabular">${esc(t("rankLbl"))} #${rank}</span>` : "";
      const bodyHtml = subjects && subjects.length
        ? `<div class="subject-mini-grid">${subjects.map((sub) => {
            const sp = typeof sub.val === "number" && sub.max > 0 ? Math.min(100, (sub.val / sub.max) * 100) : 0;
            return `<div class="subject-mini-card">
              <div class="subject-mini-top"><span dir="auto">${esc(sub.name)}</span><span class="tabular" style="opacity:.7;">${sub.val !== null && sub.max ? sp.toFixed(0) + "%" : ""}</span></div>
              <div class="subject-mini-score tabular">${typeof sub.val === "number" ? fmtNum(sub.val) : esc(sub.val ?? "-")} <small>/ ${sub.max}</small></div>
              <div class="subject-mini-bar"><span style="width:${sp.toFixed(1)}%"></span></div>
            </div>`;
          }).join("")}</div>`
        : "";
      return `
      <div class="year-card ${open ? "is-open" : ""}">
        <button type="button" class="year-card-head" onclick="toggleYearCard(this)">
          <div>
            <div class="year-card-meta">
              <span class="year-card-title">${esc(title)}</span>
              ${rankPill}
              <span class="year-card-score tabular">${scoreTxt} ${typeof score === "number" ? `<small>(${pct.toFixed(1)}%)</small>` : ""}</span>
            </div>
            <div class="year-progress-track"><div class="year-progress-fill ${cls}" style="width:${pct.toFixed(1)}%"></div></div>
          </div>
          ${bodyHtml ? `<svg class="year-chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>` : ""}
        </button>
        ${bodyHtml ? `<div class="year-card-body">${bodyHtml}</div>` : ""}
      </div>`;
    }

    function render(sid) {
      saveLastId(sid);
      const resultsArea = document.getElementById("resultsArea");
      const errBox = document.getElementById("errorBox");
      errBox.style.display = "none";
      resultsArea.innerHTML = "";
      const rec = students[sid];

      /* ── NEED MODE ── */
      if (mode === "need") {
        const tp = parseFloat(targetPctInput.value);
        if (!rec || isNaN(tp) || tp < 0 || tp > 100) {
          renderError("Student not found, incomplete grades, or invalid target percentage.");
          return;
        }
        const raw = rec.raw;
        const total = typeof raw.TOTAL === "number" ? raw.TOTAL : null;
        const fifthScore = typeof raw["FIFTH YEAR"] === "number" ? raw["FIFTH YEAR"] : null;
        if (total === null || fifthScore === null) {
          renderError("Student not found, incomplete grades, or invalid target percentage.");
          return;
        }
        const curMax = constants.CURRENT_TOTAL_MAX, workMax = constants.FIFTH_YEAR_WORK_MAX,
              fifthMax = constants.FIFTH_YEAR_TOTAL_MAX, remMax = constants.REMAINING_5TH_YEAR_MAX,
              grandMax = constants.GRAND_TOTAL_MAX, first4Max = grandMax - fifthMax;
        const currentPct = (total / curMax) * 100;
        const first4Score = total - fifthScore;
        const reqTotal = (tp / 100) * grandMax;
        const req5th = reqTotal - first4Score;
        const req5thPct = (req5th / fifthMax) * 100;

        if (remMax <= 0) {
          const diff = total - reqTotal;
          const achieved = diff >= 0;
          const deltaCls = achieved ? "delta-positive" : "delta-negative";
          const deltaText = achieved
            ? `Target Achieved (+${diff.toFixed(2)} pts)`
            : `Short by ${Math.abs(diff).toFixed(2)} pts`;
          const callout = achieved
            ? `<div class="status-callout is-success">Target <strong class="tabular">${tp.toFixed(2)}%</strong> is achieved! Your final total (<strong class="tabular">${total.toFixed(2)} / ${grandMax}</strong>) meets or exceeds <strong class="tabular">${reqTotal.toFixed(2)}</strong> by <strong class="tabular">${diff.toFixed(2)}</strong> marks.</div>`
            : `<div class="status-callout is-danger">Your final total (<strong class="tabular">${total.toFixed(2)} / ${grandMax}</strong>) is <strong class="tabular">${Math.abs(diff).toFixed(2)}</strong> marks short of <strong class="tabular">${tp.toFixed(2)}%</strong> (<strong class="tabular">${reqTotal.toFixed(2)}</strong>). That target required <strong class="tabular">${req5th.toFixed(2)} / ${fifthMax}</strong> (${req5thPct.toFixed(2)}%) in 5th year vs your earned <strong class="tabular">${fifthScore.toFixed(2)} / ${fifthMax}</strong>.</div>`;

          resultsArea.innerHTML = `
          <section class="panel apple-enter">
            <div class="student-heading-row">
              <h2 class="student-name" dir="auto">${esc(raw.NAME)}</h2>
              <div class="report-actions">
                <span class="mono-badge tabular">${total.toFixed(2)} / ${grandMax}</span>
                <button type="button" class="btn-ghost" onclick="window.print()">${esc(t("printPdf"))}</button>
              </div>
            </div>
            <div class="compare-grid">
              <div class="compare-box"><span class="compare-label">Final Cumulative %</span><span class="compare-value tabular">${currentPct.toFixed(2)}%</span></div>
              <div class="compare-delta ${deltaCls} tabular">${deltaText}</div>
              <div class="compare-box"><span class="compare-label">Target Cumulative %</span><span class="compare-value tabular">${tp.toFixed(2)}%</span></div>
            </div>
            <div class="stat-strip">
              <div class="stat-item"><span class="stat-label">Final 5th Year Earned</span><span class="stat-value tabular">${fifthScore.toFixed(2)} / ${fifthMax}</span></div>
              <div class="stat-item"><span class="stat-label">5th Year Needed for Target</span><span class="stat-value is-accent tabular">${req5th.toFixed(2)} / ${fifthMax}</span></div>
              <div class="stat-item"><span class="stat-label">Gap to Target</span><span class="stat-value tabular" style="color:${achieved ? "#10b981" : "#ef4444"};">${achieved ? "+" : ""}${diff.toFixed(2)}</span></div>
              <div class="stat-item"><span class="stat-label">Years 1 to 4 + Steps</span><span class="stat-value tabular">${first4Score.toFixed(2)} / ${first4Max}</span></div>
            </div>
            ${callout}
            <figure class="chart-figure"><figcaption class="chart-caption">5th Year &amp; Overall Degree Breakdown</figcaption><canvas id="canvasNeed"></canvas></figure>
          </section>`;

          window.drawRemaining5thYearPlot(document.getElementById("canvasNeed"), {
            fifthWork: fifthScore, currentTotal: total, requiredRemaining: null, targetPercentage: tp,
            workMax: fifthMax, fifthTotalMax: fifthMax, remMax: 0, currentTotalMax: grandMax, grandTotalMax: grandMax,
          });
          return;
        }

        const reqRem = reqTotal - total;
        const reqRemPct = (reqRem / remMax) * 100;
        const maxPossiblePct = ((total + remMax) / grandMax) * 100;
        const alreadyAchieved = reqRem <= 0;

        let deltaCls = "delta-positive", deltaText = `Need ${req5th.toFixed(2)} / ${fifthMax} (${req5thPct.toFixed(2)}%)`;
        if (alreadyAchieved) { deltaCls = "delta-neutral"; deltaText = "Target Achieved"; }
        else if (reqRemPct > 100) { deltaCls = "delta-negative"; deltaText = `Exceeds Max (${maxPossiblePct.toFixed(2)}%)`; }

        const callout = alreadyAchieved
          ? `<div class="status-callout is-success">Target <strong class="tabular">${tp.toFixed(2)}%</strong> is already secured! Current total (<strong class="tabular">${total.toFixed(2)}</strong>) already exceeds <strong class="tabular">${reqTotal.toFixed(2)}</strong>.</div>`
          : reqRemPct > 100
          ? `<div class="status-callout is-danger">Reaching <strong class="tabular">${tp.toFixed(2)}%</strong> requires <strong class="tabular">${reqRem.toFixed(2)} / ${remMax}</strong> remaining (<strong class="tabular">${reqRemPct.toFixed(2)}%</strong>), exceeding the maximum possible (<strong class="tabular">${maxPossiblePct.toFixed(2)}%</strong>).</div>`
          : req5thPct < 60
          ? `<div class="status-callout is-danger">This target falls below the 60% 5th-year passing threshold (<strong class="tabular">${req5th.toFixed(2)} / ${fifthMax}</strong>).</div>`
          : `<div class="status-callout is-success">To reach <strong class="tabular">${tp.toFixed(2)}%</strong> cumulative, you need <strong class="tabular">${req5th.toFixed(2)} / ${fifthMax}</strong> total in 5th year (<strong class="tabular">${reqRem.toFixed(2)} / ${remMax}</strong> in remaining exams).</div>`;

        resultsArea.innerHTML = `
        <section class="panel apple-enter">
          <div class="student-heading-row">
            <h2 class="student-name" dir="auto">${esc(raw.NAME)}</h2>
            <div class="report-actions">
              <span class="mono-badge tabular">${total.toFixed(2)} / ${curMax}</span>
              <button type="button" class="btn-ghost" onclick="window.print()">${esc(t("printPdf"))}</button>
            </div>
          </div>
          <div class="compare-grid">
            <div class="compare-box"><span class="compare-label">Current Cumulative %</span><span class="compare-value tabular">${currentPct.toFixed(2)}%</span></div>
            <div class="compare-delta ${deltaCls} tabular">${deltaText}</div>
            <div class="compare-box"><span class="compare-label">Target Cumulative %</span><span class="compare-value tabular">${tp.toFixed(2)}%</span></div>
          </div>
          <div class="stat-strip">
            <div class="stat-item"><span class="stat-label">Full 5th Year Needed</span><span class="stat-value is-accent tabular">${req5th.toFixed(2)} (${req5thPct.toFixed(2)}%)</span></div>
            <div class="stat-item"><span class="stat-label">5th Work Earned</span><span class="stat-value tabular">${fifthScore.toFixed(2)} / ${workMax}</span></div>
            <div class="stat-item"><span class="stat-label">Remaining Needed</span><span class="stat-value tabular">${reqRem.toFixed(2)} / ${remMax}</span></div>
            <div class="stat-item"><span class="stat-label">Years 1 to 4</span><span class="stat-value tabular">${first4Score.toFixed(2)} / ${first4Max}</span></div>
          </div>
          ${callout}
          <figure class="chart-figure"><figcaption class="chart-caption">5th Year &amp; Remaining Marks Breakdown</figcaption><canvas id="canvasNeed"></canvas></figure>
        </section>`;

        window.drawRemaining5thYearPlot(document.getElementById("canvasNeed"), {
          fifthWork: fifthScore, currentTotal: total, requiredRemaining: reqRem, targetPercentage: tp,
          workMax, fifthTotalMax: fifthMax, remMax, currentTotalMax: curMax, grandTotalMax: grandMax,
        });
        return;
      }

      /* ── DISTANCE MODE ── */
      if (mode === "distance") {
        const targetRank = parseInt(targetRankInput.value, 10);
        if (!rec || isNaN(targetRank) || targetRank < 1 || targetRank > sortedScores.length) {
          renderError("Student not found, incomplete grades, or invalid target rank.");
          return;
        }
        const raw = rec.raw;
        const currentScore = typeof raw.TOTAL === "number" ? raw.TOTAL : null;
        if (currentScore === null) {
          renderError("Student not found, incomplete grades, or invalid target rank.");
          return;
        }
        const currentRank = typeof raw["TOTAL RANK"] === "number"
          ? raw["TOTAL RANK"]
          : valid_totals.filter((v) => v > currentScore).length + 1;
        const targetScore = sortedScores[targetRank - 1];
        const pointsNeeded = Math.round((targetScore - currentScore) * 100) / 100;
        let deltaCls = "delta-neutral", deltaTxt = "At Target Rank", callout = `<div class="status-callout is-success">Matched at target rank <strong class="tabular">#${targetRank}</strong>.</div>`;
        if (pointsNeeded > 0) {
          deltaCls = "delta-negative"; deltaTxt = `${pointsNeeded} Marks Behind`;
          callout = `<div class="status-callout is-warning">Gap between rank <strong class="tabular">#${currentRank}</strong> and target <strong class="tabular">#${targetRank}</strong> is <strong class="tabular">${pointsNeeded}</strong> marks.</div>`;
        } else if (pointsNeeded < 0) {
          deltaCls = "delta-positive"; deltaTxt = `${Math.abs(pointsNeeded)} Marks Ahead`;
          callout = `<div class="status-callout is-success">Ahead of target rank <strong class="tabular">#${targetRank}</strong> by <strong class="tabular">${Math.abs(pointsNeeded)}</strong> marks.</div>`;
        }
        resultsArea.innerHTML = `
        <section class="panel apple-enter">
          <div class="student-heading-row">
            <h2 class="student-name" dir="auto">${esc(raw.NAME)}</h2>
            <span class="mono-badge tabular">SCALE ${constants.CURRENT_TOTAL_MAX}</span>
          </div>
          <div class="compare-grid">
            <div class="compare-box"><span class="compare-label">Current Rank</span><span class="compare-value tabular">#${currentRank}</span></div>
            <div class="compare-delta ${deltaCls} tabular">${deltaTxt}</div>
            <div class="compare-box"><span class="compare-label">Target Rank</span><span class="compare-value tabular">#${targetRank}</span></div>
          </div>
          ${callout}
        </section>`;
        return;
      }

      /* ── SEARCH MODE (Collapsible Year Cards + Interactive Theme Charts) ── */
      if (!rec) {
        renderError(`No student found matching ID "${sid}".`);
        return;
      }
      const raw = rec.raw;
      const ranks = rec.ranks;
      const total = typeof raw.TOTAL === "number" ? raw.TOTAL : null;
      const fifthScore = raw["FIFTH YEAR"];
      const fifthNum = typeof fifthScore === "number" ? fifthScore : null;
      const totalRank = typeof raw["TOTAL RANK"] === "number" ? raw["TOTAL RANK"] : null;
      const honors = raw["HONORS"];
      const honorsMissing = raw["HONORS_MISSING"];
      const isHonorsExc = honors === "ممتاز مع مرتبة الشرف";
      const isHonorsVg = honors === "جيد جداً مع مرتبة الشرف";
      const isHonorsElig = isHonorsExc || isHonorsVg;
      const isHonorsMissed = honors === "غير مستحق (بند أقل من 75%)";
      const honorsLabel = isHonorsExc ? t("honorsExc") : isHonorsVg ? t("honorsVg") : isHonorsMissed ? t("honorsMissed") : t("honorsIneligible");
      const percentile = total !== null ? Math.round((valid_totals.filter((v) => v < total).length / valid_totals.length) * 100) : null;
      const fmtOrdinal = (n) => {
        const s = ["th", "st", "nd", "rd"], v = n % 100;
        return n + (s[(v - 20) % 10] || s[v] || s[0]);
      };
      const pctDisp = typeof raw.PERCENTAGE === "number" ? `${(raw.PERCENTAGE <= 1 ? raw.PERCENTAGE * 100 : raw.PERCENTAGE).toFixed(2)}%` : "-";
      const dispMap = constants.SUBJECT_DISPLAY_MAP;
      const isAr = getLang() === "ar";

      function scoreRow(label, val, max, grp, isTotalRow) {
        const hasNum = typeof val === "number";
        const pct = hasNum && max > 0 ? Math.min(100, (val / max) * 100) : null;
        const valHtml = hasNum
          ? `${fmtNum(val)}${max ? `<small>/ ${max}</small>` : ""}`
          : esc(val ?? "-");
        const barHtml = pct !== null
          ? `<div class="apple-inline-bar"><div class="apple-inline-track"><div class="apple-inline-fill ${grp}" style="width:${pct.toFixed(1)}%"></div></div><span class="apple-inline-pct">${pct.toFixed(1)}%</span></div>`
          : "-";
        return `<tr class="${isTotalRow ? "apple-total-row" : "apple-data-row"}">
          <td><div class="apple-subj-cell"><span class="apple-dot ${grp}"></span><span dir="auto">${esc(label)}</span></div></td>
          <td class="apple-score-cell tabular">${valHtml}</td>
          <td class="apple-bar-cell">${barHtml}</td>
        </tr>`;
      }

      function rankRow(label, val, grp) {
        const disp = typeof val === "number" ? `<span class="apple-rank-chip">#${val}</span>` : "-";
        return `<tr class="apple-data-row">
          <td><div class="apple-subj-cell"><span class="apple-dot ${grp}" style="opacity:.45;"></span><span style="opacity:.78;">${esc(label)}</span></div></td>
          <td class="apple-score-cell">${disp}</td>
          <td class="apple-bar-cell" style="opacity:.45;">—</td>
        </tr>`;
      }

      function groupRow(title) {
        return `<tr class="apple-group-row"><td colspan="3">${esc(title)}</td></tr>`;
      }

      const tableRowsHtml = [
        groupRow(isAr ? "السنة الأولى" : "First Year"),
        scoreRow(isAr ? "مجموع سنة أولى" : "First Year", raw["FIRST YEAR"], YEAR_MAXES["FIRST YEAR"], "y1"),
        rankRow(isAr ? "ترتيب سنة أولى" : "First Year Rank", raw["FIRST YEAR RANK"], "y1"),

        groupRow(isAr ? "السنة الثانية" : "Second Year"),
        scoreRow(isAr ? "مجموع سنة تانية" : "Second Year", raw["SECOND YEAR"], YEAR_MAXES["SECOND YEAR"], "y2"),
        rankRow(isAr ? "ترتيب سنة تانية" : "Second Year Rank", raw["SECOND YEAR RANK"], "y2"),

        groupRow(isAr ? "السنة الثالثة" : "Third Year"),
        scoreRow(isAr ? "مجموع سنة تالتة" : "Third Year", raw["THIRD YEAR"], YEAR_MAXES["THIRD YEAR"], "y3"),
        rankRow(isAr ? "ترتيب سنة تالتة" : "Third Year Rank", raw["THIRD YEAR RANK"], "y3"),

        groupRow(isAr ? "السنة الرابعة والمواد الطولية" : "Fourth Year & Longitudinal Steps"),
        scoreRow(isAr ? "مجموع سنة رابعة" : "Fourth Year", raw["FOURTH YEAR"], YEAR_MAXES["FOURTH YEAR"], "y4"),
        rankRow(isAr ? "ترتيب سنة رابعة" : "Fourth Year Rank", raw["FOURTH YEAR RANK"], "y4"),
        scoreRow("Communication", raw["COMMUNICATION"], YEAR_MAXES["COMMUNICATION"], "y4"),
        scoreRow("Professionalism", raw["PROFESSIONALISM"], YEAR_MAXES["PROFESSIONALISM"], "y4"),
        scoreRow("Research", raw["RESEARCH"], YEAR_MAXES["RESEARCH"], "y4"),

        groupRow(isAr ? "السنة الخامسة (8 مواد)" : "Fifth Year Final (8 Subjects)"),
        ...Object.keys(dispMap).map((k) => scoreRow(dispMap[k], raw[k], YEAR_MAXES[k], "y5")),
        scoreRow(isAr ? "إجمالي سنة خامسة" : "Fifth Year Total", fifthScore, YEAR_MAXES["FIFTH YEAR"], "y5", true),
        rankRow(isAr ? "ترتيب سنة خامسة" : "Fifth Year Rank", raw["FIFTH YEAR RANK"], "y5"),

        groupRow(isAr ? "الملخص التراكمي النهائي" : "Cumulative Summary"),
        scoreRow(isAr ? "المجموع الكلي" : "Total Score", total, constants.CURRENT_TOTAL_MAX, "tot", true),
        `<tr class="apple-total-row">
          <td><div class="apple-subj-cell"><span class="apple-dot tot"></span><span>${isAr ? "النسبة المئوية" : "Percentage"}</span></div></td>
          <td class="apple-score-cell tabular">${esc(pctDisp)}</td>
          <td class="apple-bar-cell">${total !== null ? `<span class="apple-inline-pct">${pctDisp}</span>` : "-"}</td>
        </tr>`,
        `<tr class="apple-total-row">
          <td><div class="apple-subj-cell"><span class="apple-dot tot"></span><span>${isAr ? "الترتيب التراكمي العام" : "Total Class Rank"}</span></div></td>
          <td class="apple-score-cell tabular">${totalRank !== null ? `#${totalRank}` : "-"}</td>
          <td class="apple-bar-cell">${percentile !== null ? `<span class="apple-rank-chip">${fmtOrdinal(percentile)} %ile</span>` : "-"}</td>
        </tr>`,
        ...(total !== null && honors ? [`<tr class="apple-total-row">
          <td><div class="apple-subj-cell"><span class="apple-dot tot"></span><span>${esc(t("honorsRowLabel"))}</span></div></td>
          <td class="apple-score-cell" colspan="2" style="text-align:end; white-space:normal;">
            ${isHonorsElig
              ? `<span class="honors-pill is-eligible">★ ${esc(honorsLabel)}</span>`
              : isHonorsMissed
              ? `<span class="honors-pill is-disqualified">${esc(honorsLabel)}${honorsMissing ? ` · ${esc(honorsMissing)}` : ""}</span>`
              : `<span class="honors-pill is-ineligible">${esc(honorsLabel)} (${esc(t("honorsNoteBelow"))})</span>`}
          </td>
        </tr>`] : []),
      ].join("");

      const breakdownTableHtml = `
      <div class="apple-table-wrap">
        <div class="data-scroll-x">
          <table class="apple-table">
            <thead>
              <tr>
                <th>${isAr ? "المادة / البند" : "Subject / Metric"}</th>
                <th class="col-num">${isAr ? "الدرجة / الترتيب" : "Score / Rank"}</th>
                <th class="col-bar">${isAr ? "النسبة" : "Progress"}</th>
              </tr>
            </thead>
            <tbody>${tableRowsHtml}</tbody>
          </table>
        </div>
      </div>`;

      const rankCols = [
        ["FIRST YEAR RANK", "FIRST YEAR"],
        ["SECOND YEAR RANK C", "SECOND YEAR"],
        ["THIRD YEAR RANK C", "THIRD YEAR"],
        ["FOURTH YEAR RANK C", "FOURTH YEAR"],
        ["FIFTH YEAR RANK C", "5TH YEAR"],
      ];
      const rankPts = rankCols.filter(([c]) => typeof ranks[c] === "number").map(([c, l]) => ({ label: l, val: ranks[c] }));

      const compareStripHtml = total !== null ? `
        <div class="chart-compare-strip">
          <div class="chart-compare-pill"><span>${esc(t("higherThan"))}</span><strong class="tabular">${percentile}%</strong></div>
          <div class="chart-compare-pill"><span>${esc(t("vsAvg"))}</span><strong class="tabular" style="color:${total >= classAvg ? "#10b981" : "#ef4444"};">${total >= classAvg ? "+" : ""}${(total - classAvg).toFixed(1)}</strong></div>
          <div class="chart-compare-pill"><span>${esc(t("gapTop"))}</span><strong class="tabular">-${(sortedScores[0] - total).toFixed(1)}</strong></div>
        </div>` : "";

      const honorsPillHtml = isHonorsElig
        ? `<span class="honors-pill is-eligible">★ ${esc(honorsLabel)}</span>`
        : isHonorsMissed
        ? `<span class="honors-pill is-disqualified">${esc(honorsLabel)}</span>`
        : "";

      const honorsBannerHtml = total !== null && isHonorsElig
        ? `<div class="honors-banner is-eligible" role="status">
            <span class="honors-banner-icon" aria-hidden="true">★</span>
            <div>
              <div class="honors-banner-title">${esc(honorsLabel)}</div>
              <div>${esc(t("honorsNoteEligible"))}</div>
            </div>
          </div>`
        : total !== null && isHonorsMissed
        ? `<div class="honors-banner is-disqualified" role="status">
            <span class="honors-banner-icon" aria-hidden="true">!</span>
            <div>
              <div class="honors-banner-title">${esc(honorsLabel)}</div>
              <div>${esc(t("honorsNoteMissed"))} <strong dir="auto">${esc(honorsMissing || "")}</strong>.</div>
            </div>
          </div>`
        : "";

      resultsArea.innerHTML = `
      <section class="panel apple-enter">
        <div class="student-heading-row">
          <div>
            <h2 class="student-name" dir="auto">${esc(raw.NAME)}</h2>
            <div class="student-badges-row">
              <span class="mono-badge tabular">ID ${esc(sid)} · ${esc(raw.PROGRAM || "")}</span>
              ${honorsPillHtml}
            </div>
          </div>
          <div class="report-actions">
            <button type="button" class="btn-ghost" onclick="copyStudentLink('${esc(sid)}','${mode}',this)">${esc(t("copyLink"))}</button>
            <button type="button" class="btn-ghost" onclick="window.print()">${esc(t("printPdf"))}</button>
          </div>
        </div>
        <div class="stat-strip">
          <div class="stat-item"><span class="stat-label">Total Rank</span><span class="stat-value is-accent tabular">${totalRank !== null ? "#" + totalRank : "-"}</span></div>
          <div class="stat-item"><span class="stat-label">Percentage</span><span class="stat-value tabular">${pctDisp}</span></div>
          <div class="stat-item"><span class="stat-label">Total (of ${constants.CURRENT_TOTAL_MAX})</span><span class="stat-value tabular">${total !== null ? total.toFixed(2) : "-"}</span></div>
          <div class="stat-item"><span class="stat-label">5th Year (of ${constants.FIFTH_YEAR_TOTAL_MAX})</span><span class="stat-value tabular" dir="auto">${fifthNum !== null ? fifthNum.toFixed(2) : esc(fifthScore ?? "-")}</span></div>
          ${percentile !== null ? `<div class="stat-item"><span class="stat-label">Class Percentile</span><span class="stat-value tabular">${fmtOrdinal(percentile)}</span></div>` : ""}
        </div>
        ${honorsBannerHtml}
        <h3 class="section-heading" style="margin-top:22px;">${esc(t("academicBreakdown"))}</h3>
        ${breakdownTableHtml}
      </section>
      <section class="charts-stack apple-enter" style="margin-top:18px;">
        ${total !== null ? `<figure class="chart-figure"><figcaption class="chart-caption">Student Score Distribution</figcaption>${compareStripHtml}<canvas id="canvasHist"></canvas></figure>` : ""}
        ${rankPts.length ? `<figure class="chart-figure"><figcaption class="chart-caption">Cumulative Rank Progress</figcaption><canvas id="canvasRank"></canvas></figure>` : ""}
        ${fifthNum !== null ? `<figure class="chart-figure"><figcaption class="chart-caption">5th Year &amp; Overall Degree Breakdown</figcaption><canvas id="canvasRemaining"></canvas></figure>` : ""}
      </section>`;

      if (total !== null) window.drawScoreDistribution(document.getElementById("canvasHist"), valid_totals, total, constants.CURRENT_TOTAL_MAX);
      if (rankPts.length) window.drawRankProgress(document.getElementById("canvasRank"), rankPts);
      if (fifthNum !== null) {
        window.drawRemaining5thYearPlot(document.getElementById("canvasRemaining"), {
          fifthWork: fifthNum, currentTotal: total,
          workMax: constants.FIFTH_YEAR_WORK_MAX, fifthTotalMax: constants.FIFTH_YEAR_TOTAL_MAX,
          remMax: constants.REMAINING_5TH_YEAR_MAX, currentTotalMax: constants.CURRENT_TOTAL_MAX, grandTotalMax: constants.GRAND_TOTAL_MAX,
        });
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sid = sidInput.value.trim();
      if (sid) render(sid);
    });

    window.addEventListener("cliniq:langchange", () => {
      syncModeCopy();
      renderCohortCard(data);
      const cur = sidInput.value.trim();
      if (cur && document.getElementById("resultsArea").innerHTML) render(cur);
    });

    const urlId = params.get("id");
    if (urlId) {
      sidInput.value = urlId;
      if (params.get("target")) targetPctInput.value = params.get("target");
      if (params.get("rank")) targetRankInput.value = params.get("rank");
      render(urlId);
    }
  };

  /* ── RESIDENCY MATCHING PAGE ───────────────────────────────────── */
  window.initCliniqResidency = async function () {
    applyLangUI();
    const params = new URLSearchParams(window.location.search);
    const year = ["2024", "2025", "2026"].includes(params.get("year")) ? params.get("year") : "2026";
    document.title = `Residency Matching ${year} | CliniQ Ranking`;
    document.getElementById("resYearTitle").textContent = `Residency Matching ${year}`;
    document.getElementById("resYearPill").textContent = `${year} COHORT`;
    document.getElementById("resSub").textContent = `Complete ${year} residency placement list ordered by class rank.`;
    document.getElementById("resSummaryTitle").textContent = `${year} Placement Summary`;
    document.getElementById("resDirTitle").textContent = `${year} Placement Directory`;

    ["2026", "2025", "2024"].forEach((y) => {
      const btn = document.getElementById(`btnYear${y}`);
      if (btn) btn.className = `btn btn-sm tap-target ${y === year ? "btn-hero-white" : "btn-hero-glass"}`;
    });

    const data = await loadResidency();
    const rows = data.years[year] || [];
    const hasHospital = rows.some((r) => r.HOSPITAL && r.HOSPITAL !== "-");
    const hasNotes = rows.some((r) => r.NOTES && r.NOTES !== "-");
    const boast = rows.filter((r) => String(r.STATUS).trim() === "بوست").length;
    const noboast = rows.filter((r) => String(r.STATUS).trim() === "بدون بوست").length;
    const waiting = rows.filter((r) => String(r.STATUS).trim() === "ويتنج").length;
    const absent = rows.filter((r) => String(r.STATUS).trim() === "لم يحضر").length;

    document.getElementById("resTotalEntries").textContent = `${rows.length} ENTRIES`;
    document.getElementById("kpiTotal").textContent = rows.length;
    document.getElementById("kpiPost").textContent = boast;
    document.getElementById("kpiNoPost").textContent = noboast;
    document.getElementById("compPost").textContent = boast;
    document.getElementById("compNoPost").textContent = noboast;
    document.getElementById("compWait").textContent = waiting;
    document.getElementById("compAbsent").textContent = absent;

    document.getElementById("resTableHead").innerHTML =
      `<tr><th>Rank</th><th>Specialty / Residency</th>${hasHospital ? "<th>Hospital</th>" : ""}<th>Status</th>${hasNotes ? "<th>Notes</th>" : ""}</tr>`;

    document.getElementById("resTableBody").innerHTML = rows.map((row) => {
      const st = String(row.STATUS || "").trim();
      let trCls = "row-nopost", pillCls = "is-nopost";
      if (st === "بوست") { trCls = "row-post"; pillCls = "is-post"; }
      else if (st === "ويتنج") { trCls = "row-waiting"; pillCls = "is-waiting"; }
      else if (st === "لم يحضر") { trCls = "row-absent"; pillCls = "is-absent"; }
      return `<tr class="${trCls}">
        <td class="mark-cell tabular" dir="auto">${esc(row.RANK || "-")}</td>
        <td class="subject-cell" dir="auto">${esc(row.RESIDENCY || "-")}</td>
        ${hasHospital ? `<td dir="auto">${esc(row.HOSPITAL || "-")}</td>` : ""}
        <td><span class="status-pill ${pillCls}" dir="auto">${esc(st || "-")}</span></td>
        ${hasNotes ? `<td dir="auto">${esc(row.NOTES || "-")}</td>` : ""}
      </tr>`;
    }).join("");
  };

  /* ── RESIDENCY PREDICTION PAGE (with Rank Gap Badges + PDF Export) */
  function calcProb(studentRank, minRank, maxRank) {
    if (maxRank === 0) return 0;
    if (studentRank <= minRank) return 99.0;
    if (studentRank > maxRank * 1.3) return 0.0;
    if (studentRank > maxRank) {
      const excess = studentRank - maxRank;
      const buffer = maxRank * 0.3;
      return Math.max(0.0, Math.round(40.0 * (1 - excess / buffer) * 10) / 10);
    }
    const span = maxRank - minRank;
    if (span === 0) return studentRank === minRank ? 85.0 : 50.0;
    return Math.round((95.0 - 45.0 * ((studentRank - minRank) / span)) * 10) / 10;
  }

  function getSummaryTop3(postPreds) {
    if (!postPreds.length) return [];
    const maxMinRank = Math.max(...postPreds.map((p) => p.min_rank)) || 1;
    return [...postPreds]
      .map((p) => ({ score: (p.probability / 100) * (0.15 + 0.85 * (1 - p.min_rank / maxMinRank)), p }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.p);
  }

  window.switchPredTab = function (tab, btn) {
    document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("is-active"));
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("is-active"));
    document.getElementById("pane-" + tab).classList.add("is-active");
    btn.classList.add("is-active");
  };

  window.filtPred = function (tab, type, btn) {
    document.querySelectorAll("#pane-" + tab + " .chip-btn").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    document.querySelectorAll("#tbl-" + tab + " tbody tr").forEach((r) => {
      const prob = parseFloat(r.dataset.prob), yrs = r.dataset.yrs || "";
      let show = true;
      if (type === "high") show = prob >= 60;
      if (type === "y25") show = yrs.indexOf("2025") !== -1;
      if (type === "y26") show = yrs.indexOf("2026") !== -1;
      r.style.display = show ? "" : "none";
    });
  };

  window.lsearchPred = function (tab) {
    const q = (document.getElementById(tab + "-search").value || "").toLowerCase();
    document.querySelectorAll("#tbl-" + tab + " tbody tr").forEach((r) => {
      r.style.display = (r.dataset.spec || "").toLowerCase().indexOf(q) !== -1 ? "" : "none";
    });
  };

  window.initCliniqPredict = async function () {
    applyLangUI();
    const [stuData, resData] = await Promise.all([loadStudents(), loadResidency()]);
    const stats = resData.pred_stats;
    document.getElementById("predTracksPill").textContent = `${stats.pairs_count} TRACKS`;
    document.getElementById("predRecords").textContent = stats.records_count;
    document.getElementById("predPostRecs").textContent = stats.post_records;
    document.getElementById("predNoPostRecs").textContent = stats.nopost_records;
    document.getElementById("predPairs").textContent = stats.pairs_count;
    document.getElementById("predTotalValid").textContent = stats.records_count;

    const idInput = document.getElementById("predictStudentId");
    const lastId = getLastId();
    if (lastId) idInput.value = lastId;

    const form = document.getElementById("predictForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sid = idInput.value.trim();
      saveLastId(sid);
      const errBox = document.getElementById("predictError");
      const outBox = document.getElementById("predictResults");
      errBox.style.display = "none";
      outBox.innerHTML = "";

      const rec = stuData.students[sid];
      if (!rec) {
        errBox.textContent = `Student ID "${sid}" not found.`;
        errBox.style.display = "block";
        return;
      }
      const rank = rec.raw["TOTAL RANK"];
      if (typeof rank !== "number") {
        errBox.textContent = `Student "${rec.raw.NAME}" does not have a valid Total Rank yet.`;
        errBox.style.display = "block";
        return;
      }

      const validRecs = resData.pred_records.filter((r) => r.status === "بوست" || r.status === "بدون بوست");
      const grouped = new Map();
      for (const r of validRecs) {
        const key = `${r.specialty}|||${r.hospital}|||${r.has_post ? 1 : 0}`;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(r);
      }

      const postPreds = [], nopostPreds = [];
      for (const [key, grp] of grouped.entries()) {
        const [specialty, hospital, hasPostStr] = key.split("|||");
        const ranks = grp.map((g) => g.rank);
        const minR = Math.min(...ranks), maxR = Math.max(...ranks);
        const item = {
          specialty, hospital, min_rank: minR, max_rank: maxR,
          years: [...new Set(grp.map((g) => g.year))].sort(),
          probability: calcProb(rank, minR, maxR),
        };
        (hasPostStr === "1" ? postPreds : nopostPreds).push(item);
      }
      postPreds.sort((a, b) => b.probability - a.probability);
      nopostPreds.sort((a, b) => b.probability - a.probability);

      const postHigh = postPreds.filter((p) => p.probability >= 60).length;
      const nopostHigh = nopostPreds.filter((p) => p.probability >= 60).length;
      const top3 = getSummaryTop3(postPreds);

      function gapBadge(p) {
        if (rank <= p.min_rank) return `<span class="gap-pill is-good tabular">+${p.min_rank - rank} ${esc(t("gapSafe"))}</span>`;
        if (rank <= p.max_rank) return `<span class="gap-pill is-in tabular">${esc(t("gapIn"))}</span>`;
        return `<span class="gap-pill is-low tabular">-${rank - p.max_rank} ${esc(t("gapShort"))}</span>`;
      }

      function renderPane(tab, list, active) {
        const rowsHtml = list.map((p, idx) => {
          const pc = p.probability >= 60 ? "prob-high" : p.probability >= 30 ? "prob-med" : "prob-low";
          const yrPills = p.years.map((y) => `<span class="status-pill ${y === "2024" ? "is-year-24" : y === "2025" ? "is-year-25" : "is-year-26"}">${y}</span>`).join(" ");
          return `<tr data-prob="${p.probability}" data-spec="${esc(p.specialty + " " + p.hospital)}" data-yrs="${p.years.join(",")}">
            <td class="mark-cell tabular">${idx + 1}</td>
            <td class="subject-cell" dir="auto">${esc(p.specialty)}</td>
            <td dir="auto">${esc(p.hospital)}</td>
            <td><div class="prob-wrap ${pc}"><div class="prob-track"><div class="prob-fill" style="width:${p.probability}%"></div></div><span class="prob-val tabular">${p.probability}%</span></div></td>
            <td class="tabular">${p.min_rank} – ${p.max_rank} ${gapBadge(p)}</td>
            <td>${yrPills}</td>
          </tr>`;
        }).join("");
        return `<div id="pane-${tab}" class="tab-pane ${active ? "is-active" : ""}">
          <div class="toolbar-row">
            <div class="filter-group">
              <button type="button" class="chip-btn is-active" onclick="filtPred('${tab}', 'all', this)">All</button>
              <button type="button" class="chip-btn" onclick="filtPred('${tab}', 'high', this)">&gt;= 60% Chance</button>
              <button type="button" class="chip-btn" onclick="filtPred('${tab}', 'y25', this)">2025 Cohort</button>
              <button type="button" class="chip-btn" onclick="filtPred('${tab}', 'y26', this)">2026 Cohort</button>
            </div>
            <input class="field-input search-inline" id="${tab}-search" oninput="lsearchPred('${tab}')" placeholder="Filter specialty or hospital...">
          </div>
          <div class="table-frame is-directory"><div class="data-scroll-x">
            <table id="tbl-${tab}" class="data-table">
              <thead><tr><th>#</th><th>Specialty</th><th>Hospital</th><th>Match Chance</th><th>Rank Range &amp; Gap</th><th>Cohorts</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div></div>
        </div>`;
      }

      const top3Text = top3.length
        ? ` Top balanced with-post recommendations: <strong dir="auto">${top3.map((p) => esc(p.specialty)).join(", ")}</strong>.`
        : "";

      outBox.innerHTML = `
      <section class="panel apple-enter">
        <div class="student-heading-row">
          <div>
            <h2 class="student-name" dir="auto">${esc(rec.raw.NAME)}</h2>
            <span class="mono-badge tabular">ID ${esc(sid)} | COHORTS 2024, 2025, 2026</span>
          </div>
          <button type="button" class="btn-ghost" onclick="window.print()">${esc(t("printPdf"))}</button>
        </div>
        <div class="stat-strip">
          <div class="stat-item"><span class="stat-label">Current Rank</span><span class="stat-value is-accent tabular">#${rank}</span></div>
          <div class="stat-item"><span class="stat-label">With Post Tracks</span><span class="stat-value tabular">${postPreds.length}</span></div>
          <div class="stat-item"><span class="stat-label">Without Post Tracks</span><span class="stat-value tabular">${nopostPreds.length}</span></div>
          <div class="stat-item"><span class="stat-label">High Chance (&gt;= 60%)</span><span class="stat-value tabular">${postHigh + nopostHigh}</span></div>
        </div>
        <div class="status-callout is-success">
          Based on your rank <strong class="tabular">#${rank}</strong>, the model analyzed <strong class="tabular">${postPreds.length}</strong> with-post and <strong class="tabular">${nopostPreds.length}</strong> without-post tracks.${top3Text}
        </div>
        <div class="tab-strip" role="tablist">
          <button type="button" class="tab-btn is-active" onclick="switchPredTab('post', this)"><span>With Post</span><span class="tab-count tabular">${postPreds.length}</span></button>
          <button type="button" class="tab-btn" onclick="switchPredTab('nopost', this)"><span>Without Post</span><span class="tab-count tabular">${nopostPreds.length}</span></button>
        </div>
        ${renderPane("post", postPreds, true)}
        ${renderPane("nopost", nopostPreds, false)}
      </section>`;
    });
  };
})();
