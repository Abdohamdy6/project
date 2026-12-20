/* CliniQ Ranking — 1:1 Client-Side Engine for Cloudflare Workers Static Assets */
(function () {
  "use strict";

  const SUBJECT_ORDER_COLORS = {
    "FIRST YEAR": "row-first-year",
    "LONG FIRST YEAR": "row-first-year",
    "SECOND YEAR": "row-second-year",
    "LONG SECOND YEAR": "row-second-year",
    "THIRD YEAR": "row-third-year",
    "LONG THIRD YEAR": "row-third-year",
    "FOURTH YEAR": "row-fourth-year",
    "LONG FOURTH YEAR": "row-fourth-year",
    "COMMUNICATION": "row-fourth-year",
    "PROFESSIONALISM": "row-fourth-year",
    "RESEARCH": "row-fourth-year",
    "OB/GYN": "row-fifth-year",
    "PEDIATRICS": "row-fifth-year",
    "PEDIATRIC SURGERY": "row-fifth-year",
    "ORTHOPEDICS": "row-fifth-year",
    "ANESTHESIA & ICU": "row-fifth-year",
    "OPHTHALMOLOGY": "row-fifth-year",
    "ENT": "row-fifth-year",
    "EMERGENCY MEDICINE & TOXICOLOGY": "row-fifth-year",
    "FAMILY MEDICINE": "row-fifth-year",
    "FIFTH YEAR WORK": "row-fifth-year",
    "TOTAL": "row-totals",
    "TOTAL RANK": "row-totals",
    "%": "row-totals",
    "PERCENTAGE": "row-totals",
  };

  let studentsCache = null;
  let residencyCache = null;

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

  function fmtVal(key, val) {
    if (val === null || val === undefined || val === "") return "-";
    if (typeof val === "number") {
      const ku = key.toUpperCase().trim();
      if (ku.includes("%") || ku === "PERCENTAGE") {
        return (val <= 1 ? (val * 100).toFixed(2) : val.toFixed(2)) + "%";
      }
      return Number.isInteger(val) ? String(val) : String(Math.round(val * 100) / 100);
    }
    return String(val);
  }

  function getRowClass(cleanKey) {
    const ku = cleanKey.toUpperCase().trim();
    if (SUBJECT_ORDER_COLORS[ku]) return SUBJECT_ORDER_COLORS[ku];
    if (ku.includes("RANK")) return "row-rank";
    return "";
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ── INDEX PAGE (Search / Distance / Need) ─────────────────────── */
  window.initCliniqIndex = async function () {
    const params = new URLSearchParams(window.location.search);
    let mode = params.get("mode") || "search";
    if (!["search", "distance", "need"].includes(mode)) mode = "search";

    document.title =
      mode === "need"
        ? "How Much I Need | CliniQ Ranking"
        : mode === "distance"
          ? "How Far I Am | CliniQ Ranking"
          : "Student Search | CliniQ Ranking";

    // Highlight nav & hero action buttons
    document.querySelectorAll(".nav-link[data-mode]").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.mode === mode);
    });
    document.querySelectorAll(".hero-actions a[data-mode]").forEach((el) => {
      el.classList.remove("btn-hero-white", "btn-hero-glass");
      el.classList.add(el.dataset.mode === mode ? "btn-hero-white" : "btn-hero-glass");
    });

    const metaMap = {
      search: {
        heroTitle: "Student Grade Search",
        heroSub: "Inspect five-year academic grades, itemized 5th-year coursework, cumulative class rank, and progress charts by Student ID.",
        panelTitle: "Look Up Academic Record",
        panelSub: "Enter any cohort Student ID to load cumulative grades, 5th-year coursework marks, and score visualizations.",
        badge: "ID LOOKUP",
        btn: "Search Record",
        icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
      },
      distance: {
        heroTitle: "How Far I Am",
        heroSub: "Measure the exact point gap between your current cumulative rank and your target rank across the cohort.",
        panelTitle: "Rank Distance Analysis",
        panelSub: "Compare your cumulative score against any target rank in the cohort.",
        badge: "SCALE 4168 PTS",
        btn: "Calculate Distance",
        icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
      },
      need: {
        heroTitle: "How Much I Need",
        heroSub: "Calculate the full 5th-year score needed out of 1245 marks (including coursework and remaining exams) to reach your target cumulative percentage.",
        panelTitle: "Target Cumulative Calculator",
        panelSub: "Enter your Student ID and desired cumulative percentage out of 4875 marks to calculate your full 5th-year target (out of 1245).",
        badge: "5TH YEAR: 1245 PTS",
        btn: "Calculate Required",
        icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>',
      },
    };
    const meta = metaMap[mode];
    document.getElementById("heroTitle").textContent = meta.heroTitle;
    document.getElementById("heroSubtitle").textContent = meta.heroSub;
    document.getElementById("panelTitle").textContent = meta.panelTitle;
    document.getElementById("panelSubtitle").textContent = meta.panelSub;
    document.getElementById("panelBadge").textContent = meta.badge;
    document.getElementById("submitBtn").innerHTML = `${meta.icon}<span>${meta.btn}</span>`;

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

    document.getElementById("statTotalStudents").textContent = cohort_stats.total_students;
    document.getElementById("statRankedStudents").textContent = cohort_stats.ranked_students;
    document.getElementById("statTopTotal").textContent = cohort_stats.top_total;

    const sortedScores = [...valid_totals].sort((a, b) => b - a);
    const form = document.getElementById("lookupForm");
    const sidInput = document.getElementById("studentIdInput");

    function renderError(msg) {
      const errBox = document.getElementById("errorBox");
      errBox.textContent = msg;
      errBox.style.display = "block";
    }

    function render(sid) {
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
        const fifthWork = typeof raw["FIFTH YEAR WORK"] === "number" ? raw["FIFTH YEAR WORK"] : null;
        if (total === null || fifthWork === null) {
          renderError("Student not found, incomplete grades, or invalid target percentage.");
          return;
        }

        const curMax = constants.CURRENT_TOTAL_MAX;
        const workMax = constants.FIFTH_YEAR_WORK_MAX;
        const fifthMax = constants.FIFTH_YEAR_TOTAL_MAX;
        const remMax = constants.REMAINING_5TH_YEAR_MAX;
        const grandMax = constants.GRAND_TOTAL_MAX;
        const first4Max = curMax - workMax;

        const currentPct = (total / curMax) * 100;
        const first4Score = total - fifthWork;
        const reqTotal = (tp / 100) * grandMax;
        const req5th = reqTotal - first4Score;
        const req5thPct = (req5th / fifthMax) * 100;
        const reqRem = reqTotal - total;
        const reqRemPct = (reqRem / remMax) * 100;
        const maxPossiblePct = ((total + remMax) / grandMax) * 100;
        const alreadyAchieved = reqRem <= 0;

        let deltaCls = "delta-positive";
        let deltaText = `Need ${req5th.toFixed(2)} / ${fifthMax} (${req5thPct.toFixed(2)}%)`;
        if (alreadyAchieved) {
          deltaCls = "delta-neutral";
          deltaText = "Target Achieved";
        } else if (reqRemPct > 100) {
          deltaCls = "delta-negative";
          deltaText = `Exceeds Max (${maxPossiblePct.toFixed(2)}%)`;
        }

        let callout = "";
        if (alreadyAchieved) {
          callout = `<div class="status-callout is-success">Target cumulative percentage <strong class="tabular">${tp.toFixed(2)}%</strong> is already secured. Your cumulative total through 5th-year coursework (<strong class="tabular">${total.toFixed(2)}</strong>) already exceeds <strong class="tabular">${reqTotal.toFixed(2)}</strong>.</div>`;
        } else if (reqRemPct > 100) {
          callout = `<div class="status-callout is-danger">Reaching <strong class="tabular">${tp.toFixed(2)}%</strong> requires a full 5th-year total of <strong class="tabular">${req5th.toFixed(2)} / ${fifthMax}</strong> (<strong class="tabular">${req5thPct.toFixed(2)}%</strong> of 5th year), meaning <strong class="tabular">${reqRem.toFixed(2)}</strong> marks out of <strong class="tabular">${remMax}</strong> remaining marks (<strong class="tabular">${reqRemPct.toFixed(2)}%</strong>), which exceeds the maximum possible cumulative score (<strong class="tabular">${maxPossiblePct.toFixed(2)}%</strong>).</div>`;
        } else if (req5thPct < 60) {
          callout = `<div class="status-callout is-danger">This cumulative target corresponds to a full 5th-year total of <strong class="tabular">${req5th.toFixed(2)} / ${fifthMax}</strong> (<strong class="tabular">${req5thPct.toFixed(2)}%</strong>) and <strong class="tabular">${reqRem.toFixed(2)} / ${remMax}</strong> remaining (<strong class="tabular">${reqRemPct.toFixed(2)}%</strong>), which falls below the 60% 5th-year passing threshold.</div>`;
        } else {
          callout = `<div class="status-callout is-success">To reach <strong class="tabular">${tp.toFixed(2)}%</strong> cumulative, you need <strong class="tabular">${req5th.toFixed(2)} / ${fifthMax}</strong> total in 5th year (<strong class="tabular">${req5thPct.toFixed(2)}%</strong> of 5th year). With <strong class="tabular">${fifthWork.toFixed(2)} / ${workMax}</strong> already earned in coursework, you need <strong class="tabular">${reqRem.toFixed(2)} / ${remMax}</strong> (<strong class="tabular">${reqRemPct.toFixed(2)}%</strong>) in the remaining exams.</div>`;
        }

        resultsArea.innerHTML = `
        <section class="panel" aria-label="Required 5th year analysis">
          <div class="student-heading-row">
            <h2 class="student-name" dir="auto">${esc(raw.NAME)}</h2>
            <span class="mono-badge tabular">CURRENT TOTAL ${total.toFixed(2)} / ${curMax}</span>
          </div>
          <div class="compare-grid">
            <div class="compare-box">
              <span class="compare-label">Current Cumulative %</span>
              <span class="compare-value tabular">${currentPct.toFixed(2)}%</span>
            </div>
            <div class="compare-delta ${deltaCls} tabular">${deltaText}</div>
            <div class="compare-box">
              <span class="compare-label">Target Cumulative %</span>
              <span class="compare-value tabular">${tp.toFixed(2)}%</span>
            </div>
          </div>
          <div class="stat-strip">
            <div class="stat-item"><span class="stat-label">Full 5th Year Needed (of ${fifthMax})</span><span class="stat-value is-accent tabular">${req5th.toFixed(2)} (${req5thPct.toFixed(2)}%)</span></div>
            <div class="stat-item"><span class="stat-label">5th Work Earned (of ${workMax})</span><span class="stat-value tabular">${fifthWork.toFixed(2)}</span></div>
            <div class="stat-item"><span class="stat-label">Remaining Needed (of ${remMax})</span><span class="stat-value tabular">${reqRem.toFixed(2)} (${reqRemPct.toFixed(2)}%)</span></div>
            <div class="stat-item"><span class="stat-label">Years 1 to 4 (of ${first4Max})</span><span class="stat-value tabular">${first4Score.toFixed(2)}</span></div>
          </div>
          ${callout}
          <figure class="chart-figure">
            <figcaption class="chart-caption">5th Year &amp; Remaining Marks Breakdown</figcaption>
            <canvas id="canvasNeed"></canvas>
          </figure>
        </section>`;

        window.drawRemaining5thYearPlot(document.getElementById("canvasNeed"), {
          fifthWork,
          currentTotal: total,
          requiredRemaining: reqRem,
          targetPercentage: tp,
          workMax,
          fifthTotalMax: fifthMax,
          remMax,
          currentTotalMax: curMax,
          grandTotalMax: grandMax,
        });
        return;
      }

      /* ── DISTANCE MODE (Exact Target Rank Logic) ── */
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
        const currentRank = valid_totals.filter((v) => v > currentScore).length + 1;
        const targetScore = sortedScores[targetRank - 1];
        const pointsNeeded = Math.round((targetScore - currentScore) * 100) / 100;

        let deltaCls = "delta-neutral", deltaTxt = "At Target Rank", callout = "";
        if (pointsNeeded > 0) {
          deltaCls = "delta-negative";
          deltaTxt = `${pointsNeeded} Marks Behind`;
          callout = `<div class="status-callout is-warning">The gap between your current rank (<strong class="tabular">#${currentRank}</strong>) and target rank (<strong class="tabular">#${targetRank}</strong>) is <strong class="tabular">${pointsNeeded}</strong> marks.</div>`;
        } else if (pointsNeeded === 0) {
          callout = `<div class="status-callout is-success">You are currently matched at target rank <strong class="tabular">#${targetRank}</strong>.</div>`;
        } else {
          deltaCls = "delta-positive";
          deltaTxt = `${Math.abs(pointsNeeded)} Marks Ahead`;
          callout = `<div class="status-callout is-success">You are ahead of target rank <strong class="tabular">#${targetRank}</strong> by <strong class="tabular">${Math.abs(pointsNeeded)}</strong> marks.</div>`;
        }

        resultsArea.innerHTML = `
        <section class="panel" aria-label="Distance analysis result">
          <div class="student-heading-row">
            <h2 class="student-name" dir="auto">${esc(raw.NAME)}</h2>
            <span class="mono-badge tabular">CUMULATIVE BASE ${constants.CURRENT_TOTAL_MAX}</span>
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

      /* ── SEARCH MODE ── */
      if (!rec) {
        renderError(`No student found matching ID "${sid}".`);
        return;
      }
      const raw = rec.raw;
      const ranks = rec.ranks;
      const total = typeof raw.TOTAL === "number" ? raw.TOTAL : null;
      const fifthWork = typeof raw["FIFTH YEAR WORK"] === "number" ? raw["FIFTH YEAR WORK"] : null;
      const totalRank = typeof raw["TOTAL RANK"] === "number" ? raw["TOTAL RANK"] : null;
      const percentile =
        total !== null
          ? Math.round((valid_totals.filter((v) => v < total).length / valid_totals.length) * 100)
          : null;
      const pctDisp = raw.PERCENTAGE !== null && raw.PERCENTAGE !== undefined ? fmtVal("PERCENTAGE", raw.PERCENTAGE) : "-";

      let html = `
      <section class="panel" aria-label="Student grade summary">
        <div class="student-heading-row">
          <h2 class="student-name" dir="auto">${esc(raw.NAME)}</h2>
          <span class="mono-badge tabular">ID ${esc(sid)}</span>
        </div>
        <div class="stat-strip">
          <div class="stat-item"><span class="stat-label">Total Rank</span><span class="stat-value is-accent tabular">${totalRank !== null ? "#" + totalRank : "-"}</span></div>
          <div class="stat-item"><span class="stat-label">Percentage</span><span class="stat-value tabular">${pctDisp}</span></div>
          <div class="stat-item"><span class="stat-label">Total (of ${constants.CURRENT_TOTAL_MAX})</span><span class="stat-value tabular">${total !== null ? Math.round(total * 100) / 100 : "-"}</span></div>
          <div class="stat-item"><span class="stat-label">5th Work (of ${constants.FIFTH_YEAR_WORK_MAX})</span><span class="stat-value tabular">${fifthWork !== null ? Math.round(fifthWork * 100) / 100 : "-"}</span></div>
          ${percentile !== null ? `<div class="stat-item"><span class="stat-label">Class Percentile</span><span class="stat-value tabular">${percentile}th</span></div>` : ""}
        </div>
        <div class="table-wrap-compact">
          <h3 class="section-heading">Academic Breakdown</h3>
          <div class="table-frame is-compact">
            <div class="data-scroll-x">
              <table class="data-table">
                <thead><tr><th>Subject / Metric</th><th style="text-align: center;">Score / Rank</th></tr></thead>
                <tbody>`;

      const dispMap = constants.SUBJECT_DISPLAY_MAP;
      for (const [k, v] of Object.entries(raw)) {
        if (k === "ID" || k === "NAME") continue;
        const cleanKey = dispMap[k] || k.trim();
        html += `<tr class="${getRowClass(cleanKey)}"><td class="subject-cell">${esc(cleanKey)}</td><td class="mark-cell tabular">${esc(fmtVal(cleanKey, v))}</td></tr>`;
      }
      html += `</tbody></table></div></div></div></section>`;

      const rankCols = [
        ["FIRST YEAR RANK", "FIRST YEAR"],
        ["SECOND YEAR RANK C", "SECOND YEAR"],
        ["THIRD YEAR RANK C", "THIRD YEAR"],
        ["FOURTH YEAR RANK C", "FOURTH YEAR"],
        ["FIFTH YEAR WORK RANK C", "5TH YEAR WORK"],
      ];
      const rankPts = rankCols
        .filter(([col]) => typeof ranks[col] === "number")
        .map(([col, lbl]) => ({ label: lbl, val: ranks[col] }));

      if (total !== null || rankPts.length > 0 || fifthWork !== null) {
        html += `<section class="charts-stack" aria-label="Performance charts">`;
        if (total !== null) {
          html += `<figure class="chart-figure"><figcaption class="chart-caption">Student Score Distribution</figcaption><canvas id="canvasHist"></canvas></figure>`;
        }
        if (rankPts.length > 0) {
          html += `<figure class="chart-figure"><figcaption class="chart-caption">Cumulative Rank Progress</figcaption><canvas id="canvasRank"></canvas></figure>`;
        }
        if (fifthWork !== null) {
          html += `<figure class="chart-figure"><figcaption class="chart-caption">5th Year &amp; Remaining Marks Analysis</figcaption><canvas id="canvasRemaining"></canvas></figure>`;
        }
        html += `</section>`;
      }

      resultsArea.innerHTML = html;

      if (total !== null) {
        window.drawScoreDistribution(document.getElementById("canvasHist"), valid_totals, total, constants.CURRENT_TOTAL_MAX);
      }
      if (rankPts.length > 0) {
        window.drawRankProgress(document.getElementById("canvasRank"), rankPts);
      }
      if (fifthWork !== null) {
        window.drawRemaining5thYearPlot(document.getElementById("canvasRemaining"), {
          fifthWork,
          currentTotal: total,
          workMax: constants.FIFTH_YEAR_WORK_MAX,
          fifthTotalMax: constants.FIFTH_YEAR_TOTAL_MAX,
          remMax: constants.REMAINING_5TH_YEAR_MAX,
          currentTotalMax: constants.CURRENT_TOTAL_MAX,
          grandTotalMax: constants.GRAND_TOTAL_MAX,
        });
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sid = sidInput.value.trim();
      if (sid) render(sid);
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
    const params = new URLSearchParams(window.location.search);
    const year = ["2024", "2025", "2026"].includes(params.get("year")) ? params.get("year") : "2026";
    document.title = `Residency Matching ${year} | CliniQ Ranking`;
    document.getElementById("resYearTitle").textContent = `Residency Matching ${year}`;
    document.getElementById("resYearPill").textContent = `${year} COHORT`;
    document.getElementById("resSub").textContent = `Complete ${year} residency placement list ordered by class rank, showing assigned hospital, post status, and official round notes.`;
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

    const thead = document.getElementById("resTableHead");
    thead.innerHTML = `<tr><th>Rank</th><th>Specialty / Residency</th>${hasHospital ? "<th>Hospital</th>" : ""}<th>Status</th>${hasNotes ? "<th>Notes</th>" : ""}</tr>`;

    const tbody = document.getElementById("resTableBody");
    tbody.innerHTML = rows
      .map((row) => {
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
      })
      .join("");
  };

  /* ── RESIDENCY PREDICTION PAGE (1:1 Tabs, Chips, Prob Bars, Top 3) */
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
    const pos = studentRank - minRank;
    return Math.round((95.0 - 45.0 * (pos / span)) * 10) / 10;
  }

  function getSummaryTop3(postPreds) {
    if (!postPreds.length) return [];
    const maxMinRank = Math.max(...postPreds.map((p) => p.min_rank)) || 1;
    const scored = postPreds.map((p) => {
      const probNorm = p.probability / 100;
      const prestige = 0.15 + 0.85 * (1 - p.min_rank / maxMinRank);
      return { score: probNorm * prestige, p };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 3).map((x) => x.p);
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
      const prob = parseFloat(r.dataset.prob);
      const yrs = r.dataset.yrs || "";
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
      const spec = (r.dataset.spec || "").toLowerCase();
      r.style.display = spec.indexOf(q) !== -1 ? "" : "none";
    });
  };

  window.initCliniqPredict = async function () {
    const [stuData, resData] = await Promise.all([loadStudents(), loadResidency()]);
    const stats = resData.pred_stats;
    document.getElementById("predTracksPill").textContent = `${stats.pairs_count} TRACKS`;
    document.getElementById("predRecords").textContent = stats.records_count;
    document.getElementById("predPostRecs").textContent = stats.post_records;
    document.getElementById("predNoPostRecs").textContent = stats.nopost_records;
    document.getElementById("predPairs").textContent = stats.pairs_count;
    document.getElementById("predTotalValid").textContent = stats.records_count;

    const form = document.getElementById("predictForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sid = document.getElementById("predictStudentId").value.trim();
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

      const postPreds = [];
      const nopostPreds = [];
      for (const [key, grp] of grouped.entries()) {
        const [specialty, hospital, hasPostStr] = key.split("|||");
        const isPost = hasPostStr === "1";
        const ranks = grp.map((g) => g.rank);
        const minR = Math.min(...ranks);
        const maxR = Math.max(...ranks);
        const prob = calcProb(rank, minR, maxR);
        const years = [...new Set(grp.map((g) => g.year))].sort();
        const item = { specialty, hospital, min_rank: minR, max_rank: maxR, years, probability: prob };
        if (isPost) postPreds.push(item);
        else nopostPreds.push(item);
      }
      postPreds.sort((a, b) => b.probability - a.probability);
      nopostPreds.sort((a, b) => b.probability - a.probability);

      const postHigh = postPreds.filter((p) => p.probability >= 60).length;
      const nopostHigh = nopostPreds.filter((p) => p.probability >= 60).length;
      const top3 = getSummaryTop3(postPreds);

      function renderPane(tab, list, active) {
        const rowsHtml = list
          .map((p, idx) => {
            const pc = p.probability >= 60 ? "prob-high" : p.probability >= 30 ? "prob-med" : "prob-low";
            const yrPills = p.years
              .map((y) => `<span class="status-pill ${y === "2024" ? "is-year-24" : y === "2025" ? "is-year-25" : "is-year-26"}">${y}</span>`)
              .join(" ");
            return `<tr data-prob="${p.probability}" data-spec="${esc(p.specialty + " " + p.hospital)}" data-yrs="${p.years.join(",")}">
              <td class="mark-cell tabular">${idx + 1}</td>
              <td class="subject-cell" dir="auto">${esc(p.specialty)}</td>
              <td dir="auto">${esc(p.hospital)}</td>
              <td><div class="prob-wrap ${pc}"><div class="prob-track"><div class="prob-fill" style="width:${p.probability}%"></div></div><span class="prob-val tabular">${p.probability}%</span></div></td>
              <td class="tabular">${p.min_rank} to ${p.max_rank}</td>
              <td>${yrPills}</td>
            </tr>`;
          })
          .join("");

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
              <thead><tr><th>#</th><th>Specialty</th><th>Hospital</th><th>Match Chance</th><th>Historical Rank Range</th><th>Cohorts</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div></div>
        </div>`;
      }

      const top3Text = top3.length
        ? ` Top balanced with-post recommendations: <strong dir="auto">${top3.map((p) => esc(p.specialty)).join(", ")}</strong>.`
        : "";

      outBox.innerHTML = `
      <section class="panel" aria-label="Prediction summary and results">
        <div class="student-heading-row">
          <h2 class="student-name" dir="auto">${esc(rec.raw.NAME)}</h2>
          <span class="mono-badge tabular">ID ${esc(sid)} | COHORTS 2024, 2025, 2026</span>
        </div>
        <div class="stat-strip">
          <div class="stat-item"><span class="stat-label">Current Rank</span><span class="stat-value is-accent tabular">#${rank}</span></div>
          <div class="stat-item"><span class="stat-label">With Post Tracks</span><span class="stat-value tabular">${postPreds.length}</span></div>
          <div class="stat-item"><span class="stat-label">Without Post Tracks</span><span class="stat-value tabular">${nopostPreds.length}</span></div>
          <div class="stat-item"><span class="stat-label">High Chance (&gt;= 60%)</span><span class="stat-value tabular">${postHigh + nopostHigh}</span></div>
        </div>
        <div class="status-callout is-success">
          Based on your current cumulative rank <strong class="tabular">#${rank}</strong>, the model analyzed <strong class="tabular">${postPreds.length}</strong> with-post tracks and <strong class="tabular">${nopostPreds.length}</strong> without-post tracks from 2024, 2025, and 2026 data.${top3Text}
        </div>
        <div class="tab-strip" role="tablist" aria-label="Residency post status">
          <button type="button" class="tab-btn is-active" onclick="switchPredTab('post', this)"><span>With Post</span><span class="tab-count tabular">${postPreds.length}</span></button>
          <button type="button" class="tab-btn" onclick="switchPredTab('nopost', this)"><span>Without Post</span><span class="tab-count tabular">${nopostPreds.length}</span></button>
        </div>
        ${renderPane("post", postPreds, true)}
        ${renderPane("nopost", nopostPreds, false)}
      </section>`;
    });
  };
})();
