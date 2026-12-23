(function (global) {
  "use strict";

  const Compact = global.CompactBOM;
  const C = Compact.CONSTANTS;
  const norm = Compact.norm;
  const num = Compact.num;

  const STOCK_HUB_JSON_URL = "https://sws-stock-tool.rob-hyrons.workers.dev/stock-data.json";

  function parseAllowSales(val) {
    if (val === undefined || val === null || val === "") return true;
    if (typeof val === "boolean") return val;
    if (typeof val === "number") return val !== 0;
    const s = String(val).trim().toLowerCase();
    if (["false", "0", "no", "n", "off", "disabled"].includes(s)) return false;
    return true;
  }

  function extractStockLengthM(desc) {
    const s = String(desc || "");
    const m = s.match(/(\d+(?:\.\d+)?)\s*m\b(?!m)/i);
    if (m) {
      const v = parseFloat(m[1]);
      if (v > 0 && v <= 30) return v;
    }
    return 0;
  }

  function extractPackCount(stockType) {
    const s = String(stockType || "");
    let m = s.match(/(\d[\d,]*)\s*(?:per\s*pack|pack|pk)\b/i);
    if (m) {
      const v = parseFloat(m[1].replace(/,/g, ""));
      if (v > 0) return v;
    }
    m = s.match(/\bpack\s*(?:of\s*)?(\d[\d,]*)/i);
    if (m) {
      const v = parseFloat(m[1].replace(/,/g, ""));
      if (v > 0) return v;
    }
    return 0;
  }

  function isPerMetreText(stockType) {
    const s = String(stockType || "").trim();
    if (!s) return false;
    return /per\s*(?:component\s*)?met(?:re|er)|met(?:re|er)s?|\bmtr\b|^m$/i.test(s);
  }

  function cleanCd300ColourName(desc, stockLenM) {
    let s = String(desc || "")
      .replace(/\bCD\s*300\b/gi, " ")
      .replace(/\b(?:unvented|vented|slats?|laths?|solid)\b/gi, " ")
      .replace(/\(\s*\d[\d\s/x]*\s*\)/gi, " ")
      .replace(/\b\d+(?:\.\d+)?\s*m\b(?!m)/gi, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!s) s = "Standard";
    s = s.split(" ").map(w => {
      if (/^\d+$/.test(w) || /^RAL/i.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(" ");

    return { label: s, stockLenM };
  }

  function collateCd300Groups(slats) {
    if (!slats.length) return [];
    const sorted = slats.slice().sort((a, b) => a.pricePerM - b.pricePerM);
    const groups = [];
    let current = [sorted[0]];
    let anchor = sorted[0].pricePerM;

    for (let i = 1; i < sorted.length; i++) {
      const s = sorted[i];
      const prev = sorted[i - 1];
      const jumpFromAnchor = anchor > 0 ? (s.pricePerM - anchor) / anchor : 0;
      const diffFromAnchor = s.pricePerM - anchor;
      const diffFromPrev = s.pricePerM - prev.pricePerM;

      if ((jumpFromAnchor > 0.14 && diffFromAnchor > 0.18) || diffFromPrev > 0.30) {
        groups.push(current);
        current = [s];
        anchor = s.pricePerM;
      } else {
        current.push(s);
      }
    }
    groups.push(current);

    const totalGroups = groups.length;
    return groups.map((arr, idx) => {
      const prices = arr.map(x => x.pricePerM);
      const minPrice = Math.min.apply(null, prices);
      const maxPrice = Math.max.apply(null, prices);
      const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;

      const stepCounts = {};
      arr.forEach(x => {
        stepCounts[x.stockStepMm] = (stepCounts[x.stockStepMm] || 0) + 1;
      });
      const avgStepMm = parseInt(
        Object.keys(stepCounts).sort((a, b) => stepCounts[b] - stepCounts[a])[0] || "3500",
        10
      );

      let tierLabel = `Tier ${idx + 1}`;
      if (totalGroups === 1) tierLabel = "All Active Colours";
      else if (totalGroups === 2) tierLabel = idx === 0 ? "Standard Colours" : "Premium / Woodgrain";
      else if (totalGroups === 3) tierLabel = idx === 0 ? "Standard Colours" : (idx === 1 ? "Special / Painted" : "Premium / Woodgrain");
      else if (idx === 0) tierLabel = "Standard Colours";
      else if (idx === totalGroups - 1) tierLabel = "Premium / Woodgrain";
      else tierLabel = `Mid Tier ${idx + 1}`;

      return {
        id: `G${idx + 1}`,
        name: `Group ${idx + 1} — ${tierLabel}`,
        slats: arr,
        minPrice,
        maxPrice,
        avgPrice,
        stockStepMm: avgStepMm
      };
    });
  }

  function findStockSheetInfo(wb) {
    const names = wb.SheetNames || [];
    const checkSheet = (ws) => {
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
      const scanLimit = Math.min(5, rows.length);
      for (let r = 0; r < scanLimit; r++) {
        const hdr = (rows[r] || []).map(c => norm(c));
        if (hdr.some(c => c === "cn_ref" || c.includes("cn_ref"))) {
          return { rows, headerRowIdx: r, format: "components" };
        }
        if (hdr.some(c => c.includes("stock reference"))) {
          return { rows, headerRowIdx: r, format: "legacy" };
        }
      }
      return null;
    };

    const preferred = names.find(n => {
      const nl = norm(n);
      return nl === "warehouse_stock" || nl === "warehouse stock" || nl.includes("component");
    });
    if (preferred) {
      const hit = checkSheet(wb.Sheets[preferred]);
      if (hit) return hit;
    }

    for (const n of names) {
      const hit = checkSheet(wb.Sheets[n]);
      if (hit) return hit;
    }
    return null;
  }

  function applyStockEntries(stockList, stockMap, sourceName) {
    const cd300Raw = [];
    const cd300Excluded = [];

    for (let i = 0; i < stockList.length; i++) {
      const entry = stockList[i];
      const code = entry.code;
      const desc = entry.desc;

      // Detect CD300 curtain slats from Description
      if (/\bcd\s*300\b/i.test(desc)) {
        const isNonSlat = /\b(?:end\s*lock|endlock|sample|staple|rivet|brush|guide|box|label|flyer|switch)\b/i.test(desc)
          || /^(?:EL|MK|WI|GU|BX|AX|BS|EC|MT)/i.test(code);

        if (!isNonSlat) {
          const isLegacy = entry.format === "legacy";
          const outOfStock = isLegacy && entry.inStock !== undefined && entry.inStock <= 0;
          const disallowed = isLegacy ? !entry.allowSales : !entry.allowPo;

          if (disallowed || outOfStock) {
            const reasons = [];
            if (disallowed) reasons.push(isLegacy ? "Col H = FALSE" : "Allow PO = FALSE");
            if (outOfStock) reasons.push("In Stock = 0");
            entry.excludeReason = reasons.join(" & ");
            cd300Excluded.push(entry);
          } else if (entry.costEach > 0) {
            const perMetre = isPerMetreText(entry.cfDesc || entry.stockType) && !(entry.lengthM > 1);
            const parsedLenM = extractStockLengthM(desc);
            const colLenM = entry.lengthM > 0 ? entry.lengthM : 0;

            let pricePerM = entry.costEach;
            if (!perMetre) {
              if (colLenM > 0) pricePerM = entry.costEach / colLenM;
              else if (parsedLenM > 0) pricePerM = entry.costEach / parsedLenM;
            }

            const stockLenM = colLenM > 1 ? colLenM : (parsedLenM > 0 ? parsedLenM : 7);
            const stockStepMm = Math.round((stockLenM * 1000) / 2);
            const cleaned = cleanCd300ColourName(desc, stockLenM);

            cd300Raw.push({
              code,
              desc,
              colourName: cleaned.label,
              stockLenM,
              stockStepMm,
              costEach: entry.costEach,
              pricePerM,
              stockType: entry.cfDesc || entry.stockType || "",
              inStock: entry.inStock
            });
          }
        }
      }
    }

    const nameCounts = {};
    cd300Raw.forEach(s => { nameCounts[s.colourName] = (nameCounts[s.colourName] || 0) + 1; });
    cd300Raw.forEach(s => {
      s.displayColour = nameCounts[s.colourName] > 1
        ? `${s.colourName} (${s.stockLenM}m)`
        : s.colourName;
    });

    const cd300Groups = collateCd300Groups(cd300Raw);

    // Update matching BOM items against Stock
    const defaults = Compact.createDefaultData().items;
    const syncReport = [];

    Compact.state.appData.items.forEach(item => {
      const key = String(item.code || "").trim().toUpperCase();
      if (!key) return;
      const defItem = defaults.find(d => d.id === item.id);
      const baseCost = defItem ? defItem.cost : item.cost;
      const stockRow = stockMap.get(key);

      if (!stockRow) {
        syncReport.push({
          code: item.code,
          desc: item.desc,
          status: "Not in Sheet",
          oldCost: baseCost,
          newCost: item.cost,
          unit: item.unit,
          note: "Kept default BOM cost"
        });
        return;
      }

      if (stockRow.format === "legacy" && !stockRow.allowSales) {
        syncReport.push({
          code: item.code,
          desc: item.desc,
          status: "Col H = FALSE",
          oldCost: baseCost,
          newCost: item.cost,
          unit: item.unit,
          note: "Skipped (Allow Sales Orders = FALSE)"
        });
        return;
      }

      let convertedCost = stockRow.costEach;
      let convNote = `${stockRow.cfDesc || stockRow.stockType || "EACH"} (£${stockRow.costEach.toFixed(2)})`;

      const packQty = stockRow.packQty || extractPackCount(stockRow.cfName) || extractPackCount(stockRow.stockType);
      if (packQty > 0) {
        convertedCost = stockRow.costEach / packQty;
        convNote = `£${stockRow.costEach.toFixed(2)} ÷ ${packQty}/pack`;
      } else if (item.unit === "£ / m") {
        const lenM = (stockRow.lengthM > 0 ? stockRow.lengthM : 0) || extractStockLengthM(stockRow.desc);
        if (lenM > 0 && !(isPerMetreText(stockRow.cfDesc || stockRow.stockType) && lenM <= 1)) {
          convertedCost = stockRow.costEach / lenM;
          convNote = `£${stockRow.costEach.toFixed(2)} ÷ ${lenM}m`;
        } else if (isPerMetreText(stockRow.cfDesc || stockRow.stockType) || isPerMetreText(stockRow.cfName)) {
          convertedCost = stockRow.costEach;
          convNote = `Per metre (£${stockRow.costEach.toFixed(2)}/m)`;
        }
      }

      const roundedNew = Math.round(convertedCost * 10000) / 10000;
      const diff = roundedNew - baseCost;
      if (roundedNew > 0 || baseCost === 0) {
        item.cost = roundedNew;
        if (item.id === "SL300WH") {
          item.wasteRate = roundedNew;
          const slLenM = (stockRow.lengthM > 1 ? stockRow.lengthM : 0) || extractStockLengthM(stockRow.desc);
          if (slLenM > 0) item.stockStepMm = Math.round((slLenM * 1000) / 2);
        }
      }

      syncReport.push({
        code: item.code,
        desc: stockRow.desc || item.desc,
        status: Math.abs(diff) < 0.005 ? "Matched" : (diff > 0 ? "Price Up" : "Price Down"),
        oldCost: baseCost,
        newCost: roundedNew,
        unit: item.unit,
        note: convNote
      });
    });

    Compact.state.stockSourceName = sourceName;
    Compact.state.warehouseStockMap = stockMap;
    Compact.state.warehouseStockList = stockList;
    Compact.state.cd300Slats = cd300Raw.slice().sort((a, b) => a.pricePerM - b.pricePerM);
    Compact.state.cd300ExcludedSlats = cd300Excluded;
    Compact.state.cd300Groups = cd300Groups;
    Compact.state.stockSyncReport = syncReport;

    const sel = Compact.state.selectedSlatOption;
    const stillValid =
      (sel.startsWith("group:") && cd300Groups.some(g => `group:${g.id}` === sel)) ||
      (sel.startsWith("slat:") && cd300Raw.some(s => `slat:${s.code}` === sel));
    if (!stillValid) {
      const hasWhite = cd300Raw.find(s => s.code.toUpperCase() === "SL300WH");
      if (hasWhite) Compact.state.selectedSlatOption = `slat:${hasWhite.code}`;
      else if (cd300Groups.length) Compact.state.selectedSlatOption = `group:${cd300Groups[0].id}`;
      else Compact.state.selectedSlatOption = "default";
    }

    return true;
  }

  Compact.parseStockJson = function (json, sourceName) {
    if (!json || !Array.isArray(json.items) || !json.items.length) return false;
    const format = json.format === "legacy" ? "legacy" : "components";
    const stockMap = new Map();
    const stockList = [];

    for (let i = 0; i < json.items.length; i++) {
      const it = json.items[i];
      const code = String(it.code || "").trim().toUpperCase();
      if (!code) continue;

      const cfName = String(it.cfName || "").trim();
      const cfDesc = String(it.cfDesc || "").trim();
      const entry = {
        format,
        code,
        desc: String(it.desc || "").trim(),
        lengthM: num(it.lengthM),
        cfName,
        cfDesc,
        stockType: cfDesc || cfName,
        costEach: num(it.costGBP),
        packQty: num(it.packQty),
        unitWeight: Math.max(0, num(it.unitWeightKg)),
        weightPerMetre: !!it.weightPerMetre,
        allowSales: format === "legacy" ? (it.allowPo !== false) : true,
        allowPo: it.allowPo !== false,
        inStock: it.inStock !== undefined ? num(it.inStock) : undefined
      };
      stockMap.set(code, entry);
      stockList.push(entry);
    }

    return applyStockEntries(stockList, stockMap, sourceName || "SWS Stock Hub");
  };

  Compact.parseStockWorkbook = function (wb, sourceName) {
    const info = findStockSheetInfo(wb);
    if (!info) {
      alert("Could not find a valid Components / Warehouse_Stock worksheet in this Excel file.");
      return false;
    }

    const rawRows = info.rows;
    const headerRowIdx = info.headerRowIdx;
    if (rawRows.length <= headerRowIdx + 1) {
      alert("The stock worksheet appears to be empty.");
      return false;
    }

    const hdr = rawRows[headerRowIdx].map(h => norm(h));
    const findCol = (needles, fallbackIdx) => {
      const list = Array.isArray(needles) ? needles : [needles];
      for (const n of list) {
        const idx = hdr.findIndex(h => h === n || h.includes(n));
        if (idx >= 0) return idx;
      }
      return fallbackIdx;
    };

    const stockMap = new Map();
    const stockList = [];

    if (info.format === "components") {
      const colRef = findCol("cn_ref", 0);
      const colDesc = findCol("cn_desc", 1);
      const colLength = findCol("length", 3);
      const colCfName = findCol("cf_name", 4);
      const colCfDesc = findCol("cf_desc", 5);
      const colCost = findCol("cn_cost", 6);
      const colUnitW = findCol(["cn_unitw", "cn_unit_w"], 7);
      const colAllowPo = findCol("cn_allowpo", 8);

      for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
        const row = rawRows[r];
        const code = String(row[colRef] ?? "").trim();
        const desc = String(row[colDesc] ?? "").trim();
        if (!code && !desc) continue;

        const lengthM = num(row[colLength]);
        const cfName = String(row[colCfName] ?? "").trim();
        const cfDesc = String(row[colCfDesc] ?? "").trim();
        const rawCost = num(row[colCost]);
        const costEach = rawCost / 100; // Pence ÷ 100 -> £
        const rawUnitW = Math.max(0, num(row[colUnitW]));
        const isPerMetre = isPerMetreText(cfDesc);
        const isLengthType = /\blength\b/i.test(cfDesc);
        const weightPerMetre = isPerMetre || (isLengthType && lengthM >= 1) || lengthM > 1;
        const unitWeight = (weightPerMetre && !isPerMetre && lengthM > 0)
          ? (rawUnitW / lengthM)
          : rawUnitW;
        const allowPo = parseAllowSales(row[colAllowPo]);

        const entry = {
          format: "components",
          code,
          desc,
          lengthM,
          cfName,
          cfDesc,
          stockType: cfDesc || cfName,
          costEach,
          packQty: extractPackCount(cfName) || extractPackCount(cfDesc),
          unitWeight,
          weightPerMetre,
          allowSales: true,
          allowPo,
          rowNum: r + 1
        };
        if (code) {
          stockMap.set(code.toUpperCase(), entry);
          stockList.push(entry);
        }
      }
    } else {
      const colRef = findCol("stock reference", 0);
      const colDesc = findCol("description", 1);
      const colInStock = findCol("in stock", 2);
      const colType = findCol("stock type", 3);
      const colCost = findCol("cost each", 4);
      const colAllowSales = findCol("allow sales", 7);

      for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
        const row = rawRows[r];
        const code = String(row[colRef] ?? "").trim();
        const desc = String(row[colDesc] ?? "").trim();
        if (!code && !desc) continue;

        const inStock = num(row[colInStock]);
        const stockType = String(row[colType] ?? "").trim();
        const costEach = num(row[colCost]);
        const allowSales = parseAllowSales(row[colAllowSales]);

        const entry = {
          format: "legacy",
          code,
          desc,
          inStock,
          stockType,
          lengthM: extractStockLengthM(desc),
          cfName: stockType,
          cfDesc: stockType,
          costEach,
          packQty: extractPackCount(stockType),
          unitWeight: 0,
          weightPerMetre: isPerMetreText(stockType),
          allowSales,
          allowPo: allowSales,
          rowNum: r + 1
        };
        if (code) {
          stockMap.set(code.toUpperCase(), entry);
          stockList.push(entry);
        }
      }
    }

    return applyStockEntries(stockList, stockMap, sourceName);
  };

  Compact.parseStockFile = function (file, onDone) {
    if (typeof XLSX === "undefined") {
      alert("SheetJS (xlsx) library did not load. Please check your internet connection.");
      return;
    }
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
        const ok = Compact.parseStockWorkbook(wb, file.name);
        if (ok && onDone) onDone(file.name);
      } catch (err) {
        alert("Failed to read Excel workbook: " + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  Compact.tryAutoLoadStockWorkbook = async function () {
    // 1. Primary: Live JSON feed from SWS Stock Hub
    try {
      const resp = await fetch(STOCK_HUB_JSON_URL, { cache: "no-store" });
      if (resp.ok) {
        const json = await resp.json();
        if (Compact.parseStockJson(json, "SWS Stock Hub")) {
          return "SWS Stock Hub";
        }
      }
    } catch (e) {
      // Network/offline error; try local fallback below
    }

    // 2. Fallback: Local Excel files if present offline
    if (typeof XLSX === "undefined") return null;
    for (const path of (C.AUTO_STOCK_PATHS || [])) {
      try {
        const resp = await fetch(path, { cache: "no-store" });
        if (!resp.ok) continue;
        const buf = await resp.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
        if (Compact.parseStockWorkbook(wb, path)) {
          return path;
        }
      } catch (e) {
        // Ignore fetch errors
      }
    }
    return null;
  };
})(window);