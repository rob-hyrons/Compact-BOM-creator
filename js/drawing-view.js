(function (global) {
  "use strict";

  const Compact = global.CompactBOM;
  const C = Compact.CONSTANTS;
  const escapeHtml = Compact.escapeHtml;

  Compact.buildCompactDrawingSVG = function (res) {
    const ow = res.ow;
    const clearW = res.clearW;
    const guideH = res.guideLenMm;
    const clearH = res.clearH;
    const overallH = res.overallHeightMm;
    const boxSize = C.ENDPLATE_SIZE_MM;
    const hangDown = C.BOTTOM_HANGDOWN_MM;

    // Plan View coordinates (left side x = 30..530)
    // Maintain visual proportion for clear opening while always leaving room for motor/barrel
    const guidePx = 30;
    const maxClearPx = 280;
    const minClearPx = 140;
    const clearPx = Math.round(Math.max(minClearPx, Math.min(maxClearPx, (clearW / 3000) * maxClearPx)));
    const planTotalPx = guidePx * 2 + clearPx;
    const planCenterX = 275;
    const lgX = Math.round(planCenterX - planTotalPx / 2); // Left guide outer edge
    const lgInnerX = lgX + guidePx;
    const rgInnerX = lgInnerX + clearPx;
    const rgX = rgInnerX + guidePx; // Right guide outer edge

    const wallY = 48;
    const wallH = 42;
    const guidePlanY = wallY + wallH; // 90
    const guidePlanH = 22;
    const epTopY = guidePlanY + 6;
    const epBotY = 300;

    // Barrel / motor geometry
    const barrelY = 175;
    const barrelH = 54;
    const barrelMidY = barrelY + barrelH / 2;
    const gapHalf = 18;
    const leftBarrelEndX = Math.max(lgInnerX + 42, planCenterX - gapHalf);
    const rightBarrelStartX = Math.min(rgInnerX - 42, planCenterX + gapHalf);

    // Side View coordinates (right side x = 580..955)
    const floorY = 360;
    const svX = 670;
    const svGuideW = 24;
    const svBoxW = 104;
    const svBoxTopY = 74;
    const svBoxH = 82; // represents 205mm
    const svBoxBotY = svBoxTopY + svBoxH; // 156
    const svHangPx = 30; // represents 90mm bottom slat hang-down
    const svCurtainBotY = svBoxBotY + svHangPx; // 186

    // Box outline path depending on Box option
    let boxSvg = "";
    if (res.boxOption === "full") {
      boxSvg = `
        <path d="M ${svX},${svBoxTopY} H ${svX + svBoxW} V ${svBoxBotY - 26} L ${svX + svBoxW - 26},${svBoxBotY} H ${svX} Z"
              fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
      `;
    } else if (res.boxOption === "half") {
      boxSvg = `
        <rect x="${svX}" y="${svBoxTopY}" width="${svBoxW}" height="${svBoxH}" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4,3"/>
        <path d="M ${svX},${svBoxTopY} H ${svX + svBoxW} V ${svBoxBotY}" fill="none" stroke="#0f172a" stroke-width="2.2"/>
      `;
    } else {
      boxSvg = `
        <rect x="${svX}" y="${svBoxTopY}" width="${svBoxW}" height="${svBoxH}" fill="#f8fafc" stroke="#64748b" stroke-width="1.3" stroke-dasharray="5,3"/>
      `;
    }

    return `
      <svg id="compactDrawingSvg" viewBox="0 0 980 415" width="100%" style="max-width:960px;height:auto;font-family:Inter,Arial,sans-serif;" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="masonryHatch" width="12" height="12" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="12" stroke="#334155" stroke-width="1.2"/>
          </pattern>
          <marker id="dimArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#dc2626"/>
          </marker>
        </defs>

        <!-- Section Headers -->
        <text x="${planCenterX}" y="16" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">PLAN VIEW (Looking Down)</text>
        <text x="${svX + 60}" y="16" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">SIDE VIEW (Section)</text>

        <!-- PLAN VIEW: Top Dimension Lines (60 | Clear W | 60) -->
        <line x1="${lgX}" y1="24" x2="${lgX}" y2="${wallY - 2}" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="${lgInnerX}" y1="24" x2="${lgInnerX}" y2="${wallY - 2}" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="${rgInnerX}" y1="24" x2="${rgInnerX}" y2="${wallY - 2}" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="${rgX}" y1="24" x2="${rgX}" y2="${wallY - 2}" stroke="#94a3b8" stroke-width="0.9"/>

        <line x1="${lgX - 18}" y1="34" x2="${lgX - 2}" y2="34" stroke="#dc2626" stroke-width="1.2" marker-end="url(#dimArrow)"/>
        <text x="${lgX + guidePx / 2}" y="38" text-anchor="middle" font-size="11.5" font-weight="700" fill="#dc2626">${C.GUIDE_WIDTH_MM}</text>
        <line x1="${lgInnerX + 2}" y1="34" x2="${rgInnerX - 2}" y2="34" stroke="#dc2626" stroke-width="1.2" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>
        <rect x="${planCenterX - 24}" y="25" width="48" height="16" fill="#ffffff"/>
        <text x="${planCenterX}" y="38" text-anchor="middle" font-size="11.5" font-weight="700" fill="#dc2626">${clearW}</text>
        <text x="${rgInnerX + guidePx / 2}" y="38" text-anchor="middle" font-size="11.5" font-weight="700" fill="#dc2626">${C.GUIDE_WIDTH_MM}</text>
        <line x1="${rgX + 18}" y1="34" x2="${rgX + 2}" y2="34" stroke="#dc2626" stroke-width="1.2" marker-end="url(#dimArrow)"/>

        <!-- PLAN VIEW: Hatched Reveal Walls -->
        <rect x="${lgX - 42}" y="${wallY}" width="${42 + guidePx}" height="${wallH}" fill="url(#masonryHatch)" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="${rgInnerX}" y="${wallY}" width="${42 + guidePx}" height="${wallH}" fill="url(#masonryHatch)" stroke="#0f172a" stroke-width="1.6"/>
        <line x1="${lgX - 50}" y1="${guidePlanY}" x2="${lgInnerX + 6}" y2="${guidePlanY}" stroke="#0f172a" stroke-width="1.5"/>
        <line x1="${rgInnerX - 6}" y1="${guidePlanY}" x2="${rgX + 50}" y2="${guidePlanY}" stroke="#0f172a" stroke-width="1.5"/>

        <!-- PLAN VIEW: UPH140 Guides (60 x 28.5mm) -->
        <rect x="${lgX}" y="${guidePlanY}" width="${guidePx}" height="${guidePlanH}" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M ${lgX + 14},${guidePlanY} V ${guidePlanY + guidePlanH} M ${lgX + 14},${guidePlanY + 6} H ${lgInnerX} M ${lgX + 14},${guidePlanY + 16} H ${lgInnerX}" stroke="#0f172a" stroke-width="1.1"/>
        <rect x="${rgInnerX}" y="${guidePlanY}" width="${guidePx}" height="${guidePlanH}" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M ${rgX - 14},${guidePlanY} V ${guidePlanY + guidePlanH} M ${rgInnerX},${guidePlanY + 6} H ${rgX - 14} M ${rgInnerX},${guidePlanY + 16} H ${rgX - 14}" stroke="#0f172a" stroke-width="1.1"/>

        <!-- PLAN VIEW: 205mm Endplates -->
        <rect x="${lgX}" y="${epTopY}" width="5" height="${epBotY - epTopY}" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="${rgX - 5}" y="${epTopY}" width="5" height="${epBotY - epTopY}" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.4"/>

        <!-- PLAN VIEW: Left Motor Head + Octagonal Axle (Broken) -->
        <rect x="${lgX + 5}" y="${barrelY - 6}" width="32" height="${barrelH + 12}" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
        <polygon points="${lgX + 21},${barrelY + 3} ${lgX + 14},${barrelY + 16} ${lgX + 28},${barrelY + 16}" fill="none" stroke="#0f172a" stroke-width="1.3"/>
        <polygon points="${lgX + 21},${barrelY + barrelH - 3} ${lgX + 14},${barrelY + barrelH - 16} ${lgX + 28},${barrelY + barrelH - 16}" fill="none" stroke="#0f172a" stroke-width="1.3"/>

        <!-- Left Barrel Segment with broken S-cut -->
        <path d="M ${lgX + 37},${barrelY} H ${leftBarrelEndX} C ${leftBarrelEndX + 12},${barrelY + 10} ${leftBarrelEndX - 10},${barrelY + 38} ${leftBarrelEndX},${barrelY + barrelH} H ${lgX + 37} Z"
              fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>
        <ellipse cx="${leftBarrelEndX}" cy="${barrelY + 14}" rx="5" ry="12" fill="none" stroke="#0f172a" stroke-width="1.3"/>

        <!-- Right Barrel Segment with broken S-cut + Dummy Bearing Pin -->
        <path d="M ${rightBarrelStartX},${barrelY} H ${rgX - 24} V ${barrelY + barrelH} H ${rightBarrelStartX} C ${rightBarrelStartX - 12},${barrelY + 40} ${rightBarrelStartX + 10},${barrelY + 15} ${rightBarrelStartX},${barrelY} Z"
              fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>
        <ellipse cx="${rightBarrelStartX}" cy="${barrelY + barrelH - 14}" rx="5" ry="12" fill="none" stroke="#0f172a" stroke-width="1.3"/>
        <rect x="${rgX - 24}" y="${barrelMidY - 8}" width="19" height="16" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="${rgX - 12}" y="${barrelMidY - 14}" width="7" height="28" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.2"/>

        <!-- PLAN VIEW: Bottom Overall Width Dimension (Over Guide Width) -->
        <line x1="${lgX}" y1="${epBotY + 4}" x2="${lgX}" y2="338" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="${rgX}" y1="${epBotY + 4}" x2="${rgX}" y2="338" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="${lgX + 2}" y1="328" x2="${rgX - 2}" y2="328" stroke="#dc2626" stroke-width="1.3" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>
        <rect x="${planCenterX - 28}" y="319" width="56" height="17" fill="#ffffff"/>
        <text x="${planCenterX}" y="332" text-anchor="middle" font-size="12" font-weight="700" fill="#dc2626">${ow}</text>
        <text x="${planCenterX}" y="352" text-anchor="middle" font-size="10.5" fill="#475569">Over Guide Width (Back of Guides)</text>

        <!-- Vertical Model Stamp -->
        <text x="${rgX + 46}" y="195" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155" transform="rotate(90 ${rgX + 46} 195)">COMPACT | ${ow}×${guideH}</text>

        <!-- Divider between Plan & Side View -->
        <line x1="552" y1="24" x2="552" y2="380" stroke="#e2e8f0" stroke-width="1.2" stroke-dasharray="4,4"/>

        <!-- SIDE VIEW: Floor Line -->
        <line x1="585" y1="${floorY}" x2="930" y2="${floorY}" stroke="#0f172a" stroke-width="2"/>

        <!-- SIDE VIEW: Vertical UPH140 Guide -->
        <rect x="${svX}" y="${svBoxBotY}" width="${svGuideW}" height="${floorY - svBoxBotY}" fill="#f1f5f9" stroke="#0f172a" stroke-width="1.6"/>

        <!-- SIDE VIEW: 90mm Bottom Slat / Safety Edge Hang-down when open -->
        <rect x="${svX + 4}" y="${svBoxBotY}" width="16" height="${svHangPx}" fill="#cbd5e1" stroke="#334155" stroke-width="1.1"/>
        <line x1="${svX + 4}" y1="${svCurtainBotY}" x2="${svX + 20}" y2="${svCurtainBotY}" stroke="#0f172a" stroke-width="2"/>

        <!-- SIDE VIEW: 205mm Box -->
        ${boxSvg}

        <!-- SIDE VIEW: Left Dimension Stack (205 Box | 90 Bottom Slat | Clear H) -->
        <line x1="600" y1="${svBoxTopY}" x2="${svX - 4}" y2="${svBoxTopY}" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="600" y1="${svBoxBotY}" x2="${svX - 4}" y2="${svBoxBotY}" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="600" y1="${svCurtainBotY}" x2="${svX - 4}" y2="${svCurtainBotY}" stroke="#94a3b8" stroke-width="0.9"/>

        <!-- 205 Box Dim -->
        <line x1="612" y1="${svBoxTopY + 2}" x2="612" y2="${svBoxBotY - 2}" stroke="#dc2626" stroke-width="1.2" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>
        <text x="605" y="${(svBoxTopY + svBoxBotY) / 2 + 4}" text-anchor="end" font-size="11.5" font-weight="700" fill="#dc2626">${boxSize}</text>

        <!-- 90 Hang-down Dim -->
        <text x="605" y="${(svBoxBotY + svCurtainBotY) / 2 + 4}" text-anchor="end" font-size="11" font-weight="700" fill="#dc2626">${hangDown}</text>

        <!-- Clear Opening H Dim (Drive Through Height) -->
        <line x1="612" y1="${svCurtainBotY + 2}" x2="612" y2="${floorY - 2}" stroke="#dc2626" stroke-width="1.2" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>
        <text x="605" y="${(svCurtainBotY + floorY) / 2 + 4}" text-anchor="end" font-size="12" font-weight="700" fill="#dc2626">${clearH}</text>

        <!-- SIDE VIEW: Right Dimension Stack (Guide Height | Overall Height) -->
        <line x1="${svX + svBoxW + 6}" y1="${svBoxTopY}" x2="905" y2="${svBoxTopY}" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="${svX + svGuideW + 6}" y1="${svBoxBotY}" x2="848" y2="${svBoxBotY}" stroke="#94a3b8" stroke-width="0.9"/>

        <!-- Guide Height Dim -->
        <line x1="836" y1="${svBoxBotY + 2}" x2="836" y2="${floorY - 2}" stroke="#dc2626" stroke-width="1.2" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>
        <rect x="814" y="${(svBoxBotY + floorY) / 2 - 9}" width="44" height="17" fill="#ffffff"/>
        <text x="836" y="${(svBoxBotY + floorY) / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#dc2626">${guideH}</text>

        <!-- Overall Height Dim -->
        <line x1="892" y1="${svBoxTopY + 2}" x2="892" y2="${floorY - 2}" stroke="#dc2626" stroke-width="1.3" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>
        <rect x="869" y="${(svBoxTopY + floorY) / 2 - 9}" width="46" height="18" fill="#ffffff"/>
        <text x="892" y="${(svBoxTopY + floorY) / 2 + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#dc2626">${overallH}</text>

        <!-- Side View Footer Label -->
        <text x="748" y="382" text-anchor="middle" font-size="10.5" fill="#475569">Clear H: ${clearH} mm &bull; Guide H: ${guideH} mm &bull; Overall H: ${overallH} mm</text>
        <text x="944" y="218" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155" transform="rotate(90 944 218)">COMPACT | ${overallH} O/ALL</text>
      </svg>
    `;
  };

  Compact.buildConfigurationSummaryHtml = function (res) {
    return `
      <div>
        <h4 class="config-summary-title">Configuration Summary</h4>
        <table class="config-summary-table">
          <tbody>
            <tr>
              <th>Drive Through Width</th>
              <td><strong>${res.clearW} mm</strong> (Clear between guides)</td>
              <th>Over Guide Width</th>
              <td><strong>${res.ow} mm</strong> (Back of guides)</td>
            </tr>
            <tr>
              <th>Drive Through Height</th>
              <td><strong>${res.clearH} mm</strong> (Underside of open curtain)</td>
              <th>Guide Height</th>
              <td><strong>${res.guideLenMm} mm</strong></td>
            </tr>
            <tr>
              <th>Overall Height (Top of Box)</th>
              <td><strong>${res.overallHeightMm} mm</strong></td>
              <th>End-plate / Box Size</th>
              <td><strong>${C.ENDPLATE_SIZE_MM} mm</strong> (${escapeHtml(C.BOX_MODE_LABELS[res.boxOption])})</td>
            </tr>
            <tr>
              <th>Bottom Slat Height</th>
              <td><strong>${C.BOTTOM_HANGDOWN_MM} mm</strong> (Hang-down when open)</td>
              <th>Visible Lath Count</th>
              <td><strong>${res.visibleLathCount}</strong> (BOM Total: ${res.slatQty} &times; 55mm CD300)</td>
            </tr>
            <tr>
              <th>Guides</th>
              <td>UPH140 (${C.GUIDE_WIDTH_MM} &times; ${C.GUIDE_DEPTH_MM} mm)</td>
              <th>Curtain Cut Width</th>
              <td><strong>${res.curtainWidthMm} mm</strong></td>
            </tr>
            <tr>
              <th>Motor Type</th>
              <td>SeceuroDrive 50Nm (<code>MT850A1</code>)</td>
              <th>Axle Cut Length</th>
              <td><strong>${res.axleLenMm} mm</strong> (60mm Octagonal &bull; ${res.lockingStrapQty} straps)</td>
            </tr>
            <tr>
              <th>Box Cut Length</th>
              <td><strong>${res.boxLenMm} mm</strong></td>
              <th>Build Mode</th>
              <td>${escapeHtml(C.BUILD_MODE_LABELS[res.buildMode])}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  };

  Compact.openDrawingSummaryModal = function () {
    const selectedCell = Compact.state.selectedCell;
    if (!selectedCell || !selectedCell.result) {
      alert("Select a cell or calculate a custom size first.");
      return;
    }
    const res = selectedCell.result;
    document.getElementById("drawingModalTitle").textContent =
      `SeceuroGlide Compact — Over Guide: ${res.ow} × Guide H: ${res.guideLenMm} mm (Clear Opening: ${res.clearW} × ${res.clearH} mm)`;

    document.getElementById("drawingModalBody").innerHTML = `
      <div class="drawing-stage">
        ${Compact.buildCompactDrawingSVG(res)}
        <div class="drawing-note">Drawings provided for illustrative purposes only. All dimensions in mm.</div>
      </div>
      ${Compact.buildConfigurationSummaryHtml(res)}
    `;

    document.getElementById("drawingModal").classList.add("active");
  };
})(window);