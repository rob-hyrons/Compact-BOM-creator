(function (global) {
  "use strict";

  const Compact = global.CompactBOM;
  const C = Compact.CONSTANTS;
  const norm = Compact.norm;
  const num = Compact.num;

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
    const m = s.match(/(\d[\d,]*)\s*per\s*pack/i);
    if (m) {
      const v = parseFloat(m[1].replace(/,/g, ""));
      if (v > 0) return v;
    }
    return 0;
  }

  function isPerMetreStockType(stockType) {
    return /per\s*(?:component\s*)?met(?:re|er)/i.test(String(stockType || ""));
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
    // Title-case words while preserving numeric/RAL tokens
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

      // Most frequent half-bar step in group (default 3500mm)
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

  function findStockSheet(wb) {
    const names = wb.SheetNames || [];
    const preferred = names.find(n => norm(n) === "warehouse_stock" || norm(n) === "warehouse stock");
    if (preferred) return wb.Sheets[preferred];

    for (const n of names) {
      const ws = wb.Sheets[n];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
      if (rows.length && rows[0].some(c => norm(c).includes("stock reference"))) {
        return ws;
      }
    }
    return names.length ? wb.Sheets[names[0]] : null;
  }

  Compact.parseStockWorkbook = function (wb, sourceName) {
    const ws = findStockSheet(wb);
    if (!ws) {
      alert("Could not find a Warehouse_Stock worksheet in this Excel file.");
      return false;
    }

    const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
    if (rawRows.length < 2) {
      alert("The Warehouse_Stock sheet appears to be empty.");
      return false;
    }

    // Locate header columns dynamically (fallback to standard Col A..H positions)
    const hdr = rawRows[0].map(h => norm(h));
    const findCol = (needle, fallbackIdx) => {
      const idx = hdr.findIndex(h => h.includes(needle));
      return idx >= 0 ? idx : fallbackIdx;
    };

    const colRef = findCol("stock reference", 0);
    const colDesc = findCol("description", 1);
    const colInStock = findCol("in stock", 2);
    const colType = findCol("stock type", 3);
    const colCost = findCol("cost each", 4);
    const colAllowSales = findCol("allow sales", 7);

    const stockMap = new Map();
    const cd300Raw = [];
    const cd300Excluded = [];

    for (let r = 1; r < rawRows.length; r++) {
      const row = rawRows[r];
      const code = String(row[colRef] ?? "").trim();
      const desc = String(row[colDesc] ?? "").trim();
      if (!code && !desc) continue;

      const inStock = num(row[colInStock]);
      const stockType = String(row[colType] ?? "").trim();
      const costEach = num(row[colCost]);
      const allowSales = parseAllowSales(row[colAllowSales]);

      const entry = { code, desc, inStock, stockType, costEach, allowSales, rowNum: r + 1 };
      if (code) stockMap.set(code.toUpperCase(), entry);

      // Detect CD300 curtain slats from Description
      if (/\bcd\s*300\b/i.test(desc)) {
        const isNonSlat = /\b(?:end\s*lock|endlock|sample|staple|rivet|brush|guide|box|label|flyer|switch)\b/i.test(desc)
          || /^(?:EL|MK|WI|GU|BX|AX|BS|EC|MT)/i.test(code);

        if (!isNonSlat) {
          if (!allowSales) {
            cd300Excluded.push(entry);
          } else if (costEach > 0) {
            const perMetre = isPerMetreStockType(stockType);
            const parsedLenM = extractStockLengthM(desc);
            const stockLenM = parsedLenM > 0 ? parsedLenM : 7;
            const pricePerM = perMetre ? costEach : (costEach / stockLenM);
            const stockStepMm = Math.round((stockLenM * 1000) / 2);
            const cleaned = cleanCd300ColourName(desc, stockLenM);

            cd300Raw.push({
              code,
              desc,
              colourName: cleaned.label,
              stockLenM,
              stockStepMm,
              costEach,
              pricePerM,
              stockType,
              inStock
            });
          }
        }
      }
    }

    // Disambiguate duplicate colour names (e.g. White 9016 in 5m and 7m)
    const nameCounts = {};
    cd300Raw.forEach(s => { nameCounts[s.colourName] = (nameCounts[s.colourName] || 0) + 1; });
    cd300Raw.forEach(s => {
      s.displayColour = nameCounts[s.colourName] > 1
        ? `${s.colourName} (${s.stockLenM}m)`
        : s.colourName;
    });

    const cd300Groups = collateCd300Groups(cd300Raw);

    // Update matching BOM items against Warehouse_Stock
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

      if (!stockRow.allowSales) {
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
      let convNote = `${stockRow.stockType || "EACH"} (£${stockRow.costEach.toFixed(2)})`;

      const packQty = extractPackCount(stockRow.stockType);
      if (packQty > 0) {
        convertedCost = stockRow.costEach / packQty;
        convNote = `£${stockRow.costEach.toFixed(2)} ÷ ${packQty}/pack`;
      } else if (item.unit === "£ / m") {
        if (isPerMetreStockType(stockRow.stockType)) {
          convertedCost = stockRow.costEach;
          convNote = `Per metre (£${stockRow.costEach.toFixed(2)}/m)`;
        } else {
          const lenM = extractStockLengthM(stockRow.desc);
          if (lenM > 0) {
            convertedCost = stockRow.costEach / lenM;
            convNote = `£${stockRow.costEach.toFixed(2)} ÷ ${lenM}m`;
          }
        }
      }

      const roundedNew = Math.round(convertedCost * 10000) / 10000;
      const diff = roundedNew - baseCost;
      if (roundedNew > 0 || baseCost === 0) {
        item.cost = roundedNew;
        if (item.id === "SL300WH") {
          item.wasteRate = roundedNew;
          const slLenM = extractStockLengthM(stockRow.desc);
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
    Compact.state.cd300Slats = cd300Raw.slice().sort((a, b) => a.pricePerM - b.pricePerM);
    Compact.state.cd300ExcludedSlats = cd300Excluded;
    Compact.state.cd300Groups = cd300Groups;
    Compact.state.stockSyncReport = syncReport;

    // Keep current selection if still valid, else default to SL300WH or first group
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
    if (typeof XLSX === "undefined") return null;
    for (const path of C.AUTO_STOCK_PATHS) {
      try {
        const resp = await fetch(path, { cache: "no-store" });
        if (!resp.ok) continue;
        const buf = await resp.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
        if (Compact.parseStockWorkbook(wb, path)) {
          return path;
        }
      } catch (e) {
        // Ignore fetch errors (e.g. file:// protocol or path not present)
      }
    }
    return null;
  };
})(window);