(function (global) {
  "use strict";

  const Compact = global.CompactBOM;
  const C = Compact.CONSTANTS;
  const fmtGBP = Compact.fmtGBP;
  const escapeHtml = Compact.escapeHtml;

  function markPricesDirty(dirty) {
    if (dirty === undefined) dirty = true;
    Compact.state.hasUnsavedPrices = dirty;
    document.getElementById("unsavedPill").classList.toggle("visible", dirty);
    document.getElementById("fileStatusBadge").classList.toggle("dirty", dirty);
    const st = document.getElementById("fileStatusText");
    if (dirty && !st.textContent.includes("(Modified)")) {
      st.textContent += " (Modified)";
    }
  }

  function getOptions() {
    const mfgRateEl = document.getElementById("mfgHourlyRate");
    return {
      boxOption: document.getElementById("boxOption").value,
      includeWaste: document.getElementById("includeWaste").checked,
      partBuildMode: document.getElementById("partBuildMode").value,
      marginPct: parseFloat(document.getElementById("marginPct").value) || 0,
      discountPct: parseFloat(document.getElementById("discountPct").value) || 0,
      mfgHourlyRate: mfgRateEl ? (mfgRateEl.value === "" ? 0 : (parseFloat(mfgRateEl.value) || 0)) : 14
    };
  }

  function priceTierClass(bomCost) {
    if (bomCost < 360) return "tier-low";
    if (bomCost < 430) return "tier-mid";
    return "tier-high";
  }

  function applyTableScale() {
    const wrapper = document.getElementById("matrixWrapper");
    const table = document.getElementById("matrixTable");
    const zoomResetBtn = document.getElementById("zoomResetBtn");
    const fitPageBtn = document.getElementById("fitPageBtn");
    if (!wrapper || !table) return;

    const supportsZoom = "zoom" in document.documentElement.style;
    table.style.zoom = "";
    table.style.transform = "";
    table.style.transformOrigin = "";

    let scale = Compact.state.tableZoom || 1;

    if (Compact.state.fitPageActive) {
      wrapper.classList.add("fit-mode");
      const availW = wrapper.clientWidth - 6;
      const availH = wrapper.clientHeight - 6;
      const naturalW = table.scrollWidth;
      const naturalH = table.scrollHeight;
      if (naturalW > 0 && naturalH > 0 && availW > 0 && availH > 0) {
        scale = Math.max(0.2, Math.min(availW / naturalW, availH / naturalH, 1));
      } else {
        scale = 1;
      }
      Compact.state.tableZoom = scale;
    } else {
      wrapper.classList.remove("fit-mode");
    }

    if (Math.abs(scale - 1) > 0.001) {
      if (supportsZoom) {
        table.style.zoom = scale.toFixed(4);
      } else {
        table.style.transformOrigin = "top left";
        table.style.transform = `scale(${scale.toFixed(4)})`;
      }
    }

    if (zoomResetBtn) zoomResetBtn.textContent = `${Math.round(scale * 100)}%`;
    if (fitPageBtn) {
      fitPageBtn.classList.toggle("btn-active", Compact.state.fitPageActive);
      fitPageBtn.innerHTML = Compact.state.fitPageActive ? "&#10530; Fit: On" : "&#9974; Fit to Page";
    }
  }

  function renderMatrix() {
    const opts = getOptions();
    const buildSelect = document.getElementById("partBuildMode");
    buildSelect.classList.toggle("axle-active", opts.partBuildMode !== "none");

    const table = document.getElementById("matrixTable");
    const matrixTabBtn = document.querySelector('.tab-btn[data-tab="matrixPanel"]');
    if (matrixTabBtn) {
      matrixTabBtn.innerHTML = `Matrix (${C.GRID_WIDTHS.length}&times;${C.GRID_HEIGHTS.length})`;
    }

    const currentGrid = [];
    for (let hi = 0; hi < C.GRID_HEIGHTS.length; hi++) {
      const gh = C.GRID_HEIGHTS[hi];
      const row = [];
      for (let wi = 0; wi < C.GRID_WIDTHS.length; wi++) {
        row.push(Compact.calculateBOM(C.GRID_WIDTHS[wi], gh, opts));
      }
      currentGrid.push(row);
    }
    Compact.state.currentGrid = currentGrid;

    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    const corner = document.createElement("th");
    corner.className = "corner";
    corner.textContent = "Guide H \\ OW";
    headRow.appendChild(corner);

    C.GRID_WIDTHS.forEach((w, wi) => {
      const th = document.createElement("th");
      th.textContent = w;
      th.dataset.col = wi;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);

    const tbody = document.createElement("tbody");
    currentGrid.forEach((row, hi) => {
      const gh = C.GRID_HEIGHTS[hi];
      const tr = document.createElement("tr");
      tr.dataset.row = hi;

      const rHead = document.createElement("th");
      rHead.className = "row-head";
      rHead.textContent = gh;
      tr.appendChild(rHead);

      row.forEach((res, wi) => {
        const td = document.createElement("td");
        td.dataset.row = hi;
        td.dataset.col = wi;

        if (Compact.state.activePriceView === "mfg") {
          td.textContent = `${Math.round(res.mfgTimeMin)}m / ${fmtGBP(res.mfgCost, false)}`;
        } else {
          td.textContent = fmtGBP(res.displayPrice, false);
        }
        td.className = priceTierClass(res.bomCost);

        if (Compact.state.selectedCell && Compact.state.selectedCell.ow === res.ow && Compact.state.selectedCell.h === res.h) {
          td.classList.add("selected");
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });

    table.innerHTML = "";
    table.classList.toggle("mfg-mode", Compact.state.activePriceView === "mfg");
    table.appendChild(thead);
    table.appendChild(tbody);
    applyTableScale();

    if (Compact.state.selectedCell) {
      const updated = Compact.calculateBOM(Compact.state.selectedCell.ow, Compact.state.selectedCell.h, opts);
      openDrawer(updated);
    }
  }

  // =========================================================================
  // BOM & MANUFACTURING TIME DRAWER
  // =========================================================================
  function computeDrawerTotals() {
    const selectedCell = Compact.state.selectedCell;
    if (!selectedCell || !selectedCell.result) return null;
    const res = selectedCell.result;
    const opts = getOptions();
    const drawerState = Compact.state.drawerState;

    let matTotal = 0;
    let wasteTotal = 0;
    res.lines.forEach(l => {
      if (!l.omitted && !drawerState.deselectedKeys.has(l.lineKey)) {
        matTotal += l.matCost;
        wasteTotal += l.waste;
      }
    });

    drawerState.customLines.forEach(cl => {
      if (cl.enabled) {
        matTotal += (Number(cl.qty) || 0) * (Number(cl.cost) || 0);
      }
    });

    const bomCost = matTotal + wasteTotal;
    const mFrac = Math.min(0.95, Math.max(0, (opts.marginPct || 0) / 100));
    const dFrac = Math.min(0.95, Math.max(0, (opts.discountPct || 0) / 100));
    const netCost = bomCost / (1 - mFrac);
    const retailPrice = netCost / (1 - dFrac);

    return { matTotal, wasteTotal, bomCost, netCost, retailPrice, opts };
  }

  function refreshDrawerTotalsUI() {
    const t = computeDrawerTotals();
    if (!t) return;
    const res = Compact.state.selectedCell.result;
    const bomValEl = document.getElementById("sumBomVal");
    if (!bomValEl) return;

    bomValEl.textContent = fmtGBP(t.bomCost, false);
    document.getElementById("sumBomSub").textContent = `Mat: ${fmtGBP(t.matTotal, false)} • Waste: ${fmtGBP(t.wasteTotal, false)}`;
    document.getElementById("sumNetVal").textContent = fmtGBP(t.netCost, false);
    document.getElementById("sumNetSub").textContent = `Profit: ${fmtGBP(t.netCost - t.bomCost, false)}`;
    document.getElementById("sumRetVal").textContent = fmtGBP(t.retailPrice, false);
    document.getElementById("sumRetSub").textContent = `Less ${t.opts.discountPct}% = ${fmtGBP(t.netCost, false)}`;

    const matMfgEl = document.getElementById("sumMatPlusMfgVal");
    const matMfgSubEl = document.getElementById("sumMatPlusMfgSub");
    if (matMfgEl) {
      matMfgEl.textContent = fmtGBP(t.bomCost + res.mfgCost, false);
      matMfgSubEl.textContent = `BOM: ${fmtGBP(t.bomCost, false)} + Mfg: ${fmtGBP(res.mfgCost, false)}`;
    }

    document.getElementById("drawerFooterNote").textContent =
      `BOM: ${fmtGBP(t.bomCost, false)} | Net: ${fmtGBP(t.netCost, false)} | Mfg: ${res.mfgTimeMin.toFixed(1)}m (${fmtGBP(res.mfgCost, false)})`;
  }

  function renderCustomBomRowHtml(cl) {
    const lineTotal = (Number(cl.qty) || 0) * (Number(cl.cost) || 0);
    return `
      <tr class="custom-bom-row ${cl.enabled ? "" : "deselected-row"}" data-custom-id="${cl.id}">
        <td class="cb-cell"><input type="checkbox" class="custom-line-cb" data-custom-id="${cl.id}" ${cl.enabled ? "checked" : ""} /></td>
        <td><input type="text" class="bom-edit-input bom-code-in" data-custom-id="${cl.id}" data-field="code" placeholder="Code" value="${escapeHtml(cl.code)}" /></td>
        <td><input type="text" class="bom-edit-input bom-desc-in" data-custom-id="${cl.id}" data-field="desc" placeholder="Description" value="${escapeHtml(cl.desc)}" /></td>
        <td class="num"><input type="number" class="bom-edit-input bom-num-in" data-custom-id="${cl.id}" data-field="qty" min="0" step="1" value="${cl.qty}" /></td>
        <td class="num">-</td>
        <td class="num"><input type="number" class="bom-edit-input bom-num-in" data-custom-id="${cl.id}" data-field="cost" min="0" step="0.01" title="Unit Cost (£)" value="${cl.cost}" /></td>
        <td class="num">-</td>
        <td class="num"><strong class="custom-line-total">${lineTotal.toFixed(2)}</strong></td>
        <td><span class="pill pill-l">Custom</span></td>
        <td class="action-cell"><button type="button" class="btn-icon-del" data-remove-custom="${cl.id}" title="Remove line">&times;</button></td>
      </tr>
    `;
  }

  function openDrawer(res) {
    const cellKey = `${res.ow}x${res.h}`;
    if (Compact.state.drawerState.cellKey !== cellKey) {
      Compact.state.drawerState = { cellKey, deselectedKeys: new Set(), customLines: [] };
    }

    Compact.state.selectedCell = { ow: res.ow, h: res.h, result: res };
    const opts = getOptions();
    const drawer = document.getElementById("bomDrawer");
    const wasHidden = drawer.classList.contains("hidden");
    drawer.classList.remove("hidden");
    if (wasHidden && Compact.state.fitPageActive) setTimeout(applyTableScale, 20);

    document.getElementById("drawerTitle").textContent =
      `SeceuroGlide Compact — Over Guide: ${res.ow} × Guide H: ${res.guideLenMm} mm`;
    document.getElementById("drawerSubtitle").textContent =
      `Clear Opening (Drive-Through): ${res.clearW} × ${res.clearH} mm • Overall (incl. 205mm Box): ${res.ow} × ${res.overallHeightMm} mm`;

    const modeBanner = res.isPartialBuild
      ? `<div class="mode-banner"><span>Mode: ${C.BUILD_MODE_LABELS[res.buildMode]}</span><span>${C.BOX_MODE_LABELS[res.boxOption]}</span></div>`
      : "";

    const showMfgTab = Compact.state.activePriceView === "mfg";
    const mfgRowsHtml = res.mfgBreakdown.map(s => `
      <tr>
        <td><strong>${escapeHtml(s.name)}</strong></td>
        <td><span class="formula-box">${escapeHtml(s.formula)}</span></td>
        <td class="num">${s.time.toFixed(2)} min</td>
        <td class="num"><strong>${fmtGBP(s.cost, false)}</strong></td>
      </tr>
    `).join("");

    const body = document.getElementById("drawerBody");
    body.innerHTML = `
      ${modeBanner}
      <div class="size-confirm-strip" title="Visual confirmation of Clear Opening vs Overall Sizes">
        <div class="size-confirm-item">
          <div class="lbl">Clear Opening (Open)</div>
          <div class="val">${res.clearW} &times; ${res.clearH} mm</div>
          <div class="hint">Between guides &times; underside of curtain</div>
        </div>
        <div class="size-confirm-item">
          <div class="lbl">Overall Size</div>
          <div class="val">${res.ow} &times; ${res.overallHeightMm} mm</div>
          <div class="hint">Back of guides &times; top of 205mm box</div>
        </div>
        <div class="size-confirm-item">
          <div class="lbl">Guides (UPH140)</div>
          <div class="val">${res.guideLenMm} mm</div>
          <div class="hint">60 &times; 28.5 mm &bull; 90 mm hang-down</div>
        </div>
        <div class="size-confirm-item">
          <div class="lbl">Box &amp; Curtain</div>
          <div class="val">205 mm Box</div>
          <div class="hint">${res.visibleLathCount} visible / ${res.slatQty} BOM slats</div>
        </div>
      </div>

      <div class="drawer-tabs">
        <button type="button" class="drawer-tab-btn ${!showMfgTab ? "active" : ""}" data-drawer-pane="drawerBomPane">Materials BOM</button>
        <button type="button" class="drawer-tab-btn ${showMfgTab ? "active" : ""}" data-drawer-pane="drawerMfgPane">Mfg Time &amp; Cost</button>
      </div>

      <div id="drawerBomPane" class="drawer-pane ${!showMfgTab ? "active" : ""}">
        <div class="summary-grid">
          <div class="stat-card highlight">
            <div class="k">BOM Cost</div>
            <div class="v" id="sumBomVal">${fmtGBP(res.bomCost, false)}</div>
            <div class="sub" id="sumBomSub">Mat: ${fmtGBP(res.materialTotal, false)} &bull; Waste: ${fmtGBP(res.wasteTotal, false)}</div>
          </div>
          <div class="stat-card highlight-green">
            <div class="k">Net Cost (${opts.marginPct}% Margin)</div>
            <div class="v" id="sumNetVal">${fmtGBP(res.netCost, false)}</div>
            <div class="sub" id="sumNetSub">Profit: ${fmtGBP(res.netCost - res.bomCost, false)}</div>
          </div>
          <div class="stat-card highlight-amber">
            <div class="k">Retail Price (${opts.discountPct}% Disc.)</div>
            <div class="v" id="sumRetVal">${fmtGBP(res.retailPrice, false)}</div>
            <div class="sub" id="sumRetSub">Less ${opts.discountPct}% = ${fmtGBP(res.netCost, false)}</div>
          </div>
          <div class="stat-card">
            <div class="k">Curtain (CD300 55mm)</div>
            <div class="v">${res.slatQty} Slats @ ${res.curtainWidthMm} mm</div>
            <div class="sub">Endlocks: ${res.endlockQty} &bull; Staples: ${res.stapleQty}</div>
          </div>
          <div class="stat-card">
            <div class="k">Axle &amp; Locking (60mm)</div>
            <div class="v">Cut: ${res.axleLenMm} mm</div>
            <div class="sub">Straps: ${res.lockingStrapQty} &bull; Lock Collars: ${res.lockingCollarQty} &bull; Oct Collars: ${res.axleCollarQty}</div>
          </div>
          <div class="stat-card">
            <div class="k">205mm Box &amp; UPH140 Guides</div>
            <div class="v">Box: ${res.boxLenMm} mm &bull; Guide: ${res.guideLenMm} mm</div>
            <div class="sub">Cover Caps: ${res.coverCapQty} &bull; ${escapeHtml(C.BOX_MODE_LABELS[res.boxOption])}</div>
          </div>
        </div>

        <table class="bom-table" id="bomLinesTable">
          <thead>
            <tr>
              <th class="cb-cell" title="Include/Exclude line from BOM total">&#10003;</th>
              <th>Code</th>
              <th>Description</th>
              <th class="num">Qty</th>
              <th class="num">Len</th>
              <th class="num">Mat (&pound;)</th>
              <th class="num">Waste (&pound;)</th>
              <th class="num">Total (&pound;)</th>
              <th>Rule</th>
              <th>Waste Rule</th>
            </tr>
          </thead>
          <tbody id="bomLinesTbody">
            ${res.lines.map(l => {
              const isDeselected = Compact.state.drawerState.deselectedKeys.has(l.lineKey);
              const cls = l.omitted
                ? "omitted-row"
                : ((isDeselected ? "deselected-row " : "") + (l.rowTypeClass || ""));
              const wPillClass = l.waste > 0 ? "pill-waste" : "pill-f";
              const checkedAttr = (!l.omitted && !isDeselected) ? "checked" : "";
              const disabledAttr = l.omitted ? "disabled" : "";
              return `
                <tr class="${cls}">
                  <td class="cb-cell"><input type="checkbox" class="bom-line-cb" data-line-key="${escapeHtml(l.lineKey)}" ${checkedAttr} ${disabledAttr} /></td>
                  <td><code>${escapeHtml(l.code || "-")}</code></td>
                  <td>${escapeHtml(l.desc)}</td>
                  <td class="num">${l.qty}</td>
                  <td class="num">${l.lenMm ? Math.round(l.lenMm) : "-"}</td>
                  <td class="num">${l.matCost.toFixed(2)}</td>
                  <td class="num">${l.waste ? l.waste.toFixed(2) : "-"}</td>
                  <td class="num"><strong>${l.lineTotal.toFixed(2)}</strong></td>
                  <td><span class="pill ${l.ruleClass}">${escapeHtml(l.ruleTag)}</span></td>
                  <td><span class="pill ${wPillClass}">${escapeHtml(l.wasteRule)}</span></td>
                </tr>
              `;
            }).join("")}
            ${Compact.state.drawerState.customLines.map(cl => renderCustomBomRowHtml(cl)).join("")}
          </tbody>
        </table>

        <div class="bom-add-bar">
          <button type="button" class="btn btn-primary" id="addCustomBomLineBtn">
            <span style="font-size:15px;font-weight:700;line-height:1;">+</span> Add Custom Line
          </button>
          <span style="font-size:11px;color:var(--text-muted);">Untick any row above to exclude it from this BOM total, or add custom items here.</span>
        </div>
      </div>

      <div id="drawerMfgPane" class="drawer-pane ${showMfgTab ? "active" : ""}">
        <div class="summary-grid">
          <div class="stat-card highlight-purple">
            <div class="k">Total Mfg Time</div>
            <div class="v">${res.mfgTimeMin.toFixed(2)} min</div>
            <div class="sub">${res.mfgHours.toFixed(2)} hours &bull; ${res.slatQty} slats</div>
          </div>
          <div class="stat-card highlight-amber">
            <div class="k">Manufacturing Cost</div>
            <div class="v">${fmtGBP(res.mfgCost, false)}</div>
            <div class="sub">Rate: ${fmtGBP(res.mfgRatePerHr, false)} / hr</div>
          </div>
          <div class="stat-card highlight-green">
            <div class="k">Materials + Mfg Cost</div>
            <div class="v" id="sumMatPlusMfgVal">${fmtGBP(res.bomCost + res.mfgCost, false)}</div>
            <div class="sub" id="sumMatPlusMfgSub">BOM: ${fmtGBP(res.bomCost, false)} + Mfg: ${fmtGBP(res.mfgCost, false)}</div>
          </div>
        </div>

        <table class="bom-table">
          <thead>
            <tr>
              <th>Process</th>
              <th>Formula (55mm Compact)</th>
              <th class="num">Time (min)</th>
              <th class="num">Cost (&pound;)</th>
            </tr>
          </thead>
          <tbody>${mfgRowsHtml}</tbody>
          <tfoot>
            <tr style="background:#f8fafc;font-weight:700;border-top:2px solid #94a3b8;">
              <td colspan="2">Total Manufacturing Time &amp; Cost</td>
              <td class="num">${res.mfgTimeMin.toFixed(2)} min</td>
              <td class="num">${fmtGBP(res.mfgCost, false)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;

    refreshDrawerTotalsUI();
  }

  const drawerBodyEl = document.getElementById("drawerBody");

  drawerBodyEl.addEventListener("change", e => {
    const stdCb = e.target.closest("input.bom-line-cb");
    if (stdCb) {
      const key = stdCb.dataset.lineKey;
      const tr = stdCb.closest("tr");
      if (stdCb.checked) {
        Compact.state.drawerState.deselectedKeys.delete(key);
        if (tr) tr.classList.remove("deselected-row");
      } else {
        Compact.state.drawerState.deselectedKeys.add(key);
        if (tr) tr.classList.add("deselected-row");
      }
      refreshDrawerTotalsUI();
      return;
    }

    const custCb = e.target.closest("input.custom-line-cb");
    if (custCb) {
      const id = parseInt(custCb.dataset.customId, 10);
      const cl = Compact.state.drawerState.customLines.find(c => c.id === id);
      const tr = custCb.closest("tr");
      if (cl) {
        cl.enabled = custCb.checked;
        if (tr) tr.classList.toggle("deselected-row", !cl.enabled);
        refreshDrawerTotalsUI();
      }
    }
  });

  drawerBodyEl.addEventListener("input", e => {
    const inp = e.target.closest("input.bom-edit-input");
    if (!inp) return;
    const id = parseInt(inp.dataset.customId, 10);
    const field = inp.dataset.field;
    const cl = Compact.state.drawerState.customLines.find(c => c.id === id);
    if (!cl) return;

    if (field === "code") cl.code = inp.value;
    else if (field === "desc") cl.desc = inp.value;
    else if (field === "qty") cl.qty = Math.max(0, parseFloat(inp.value) || 0);
    else if (field === "cost") cl.cost = Math.max(0, parseFloat(inp.value) || 0);

    const tr = inp.closest("tr");
    if (tr) {
      const totEl = tr.querySelector(".custom-line-total");
      if (totEl) totEl.textContent = ((Number(cl.qty) || 0) * (Number(cl.cost) || 0)).toFixed(2);
    }
    refreshDrawerTotalsUI();
  });

  drawerBodyEl.addEventListener("click", e => {
    const dTab = e.target.closest(".drawer-tab-btn");
    if (dTab) {
      drawerBodyEl.querySelectorAll(".drawer-tab-btn").forEach(b => b.classList.remove("active"));
      drawerBodyEl.querySelectorAll(".drawer-pane").forEach(p => p.classList.remove("active"));
      dTab.classList.add("active");
      const pane = document.getElementById(dTab.dataset.drawerPane);
      if (pane) pane.classList.add("active");
      return;
    }

    if (e.target.closest("#addCustomBomLineBtn")) {
      const cl = { id: Compact.state.nextCustomId++, enabled: true, code: "", desc: "", qty: 1, cost: 0 };
      Compact.state.drawerState.customLines.push(cl);
      const tbody = document.getElementById("bomLinesTbody");
      if (tbody) {
        tbody.insertAdjacentHTML("beforeend", renderCustomBomRowHtml(cl));
        const newRow = tbody.querySelector(`tr[data-custom-id="${cl.id}"]`);
        if (newRow) {
          const firstIn = newRow.querySelector('input[data-field="code"]');
          if (firstIn) firstIn.focus();
        }
      }
      refreshDrawerTotalsUI();
      return;
    }

    const delBtn = e.target.closest("button[data-remove-custom]");
    if (delBtn) {
      const id = parseInt(delBtn.dataset.removeCustom, 10);
      Compact.state.drawerState.customLines = Compact.state.drawerState.customLines.filter(c => c.id !== id);
      const tr = delBtn.closest("tr");
      if (tr) tr.remove();
      refreshDrawerTotalsUI();
    }
  });

  // =========================================================================
  // EDITABLE PRICING INSPECTOR
  // =========================================================================
  function renderInspector() {
    const items = Compact.state.appData.items;
    document.getElementById("componentInspectTable").innerHTML = `
      <thead>
        <tr>
          <th class="cb-col">Avail</th>
          <th>Group</th>
          <th>Stock Code</th>
          <th>Description</th>
          <th>W/H</th>
          <th>Unit</th>
          <th class="num">Unit Price (&pound;)</th>
          <th class="num">Waste Rate (&pound;/m)</th>
        </tr>
      </thead>
      <tbody>
        ${items.map((it, idx) => {
          const en = it.enabled !== false;
          const hasWaste = it.stockStepMm > 0;
          return `
            <tr class="${en ? "" : "disabled-row"}">
              <td class="cb-col"><input type="checkbox" class="enable-cb" data-idx="${idx}" ${en ? "checked" : ""} /></td>
              <td>${escapeHtml(it.group)}</td>
              <td><input type="text" class="text-input code-in" data-field="code" data-idx="${idx}" value="${escapeHtml(it.code)}" /></td>
              <td><input type="text" class="text-input desc-in" data-field="desc" data-idx="${idx}" value="${escapeHtml(it.desc)}" /></td>
              <td>${it.whTag ? `<span class="pill pill-w">${escapeHtml(it.whTag)}</span>` : "-"}</td>
              <td>${escapeHtml(it.unit)}</td>
              <td class="num"><input type="number" class="price-input" step="0.01" min="0" data-field="cost" data-idx="${idx}" value="${it.cost.toFixed(2)}" /></td>
              <td class="num">${hasWaste
                ? `<input type="number" class="price-input" step="0.01" min="0" data-field="wasteRate" data-idx="${idx}" value="${it.wasteRate.toFixed(2)}" />`
                : "-"}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    `;
  }

  const lookupPanel = document.getElementById("lookupPanel");

  lookupPanel.addEventListener("change", e => {
    const cb = e.target.closest("input.enable-cb");
    if (!cb) return;
    const idx = parseInt(cb.dataset.idx, 10);
    const item = Compact.state.appData.items[idx];
    if (!item) return;
    item.enabled = cb.checked;
    const tr = cb.closest("tr");
    if (tr) tr.classList.toggle("disabled-row", !item.enabled);
    markPricesDirty(true);
    renderMatrix();
  });

  lookupPanel.addEventListener("input", e => {
    const inp = e.target.closest("input.price-input, input.text-input");
    if (!inp) return;
    const idx = parseInt(inp.dataset.idx, 10);
    const field = inp.dataset.field;
    const item = Compact.state.appData.items[idx];
    if (!item) return;

    if (field === "code") item.code = inp.value;
    else if (field === "desc") item.desc = inp.value;
    else if (field === "cost") item.cost = Math.max(0, parseFloat(inp.value) || 0);
    else if (field === "wasteRate") item.wasteRate = Math.max(0, parseFloat(inp.value) || 0);

    inp.classList.add("edited");
    markPricesDirty(true);
    renderMatrix();
  });

  // =========================================================================
  // DRAWING & SUMMARY MODAL + SAVE / RESET / CSV / PRINT
  // =========================================================================
  document.getElementById("openDrawingSummaryBtn").addEventListener("click", Compact.openDrawingSummaryModal);

  const closeDrawingModal = () => {
    document.getElementById("drawingModal").classList.remove("active");
    document.getElementById("drawingModalBody").innerHTML = "";
  };
  document.getElementById("closeDrawingModalBtn").addEventListener("click", closeDrawingModal);
  document.getElementById("drawingModal").addEventListener("click", e => {
    if (e.target.id === "drawingModal") closeDrawingModal();
  });
  document.getElementById("downloadSvgBtn").addEventListener("click", () => {
    const svg = document.getElementById("compactDrawingSvg");
    const selectedCell = Compact.state.selectedCell;
    if (!svg || !selectedCell) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SeceuroGlide-Compact-${selectedCell.ow}x${selectedCell.h}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("saveBrowserBtn").addEventListener("click", () => {
    try {
      localStorage.setItem(C.STORAGE_KEY, JSON.stringify(Compact.state.appData));
      markPricesDirty(false);
      alert("SeceuroGlide Compact pricing edits saved in this browser.");
    } catch (err) {
      alert("Could not save to localStorage: " + err.message);
    }
  });

  document.getElementById("resetPricesBtn").addEventListener("click", () => {
    if (!confirm("Reset all SeceuroGlide Compact prices back to defaults?")) return;
    localStorage.removeItem(C.STORAGE_KEY);
    Compact.state.appData = Compact.createDefaultData();
    markPricesDirty(false);
    document.getElementById("fileStatusText").textContent = "Built-in Compact BOM Loaded";
    renderInspector();
    renderMatrix();
  });

  document.getElementById("exportGridBtn").addEventListener("click", () => {
    const opts = getOptions();
    const viewLabel = Compact.state.activePriceView;
    const header = ["Guide H \\ Over Guide W (mm)", ...C.GRID_WIDTHS];
    const rows = [header];
    Compact.state.currentGrid.forEach((row, hi) => {
      rows.push([
        C.GRID_HEIGHTS[hi],
        ...row.map(res => viewLabel === "mfg"
          ? `${res.mfgTimeMin.toFixed(2)} min / £${res.mfgCost.toFixed(2)}`
          : res.displayPrice.toFixed(2))
      ]);
    });
    Compact.downloadCSV(`seceuroglide-compact-${viewLabel}-${opts.boxOption}-${opts.partBuildMode}.csv`, rows);
  });

  document.getElementById("exportSingleBomBtn").addEventListener("click", () => {
    const selectedCell = Compact.state.selectedCell;
    if (!selectedCell || !selectedCell.result) return;
    const res = selectedCell.result;
    const t = computeDrawerTotals();
    const opts = t.opts;
    const drawerState = Compact.state.drawerState;

    const activeStdRows = res.lines
      .filter(l => !l.omitted && !drawerState.deselectedKeys.has(l.lineKey))
      .map(l => [l.code, l.desc, l.qty, l.lenMm || "", l.matCost.toFixed(2), l.waste.toFixed(2), l.lineTotal.toFixed(2), l.ruleTag, l.wasteRule]);

    const activeCustomRows = drawerState.customLines
      .filter(cl => cl.enabled)
      .map(cl => {
        const lineTot = (Number(cl.qty) || 0) * (Number(cl.cost) || 0);
        return [cl.code, cl.desc, cl.qty, "", lineTot.toFixed(2), "0.00", lineTot.toFixed(2), "Custom", "No waste"];
      });

    const mfgCsvRows = res.mfgBreakdown.map(s => [s.name, s.formula, `${s.time.toFixed(2)} min`, s.cost.toFixed(2)]);

    const rows = [
      ["Product", "SeceuroGlide Compact", "Over Guide Width", `${res.ow}mm`, "Clear Width", `${res.clearW}mm`, "Guide Height", `${res.guideLenMm}mm`, "Clear Height", `${res.clearH}mm`, "Overall Height", `${res.overallHeightMm}mm`, "Box", C.BOX_MODE_LABELS[res.boxOption]],
      ["BOM Cost", t.bomCost.toFixed(2), `Net Cost (${opts.marginPct}% Margin)`, t.netCost.toFixed(2), `Retail Price (${opts.discountPct}% Disc)`, t.retailPrice.toFixed(2), "Mfg Time (min)", res.mfgTimeMin.toFixed(2), "Mfg Cost (£)", res.mfgCost.toFixed(2)],
      [],
      ["Stock Code", "Description", "Qty", "Length (mm)", "Material (£)", "Waste (£)", "Total (£)", "Rule", "Waste Rule"],
      ...activeStdRows,
      ...activeCustomRows,
      [],
      ["", "", "", "TOTALS", t.matTotal.toFixed(2), t.wasteTotal.toFixed(2), t.bomCost.toFixed(2), "", ""],
      [],
      ["MANUFACTURING TIME BREAKDOWN", `Rate: £${res.mfgRatePerHr.toFixed(2)}/hr`],
      ["Process", "Formula", "Time (min)", "Cost (£)"],
      ...mfgCsvRows,
      ["TOTAL MFG", "", `${res.mfgTimeMin.toFixed(2)} min`, res.mfgCost.toFixed(2)]
    ];
    Compact.downloadCSV(`BOM-SeceuroGlide-Compact-${res.ow}x${res.guideLenMm}.csv`, rows);
  });

  document.getElementById("printBomPdfBtn").addEventListener("click", () => {
    const selectedCell = Compact.state.selectedCell;
    if (!selectedCell || !selectedCell.result) {
      alert("Select a cell or calculate a custom size BOM first.");
      return;
    }
    const res = selectedCell.result;
    const t = computeDrawerTotals();
    const opts = t.opts;
    const drawerState = Compact.state.drawerState;
    const printSheet = document.getElementById("printSheet");

    const activeStdRows = res.lines
      .filter(l => !l.omitted && !drawerState.deselectedKeys.has(l.lineKey))
      .map(l => `
        <tr>
          <td><code>${escapeHtml(l.code || "-")}</code></td>
          <td>${escapeHtml(l.desc)}</td>
          <td class="num">${l.qty}</td>
          <td class="num">${l.lenMm ? Math.round(l.lenMm) : "-"}</td>
          <td class="num">${l.matCost.toFixed(2)}</td>
          <td class="num">${l.waste ? l.waste.toFixed(2) : "-"}</td>
          <td class="num"><strong>${l.lineTotal.toFixed(2)}</strong></td>
          <td>${escapeHtml(l.ruleTag)}</td>
        </tr>
      `).join("");

    const activeCustomRows = drawerState.customLines
      .filter(cl => cl.enabled)
      .map(cl => {
        const lineTot = (Number(cl.qty) || 0) * (Number(cl.cost) || 0);
        return `
          <tr>
            <td><code>${escapeHtml(cl.code || "-")}</code></td>
            <td>${escapeHtml(cl.desc || "Custom Item")}</td>
            <td class="num">${cl.qty}</td>
            <td class="num">-</td>
            <td class="num">${lineTot.toFixed(2)}</td>
            <td class="num">-</td>
            <td class="num"><strong>${lineTot.toFixed(2)}</strong></td>
            <td>Custom</td>
          </tr>
        `;
      }).join("");

    const mfgRows = res.mfgBreakdown.map(s => `
      <tr>
        <td><strong>${escapeHtml(s.name)}</strong></td>
        <td><code>${escapeHtml(s.formula)}</code></td>
        <td class="num">${s.time.toFixed(2)} min</td>
        <td class="num">${fmtGBP(s.cost, false)}</td>
      </tr>
    `).join("");

    printSheet.innerHTML = `
      <div class="print-header">
        <div>
          <h1>SeceuroGlide Compact — Bill of Materials</h1>
          <div class="print-sub">
            Over Guide Width: <strong>${res.ow} mm</strong> (Clear: ${res.clearW} mm) &bull;
            Guide H: <strong>${res.guideLenMm} mm</strong> (Clear H: ${res.clearH} mm) &bull;
            Box: <strong>${escapeHtml(C.BOX_MODE_LABELS[res.boxOption])}</strong>
          </div>
        </div>
        <div class="print-meta-right">
          <div>Printed: ${escapeHtml(new Date().toLocaleDateString("en-GB"))}</div>
        </div>
      </div>

      <div class="print-spec-grid">
        <div class="print-spec-box"><div class="k">Clear Opening</div><div class="v">${res.clearW} &times; ${res.clearH} mm</div></div>
        <div class="print-spec-box"><div class="k">Overall (incl. 205 Box)</div><div class="v">${res.ow} &times; ${res.overallHeightMm} mm</div></div>
        <div class="print-spec-box"><div class="k">Curtain (CD300)</div><div class="v">${res.slatQty} slats @ ${res.curtainWidthMm} mm</div></div>
        <div class="print-spec-box"><div class="k">Axle (60mm Oct)</div><div class="v">${res.axleLenMm} mm (${res.lockingStrapQty} straps)</div></div>
      </div>

      <div class="print-summary-grid">
        <div class="print-sum-card blue"><div class="k">BOM Cost</div><div class="v">${fmtGBP(t.bomCost, false)}</div><div class="sub">Mat: ${fmtGBP(t.matTotal, false)} &bull; Waste: ${fmtGBP(t.wasteTotal, false)}</div></div>
        <div class="print-sum-card green"><div class="k">Net Cost (${opts.marginPct}% Margin)</div><div class="v">${fmtGBP(t.netCost, false)}</div><div class="sub">Profit: ${fmtGBP(t.netCost - t.bomCost, false)}</div></div>
        <div class="print-sum-card amber"><div class="k">Retail Price (${opts.discountPct}% Disc.)</div><div class="v">${fmtGBP(t.retailPrice, false)}</div><div class="sub">Less ${opts.discountPct}% = ${fmtGBP(t.netCost, false)}</div></div>
        <div class="print-sum-card purple"><div class="k">Mfg Time &amp; Cost</div><div class="v">${res.mfgTimeMin.toFixed(1)} min / ${fmtGBP(res.mfgCost, false)}</div><div class="sub">${res.mfgHours.toFixed(2)} hrs @ ${fmtGBP(res.mfgRatePerHr, false)}/hr</div></div>
      </div>

      <div class="print-section-title">Bill of Materials</div>
      <table class="print-table">
        <thead>
          <tr><th>Code</th><th>Description</th><th class="num">Qty</th><th class="num">Len (mm)</th><th class="num">Mat (&pound;)</th><th class="num">Waste (&pound;)</th><th class="num">Total (&pound;)</th><th>Rule</th></tr>
        </thead>
        <tbody>${activeStdRows}${activeCustomRows}</tbody>
        <tfoot>
          <tr><td colspan="4" class="num">TOTALS</td><td class="num">${t.matTotal.toFixed(2)}</td><td class="num">${t.wasteTotal.toFixed(2)}</td><td class="num">${t.bomCost.toFixed(2)}</td><td></td></tr>
        </tfoot>
      </table>

      <div class="print-section-title">Manufacturing Time &amp; Cost Breakdown</div>
      <table class="print-table">
        <thead><tr><th>Process</th><th>Formula</th><th class="num">Time (min)</th><th class="num">Cost (&pound;)</th></tr></thead>
        <tbody>${mfgRows}</tbody>
        <tfoot><tr><td colspan="2" class="num">TOTAL MANUFACTURING</td><td class="num">${res.mfgTimeMin.toFixed(2)} min (${res.mfgHours.toFixed(2)} hrs)</td><td class="num">${fmtGBP(res.mfgCost, false)}</td></tr></tfoot>
      </table>

      <div class="print-drawings-page">
        <div class="print-drawing-block">
          <h2>Plan &amp; Side View Drawings &mdash; Over Guide: ${res.ow} &times; Guide H: ${res.guideLenMm} mm</h2>
          ${Compact.buildCompactDrawingSVG(res)}
        </div>
        <div class="print-drawing-block">
          ${Compact.buildConfigurationSummaryHtml(res)}
        </div>
      </div>
    `;

    const prevTitle = document.title;
    document.title = `BOM-Compact-${res.ow}x${res.guideLenMm}`;
    window.addEventListener("afterprint", () => {
      document.title = prevTitle;
      printSheet.innerHTML = "";
    }, { once: true });
    window.print();
  });

  // =========================================================================
  // ZOOM, CUSTOM SIZE & EVENT LISTENERS
  // =========================================================================
  document.getElementById("fitPageBtn").addEventListener("click", () => {
    Compact.state.fitPageActive = !Compact.state.fitPageActive;
    if (!Compact.state.fitPageActive) Compact.state.tableZoom = 1;
    applyTableScale();
  });
  document.getElementById("zoomOutBtn").addEventListener("click", () => {
    Compact.state.fitPageActive = false;
    Compact.state.tableZoom = Math.max(0.2, Number(((Compact.state.tableZoom || 1) - 0.1).toFixed(2)));
    applyTableScale();
  });
  document.getElementById("zoomInBtn").addEventListener("click", () => {
    Compact.state.fitPageActive = false;
    Compact.state.tableZoom = Math.min(2.0, Number(((Compact.state.tableZoom || 1) + 0.1).toFixed(2)));
    applyTableScale();
  });
  document.getElementById("zoomResetBtn").addEventListener("click", () => {
    Compact.state.fitPageActive = false;
    Compact.state.tableZoom = 1;
    applyTableScale();
  });
  window.addEventListener("resize", () => { if (Compact.state.fitPageActive) applyTableScale(); });

  const customToggle = document.getElementById("customSizeToggle");
  const customBox = document.getElementById("customSizeBox");
  const runCustomBOM = () => {
    const opts = getOptions();
    const cw = Math.round(parseFloat(document.getElementById("customW").value));
    const ch = Math.round(parseFloat(document.getElementById("customH").value));

    if (isNaN(cw) || isNaN(ch)) {
      alert("Please enter valid numeric Over Guide Width and Guide Height values in mm.");
      return;
    }
    if (cw < C.MIN_WIDTH_MM || cw > C.MAX_WIDTH_MM) {
      alert(`Over Guide Width ${cw} mm is outside the SeceuroGlide Compact range (${C.MIN_WIDTH_MM} mm – ${C.MAX_WIDTH_MM} mm).`);
      return;
    }
    if (ch < C.MIN_HEIGHT_MM || ch > C.MAX_HEIGHT_MM) {
      alert(`Guide Height ${ch} mm is outside the SeceuroGlide Compact range (${C.MIN_HEIGHT_MM} mm – ${C.MAX_HEIGHT_MM} mm).`);
      return;
    }

    document.getElementById("customW").value = cw;
    document.getElementById("customH").value = ch;
    document.querySelectorAll("table.matrix td.selected").forEach(el => el.classList.remove("selected"));
    openDrawer(Compact.calculateBOM(cw, ch, opts));
  };

  customToggle.addEventListener("change", () => {
    customBox.classList.toggle("hidden", !customToggle.checked);
    if (customToggle.checked) runCustomBOM();
  });
  document.getElementById("calcCustomBtn").addEventListener("click", runCustomBOM);
  ["customW", "customH"].forEach(id => {
    document.getElementById(id).addEventListener("keydown", e => {
      if (e.key === "Enter") runCustomBOM();
    });
  });

  document.querySelectorAll("#priceViewToggle .seg-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#priceViewToggle .seg-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      Compact.state.activePriceView = btn.dataset.view;
      renderMatrix();
    });
  });

  ["boxOption", "includeWaste", "partBuildMode", "marginPct", "discountPct", "mfgHourlyRate"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", renderMatrix);
    el.addEventListener("input", e => {
      if (e.target.type === "number") renderMatrix();
    });
  });

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });

  document.getElementById("closeDrawerBtn").addEventListener("click", () => {
    document.getElementById("bomDrawer").classList.add("hidden");
    Compact.state.selectedCell = null;
    Compact.state.drawerState = { cellKey: null, deselectedKeys: new Set(), customLines: [] };
    document.querySelectorAll("table.matrix td.selected").forEach(el => el.classList.remove("selected"));
    if (Compact.state.fitPageActive) setTimeout(applyTableScale, 20);
  });

  const matrixTable = document.getElementById("matrixTable");
  const tooltip = document.getElementById("tooltip");
  let lastHoverCol = null;
  let lastHoverRow = null;

  matrixTable.addEventListener("mousemove", e => {
    const td = e.target.closest("td");
    if (!td) { tooltip.style.display = "none"; return; }
    const rIdx = parseInt(td.dataset.row, 10);
    const cIdx = parseInt(td.dataset.col, 10);
    if (isNaN(rIdx) || isNaN(cIdx)) return;

    if (lastHoverRow && lastHoverRow !== td.parentElement) lastHoverRow.classList.remove("row-hover");
    td.parentElement.classList.add("row-hover");
    lastHoverRow = td.parentElement;

    const th = matrixTable.querySelector(`thead th[data-col="${cIdx}"]`);
    if (lastHoverCol && lastHoverCol !== th) lastHoverCol.classList.remove("col-hover");
    if (th) { th.classList.add("col-hover"); lastHoverCol = th; }

    const res = Compact.state.currentGrid[rIdx][cIdx];
    tooltip.innerHTML = `
      <div class="tt-title">SeceuroGlide Compact &bull; Over Guide: ${res.ow} &times; Guide H: ${res.guideLenMm} mm</div>
      <div class="tt-price">BOM: ${fmtGBP(res.bomCost, false)} &bull; Net: ${fmtGBP(res.netCost, false)} &bull; Retail: ${fmtGBP(res.retailPrice, false)}</div>
      <div style="color:#c4b5fd;font-family:var(--mono);font-size:11.5px;margin-bottom:4px;">Mfg: ${res.mfgTimeMin.toFixed(1)} min (${res.mfgHours.toFixed(2)}h) &bull; ${fmtGBP(res.mfgCost, false)}</div>
      <div>Clear Opening (Open): <strong>${res.clearW} &times; ${res.clearH} mm</strong></div>
      <div>Overall (incl. 205 Box): <strong>${res.ow} &times; ${res.overallHeightMm} mm</strong></div>
      <div>Curtain: <strong>${res.slatQty} slats</strong> (${res.visibleLathCount} visible) @ ${res.curtainWidthMm} mm</div>
    `;
    tooltip.style.display = "block";
    tooltip.style.left = Math.min(window.innerWidth - 370, e.clientX + 14) + "px";
    tooltip.style.top = Math.min(window.innerHeight - 190, e.clientY + 14) + "px";
  });

  matrixTable.addEventListener("mouseleave", () => {
    tooltip.style.display = "none";
    if (lastHoverRow) lastHoverRow.classList.remove("row-hover");
    if (lastHoverCol) lastHoverCol.classList.remove("col-hover");
  });

  matrixTable.addEventListener("click", e => {
    const td = e.target.closest("td");
    if (!td) return;
    const rIdx = parseInt(td.dataset.row, 10);
    const cIdx = parseInt(td.dataset.col, 10);
    const res = Compact.state.currentGrid[rIdx]?.[cIdx];
    if (!res) return;

    document.querySelectorAll("table.matrix td.selected").forEach(el => el.classList.remove("selected"));
    td.classList.add("selected");
    openDrawer(res);
  });

  // =========================================================================
  // STARTUP
  // =========================================================================
  function loadSavedPricing() {
    try {
      const raw = localStorage.getItem(C.STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) {
        Compact.state.appData = parsed;
        document.getElementById("fileStatusText").textContent = "Built-in Compact BOM (+ Browser Edits)";
        return true;
      }
    } catch (e) {}
    return false;
  }

  loadSavedPricing();
  renderInspector();
  renderMatrix();
})(window);