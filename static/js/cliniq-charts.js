/* CliniQ Ranking — Theme-Adaptive Interactive HiDPI Canvas Charts */
(function () {
  "use strict";

  const chartRegistry = new Map();

  function hslVar(cs, name, fallback) {
    const raw = cs.getPropertyValue(name).trim();
    return raw ? `hsl(${raw})` : fallback;
  }

  function hslVarAlpha(cs, name, alpha, fallback) {
    const raw = cs.getPropertyValue(name).trim();
    return raw ? `hsl(${raw} / ${alpha})` : fallback;
  }

  function getThemeColors() {
    const cs = getComputedStyle(document.documentElement);
    const isDark = document.documentElement.classList.contains("dark");
    return {
      isDark,
      bg: hslVar(cs, "--card", isDark ? "#0f172a" : "#ffffff"),
      text: hslVar(cs, "--card-foreground", isDark ? "#f1f5f9" : "#0f172a"),
      muted: hslVar(cs, "--muted-foreground", isDark ? "#94a3b8" : "#64748b"),
      grid: hslVarAlpha(cs, "--border", isDark ? 0.45 : 0.6, isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)"),
      border: hslVar(cs, "--border", isDark ? "rgba(255,255,255,0.2)" : "rgba(15,23,42,0.2)"),
      bar: hslVar(cs, "--primary-400", isDark ? "#3b82f6" : "#66b3ff"),
      barHi: "#f59e0b",
      avgLine: hslVar(cs, "--foreground", isDark ? "#e2e8f0" : "#111827"),
      rankLine: hslVar(cs, "--foreground", isDark ? "#e2e8f0" : "#111827"),
      boxBg: hslVar(cs, "--card", isDark ? "#1e293b" : "#ffffff"),
      legendBg: hslVarAlpha(cs, "--popover", 0.94, isDark ? "rgba(15,23,42,0.92)" : "rgba(255,255,255,0.94)"),
    };
  }

  function setupCanvas(canvas, cssW, cssH, theme) {
    const dpr = Math.max(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    canvas.style.maxWidth = cssW + "px";
    canvas.style.display = "block";
    canvas.style.margin = "0 auto";
    canvas.style.background = theme.bg;
    canvas.style.borderRadius = "10px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, cssW, cssH);
    return ctx;
  }

  function niceTicks(minVal, maxVal, targetCount) {
    const range = maxVal - minVal || 1;
    const rough = range / targetCount;
    const mag = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / mag;
    let step;
    if (norm <= 1) step = 1 * mag;
    else if (norm <= 2) step = 2 * mag;
    else if (norm <= 2.5) step = 2.5 * mag;
    else if (norm <= 5) step = 5 * mag;
    else step = 10 * mag;
    const start = Math.ceil(minVal / step) * step;
    const ticks = [];
    for (let v = start; v <= maxVal + step * 0.001; v += step) {
      ticks.push(Math.round(v * 100) / 100);
    }
    return ticks;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function ensureTooltip(canvas) {
    const parent = canvas.parentElement;
    if (!parent) return null;
    let tip = parent.querySelector(".chart-tooltip");
    if (!tip) {
      tip = document.createElement("div");
      tip.className = "chart-tooltip tabular";
      parent.appendChild(tip);
    }
    return tip;
  }

  /* ── 1. Score Distribution Histogram (Theme-Adaptive + Hover Tooltip) */
  function renderScoreDistribution(canvas, scores, studentScore, currentTotalMax, hoverBin) {
    const theme = getThemeColors();
    const W = 820, H = 460;
    const ctx = setupCanvas(canvas, W, H, theme);
    const pad = { top: 46, right: 28, bottom: 54, left: 68 };
    const pw = W - pad.left - pad.right;
    const ph = H - pad.top - pad.bottom;

    const minV = Math.min(...scores);
    const maxV = Math.max(...scores);
    const bins = 20;
    const span = maxV - minV || 1;
    const binW = span / bins;
    const counts = new Array(bins).fill(0);
    for (const v of scores) {
      let i = Math.floor((v - minV) / binW);
      if (i >= bins) i = bins - 1;
      if (i < 0) i = 0;
      counts[i]++;
    }
    const maxCount = Math.max(...counts, 1);
    const yMax = Math.ceil(maxCount * 1.1);
    const xPad = span * 0.04;
    const xMin = minV - xPad;
    const xMax = maxV + xPad;

    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const avgPct = (avgScore / currentTotalMax) * 100;
    const diffPct = ((Math.abs(studentScore - avgScore) / currentTotalMax) * 100).toFixed(1);

    const sx = (v) => pad.left + ((v - xMin) / (xMax - xMin)) * pw;
    const sy = (c) => pad.top + ph - (c / yMax) * ph;

    // Subtle horizontal grid
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    for (const t of niceTicks(0, yMax, 5)) {
      if (t <= 0 || t > yMax) continue;
      const ty = sy(t);
      ctx.beginPath();
      ctx.moveTo(pad.left, ty);
      ctx.lineTo(pad.left + pw, ty);
      ctx.stroke();
    }

    // Bars
    const binBoxes = [];
    for (let i = 0; i < bins; i++) {
      const lo = minV + i * binW;
      const hi = lo + binW;
      const x1 = sx(lo);
      const x2 = sx(hi);
      const y1 = sy(counts[i]);
      const isStu = studentScore >= lo && (i === bins - 1 ? studentScore <= hi : studentScore < hi);
      const isHov = hoverBin === i;
      ctx.fillStyle = isHov ? (isStu ? "#fb923c" : "#38bdf8") : isStu ? theme.barHi : theme.bar;
      ctx.globalAlpha = isHov ? 1 : theme.isDark ? 0.85 : 0.88;
      ctx.fillRect(x1 + 0.5, y1, Math.max(1, x2 - x1 - 1), pad.top + ph - y1);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = theme.isDark ? "rgba(15,23,42,0.7)" : "rgba(15,23,42,0.72)";
      ctx.lineWidth = isHov ? 1.8 : 0.9;
      ctx.strokeRect(x1 + 0.5, y1, Math.max(1, x2 - x1 - 1), pad.top + ph - y1);
      binBoxes.push({ i, x1, x2, lo, hi, count: counts[i], isStu });
    }

    // Student Score line (orange solid)
    const xStu = sx(studentScore);
    ctx.save();
    ctx.strokeStyle = "#ff8c00";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(xStu, pad.top);
    ctx.lineTo(xStu, pad.top + ph);
    ctx.stroke();
    ctx.restore();

    // Class Average line (dashed)
    const xAvg = sx(avgScore);
    ctx.save();
    ctx.strokeStyle = theme.avgLine;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(xAvg, pad.top);
    ctx.lineTo(xAvg, pad.top + ph);
    ctx.stroke();
    ctx.restore();

    // Gap line & red percentage
    const yGap = pad.top + ph * 0.28;
    ctx.save();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(Math.min(xAvg, xStu), yGap);
    ctx.lineTo(Math.max(xAvg, xStu), yGap);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(`${diffPct}%`, (xAvg + xStu) / 2, yGap - 6);

    // Axes frame
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(pad.left, pad.top, pw, ph);

    // X ticks
    ctx.fillStyle = theme.muted;
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const t of niceTicks(xMin, xMax, 7)) {
      const tx = sx(t);
      if (tx < pad.left || tx > pad.left + pw) continue;
      ctx.fillText(Math.round(t), tx, pad.top + ph + 8);
    }

    // Y ticks
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const t of niceTicks(0, yMax, 5)) {
      if (t < 0 || t > yMax) continue;
      ctx.fillText(Math.round(t), pad.left - 8, sy(t));
    }

    // Labels & Title
    ctx.fillStyle = theme.text;
    ctx.font = "12.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Scores", pad.left + pw / 2, H - 22);

    ctx.save();
    ctx.translate(18, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Number of Students", 0, 0);
    ctx.restore();

    ctx.font = "bold 14.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("Score Distribution with Student Highlighted", pad.left + pw / 2, pad.top - 14);

    // Legend
    const legendItems = [
      { color: "#ff8c00", dash: [], text: `Student Score: ${studentScore.toFixed(2)}` },
      { color: theme.avgLine, dash: [6, 4], text: `Class Average (${avgPct.toFixed(2)}%)` },
      { color: "#ef4444", dash: [6, 4], text: "% above/below average" },
    ];
    const lx = pad.left + 12, ly = pad.top + 12, lw = 232, lh = 68;
    ctx.fillStyle = theme.legendBg;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    roundRect(ctx, lx, ly, lw, lh, 7);
    ctx.fill();
    ctx.stroke();
    legendItems.forEach((it, idx) => {
      const yy = ly + 16 + idx * 19;
      ctx.save();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = 2.2;
      ctx.setLineDash(it.dash);
      ctx.beginPath();
      ctx.moveTo(lx + 10, yy);
      ctx.lineTo(lx + 34, yy);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = theme.text;
      ctx.font = "11.5px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(it.text, lx + 42, yy);
    });

    return { W, H, binBoxes, pad };
  }

  window.drawScoreDistribution = function (canvas, scores, studentScore, currentTotalMax) {
    let state = renderScoreDistribution(canvas, scores, studentScore, currentTotalMax, -1);
    const tip = ensureTooltip(canvas);
    const isAr = () => document.documentElement.lang === "ar";

    const redraw = (hover = -1) => {
      state = renderScoreDistribution(canvas, scores, studentScore, currentTotalMax, hover);
    };
    chartRegistry.set(canvas, () => redraw(-1));

    canvas.onpointermove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * state.W;
      const box = state.binBoxes.find((b) => x >= b.x1 && x <= b.x2);
      if (box && tip) {
        redraw(box.i);
        const pct = ((box.count / scores.length) * 100).toFixed(1);
        const you = box.isStu ? (isAr() ? " • موقعك هنا" : " • You") : "";
        tip.innerHTML = `<strong>${Math.round(box.lo)} – ${Math.round(box.hi)}</strong>${you}<br>${box.count} ${isAr() ? "طالب" : "students"} (${pct}%)`;
        tip.style.left = e.clientX - canvas.parentElement.getBoundingClientRect().left + "px";
        tip.style.top = e.clientY - canvas.parentElement.getBoundingClientRect().top + "px";
        tip.classList.add("is-visible");
      } else if (tip) {
        tip.classList.remove("is-visible");
        redraw(-1);
      }
    };
    canvas.onpointerleave = () => {
      if (tip) tip.classList.remove("is-visible");
      redraw(-1);
    };
  };

  /* ── 2. Cumulative Rank Progress (Theme-Adaptive + Hover Tooltip) ─ */
  function renderRankProgress(canvas, points, hoverIdx) {
    const theme = getThemeColors();
    const W = 860, H = 450;
    const ctx = setupCanvas(canvas, W, H, theme);
    const pad = { top: 48, right: 48, bottom: 52, left: 72 };
    const pw = W - pad.left - pad.right;
    const ph = H - pad.top - pad.bottom;

    const vals = points.map((p) => p.val);
    const vMin = Math.min(...vals);
    const vMax = Math.max(...vals);
    const vSpan = Math.max(vMax - vMin, 20);
    const yTop = Math.max(1, vMin - vSpan * 0.18);
    const yBot = vMax + vSpan * 0.18;

    const sx = (i) =>
      points.length === 1 ? pad.left + pw / 2 : pad.left + (i / (points.length - 1)) * pw;
    const sy = (v) => pad.top + ((v - yTop) / (yBot - yTop)) * ph;

    // Grid
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    const yTicks = niceTicks(yTop, yBot, 6);
    for (const t of yTicks) {
      const ty = sy(t);
      if (ty < pad.top || ty > pad.top + ph) continue;
      ctx.beginPath();
      ctx.moveTo(pad.left, ty);
      ctx.lineTo(pad.left + pw, ty);
      ctx.stroke();
    }
    for (let i = 0; i < points.length; i++) {
      ctx.beginPath();
      ctx.moveTo(sx(i), pad.top);
      ctx.lineTo(sx(i), pad.top + ph);
      ctx.stroke();
    }

    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(pad.left, pad.top, pw, ph);

    // Subtle area fill under line
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(sx(i), sy(p.val));
      else ctx.lineTo(sx(i), sy(p.val));
    });
    ctx.lineTo(sx(points.length - 1), pad.top + ph);
    ctx.lineTo(sx(0), pad.top + ph);
    ctx.closePath();
    ctx.fillStyle = theme.isDark ? "rgba(59,130,246,0.12)" : "rgba(33,97,168,0.07)";
    ctx.fill();

    // Main line
    ctx.strokeStyle = theme.rankLine;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(sx(i), sy(p.val));
      else ctx.lineTo(sx(i), sy(p.val));
    });
    ctx.stroke();

    // Delta badges
    for (let i = 1; i < points.length; i++) {
      const change = points[i - 1].val - points[i].val;
      const improved = change > 0;
      const same = change === 0;
      const col = same ? theme.muted : improved ? "#10b981" : "#ef4444";
      const txt = same ? "— 0" : improved ? `⬆ +${Math.abs(Math.round(change))}` : `⬇ ${Math.abs(Math.round(change))}`;
      const mx = (sx(i - 1) + sx(i)) / 2;
      const my = (sy(points[i - 1].val) + sy(points[i].val)) / 2 - 22;
      ctx.font = "bold 11.5px system-ui, sans-serif";
      const tw = ctx.measureText(txt).width + 14;
      const th = 22;
      ctx.fillStyle = theme.boxBg;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      roundRect(ctx, mx - tw / 2, my - th / 2, tw, th, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(txt, mx, my + 0.5);
    }

    // Rank boxes
    const coords = [];
    for (let i = 0; i < points.length; i++) {
      const px = sx(i);
      const py = sy(points[i].val);
      const isHov = hoverIdx === i;
      const lbl = String(Math.round(points[i].val));
      ctx.font = "bold 14px 'JetBrains Mono', monospace";
      const bw = Math.max(ctx.measureText(lbl).width + 18, 44);
      const bh = 30;
      ctx.fillStyle = isHov ? "#2161a8" : theme.boxBg;
      ctx.strokeStyle = isHov ? "#2161a8" : theme.rankLine;
      ctx.lineWidth = isHov ? 2.2 : 1.6;
      roundRect(ctx, px - bw / 2, py - bh / 2, bw, bh, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isHov ? "#ffffff" : theme.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(lbl, px, py + 0.5);
      coords.push({ i, px, py, p: points[i] });
    }

    // X labels
    ctx.fillStyle = theme.text;
    ctx.font = "bold 11.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    points.forEach((p, i) => ctx.fillText(p.label, sx(i), pad.top + ph + 12));

    // Y ticks
    ctx.fillStyle = theme.muted;
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const t of yTicks) {
      const ty = sy(t);
      if (ty < pad.top || ty > pad.top + ph) continue;
      ctx.fillText(Math.round(t), pad.left - 10, ty);
    }

    ctx.save();
    ctx.translate(18, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = theme.text;
    ctx.font = "12.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Cumulative Rank", 0, 0);
    ctx.restore();

    ctx.fillStyle = theme.text;
    ctx.font = "bold 14.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("Cumulative Progress Based on Class Rank", pad.left + pw / 2, pad.top - 14);

    return { W, H, coords };
  }

  window.drawRankProgress = function (canvas, points) {
    let state = renderRankProgress(canvas, points, -1);
    const tip = ensureTooltip(canvas);
    const redraw = (hover = -1) => { state = renderRankProgress(canvas, points, hover); };
    chartRegistry.set(canvas, () => redraw(-1));

    canvas.onpointermove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * state.W;
      const y = ((e.clientY - rect.top) / rect.height) * state.H;
      const hit = state.coords.find((c) => Math.abs(x - c.px) < 42 && Math.abs(y - c.py) < 36);
      if (hit && tip) {
        redraw(hit.i);
        const diff = hit.i > 0 ? points[hit.i - 1].val - hit.p.val : null;
        const diffStr = diff === null ? "" : `<br>${diff > 0 ? "▲ +" + diff : diff < 0 ? "▼ " + Math.abs(diff) : "— 0"} vs prev`;
        tip.innerHTML = `<strong>${hit.p.label}</strong><br>Rank #${Math.round(hit.p.val)}${diffStr}`;
        tip.style.left = e.clientX - canvas.parentElement.getBoundingClientRect().left + "px";
        tip.style.top = e.clientY - canvas.parentElement.getBoundingClientRect().top + "px";
        tip.classList.add("is-visible");
      } else if (tip) {
        tip.classList.remove("is-visible");
        redraw(-1);
      }
    };
    canvas.onpointerleave = () => {
      if (tip) tip.classList.remove("is-visible");
      redraw(-1);
    };
  };

  /* ── 3. 5th Year & Overall Degree Progress (Theme-Adaptive 2-Panel) */
  function drawLegendGrid(ctx, items, cx, yStart, maxW, theme) {
    const colW = Math.min(maxW / 2, 320);
    const startX = cx - colW;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    items.forEach((it, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * colW + 10;
      const y = yStart + row * 20;
      if (it.line) {
        ctx.save();
        ctx.strokeStyle = it.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 22, y);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = it.color;
        roundRect(ctx, x, y - 6, 20, 12, 3);
        ctx.fill();
      }
      ctx.fillStyle = theme.text;
      ctx.fillText(it.text, x + 28, y + 0.5);
    });
  }

  function renderRemaining5thYearPlot(canvas, opts) {
    const theme = getThemeColors();
    const {
      fifthWork, currentTotal, requiredRemaining = null, targetPercentage = null,
      workMax = 538, fifthTotalMax = 1245, remMax = 707, currentTotalMax = 4168, grandTotalMax = 4875,
    } = opts;

    const hasTotal = typeof currentTotal === "number" && !isNaN(currentTotal);
    const W = 860, H = hasTotal ? 440 : 225;
    const ctx = setupCanvas(canvas, W, H, theme);

    const drawBarPanel = (topY, maxVal, segments, marker, title, xLabel, legendItems) => {
      const padL = 36, padR = 36, barH = 54;
      const pw = W - padL - padR;
      const barY = topY + 34;
      const sx = (v) => padL + (Math.min(Math.max(v, 0), maxVal) / maxVal) * pw;

      ctx.fillStyle = theme.text;
      ctx.font = "bold 13.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(title, padL + pw / 2, barY - 10);

      ctx.fillStyle = theme.isDark ? "rgba(255,255,255,0.06)" : "#f1f5f9";
      roundRect(ctx, padL, barY, pw, barH, 8);
      ctx.fill();

      ctx.save();
      roundRect(ctx, padL, barY, pw, barH, 8);
      ctx.clip();
      let left = 0;
      for (const seg of segments) {
        if (seg.val <= 0) continue;
        const x1 = sx(left), x2 = sx(left + seg.val);
        ctx.fillStyle = seg.color;
        ctx.fillRect(x1, barY, x2 - x1, barH);
        left += seg.val;
      }
      ctx.restore();

      if (marker && marker.val >= 0 && marker.val <= maxVal) {
        const mx = sx(marker.val);
        ctx.save();
        ctx.strokeStyle = marker.color;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(mx, barY - 5);
        ctx.lineTo(mx, barY + barH + 5);
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1.1;
      roundRect(ctx, padL, barY, pw, barH, 8);
      ctx.stroke();

      ctx.fillStyle = theme.muted;
      ctx.font = "11px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const t of niceTicks(0, maxVal, 6)) {
        if (t < 0 || t > maxVal) continue;
        ctx.fillText(Math.round(t), sx(t), barY + barH + 7);
      }

      ctx.fillStyle = theme.text;
      ctx.font = "11.5px system-ui, sans-serif";
      ctx.fillText(xLabel, padL + pw / 2, barY + barH + 24);
      drawLegendGrid(ctx, legendItems, padL + pw / 2, barY + barH + 52, pw, theme);
    };

    if (remMax <= 0) {
      const fLost = Math.max(0, fifthTotalMax - fifthWork);
      const passLine = 0.6 * fifthTotalMax;
      const passColor = theme.isDark ? "#cbd5e1" : "#334155";
      const segs1 = [
        { val: fifthWork, color: "#14b8a6" },
        { val: fLost, color: "#f87171" },
      ];
      const leg1 = [
        { color: "#14b8a6", text: `5th Year Earned: ${fifthWork.toFixed(2)}` },
        { color: "#f87171", text: `5th Year Lost: ${fLost.toFixed(2)}` },
        { color: passColor, line: true, text: `60% Pass (${Math.round(passLine)})` },
      ];
      drawBarPanel(
        14, fifthTotalMax, segs1, { val: passLine, color: passColor },
        `5th Year Final: ${fifthWork.toFixed(2)} / ${fifthTotalMax} (${((fifthWork / fifthTotalMax) * 100).toFixed(2)}%)`,
        `Marks (out of ${fifthTotalMax})`, leg1
      );

      if (hasTotal) {
        const totLost = Math.max(0, grandTotalMax - currentTotal);
        const segs2 = [
          { val: currentTotal, color: "#22c55e" },
          { val: totLost, color: "#f87171" },
        ];
        const leg2 = [
          { color: "#22c55e", text: `Final Cumulative Total: ${currentTotal.toFixed(2)} / ${grandTotalMax}` },
          { color: "#f87171", text: `Total Lost: ${totLost.toFixed(2)}` },
        ];
        let marker2 = null;
        if (targetPercentage !== null && !isNaN(targetPercentage)) {
          const targetMarks = (targetPercentage / 100) * grandTotalMax;
          const tCol = theme.isDark ? "#c084fc" : "#7e22ce";
          marker2 = { val: targetMarks, color: tCol };
          leg2.push({ color: tCol, line: true, text: `Target ${targetPercentage.toFixed(2)}% (${targetMarks.toFixed(1)})` });
        }
        drawBarPanel(
          228, grandTotalMax, segs2, marker2,
          `Overall 5-Year Degree: ${currentTotal.toFixed(2)} / ${grandTotalMax} (${((currentTotal / grandTotalMax) * 100).toFixed(2)}%)`,
          `Marks (out of ${grandTotalMax})`, leg2
        );
      }
      return;
    }

    const workLost = Math.max(0, workMax - fifthWork);
    const segs1 = [
      { val: fifthWork, color: "#14b8a6" },
      { val: workLost, color: "#f87171" },
    ];
    const leg1 = [
      { color: "#14b8a6", text: `5th Year Work Earned: ${fifthWork.toFixed(2)}` },
      { color: "#f87171", text: `5th Year Work Lost: ${workLost.toFixed(2)}` },
    ];
    if (requiredRemaining === null) {
      segs1.push({ val: remMax, color: "#3b82f6" });
      leg1.push({ color: "#3b82f6", text: `Remaining 5th Year: ${remMax}` });
    } else if (requiredRemaining <= 0) {
      segs1.push({ val: remMax, color: "#22c55e" });
      leg1.push({ color: "#22c55e", text: `Remaining 5th Year: ${remMax} (Target Met)` });
    } else if (requiredRemaining <= remMax) {
      const margin = remMax - requiredRemaining;
      segs1.push({ val: requiredRemaining, color: "#f59e0b" });
      segs1.push({ val: margin, color: "#93c5fd" });
      leg1.push({ color: "#f59e0b", text: `Needed from Remaining: ${requiredRemaining.toFixed(2)}` });
      leg1.push({ color: "#93c5fd", text: `Remaining Buffer: ${margin.toFixed(2)}` });
    } else {
      segs1.push({ val: remMax, color: "#ef4444" });
      leg1.push({ color: "#ef4444", text: `Remaining Max: ${remMax} (Need ${requiredRemaining.toFixed(2)})` });
    }
    const passLine = 0.6 * fifthTotalMax;
    const passColor = theme.isDark ? "#cbd5e1" : "#334155";
    leg1.push({ color: passColor, line: true, text: `60% Pass (${Math.round(passLine)})` });

    drawBarPanel(
      14, fifthTotalMax, segs1, { val: passLine, color: passColor },
      `5th Year Progress: ${fifthWork.toFixed(2)}/${workMax} Earned | ${remMax} Remaining (Total ${fifthTotalMax})`,
      `Marks (out of ${fifthTotalMax})`, leg1
    );

    if (hasTotal) {
      const totLost = Math.max(0, currentTotalMax - currentTotal);
      const maxPossible = currentTotal + remMax;
      const maxPct = (maxPossible / grandTotalMax) * 100;
      const segs2 = [
        { val: currentTotal, color: "#22c55e" },
        { val: totLost, color: "#f87171" },
        { val: remMax, color: "#3b82f6" },
      ];
      const leg2 = [
        { color: "#22c55e", text: `Current Total: ${currentTotal.toFixed(2)}/${currentTotalMax}` },
        { color: "#f87171", text: `Lost So Far: ${totLost.toFixed(2)}` },
        { color: "#3b82f6", text: `Remaining 5th Year: ${remMax}` },
      ];
      let marker2 = null;
      if (targetPercentage !== null && !isNaN(targetPercentage)) {
        const targetMarks = (targetPercentage / 100) * grandTotalMax;
        const tCol = theme.isDark ? "#c084fc" : "#7e22ce";
        marker2 = { val: targetMarks, color: tCol };
        leg2.push({ color: tCol, line: true, text: `Target ${targetPercentage.toFixed(2)}% (${targetMarks.toFixed(1)})` });
      }
      drawBarPanel(
        228, grandTotalMax, segs2, marker2,
        `Overall Degree: Max Possible = ${maxPossible.toFixed(2)}/${grandTotalMax} (${maxPct.toFixed(2)}%)`,
        `Marks (out of ${grandTotalMax})`, leg2
      );
    }
  }

  window.drawRemaining5thYearPlot = function (canvas, opts) {
    renderRemaining5thYearPlot(canvas, opts);
    chartRegistry.set(canvas, () => renderRemaining5thYearPlot(canvas, opts));
  };

  window.redrawCliniqCharts = function () {
    for (const [canvas, fn] of chartRegistry.entries()) {
      if (document.body.contains(canvas)) fn();
      else chartRegistry.delete(canvas);
    }
  };

  // Automatically re-render charts whenever theme class changes on <html>
  const obs = new MutationObserver(() => {
    window.requestAnimationFrame(() => window.redrawCliniqCharts());
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
})();
