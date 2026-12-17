/* CliniQ Ranking — Client-Side Engine for Cloudflare Pages */
(function () {
  "use strict";

  const SUBJECT_ORDER_COLORS = {
    "FIRST YEAR": "row-first-year",
    "SECOND YEAR": "row-second-year",
    "THIRD YEAR": "row-third-year",
    "FOURTH YEAR": "row-fourth-year",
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
    "PERCENTAGE": "row-totals",
  };

  let studentsCache = null;
  let residencyCache = null;
  let activeCharts = [];

  function destroyCharts() {
    activeCharts.forEach((c) => c && c.destroy());
    activeCharts = [];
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

  function fmtVal(key, val) {
    if (val === null || val === undefined || val === "") return "-";
    if (typeof val === "number") {
      const ku = key.toUpperCase().trim();
      if (ku.includes("%") || ku === "PERCENTAGE") {
        return (val <= 1 ? (val * 100).toFixed(2) : val.toFixed(2)) + "%";
      }
      return Number.isInteger(val) ? String(val) : Number(val.toFixed(2));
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

    // Highlight nav
    document.querySelectorAll(".nav-link[data-mode]").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.mode === mode);
    });

    // Update mode UI text
    const titles = {
      search: {
        title: "Student Performance & Rank",
        sub: "Search any student ID to inspect full 5-year academic breakdown, cumulative class rank trajectory, and cohort distribution.",
        formTitle: "Student Lookup",
        formSub: "Enter Student ID (e.g. 1, 2076, or 21-5-1) to view complete grades and rank charts.",
        btn: "Search Student",
      },
      distance: {
        title: "How Far I Am",
        sub: "Measure your exact gap from the class average and the top-ranked student across the 4168-point cumulative scale.",
        formTitle: "Cohort Distance Check",
        formSub: "Enter your Student ID to calculate your percentile and point gap from the average and top score.",
        btn: "Calculate Distance",
      },
      need: {
        title: "How Much I Need",
        sub: "Calculate the full 5th-year score needed out of 1245 and remaining final-exam marks out of 707 to hit your target graduation percentage.",
        formTitle: "Target Percentage Calculator",
        formSub: "Enter your Student ID and desired cumulative percentage (e.g. 85).",
        btn: "Calculate Required Score",
      },
    };

    const meta = titles[mode];
    const heroTitle = document.getElementById("heroTitle");
    const heroSub = document.getElementById("heroSubtitle");
    const panelTitle = document.getElementById("panelTitle");
    const panelSub = document.getElementById("panelSubtitle");
    const submitBtnText = document.getElementById("submitBtnText");
    const targetGroup = document.getElementById("targetPctGroup");
    const targetInput = document.getElementById("targetPct");

    if (heroTitle) heroTitle.textContent = meta.title;
    if (heroSub) heroSub.textContent = meta.sub;
    if (panelTitle) panelTitle.textContent = meta.formTitle;
    if (panelSub) panelSub.textContent = meta.formSub;
    if (submitBtnText) submitBtnText.textContent = meta.btn;
    if (targetGroup) targetGroup.style.display = mode === "need" ? "" : "none";
    if (targetInput) targetInput.required = mode === "need";

    const data = await loadStudents();
    const { constants, cohort_stats, valid_totals, students } = data;

    document.getElementById("statTotalStudents").textContent = cohort_stats.total_students;
    document.getElementById("statRankedStudents").textContent = cohort_stats.ranked_students;
    document.getElementById("statTopTotal").textContent = cohort_stats.top_total;

    const form = document.getElementById("lookupForm");
    const sidInput = document.getElementById("studentIdInput");

    function renderStudent(sid, targetPctVal) {
      destroyCharts();
      const resultsArea = document.getElementById("resultsArea");
      const errBox = document.getElementById("errorBox");
      errBox.style.display = "none";
      resultsArea.innerHTML = "";

      const rec = students[sid];
      if (!rec) {
        errBox.textContent = `Student ID "${sid}" not found.`;
        errBox.style.display = "block";
        return;
      }

      const raw = rec.raw;
      const ranks = rec.ranks;
      const studentName = raw.NAME || "Unknown";
      const total = typeof raw.TOTAL === "number" ? raw.TOTAL : null;
      const fifthWork = typeof raw["FIFTH YEAR WORK"] === "number" ? raw["FIFTH YEAR WORK"] : null;
      const totalRank = typeof raw["TOTAL RANK"] === "number" ? raw["TOTAL RANK"] : null;

      let html = "";

      // Need mode calculation card
      if (mode === "need") {
        const tp = parseFloat(targetPctVal);
        if (isNaN(tp) || tp <= 0 || tp > 100) {
          errBox.textContent = "Please enter a valid target percentage between 1 and 100.";
          errBox.style.display = "block";
          return;
        }
        if (total === null || fifthWork === null) {
          errBox.textContent = "Incomplete grades for this student — cannot calculate target percentage.";
          errBox.style.display = "block";
          return;
        }
        const curPct = (total / constants.CURRENT_TOTAL_MAX) * 100;
        const first4 = total - fifthWork;
        const reqTotal = (tp / 100) * constants.GRAND_TOTAL_MAX;
        const req5th = reqTotal - first4;
        const req5thPct = (req5th / constants.FIFTH_YEAR_TOTAL_MAX) * 100;
        const reqRem = reqTotal - total;
        const reqRemPct = (reqRem / constants.REMAINING_5TH_YEAR_MAX) * 100;
        const maxPossiblePct = ((total + constants.REMAINING_5TH_YEAR_MAX) / constants.GRAND_TOTAL_MAX) * 100;

        let badgeClass = "delta-good";
        let verdict = `To reach <strong>${tp.toFixed(2)}%</strong> overall, you need <strong>${reqRem.toFixed(2)}</strong> / ${constants.REMAINING_5TH_YEAR_MAX} (${reqRemPct.toFixed(2)}%) in remaining 5th-year exams.`;
        if (reqRem <= 0) {
          badgeClass = "delta-neutral";
          verdict = `Target <strong>${tp.toFixed(2)}%</strong> is already achieved!`;
        } else if (reqRemPct > 100) {
          badgeClass = "delta-bad";
          verdict = `Exceeds maximum possible (${maxPossiblePct.toFixed(2)}%). Even with 100% in remaining exams, maximum cumulative is ${maxPossiblePct.toFixed(2)}%.`;
        }

        html += `
        <section class="panel">
          <div class="student-heading-row">
            <h2 class="student-name" dir="auto">${esc(studentName)}</h2>
            <span class="mono-badge tabular">CURRENT TOTAL ${total.toFixed(2)} / ${constants.CURRENT_TOTAL_MAX}</span>
          </div>
          <div class="stat-strip">
            <div class="stat-item"><span class="stat-label">Current %</span><span class="stat-value tabular">${curPct.toFixed(2)}%</span></div>
            <div class="stat-item"><span class="stat-label">Target %</span><span class="stat-value is-accent tabular">${tp.toFixed(2)}%</span></div>
            <div class="stat-item"><span class="stat-label">Needed 5th Year</span><span class="stat-value tabular">${req5th.toFixed(2)} / ${constants.FIFTH_YEAR_TOTAL_MAX} (${req5thPct.toFixed(1)}%)</span></div>
            <div class="stat-item"><span class="stat-label">Needed Remaining</span><span class="stat-value tabular">${reqRem.toFixed(2)} / ${constants.REMAINING_5TH_YEAR_MAX} (${reqRemPct.toFixed(1)}%)</span></div>
          </div>
          <div class="compare-delta ${badgeClass}" style="margin-top:12px;padding:12px;border-radius:8px;">${verdict}</div>
        </section>`;
      }

      // Distance mode card
      if (mode === "distance") {
        if (total === null) {
          errBox.textContent = "Incomplete total score for this student — cannot calculate distance.";
          errBox.style.display = "block";
          return;
        }
        const avg = valid_totals.reduce((a, b) => a + b, 0) / valid_totals.length;
        const maxTot = Math.max(...valid_totals);
        const pctile = Math.round((valid_totals.filter((v) => v < total).length / valid_totals.length) * 100);
        const diffAvg = total - avg;
        const diffTop = maxTot - total;

        html += `
        <section class="panel">
          <div class="student-heading-row">
            <h2 class="student-name" dir="auto">${esc(studentName)}</h2>
            <span class="mono-badge tabular">PERCENTILE ${pctile}%</span>
          </div>
          <div class="stat-strip">
            <div class="stat-item"><span class="stat-label">Your Total</span><span class="stat-value is-accent tabular">${total.toFixed(2)}</span></div>
            <div class="stat-item"><span class="stat-label">Class Average</span><span class="stat-value tabular">${avg.toFixed(2)} (${((avg / constants.CURRENT_TOTAL_MAX) * 100).toFixed(2)}%)</span></div>
            <div class="stat-item"><span class="stat-label">Vs Average</span><span class="stat-value tabular">${diffAvg >= 0 ? "+" : ""}${diffAvg.toFixed(2)} pts</span></div>
            <div class="stat-item"><span class="stat-label">Gap to #1</span><span class="stat-value tabular">-${diffTop.toFixed(2)} pts</span></div>
          </div>
        </section>`;
      }

      // Main Student Summary & Breakdown Table
      const pctDisp = raw.PERCENTAGE !== null && raw.PERCENTAGE !== undefined ? fmtVal("PERCENTAGE", raw.PERCENTAGE) : "-";
      html += `
      <section class="panel">
        <div class="student-heading-row">
          <h2 class="student-name" dir="auto">${esc(studentName)}</h2>
          <span class="mono-badge tabular">ID ${esc(sid)} | ${esc(raw.PROGRAM || "")}</span>
        </div>
        <div class="stat-strip">
          <div class="stat-item"><span class="stat-label">Total Rank</span><span class="stat-value is-accent tabular">${totalRank !== null ? "#" + totalRank : "-"}</span></div>
          <div class="stat-item"><span class="stat-label">Percentage</span><span class="stat-value tabular">${pctDisp}</span></div>
          <div class="stat-item"><span class="stat-label">Total (of ${constants.CURRENT_TOTAL_MAX})</span><span class="stat-value tabular">${total !== null ? total.toFixed(2) : "-"}</span></div>
          <div class="stat-item"><span class="stat-label">5th Year Work (of ${constants.FIFTH_YEAR_WORK_MAX})</span><span class="stat-value tabular">${fifthWork !== null ? fifthWork.toFixed(2) : "-"}</span></div>
        </div>
        <div class="table-wrap-compact">
          <h3 class="section-heading">Academic Breakdown</h3>
          <div class="table-frame is-compact">
            <div class="data-scroll-x">
              <table class="data-table">
                <thead><tr><th>Subject / Metric</th><th style="text-align:center;">Score / Rank</th></tr></thead>
                <tbody>`;

      const dispMap = constants.SUBJECT_DISPLAY_MAP;
      for (const [k, v] of Object.entries(raw)) {
        if (k === "ID" || k === "NAME") continue;
        const cleanKey = dispMap[k] || k.trim();
        const rCls = getRowClass(cleanKey);
        html += `<tr class="${rCls}"><td class="subject-cell">${esc(cleanKey)}</td><td class="mark-cell tabular">${esc(fmtVal(cleanKey, v))}</td></tr>`;
      }
      html += `</tbody></table></div></div></div></section>`;

      // Charts containers
      html += `<section class="charts-stack" aria-label="Performance charts">`;
      if (total !== null) {
        html += `<div class="panel"><h3 class="section-heading">Score Distribution with Student Highlighted</h3><div style="height:300px;"><canvas id="chartHist"></canvas></div></div>`;
      }
      if (fifthWork !== null) {
        html += `<div class="panel"><h3 class="section-heading">5th Year &amp; Degree Progress</h3><div style="height:220px;"><canvas id="chartProgress"></canvas></div></div>`;
      }
      const rankKeys = [
        ["FIRST YEAR RANK", "FIRST YEAR"],
        ["SECOND YEAR RANK C", "SECOND YEAR"],
        ["THIRD YEAR RANK C", "THIRD YEAR"],
        ["FOURTH YEAR RANK C", "FOURTH YEAR"],
        ["FIFTH YEAR WORK RANK C", "5TH YEAR WORK"],
      ];
      const rankPts = rankKeys.filter(([col]) => typeof ranks[col] === "number").map(([col, lbl]) => ({ label: lbl, val: ranks[col] }));
      if (rankPts.length > 0) {
        html += `<div class="panel"><h3 class="section-heading">Cumulative Progress Based on Class Rank</h3><div style="height:300px;"><canvas id="chartRank"></canvas></div></div>`;
      }
      html += `</section>`;

      resultsArea.innerHTML = html;

      // Render Chart.js charts
      if (total !== null && window.Chart) {
        const minV = Math.min(...valid_totals);
        const maxV = Math.max(...valid_totals);
        const bins = 20;
        const step = (maxV - minV) / bins || 1;
        const counts = new Array(bins).fill(0);
        const labels = [];
        const bgColors = [];
        for (let b = 0; b < bins; b++) {
          const lo = minV + b * step;
          const hi = lo + step;
          labels.push(`${Math.round(lo)}-${Math.round(hi)}`);
          const inBin = total >= lo && (b === bins - 1 ? total <= hi : total < hi);
          bgColors.push(inBin ? "rgba(255, 152, 0, 0.85)" : "rgba(102, 179, 255, 0.7)");
        }
        valid_totals.forEach((v) => {
          let idx = Math.floor((v - minV) / step);
          if (idx >= bins) idx = bins - 1;
          if (idx < 0) idx = 0;
          counts[idx]++;
        });
        activeCharts.push(
          new Chart(document.getElementById("chartHist"), {
            type: "bar",
            data: { labels, datasets: [{ label: "Students", data: counts, backgroundColor: bgColors, borderColor: "#2b5b84", borderWidth: 1 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
          })
        );
      }

      if (fifthWork !== null && window.Chart) {
        const datasets = [
          { label: `5th Year Work (${fifthWork.toFixed(1)}/${constants.FIFTH_YEAR_WORK_MAX})`, data: [fifthWork], backgroundColor: "#4caf50" },
          { label: `Work Lost (${Math.max(0, constants.FIFTH_YEAR_WORK_MAX - fifthWork).toFixed(1)})`, data: [Math.max(0, constants.FIFTH_YEAR_WORK_MAX - fifthWork)], backgroundColor: "#ef5350" },
          { label: `Remaining Finals (${constants.REMAINING_5TH_YEAR_MAX})`, data: [constants.REMAINING_5TH_YEAR_MAX], backgroundColor: "#42a5f5" },
        ];
        activeCharts.push(
          new Chart(document.getElementById("chartProgress"), {
            type: "bar",
            data: { labels: ["5th Year (1245)"], datasets },
            options: {
              indexAxis: "y",
              responsive: true,
              maintainAspectRatio: false,
              scales: { x: { stacked: true, max: constants.FIFTH_YEAR_TOTAL_MAX }, y: { stacked: true } },
            },
          })
        );
      }

      if (rankPts.length > 0 && window.Chart) {
        activeCharts.push(
          new Chart(document.getElementById("chartRank"), {
            type: "line",
            data: {
              labels: rankPts.map((p) => p.label),
              datasets: [{
                label: "Cumulative Class Rank",
                data: rankPts.map((p) => p.val),
                borderColor: "#2161A8",
                backgroundColor: "rgba(33, 97, 168, 0.15)",
                borderWidth: 3,
                pointRadius: 6,
                tension: 0.15,
              }],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              scales: { y: { reverse: true, title: { display: true, text: "Cumulative Rank (Lower is Better)" } } },
            },
          })
        );
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sid = sidInput.value.trim();
      if (!sid) return;
      renderStudent(sid, targetInput ? targetInput.value.trim() : "");
    });

    const urlId = params.get("id");
    if (urlId) {
      sidInput.value = urlId;
      renderStudent(urlId, params.get("target") || "");
    }
  };

  /* ── RESIDENCY MATCHING PAGE ───────────────────────────────────── */
  window.initCliniqResidency = async function () {
    const params = new URLSearchParams(window.location.search);
    const year = ["2024", "2025", "2026"].includes(params.get("year")) ? params.get("year") : "2026";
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
          <td dir="auto">${esc(row.HOSPITAL || "-")}</td>
          <td><span class="status-pill ${pillCls}" dir="auto">${esc(st || "-")}</span></td>
          <td dir="auto">${esc(row.NOTES || "-")}</td>
        </tr>`;
      })
      .join("");
  };

  /* ── RESIDENCY PREDICTION PAGE ─────────────────────────────────── */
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

      const grouped = new Map();
      for (const r of resData.pred_records) {
        const key = `${r.specialty}|||${r.hospital}|||${r.has_post ? 1 : 0}`;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(r);
      }

      const postPreds = [];
      const nopostPreds = [];
      for (const [key, grp] of grouped.entries()) {
        const [specialty, hospital, hasPostStr] = key.split("|||");
        const hasPost = hasPostStr === "1";
        const ranks = grp.map((g) => g.rank);
        const minR = Math.min(...ranks);
        const maxR = Math.max(...ranks);
        const prob = calcProb(rank, minR, maxR);
        if (prob <= 0) continue;
        const years = [...new Set(grp.map((g) => g.year))].sort().join(", ");
        const item = { specialty, hospital, hasPost, minR, maxR, count: grp.length, years, prob };
        if (hasPost) postPreds.push(item);
        else nopostPreds.push(item);
      }

      postPreds.sort((a, b) => b.prob - a.prob || a.minR - b.minR);
      nopostPreds.sort((a, b) => b.prob - a.prob || a.minR - b.minR);

      const highCnt = postPreds.filter((p) => p.prob >= 60).length + nopostPreds.filter((p) => p.prob >= 60).length;

      function renderPredTable(title, list) {
        if (!list.length) return `<p class="panel-subtitle">No matching tracks found for ${title}.</p>`;
        return `
        <h3 class="section-heading" style="margin-top:20px;">${title} (${list.length})</h3>
        <div class="table-frame is-directory"><div class="data-scroll-x">
          <table class="data-table">
            <thead><tr><th>Specialty</th><th>Hospital</th><th>Rank Range</th><th>Cohorts</th><th>Probability</th></tr></thead>
            <tbody>${list.map((p) => {
              const badge = p.prob >= 75 ? "is-post" : p.prob >= 45 ? "is-waiting" : "is-absent";
              return `<tr>
                <td class="subject-cell" dir="auto">${esc(p.specialty)}</td>
                <td dir="auto">${esc(p.hospital)}</td>
                <td class="tabular">#${p.minR} – #${p.maxR} (${p.count})</td>
                <td class="tabular">${esc(p.years)}</td>
                <td><span class="status-pill ${badge} tabular">${p.prob}%</span></td>
              </tr>`;
            }).join("")}</tbody>
          </table>
        </div></div>`;
      }

      outBox.innerHTML = `
      <section class="panel">
        <div class="student-heading-row">
          <h2 class="student-name" dir="auto">${esc(rec.raw.NAME)}</h2>
          <span class="mono-badge tabular">ID ${esc(sid)} | COHORTS 2024, 2025, 2026</span>
        </div>
        <div class="stat-strip">
          <div class="stat-item"><span class="stat-label">Current Rank</span><span class="stat-value is-accent tabular">#${rank}</span></div>
          <div class="stat-item"><span class="stat-label">With Post Tracks</span><span class="stat-value tabular">${postPreds.length}</span></div>
          <div class="stat-item"><span class="stat-label">Without Post Tracks</span><span class="stat-value tabular">${nopostPreds.length}</span></div>
          <div class="stat-item"><span class="stat-label">High Chance (&gt;= 60%)</span><span class="stat-value tabular">${highCnt}</span></div>
        </div>
        ${renderPredTable("With Post (بوست)", postPreds)}
        ${renderPredTable("Without Post (بدون بوست)", nopostPreds)}
      </section>`;
    });
  };
})();
