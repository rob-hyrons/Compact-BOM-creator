(function (global) {
  "use strict";

  const Compact = global.CompactBOM;
  const C = Compact.CONSTANTS;

  Compact.resolveSelectedCd300Slat = function (defaultItem) {
    const sel = Compact.state.selectedSlatOption || "default";

    if (sel.startsWith("group:")) {
      const grpId = sel.slice(6);
      const grp = (Compact.state.cd300Groups || []).find(g => g.id === grpId);
      if (grp) {
        return {
          mode: "group",
          code: `CD300-${grp.id}`,
          desc: `CD300 Slat — ${grp.name} (Avg £${grp.avgPrice.toFixed(2)}/m)`,
          cost: grp.avgPrice,
          wasteRate: grp.avgPrice,
          stockStepMm: grp.stockStepMm || 3500,
          label: `${grp.name} (£${grp.avgPrice.toFixed(2)}/m)`
        };
      }
    }

    if (sel.startsWith("slat:")) {
      const code = sel.slice(5);
      const slat = (Compact.state.cd300Slats || []).find(s => s.code === code);
      if (slat) {
        return {
          mode: "slat",
          code: slat.code,
          desc: slat.desc,
          cost: slat.pricePerM,
          wasteRate: slat.pricePerM,
          stockStepMm: slat.stockStepMm || 3500,
          label: `${slat.displayColour} (${slat.code} • £${slat.pricePerM.toFixed(2)}/m)`
        };
      }
    }

    return {
      mode: "default",
      code: defaultItem ? defaultItem.code : "SL300WH",
      desc: defaultItem ? defaultItem.desc : "CD300 unvented white 9016 slat 7m (500)",
      cost: defaultItem ? defaultItem.cost : 1.26,
      wasteRate: defaultItem ? defaultItem.wasteRate : 1.14,
      stockStepMm: defaultItem ? defaultItem.stockStepMm : 3500,
      label: defaultItem ? `Default (${defaultItem.code} • £${defaultItem.cost.toFixed(2)}/m)` : "Default (SL300WH)"
    };
  };

  function calcOffcutWaste(cutLenMm, qtyEach, stockStepMm, wasteRatePerM, includeWaste) {
    if (!stockStepMm || !wasteRatePerM) {
      return { wasteMm: 0, wasteCost: 0, rule: "No waste" };
    }
    const barsUsed = Math.max(1, Math.ceil(cutLenMm / stockStepMm - 1e-9));
    const singleWasteMm = Math.max(0, barsUsed * stockStepMm - cutLenMm);
    const totalWasteMm = singleWasteMm * qtyEach;
    const wasteCost = includeWaste ? (totalWasteMm / 1000) * wasteRatePerM : 0;
    const stepLabel = `${(stockStepMm / 1000).toFixed(2).replace(/\.00$/, "")}m`;
    return {
      wasteMm: totalWasteMm,
      wasteCost,
      rule: includeWaste
        ? `${totalWasteMm.toFixed(0)}mm (${stepLabel} step)`
        : `Disabled (${totalWasteMm.toFixed(0)}mm)`
    };
  }

  function calculateManufacturingTime(ow, guideLenMm, slatQty, opts) {
    const owM = ow / 1000;
    const guideM = guideLenMm / 1000;
    const buildMode = opts.partBuildMode || "none";
    const isCurtainOnly = buildMode === "curtain_only";
    const isAxleOnly = buildMode === "axle_only";
    const hourlyRate = Math.max(0, opts.mfgHourlyRate !== undefined ? (parseFloat(opts.mfgHourlyRate) || 0) : 14);

    const steps = [
      { name: "Pre-picking",               formula: "15 min",                              time: 15,                        include: true },
      { name: "Slat Cutting",              formula: `(${slatQty} * ${owM.toFixed(2)}m) * 0.20`, time: (slatQty * owM) * 0.20, include: !isAxleOnly },
      { name: "Curtain Assembly",          formula: `(${slatQty} * 1.10) + 30`,            time: (slatQty * 1.10) + 30,     include: !isAxleOnly },
      { name: "Bottom Slat & Safety Edge", formula: "18 min",                              time: 18,                        include: !isAxleOnly },
      { name: "Axle & Motor Assembly",     formula: `(${owM.toFixed(2)}m * 4.0) + 25`,     time: (owM * 4.0) + 25,          include: !isCurtainOnly },
      { name: "Box & Guide Preparation",   formula: `(${guideM.toFixed(2)}m * 6) + 25`,   time: (guideM * 6) + 25,         include: !isAxleOnly && !isCurtainOnly },
      { name: "Packing & Dispatch",        formula: "35 min",                              time: 35,                        include: true }
    ];

    const breakdown = steps
      .filter(s => s.include)
      .map(s => ({
        name: s.name,
        formula: s.formula,
        time: s.time,
        cost: (s.time / 60) * hourlyRate
      }));

    const totalTimeMin = breakdown.reduce((sum, s) => sum + s.time, 0);
    return {
      totalTimeMin,
      totalHours: totalTimeMin / 60,
      totalCost: (totalTimeMin / 60) * hourlyRate,
      hourlyRate,
      breakdown
    };
  }

  // ow = Over Guide Width (back of guides, mm)
  // guideH = Guide Height (mm)
  Compact.calculateBOM = function (ow, guideH, opts) {
    const appData = Compact.state.appData;
    const boxOption = opts.boxOption || "full";
    const buildMode = opts.partBuildMode || "none";
    const isCurtainOnly = buildMode === "curtain_only";
    const isAxleOnly = buildMode === "axle_only";
    const isPartialBuild = buildMode !== "none";
    const includeWaste = opts.includeWaste !== false;

    const clearW = Math.max(0, ow - 2 * C.GUIDE_WIDTH_MM);
    const guideLenMm = guideH;
    const clearH = Math.max(0, guideH - C.BOTTOM_HANGDOWN_MM);
    const overallHeightMm = guideLenMm + C.ENDPLATE_SIZE_MM;
    const boxLenMm = Math.max(0, ow - C.BOX_ENDPLATE_ALLOW_MM);
    const axleLenMm = Math.max(0, ow - C.AXLE_ALLOW_MM);
    const curtainWidthMm = Math.max(0, ow - C.CURTAIN_ALLOW_MM);

    const visibleLathCount = Math.floor(clearH / C.SLAT_PITCH_MM);
    const slatQty = Math.ceil((guideH - 25) / C.SLAT_PITCH_MM);
    const endlockQty = Math.floor(slatQty / 2) * 2;
    const stapleQty = (slatQty + 1) * 3;
    const lockingStrapQty = Math.max(2, Math.ceil(curtainWidthMm / 700));
    const lockingCollarQty = lockingStrapQty * 2;
    const axleCollarQty = Math.max(2, Math.ceil(axleLenMm / 1000));
    const coverCapQty = Math.ceil((2 * guideLenMm) / 400);

    const defaultSlatItem = appData.items.find(it => it.ruleType === "curtain_slat");
    const activeSlat = Compact.resolveSelectedCd300Slat(defaultSlatItem);

    const lines = [];
    let materialTotal = 0;
    let wasteTotal = 0;

    for (const item of appData.items) {
      if (isCurtainOnly) {
        const curtainAllowed = ["SL300WH", "EL301I0", "SL404A0", "BS110E1", "BS771B1", "BS780B1", "TEXT"].includes(item.id);
        if (!curtainAllowed) continue;
      } else if (isAxleOnly) {
        const axleAllowed = ["AX658R0", "AX600C0", "AX280B0", "AX606E0", "AX070C0", "AX070L0", "MT850A1", "MT710P0", "MK700B3", "MT110M1", "MT902M2", "MT909M0"].includes(item.id);
        if (!axleAllowed) continue;
      }

      if (item.ruleType === "box_bottom" && boxOption !== "full") continue;
      if (item.ruleType === "box_top" && boxOption === "none") continue;

      if (item.enabled === false) {
        lines.push({
          lineKey: item.id,
          code: item.code,
          desc: item.desc,
          group: item.group,
          qty: 0,
          lenMm: 0,
          matCost: 0,
          waste: 0,
          lineTotal: 0,
          ruleTag: "Disabled",
          ruleClass: "pill-na",
          wasteRule: "Disabled",
          omitted: true,
          rowTypeClass: ""
        });
        continue;
      }

      let lineCode = item.code;
      let lineDesc = item.desc;
      let qty = item.qty;
      let lenMm = 0;
      let matCost = 0;
      let waste = 0;
      let ruleTag = "Fixed";
      let ruleClass = "pill-f";
      let wasteRule = "No waste";
      let rowTypeClass = "";

      switch (item.ruleType) {
        case "fixed_each":
          qty = item.qty;
          matCost = qty * item.cost;
          break;

        case "fixed_len":
          qty = item.qty;
          lenMm = item.fixedLenMm;
          matCost = qty * (lenMm / 1000) * item.cost;
          ruleTag = `Fixed (${qty}×${lenMm}mm)`;
          break;

        case "axle_len": {
          rowTypeClass = "wh-row";
          qty = 1;
          lenMm = axleLenMm;
          matCost = (lenMm / 1000) * item.cost;
          const wRes = calcOffcutWaste(lenMm, 1, item.stockStepMm, item.wasteRate, includeWaste);
          waste = wRes.wasteCost;
          wasteRule = wRes.rule;
          ruleTag = `W: OW-65 (${lenMm})`;
          ruleClass = "pill-w";
          break;
        }

        case "axle_collar":
          rowTypeClass = "wh-row";
          qty = axleCollarQty;
          matCost = qty * item.cost;
          ruleTag = `W: ⌈Axle/1m⌉ (${qty})`;
          ruleClass = "pill-w";
          break;

        case "lock_strap":
          rowTypeClass = "wh-row";
          qty = lockingStrapQty;
          matCost = qty * item.cost;
          ruleTag = `W: ⌈Curtain/700⌉ (${qty})`;
          ruleClass = "pill-w";
          break;

        case "lock_collar":
          rowTypeClass = "wh-row";
          qty = lockingCollarQty;
          matCost = qty * item.cost;
          ruleTag = `W: 2×Straps (${qty})`;
          ruleClass = "pill-w";
          break;

        case "curtain_len": {
          rowTypeClass = "wh-row";
          qty = 1;
          lenMm = curtainWidthMm;
          matCost = (lenMm / 1000) * item.cost;
          if (item.stockStepMm && item.wasteRate) {
            const wRes = calcOffcutWaste(lenMm, 1, item.stockStepMm, item.wasteRate, includeWaste);
            waste = wRes.wasteCost;
            wasteRule = wRes.rule;
          }
          ruleTag = `W: OW-75 (${lenMm})`;
          ruleClass = "pill-w";
          break;
        }

        case "box_bottom":
        case "box_top": {
          rowTypeClass = "wh-row";
          qty = 1;
          lenMm = boxLenMm;
          matCost = (lenMm / 1000) * item.cost;
          const wRes = calcOffcutWaste(lenMm, 1, item.stockStepMm, item.wasteRate, includeWaste);
          waste = wRes.wasteCost;
          wasteRule = wRes.rule;
          ruleTag = `W: OW-6 (${lenMm})`;
          ruleClass = "pill-w";
          break;
        }

        case "curtain_slat": {
          rowTypeClass = "wh-row";
          lineCode = activeSlat.code;
          lineDesc = activeSlat.desc;
          qty = slatQty;
          lenMm = curtainWidthMm;
          matCost = qty * (lenMm / 1000) * activeSlat.cost;
          const wRes = calcOffcutWaste(lenMm, qty, activeSlat.stockStepMm, activeSlat.wasteRate, includeWaste);
          waste = wRes.wasteCost;
          wasteRule = wRes.rule;
          ruleTag = `W/H: ${qty}×${lenMm}mm (£${activeSlat.cost.toFixed(2)}/m)`;
          ruleClass = "pill-l";
          break;
        }

        case "endlock":
          rowTypeClass = "wh-row";
          qty = endlockQty;
          matCost = qty * item.cost;
          ruleTag = `H: 2×⌊${slatQty}/2⌋ (${qty})`;
          ruleClass = "pill-h";
          break;

        case "staple":
          rowTypeClass = "wh-row";
          qty = stapleQty;
          matCost = qty * item.cost;
          ruleTag = `H: (${slatQty}+1)×3 (${qty})`;
          ruleClass = "pill-h";
          break;

        case "cover_cap":
          rowTypeClass = "wh-row";
          qty = coverCapQty;
          matCost = qty * item.cost;
          ruleTag = `H: ⌈2×Guide/400⌉ (${qty})`;
          ruleClass = "pill-h";
          break;

        case "guide_len": {
          rowTypeClass = "wh-row";
          qty = item.qty;
          lenMm = guideLenMm;
          matCost = qty * (lenMm / 1000) * item.cost;
          if (item.stockStepMm && item.wasteRate) {
            const wRes = calcOffcutWaste(lenMm, 1, item.stockStepMm, item.wasteRate, includeWaste);
            waste = wRes.wasteCost;
            wasteRule = wRes.rule;
          }
          ruleTag = `H: ${qty}×${guideLenMm}mm`;
          ruleClass = "pill-h";
          break;
        }
      }

      const lineTotal = matCost + waste;
      materialTotal += matCost;
      wasteTotal += waste;

      lines.push({
        lineKey: item.id,
        code: lineCode,
        desc: lineDesc,
        group: item.group,
        qty,
        lenMm,
        matCost,
        waste,
        lineTotal,
        ruleTag,
        ruleClass,
        wasteRule,
        omitted: false,
        rowTypeClass
      });
    }

    const bomCost = materialTotal + wasteTotal;
    const mFrac = Math.min(0.95, Math.max(0, (opts.marginPct || 0) / 100));
    const dFrac = Math.min(0.95, Math.max(0, (opts.discountPct || 0) / 100));
    const netCost = bomCost / (1 - mFrac);
    const retailPrice = netCost / (1 - dFrac);

    const mfg = calculateManufacturingTime(ow, guideLenMm, slatQty, opts);

    const displayPrice = Compact.state.activePriceView === "net"
      ? netCost
      : (Compact.state.activePriceView === "retail"
          ? retailPrice
          : (Compact.state.activePriceView === "mfg" ? mfg.totalTimeMin : bomCost));

    return {
      valid: true,
      ow,
      h: guideH,
      guideH,
      clearW,
      clearH,
      guideLenMm,
      overallHeightMm,
      boxLenMm,
      axleLenMm,
      curtainWidthMm,
      visibleLathCount,
      slatQty,
      slatLabel: activeSlat.label,
      slatCode: activeSlat.code,
      slatPricePerM: activeSlat.cost,
      endlockQty,
      stapleQty,
      lockingStrapQty,
      lockingCollarQty,
      axleCollarQty,
      coverCapQty,
      boxOption,
      buildMode,
      isPartialBuild,
      isCurtainOnly,
      isAxleOnly,
      includeWaste,
      materialTotal,
      wasteTotal,
      bomCost,
      netCost,
      retailPrice,
      displayPrice,
      mfgTimeMin: mfg.totalTimeMin,
      mfgHours: mfg.totalHours,
      mfgCost: mfg.totalCost,
      mfgRatePerHr: mfg.hourlyRate,
      mfgBreakdown: mfg.breakdown,
      lines
    };
  };
})(window);