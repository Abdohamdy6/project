/* CliniQ Ranking — Pixel-faithful HiDPI Canvas Charts (mirroring app.py matplotlib plots) */
(function () {
  "use strict";

  function setupCanvas(canvas, cssW, cssH) {
    const dpr = Math.max(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    canvas.style.maxWidth = cssW + "px";
    canvas.style.display = "block";
    canvas.style.margin = "0 auto";
    canvas.style.background = "#ffffff";
    canvas.style.borderRadius = "8px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#ffffff";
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

  /* ── 1. Score Distribution Histogram ───────────────────────────── */
  window.drawScoreDistribution = function (canvas, scores, studentScore, currentTotalMax) {
    const W = 820, H = 480;
    const ctx = setupCanvas(canvas, W, H);
    const pad = { top: 46, right: 28, bottom: 56, left: 68 };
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
    const yMax = Math.ceil(maxCount * 1.08);
    const xPad = span * 0.04;
    const xMin = minV - xPad;
    const xMax = maxV + xPad;

    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const avgPct = (avgScore / currentTotalMax) * 100;
    const diffPct = ((Math.abs(studentScore - avgScore) / currentTotalMax) * 100).toFixed(1);

    const sx = (v) => pad.left + ((v - xMin) / (xMax - xMin)) * pw;
    const sy = (c) => pad.top + ph - (c / yMax) * ph;

    // Bars (#66b3ff, black border)
    ctx.lineWidth = 1;
    for (let i = 0; i < bins; i++) {
      const x1 = sx(minV + i * binW);
      const x2 = sx(minV + (i + 1) * binW);
      const y1 = sy(counts[i]);
      ctx.fillStyle = "#66b3ff";
      ctx.fillRect(x1, y1, x2 - x1, pad.top + ph - y1);
      ctx.strokeStyle = "#000000";
      ctx.strokeRect(x1, y1, x2 - x1, pad.top + ph - y1);
    }

    // Student Score line (orange solid)
    const xStu = sx(studentScore);
    ctx.save();
    ctx.strokeStyle = "#ff8c00";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xStu, pad.top);
    ctx.lineTo(xStu, pad.top + ph);
    ctx.stroke();
    ctx.restore();

    // Class Average line (black dashed)
    const xAvg = sx(avgScore);
    ctx.save();
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(xAvg, pad.top);
    ctx.lineTo(xAvg, pad.top + ph);
    ctx.stroke();
    ctx.restore();

    // Horizontal red dashed gap line at 70% height
    const yGap = pad.top + ph * 0.3;
    ctx.save();
    ctx.strokeStyle = "#d32f2f";
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(Math.min(xAvg, xStu), yGap);
    ctx.lineTo(Math.max(xAvg, xStu), yGap);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#d32f2f";
    ctx.font = "bold 12px 'IBM Plex Sans Arabic', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(`${diffPct}%`, (xAvg + xStu) / 2, yGap - 6);

    // Axes box
    ctx.strokeStyle = "#222222";
    ctx.lineWidth = 1.1;
    ctx.strokeRect(pad.left, pad.top, pw, ph);

    // X ticks
    ctx.fillStyle = "#222222";
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const t of niceTicks(xMin, xMax, 7)) {
      const tx = sx(t);
      if (tx < pad.left || tx > pad.left + pw) continue;
      ctx.beginPath();
      ctx.moveTo(tx, pad.top + ph);
      ctx.lineTo(tx, pad.top + ph + 5);
      ctx.stroke();
      ctx.fillText(Math.round(t), tx, pad.top + ph + 8);
    }

    // Y ticks
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const t of niceTicks(0, yMax, 6)) {
      if (t < 0 || t > yMax) continue;
      const ty = sy(t);
      ctx.beginPath();
      ctx.moveTo(pad.left - 5, ty);
      ctx.lineTo(pad.left, ty);
      ctx.stroke();
      ctx.fillText(Math.round(t), pad.left - 8, ty);
    }

    // Labels & Title
    ctx.fillStyle = "#111111";
    ctx.font = "13px system-ui, sans-serif";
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

    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("Score Distribution with Student Highlighted", pad.left + pw / 2, pad.top - 14);

    // Legend box (top-left inside plot)
    const legendItems = [
      { color: "#ff8c00", dash: [], text: `Student Score: ${studentScore.toFixed(2)}` },
      { color: "#000000", dash: [6, 4], text: `Class Average (${avgPct.toFixed(2)}%)` },
      { color: "#d32f2f", dash: [6, 4], text: "% above/below average" },
    ];
    const lx = pad.left + 12, ly = pad.top + 12, lw = 228, lh = 68;
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.strokeStyle = "#cccccc";
    ctx.lineWidth = 1;
    roundRect(ctx, lx, ly, lw, lh, 5);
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
      ctx.fillStyle = "#111111";
      ctx.font = "11.5px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(it.text, lx + 42, yy);
    });
  };

  /* ── 2. Cumulative Progress Based on Class Rank ────────────────── */
  window.drawRankProgress = function (canvas, points) {
    const W = 860, H = 460;
    const ctx = setupCanvas(canvas, W, H);
    const pad = { top: 48, right: 48, bottom: 52, left: 72 };
    const pw = W - pad.left - pad.right;
    const ph = H - pad.top - pad.bottom;

    const vals = points.map((p) => p.val);
    const vMin = Math.min(...vals);
    const vMax = Math.max(...vals);
    const vSpan = Math.max(vMax - vMin, 20);
    const yTop = Math.max(1, vMin - vSpan * 0.16); // Inverted: smaller rank = higher on chart
    const yBot = vMax + vSpan * 0.16;

    const sx = (i) =>
      points.length === 1 ? pad.left + pw / 2 : pad.left + (i / (points.length - 1)) * pw;
    const sy = (v) => pad.top + ((v - yTop) / (yBot - yTop)) * ph;

    // Grid
    ctx.strokeStyle = "#e0e0e0";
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
      const tx = sx(i);
      ctx.beginPath();
      ctx.moveTo(tx, pad.top);
      ctx.lineTo(tx, pad.top + ph);
      ctx.stroke();
    }

    // Plot border
    ctx.strokeStyle = "#333333";
    ctx.lineWidth = 1.1;
    ctx.strokeRect(pad.left, pad.top, pw, ph);

    // Main black line
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(sx(i), sy(p.val));
      else ctx.lineTo(sx(i), sy(p.val));
    });
    ctx.stroke();

    // Rank change badges between points
    for (let i = 1; i < points.length; i++) {
      const change = points[i - 1].val - points[i].val; // >0 means rank improved!
      const improved = change > 0;
      const same = change === 0;
      const col = same ? "#455a64" : improved ? "#1b873f" : "#c62828";
      const txt = same ? "— 0" : improved ? `⬆ +${Math.abs(Math.round(change))}` : `⬇ ${Math.abs(Math.round(change))}`;
      const mx = (sx(i - 1) + sx(i)) / 2;
      const my = (sy(points[i - 1].val) + sy(points[i].val)) / 2 - 22;

      ctx.font = "bold 11.5px system-ui, sans-serif";
      const tw = ctx.measureText(txt).width + 14;
      const th = 22;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      roundRect(ctx, mx - tw / 2, my - th / 2, tw, th, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(txt, mx, my + 0.5);
    }

    // Points + white rounded rank boxes
    for (let i = 0; i < points.length; i++) {
      const px = sx(i);
      const py = sy(points[i].val);
      const lbl = String(Math.round(points[i].val));
      ctx.font = "bold 14px 'JetBrains Mono', monospace";
      const bw = Math.max(ctx.measureText(lbl).width + 16, 40);
      const bh = 28;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 1.6;
      roundRect(ctx, px - bw / 2, py - bh / 2, bw, bh, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#000000";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(lbl, px, py + 0.5);
    }

    // X labels
    ctx.fillStyle = "#222222";
    ctx.font = "bold 11.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    points.forEach((p, i) => {
      ctx.fillText(p.label, sx(i), pad.top + ph + 12);
    });

    // Y ticks
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const t of yTicks) {
      const ty = sy(t);
      if (ty < pad.top || ty > pad.top + ph) continue;
      ctx.fillText(Math.round(t), pad.left - 10, ty);
    }

    // Y label & Title
    ctx.save();
    ctx.translate(18, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#111111";
    ctx.font = "13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Cumulative Rank", 0, 0);
    ctx.restore();

    ctx.fillStyle = "#111111";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("Cumulative Progress Based on Class Rank", pad.left + pw / 2, pad.top - 14);
  };

  /* ── 3. 5th Year & Overall Degree Progress (2-Panel Stacked Bars) ─ */
  function drawLegendGrid(ctx, items, cx, yStart, maxW) {
    const cols = 2;
    const colW = Math.min(maxW / 2, 310);
    const startX = cx - colW;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    items.forEach((it, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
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
        ctx.fillRect(x, y - 6, 20, 12);
      }
      ctx.fillStyle = "#222222";
      ctx.fillText(it.text, x + 28, y + 0.5);
    });
  }

  window.drawRemaining5thYearPlot = function (canvas, opts) {
    const {
      fifthWork,
      currentTotal,
      requiredRemaining = null,
      targetPercentage = null,
      workMax = 538,
      fifthTotalMax = 1245,
      remMax = 707,
      currentTotalMax = 4168,
      grandTotalMax = 4875,
    } = opts;

    const hasTotal = typeof currentTotal === "number" && !isNaN(currentTotal);
    const W = 860;
    const H = hasTotal ? 440 : 225;
    const ctx = setupCanvas(canvas, W, H);

    const drawBarPanel = (topY, maxVal, segments, marker, title, xLabel, legendItems) => {
      const padL = 36, padR = 36, barH = 56;
      const pw = W - padL - padR;
      const barY = topY + 34;
      const sx = (v) => padL + (Math.min(Math.max(v, 0), maxVal) / maxVal) * pw;

      // Title
      ctx.fillStyle = "#111111";
      ctx.font = "bold 13.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(title, padL + pw / 2, barY - 10);

      // Background
      ctx.fillStyle = "#f5f5f5";
      ctx.fillRect(padL, barY, pw, barH);

      // Segments
      let left = 0;
      for (const seg of segments) {
        if (seg.val <= 0) continue;
        const x1 = sx(left);
        const x2 = sx(left + seg.val);
        ctx.fillStyle = seg.color;
        ctx.fillRect(x1, barY, x2 - x1, barH);
        left += seg.val;
      }

      // Marker vertical dashed line
      if (marker && marker.val >= 0 && marker.val <= maxVal) {
        const mx = sx(marker.val);
        ctx.save();
        ctx.strokeStyle = marker.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(mx, barY - 4);
        ctx.lineTo(mx, barY + barH + 4);
        ctx.stroke();
        ctx.restore();
      }

      // Frame
      ctx.strokeStyle = "#333333";
      ctx.lineWidth = 1.1;
      ctx.strokeRect(padL, barY, pw, barH);

      // X ticks
      ctx.fillStyle = "#222222";
      ctx.font = "11px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const t of niceTicks(0, maxVal, 6)) {
        if (t < 0 || t > maxVal) continue;
        const tx = sx(t);
        ctx.beginPath();
        ctx.moveTo(tx, barY + barH);
        ctx.lineTo(tx, barY + barH + 5);
        ctx.stroke();
        ctx.fillText(Math.round(t), tx, barY + barH + 7);
      }

      // X label
      ctx.fillStyle = "#333333";
      ctx.font = "11.5px system-ui, sans-serif";
      ctx.fillText(xLabel, padL + pw / 2, barY + barH + 25);

      // Legend
      drawLegendGrid(ctx, legendItems, padL + pw / 2, barY + barH + 52, pw);
    };

    // Panel 1: 5th Year (0..1245)
    const workLost = Math.max(0, workMax - fifthWork);
    const segs1 = [
      { val: fifthWork, color: "#26a69a" },
      { val: workLost, color: "#ef9a9a" },
    ];
    const leg1 = [
      { color: "#26a69a", text: `5th Year Work Earned: ${fifthWork.toFixed(2)}` },
      { color: "#ef9a9a", text: `5th Year Work Lost: ${workLost.toFixed(2)}` },
    ];
    if (requiredRemaining === null) {
      segs1.push({ val: remMax, color: "#42a5f5" });
      leg1.push({ color: "#42a5f5", text: `Remaining 5th Year: ${remMax}` });
    } else if (requiredRemaining <= 0) {
      segs1.push({ val: remMax, color: "#66bb6a" });
      leg1.push({ color: "#66bb6a", text: `Remaining 5th Year: ${remMax} (Target Met)` });
    } else if (requiredRemaining <= remMax) {
      const margin = remMax - requiredRemaining;
      segs1.push({ val: requiredRemaining, color: "#ffa726" });
      segs1.push({ val: margin, color: "#90caf9" });
      leg1.push({ color: "#ffa726", text: `Needed from Remaining: ${requiredRemaining.toFixed(2)}` });
      leg1.push({ color: "#90caf9", text: `Remaining Buffer: ${margin.toFixed(2)}` });
    } else {
      segs1.push({ val: remMax, color: "#e53935" });
      leg1.push({ color: "#e53935", text: `Remaining Max: ${remMax} (Need ${requiredRemaining.toFixed(2)})` });
    }
    const passLine = 0.6 * fifthTotalMax;
    leg1.push({ color: "#37474f", line: true, text: `60% Pass (${Math.round(passLine)})` });

    drawBarPanel(
      14,
      fifthTotalMax,
      segs1,
      { val: passLine, color: "#37474f" },
      `5th Year Progress: ${fifthWork.toFixed(2)}/${workMax} Earned | ${remMax} Remaining (Total ${fifthTotalMax})`,
      `Marks (out of ${fifthTotalMax})`,
      leg1
    );

    // Panel 2: Overall Degree (0..4875)
    if (hasTotal) {
      const totLost = Math.max(0, currentTotalMax - currentTotal);
      const maxPossible = currentTotal + remMax;
      const maxPct = (maxPossible / grandTotalMax) * 100;
      const segs2 = [
        { val: currentTotal, color: "#4caf50" },
        { val: totLost, color: "#ef9a9a" },
        { val: remMax, color: "#42a5f5" },
      ];
      const leg2 = [
        { color: "#4caf50", text: `Current Total: ${currentTotal.toFixed(2)}/${currentTotalMax}` },
        { color: "#ef9a9a", text: `Lost So Far: ${totLost.toFixed(2)}` },
        { color: "#42a5f5", text: `Remaining 5th Year: ${remMax}` },
      ];
      let marker2 = null;
      if (targetPercentage !== null && !isNaN(targetPercentage)) {
        const targetMarks = (targetPercentage / 100) * grandTotalMax;
        marker2 = { val: targetMarks, color: "#6a1b9a" };
        leg2.push({ color: "#6a1b9a", line: true, text: `Target ${targetPercentage.toFixed(2)}% (${targetMarks.toFixed(1)})` });
      }
      drawBarPanel(
        228,
        grandTotalMax,
        segs2,
        marker2,
        `Overall Degree: Max Possible = ${maxPossible.toFixed(2)}/${grandTotalMax} (${maxPct.toFixed(2)}%)`,
        `Marks (out of ${grandTotalMax})`,
        leg2
      );
    }
  };
})();
