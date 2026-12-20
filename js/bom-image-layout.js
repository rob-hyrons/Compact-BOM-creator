(function (global) {
  "use strict";

  const Compact = global.CompactBOM;
  const escapeHtml = Compact.escapeHtml;

  function buildElevationLayoutSvg(res) {
    // Replicates the uploaded elevation diagram:
    // Top: Pale yellow 205mm box + dashed endplates, axle & motor
    // Left/Right: Pale blue UPH140 guides with grey circular cover-cap dots
    // Center: Grey horizontal slatted curtain + black bottom rubber edge
    const boxY = 14;
    const boxH = 82;
    const doorX = 20;
    const doorW = 248;
    const guideW = 24;
    const guideTopY = boxY + boxH; // 96
    const guideH = 290;
    const bottomY = guideTopY + guideH; // 386
    const curtainX = doorX + guideW; // 44
    const curtainW = doorW - guideW * 2; // 200
    const bottomBarH = 11;
    const slatsAreaH = guideH - bottomBarH - 2;

    const numSlats = 14;
    const slatStep = slatsAreaH / numSlats;
    let slatsHtml = "";
    for (let i = 0; i < numSlats; i++) {
      const sy = guideTopY + i * slatStep;
      slatsHtml += `<rect x="${curtainX}" y="${sy.toFixed(1)}" width="${curtainW}" height="${slatStep.toFixed(1)}" fill="#84888e" stroke="#27272a" stroke-width="0.9"/>`;
    }

    // Guide cover cap dots (2 per side)
    const dotY1 = guideTopY + 86;
    const dotY2 = guideTopY + 206;

    // Box / Axle visual details
    const boxFill = res.boxOption === "none" ? "#fffdf0" : "#fef9c3";
    const boxDash = res.boxOption === "none" ? 'stroke-dasharray="4,3"' : "";

    return `
      <svg viewBox="0 0 315 412" width="100%" style="max-width:315px;height:auto;font-family:Inter,Arial,sans-serif;" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="calloutYellow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#ca8a04"/>
          </marker>
          <marker id="calloutGrey" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#475569"/>
          </marker>
          <marker id="calloutBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#0284c7"/>
          </marker>
        </defs>

        <!-- TOP: Yellow Box & Axle Assembly -->
        <rect x="${doorX}" y="${boxY}" width="${doorW}" height="${boxH}" fill="${boxFill}" stroke="#334155" stroke-width="1" ${boxDash}/>
        <!-- Dashed side endplate edges -->
        <rect x="${doorX}" y="${boxY}" width="3" height="${boxH}" fill="none" stroke="#334155" stroke-width="0.9" stroke-dasharray="3,2"/>
        <rect x="${doorX + doorW - 3}" y="${boxY}" width="3" height="${boxH}" fill="none" stroke="#334155" stroke-width="0.9" stroke-dasharray="3,2"/>
        <!-- Left & Right Endplate Bracket Profiles -->
        <rect x="${doorX + 3}" y="${boxY + 21}" width="6" height="38" fill="none" stroke="#334155" stroke-width="1" stroke-dasharray="3,2"/>
        <rect x="${doorX + doorW - 9}" y="${boxY + 21}" width="6" height="38" fill="none" stroke="#334155" stroke-width="1" stroke-dasharray="3,2"/>
        <!-- Horizontal Axle & Left Motor Head -->
        <rect x="${doorX + 9}" y="${boxY + 28}" width="${doorW - 22}" height="24" fill="none" stroke="#334155" stroke-width="1.1" stroke-dasharray="3,2"/>
        <rect x="${doorX + 9}" y="${boxY + 29}" width="118" height="20" fill="none" stroke="#334155" stroke-width="1.1" stroke-dasharray="3,2"/>
        <!-- Right Bearing Pin -->
        <rect x="${doorX + doorW - 13}" y="${boxY + 34}" width="4" height="12" fill="none" stroke="#334155" stroke-width="1" stroke-dasharray="2,2"/>

        <!-- MIDDLE: Grey Slatted Curtain & Black Bottom Rubber -->
        ${slatsHtml}
        <rect x="${curtainX + 2}" y="${bottomY - bottomBarH}" width="${curtainW - 4}" height="${bottomBarH}" fill="#09090b"/>

        <!-- LEFT & RIGHT: Blue Guides with Cover Cap Dots -->
        <rect x="${doorX}" y="${guideTopY}" width="${guideW}" height="${guideH}" fill="#e0f2fe" stroke="#334155" stroke-width="1"/>
        <rect x="${doorX + doorW - guideW}" y="${guideTopY}" width="${guideW}" height="${guideH}" fill="#e0f2fe" stroke="#334155" stroke-width="1"/>
        <circle cx="${doorX + 7}" cy="${dotY1}" r="3.6" fill="#94a3b8" stroke="#334155" stroke-width="0.9"/>
        <circle cx="${doorX + 7}" cy="${dotY2}" r="3.6" fill="#94a3b8" stroke="#334155" stroke-width="0.9"/>
        <circle cx="${doorX + doorW - 7}" cy="${dotY1}" r="3.6" fill="#94a3b8" stroke="#334155" stroke-width="0.9"/>
        <circle cx="${doorX + doorW - 7}" cy="${dotY2}" r="3.6" fill="#94a3b8" stroke="#334155" stroke-width="0.9"/>

        <!-- CALLOUT 1: Yellow (Axle & Box Assembly) -->
        <circle cx="${doorX + doorW - 18}" cy="${boxY + 40}" r="4.5" fill="#eab308" stroke="#ffffff" stroke-width="1.5"/>
        <line x1="${doorX + doorW - 14}" y1="${boxY + 40}" x2="306" y2="${boxY + 40}" stroke="#ca8a04" stroke-width="2" marker-end="url(#calloutYellow)"/>

        <!-- CALLOUT 2: Grey (Curtain & Bottom Slat) -->
        <circle cx="${curtainX + curtainW - 35}" cy="${guideTopY + 125}" r="4.5" fill="#475569" stroke="#ffffff" stroke-width="1.5"/>
        <line x1="${curtainX + curtainW - 31}" y1="${guideTopY + 125}" x2="306" y2="${guideTopY + 125}" stroke="#475569" stroke-width="2" marker-end="url(#calloutGrey)"/>

        <!-- CALLOUT 3: Blue (Guides) -->
        <circle cx="${doorX + doorW - 10}" cy="${guideTopY + 235}" r="4.5" fill="#0284c7" stroke="#ffffff" stroke-width="1.5"/>
        <line x1="${doorX + doorW - 6}" y1="${guideTopY + 235}" x2="306" y2="${guideTopY + 235}" stroke="#0284c7" stroke-width="2" marker-end="url(#calloutBlue)"/>

        <!-- Diagram Caption -->
        <text x="${doorX + doorW / 2}" y="404" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">
          Over Guide: ${res.ow} mm &bull; Guide H: ${res.guideLenMm} mm &bull; Box: 205 mm
        </text>
      </svg>
    `;
  }

  function classifyBomItems(res) {
    const drawerState = Compact.state.drawerState;
    const zones = {
      axle: [],
      curtain: [],
      guide: [],
      accessories: []
    };

    (res.lines || []).forEach(l => {
      if (l.omitted || drawerState.deselectedKeys.has(l.lineKey)) return;

      const grp = String(l.group || "");
      const codeU = String(l.code || "").toUpperCase();

      if (grp === "Axle" || grp === "Box" || grp === "Motor") {
        zones.axle.push(l);
      } else if (grp === "Curtain" || grp === "Bottom Slat" || codeU === "BS771B1" || codeU === "BS780B1") {
        zones.curtain.push(l);
      } else if (grp === "Guide") {
        zones.guide.push(l);
      } else {
        zones.accessories.push(l);
      }
    });

    // Include any enabled custom BOM lines under Accessories
    (drawerState.customLines || []).forEach(cl => {
      if (!cl.enabled) return;
      zones.accessories.push({
        code: cl.code || "CUSTOM",
        desc: cl.desc || "Custom Item",
        qty: cl.qty,
        lenMm: 0,
        group: "Custom"
      });
    });

    return zones;
  }

  function renderZoneCardHtml(title, cssClass, items, imagesOnly) {
    const filtered = imagesOnly
      ? items.filter(it => Compact.hasPartImage && Compact.hasPartImage(it.code))
      : items;

    const tilesHtml = filtered.length
      ? filtered.map(it => {
          const code = String(it.code || "").trim();
          const imgSrc = Compact.getPartImageSrc ? Compact.getPartImageSrc(code) : "";
          const lenText = it.lenMm ? ` • ${Math.round(it.lenMm)}mm` : "";
          const mediaHtml = imgSrc
            ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(code)}" />`
            : `<span class="zone-part-noimg">No Image</span>`;

          return `
            <button type="button" class="zone-part-tile" data-part-code="${escapeHtml(code)}" title="${escapeHtml(code)} — ${escapeHtml(it.desc)}">
              <div class="zone-part-img-box">${mediaHtml}</div>
              <div class="zone-part-code">${escapeHtml(code)}</div>
              <div class="zone-part-meta">Qty ${it.qty}${lenText}<br>${escapeHtml(it.desc)}</div>
            </button>
          `;
        }).join("")
      : `<div style="padding:12px;font-size:11.5px;color:var(--text-muted);">${imagesOnly ? "No items with uploaded images in this section yet." : "No active items in this section."}</div>`;

    return `
      <div class="zone-card ${cssClass}">
        <div class="zone-card-head">
          <span>${escapeHtml(title)}</span>
          <span style="font-size:11px;font-family:var(--mono);">${filtered.length} item${filtered.length === 1 ? "" : "s"}</span>
        </div>
        <div class="zone-items-grid">
          ${tilesHtml}
        </div>
      </div>
    `;
  }

  function buildBomLayoutContentHtml(res, imagesOnly) {
    const zones = classifyBomItems(res);
    return `
      <div class="bom-layout-wrap">
        <div class="bom-layout-top">
          <div class="bom-layout-diagram-col">
            ${buildElevationLayoutSvg(res)}
          </div>
          <div class="bom-layout-zones-col">
            ${renderZoneCardHtml("Axle & Box Assembly", "zone-axle", zones.axle, imagesOnly)}
            ${renderZoneCardHtml("Curtain & Bottom Slat", "zone-curtain", zones.curtain, imagesOnly)}
            ${renderZoneCardHtml("Guides", "zone-guide", zones.guide, imagesOnly)}
          </div>
        </div>
        ${renderZoneCardHtml("Accessories", "zone-accessories", zones.accessories, imagesOnly)}
      </div>
    `;
  }

  function renderBomImageLayoutBody() {
    const selectedCell = Compact.state.selectedCell;
    if (!selectedCell || !selectedCell.result) return;
    const res = selectedCell.result;
    const imagesOnlyEl = document.getElementById("bomLayoutImagesOnlyToggle");
    const imagesOnly = !!(imagesOnlyEl && imagesOnlyEl.checked);

    document.getElementById("bomLayoutModalTitle").textContent =
      `SeceuroGlide Compact — BOM Image Layout (OW: ${res.ow} × Guide H: ${res.guideLenMm} mm • Clear: ${res.clearW} × ${res.clearH} mm)`;
    document.getElementById("bomLayoutModalBody").innerHTML = buildBomLayoutContentHtml(res, imagesOnly);
  }

  Compact.openBomImageLayoutModal = function () {
    const selectedCell = Compact.state.selectedCell;
    if (!selectedCell || !selectedCell.result) {
      alert("Select a cell or calculate a custom size BOM first.");
      return;
    }
    renderBomImageLayoutBody();
    document.getElementById("bomLayoutModal").classList.add("active");
  };

  // Wire up modal controls
  const layoutModal = document.getElementById("bomLayoutModal");
  const closeLayoutModal = () => {
    if (layoutModal) layoutModal.classList.remove("active");
    const body = document.getElementById("bomLayoutModalBody");
    if (body) body.innerHTML = "";
  };

  const closeBtn = document.getElementById("closeBomLayoutModalBtn");
  if (closeBtn) closeBtn.addEventListener("click", closeLayoutModal);

  if (layoutModal) {
    layoutModal.addEventListener("click", e => {
      if (e.target.id === "bomLayoutModal") closeLayoutModal();
    });
    layoutModal.addEventListener("click", e => {
      const tile = e.target.closest("button[data-part-code]");
      if (tile && typeof Compact.openPartImageModal === "function") {
        Compact.openPartImageModal(tile.dataset.partCode);
      }
    });
  }

  const imagesOnlyToggle = document.getElementById("bomLayoutImagesOnlyToggle");
  if (imagesOnlyToggle) {
    imagesOnlyToggle.addEventListener("change", renderBomImageLayoutBody);
  }

  const printLayoutBtn = document.getElementById("printBomLayoutBtn");
  if (printLayoutBtn) {
    printLayoutBtn.addEventListener("click", () => {
      const selectedCell = Compact.state.selectedCell;
      if (!selectedCell || !selectedCell.result) return;
      const res = selectedCell.result;
      const imagesOnly = !!(imagesOnlyToggle && imagesOnlyToggle.checked);
      const printSheet = document.getElementById("printSheet");
      if (!printSheet) return;

      closeLayoutModal();

      printSheet.innerHTML = `
        <div class="print-header">
          <div>
            <h1>SeceuroGlide Compact — BOM Visual Image Layout</h1>
            <div class="print-sub">
              Over Guide: <strong>${res.ow} mm</strong> (Clear: ${res.clearW} mm) &bull;
              Guide H: <strong>${res.guideLenMm} mm</strong> (Clear H: ${res.clearH} mm) &bull;
              Overall H: <strong>${res.overallHeightMm} mm</strong> &bull;
              Slat: <strong>${escapeHtml(res.slatLabel)}</strong>
            </div>
          </div>
          <div class="print-meta-right">
            <div>Printed: ${escapeHtml(new Date().toLocaleDateString("en-GB"))}</div>
          </div>
        </div>
        ${buildBomLayoutContentHtml(res, imagesOnly)}
      `;

      const prevTitle = document.title;
      document.title = `BOM-Image-Layout-${res.ow}x${res.guideLenMm}`;
      window.addEventListener("afterprint", () => {
        document.title = prevTitle;
        printSheet.innerHTML = "";
      }, { once: true });
      window.print();
    });
  }
})(window);