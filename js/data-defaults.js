(function (global) {
  "use strict";

  const Compact = global.CompactBOM;

  const GRID_WIDTHS = [];
  for (let w = 1050; w <= 2950; w += 100) GRID_WIDTHS.push(w);
  GRID_WIDTHS.push(3000); // 3m max width

  const GRID_HEIGHTS = [1700, 1800, 1900, 2000, 2100, 2150];

  Compact.CONSTANTS = {
    MIN_WIDTH_MM: 1050,
    MAX_WIDTH_MM: 3000,
    MIN_HEIGHT_MM: 1700,
    MAX_HEIGHT_MM: 2150,
    GUIDE_WIDTH_MM: 60,        // UPH140 guide width (60mm each side -> Clear W = OW - 120)
    GUIDE_DEPTH_MM: 28.5,      // UPH140 guide depth
    BOTTOM_HANGDOWN_MM: 90,    // Bottom slat height / hang-down when open (Clear H = Guide H - 90)
    ENDPLATE_SIZE_MM: 205,     // BX751E0 205mm endplate / box headroom
    SLAT_PITCH_MM: 55,         // CD300 slat cover height (55mm x 14mm)
    SLAT_THICK_MM: 14,
    BOX_ENDPLATE_ALLOW_MM: 6,  // Box length = OW - 6mm
    AXLE_ALLOW_MM: 65,         // Axle length = OW - 65mm
    CURTAIN_ALLOW_MM: 75,      // Curtain / Bottom Slat / Optical Rubber = OW - 75mm
    GRID_WIDTHS: GRID_WIDTHS,
    GRID_HEIGHTS: GRID_HEIGHTS,
    BUILD_MODE_LABELS: {
      none: "Full Door",
      curtain_only: "Curtain Only",
      axle_only: "Axle Assembly Only"
    },
    BOX_MODE_LABELS: {
      full: "Full Box (Top + Bottom)",
      half: "Half Box (90° Top Only)",
      none: "No Box"
    },
    AUTO_STOCK_PATHS: [
      "data/Warehouse_Stock.xlsx",
      "Warehouse_Stock.xlsx",
      "data/warehouse_stock.xlsx",
      "warehouse_stock.xlsx",
      "data/stock.xlsx",
      "stock.xlsx"
    ],
    STORAGE_KEY: "seceuroglide_compact_bom_v2"
  };

  Compact.createDefaultData = function () {
    return {
      items: [
        { id: "MK700B3",   group: "Motor",       partType: "Label",           code: "MK700B3",    desc: "S/Glide Motor Check Label (For LT's)",               unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.12,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MT850A1",   group: "Motor",       partType: "Motor",           code: "MT850A1",    desc: "S/Drive 50Nm O/R Mtr 60mm adp Compct plt",           unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 20.07,  wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "GU031B0",   group: "Accessories", partType: "Accessory",       code: "GU031B0",    desc: "Sticky Backed Brush Strip for Sglide",               unit: "£ / m",  ruleType: "fixed_len",    whTag: "",    qty: 3,   fixedLenMm: 756, cost: 0.79,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "WI016WS",   group: "Accessories", partType: "Fixing",          code: "WI016WS",    desc: "4 x 8mm Aluminium Rivets (500)",                     unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 4,   fixedLenMm: 0,   cost: 0.01,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "WI022WS",   group: "Accessories", partType: "Fixing",          code: "WI022WS",    desc: "4 x 12 aluminium rivets (3000)",                     unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 10,  fixedLenMm: 0,   cost: 0.01,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "WI025WS",   group: "Accessories", partType: "Fixing",          code: "WI025WS",    desc: "4 x 8mm aluminium rivets white (1500)",              unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 8,   fixedLenMm: 0,   cost: 0.02,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "WI040WS",   group: "Accessories", partType: "Fixing",          code: "WI040WS",    desc: "M6 x 25 pozi csk m/s (500)",                         unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 2,   fixedLenMm: 0,   cost: 0.02,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "WI091WS",   group: "Accessories", partType: "Fixing",          code: "WI091WS",    desc: "M6 nylock nut",                                      unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 6,   fixedLenMm: 0,   cost: 0.01,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "WI118WS",   group: "Accessories", partType: "Fixing",          code: "WI118WS",    desc: 'No.8 x 1/2" pozi pan s/t bzp (1000)',                unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 4,   fixedLenMm: 0,   cost: 0.03,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "WI128WS",   group: "Accessories", partType: "Fixing",          code: "WI128WS",    desc: "M6 x 9 x 14 aluminium rivet nut (250)",              unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 2,   fixedLenMm: 0,   cost: 0.03,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "GU800B2",   group: "Accessories", partType: "Fixing Kit",      code: "GU800B2",    desc: "Compact Seceuroglide Accessory Bags",                unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 1.70,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "HARIBO",    group: "Accessories", partType: "Sweets",          code: "HARIBO BAG", desc: "Haribo for accs bag",                                unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.09,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "AX658R0",   group: "Axle",        partType: "Axle",            code: "AX658R0",    desc: "60mm octag galvanised axle 5.8m (90)",               unit: "£ / m",  ruleType: "axle_len",     whTag: "W",   qty: 1,   fixedLenMm: 0,   cost: 1.40,   wasteRate: 1.40, stockStepMm: 2500, enabled: true },
        { id: "AX600C0",   group: "Axle",        partType: "Axle Collar",     code: "AX600C0",    desc: "60/80 octagonal collar",                             unit: "£ each", ruleType: "axle_collar",  whTag: "W",   qty: 3,   fixedLenMm: 0,   cost: 0.29,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "AX280B0",   group: "Axle",        partType: "Bearings",        code: "AX280B0",    desc: "28mm steel bearing 12mm hole (400)",                 unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.20,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "AX606E0",   group: "Axle",        partType: "Dummy Ends",      code: "AX606E0",    desc: "60mm mini spring axle cap (100)",                    unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 1.20,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "AX070C0",   group: "Axle",        partType: "Locking",         code: "AX070C0",    desc: "ZF 60mm Octagonal Locking Collar",                   unit: "£ each", ruleType: "lock_collar",  whTag: "W",   qty: 8,   fixedLenMm: 0,   cost: 0.24,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "AX070L0",   group: "Axle",        partType: "Locking",         code: "AX070L0",    desc: "ZF 2 Element Locking Strap",                         unit: "£ each", ruleType: "lock_strap",   whTag: "W",   qty: 4,   fixedLenMm: 0,   cost: 2.78,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "BS110E1",   group: "Bottom Slat", partType: "Bottom Slat",     code: "BS110E1",    desc: "AEG Bottom Slat White 9016 7m",                      unit: "£ / m",  ruleType: "curtain_len",  whTag: "W",   qty: 1,   fixedLenMm: 0,   cost: 2.33,   wasteRate: 2.29, stockStepMm: 2500, enabled: true },
        { id: "BX050BW",   group: "Box",         partType: "Box Bottom",      code: "BX050BW",    desc: "RV45-205 9016 (159) box bottom 5.5m (90)",           unit: "£ / m",  ruleType: "box_bottom",   whTag: "W",   qty: 1,   fixedLenMm: 0,   cost: 5.12,   wasteRate: 5.09, stockStepMm: 3000, enabled: true },
        { id: "BX050TW",   group: "Box",         partType: "Box Top",         code: "BX050TW",    desc: "RV90-205mm 9016 (159) box top 5.5m (30)",            unit: "£ / m",  ruleType: "box_top",      whTag: "W",   qty: 1,   fixedLenMm: 0,   cost: 6.83,   wasteRate: 6.73, stockStepMm: 3000, enabled: true },
        { id: "BX751E0",   group: "Box",         partType: "Endplates",       code: "BX751E0",    desc: "205mm S/Drive Compact Endplate version 2",           unit: "£ pair", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 21.51,  wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "EL301I0",   group: "Curtain",     partType: "Endlocks",        code: "EL301I0",    desc: "CD300 endlock ref.CD302",                            unit: "£ each", ruleType: "endlock",      whTag: "H",   qty: 38,  fixedLenMm: 0,   cost: 0.05,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "SL300WH",   group: "Curtain",     partType: "Slat",            code: "SL300WH",    desc: "CD300 unvented white 9016 slat 7m (500)",            unit: "£ / m",  ruleType: "curtain_slat", whTag: "W/H", qty: 39,  fixedLenMm: 0,   cost: 1.26,   wasteRate: 1.14, stockStepMm: 3500, enabled: true },
        { id: "SL404A0",   group: "Curtain",     partType: "Slat",            code: "SL404A0",    desc: "Staples for CD150 slat (Pack20/000)",                unit: "£ each", ruleType: "staple",       whTag: "H",   qty: 120, fixedLenMm: 0,   cost: 0.00,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "BS771B1",   group: "Electrical",  partType: "Safety Edge",     code: "BS771B1",    desc: "Compact Optical Safety Edge Rubber (m)",             unit: "£ / m",  ruleType: "curtain_len",  whTag: "W",   qty: 1,   fixedLenMm: 0,   cost: 1.60,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "BS780B1",   group: "Electrical",  partType: "Safety Edge",     code: "BS780B1",    desc: "Optical Spacer Block - Narrow (UPH140)",             unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 2,   fixedLenMm: 0,   cost: 0.14,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "GU01001",   group: "Guide",       partType: "Cover Caps",      code: "GU01001",    desc: "13mm White covercaps (each)",                        unit: "£ each", ruleType: "cover_cap",    whTag: "H",   qty: 11,  fixedLenMm: 0,   cost: 0.03,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "GU404A0",   group: "Guide",       partType: "Guiderail",       code: "GU404A0",    desc: "UPH140 Mill finish guide rail 6.6m (2)",             unit: "£ / m",  ruleType: "guide_len",    whTag: "H",   qty: 2,   fixedLenMm: 0,   cost: 3.26,   wasteRate: 3.18, stockStepMm: 2300, enabled: true },
        { id: "GU033B0",   group: "Guide",       partType: "Inserts",         code: "GU033B0",    desc: "8mm brush Seal",                                     unit: "£ / m",  ruleType: "guide_len",    whTag: "H",   qty: 4,   fixedLenMm: 0,   cost: 0.33,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MK527F0",   group: "Literature",  partType: "Flyer",           code: "MK527F0",    desc: "Compact Fitting Instructions",                       unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.08,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MK540F0",   group: "Literature",  partType: "Flyer",           code: "MK540F0",    desc: "SeceuroGlide Warranty Registration Flyer",           unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.04,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MK139B1",   group: "Literature",  partType: "Label",           code: "MK139B1",    desc: "CE Label - Seceuroglide",                            unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.04,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MK667B0",   group: "Literature",  partType: "Label",           code: "MK667B0",    desc: "Labels for Seceuroglide Compact",                    unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.13,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MK708B3",   group: "Literature",  partType: "Label",           code: "MK708B3",    desc: "SeceuroGlide branded badges",                        unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.42,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MK905B0",   group: "Literature",  partType: "Label",           code: "MK905B0",    desc: "LPCB Label for SeceuroGlide Original",               unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.14,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MT110M1",   group: "Motor",       partType: "Manual Override", code: "MT110M1",    desc: "1100mm manual override crook (10)",                   unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 1.86,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MT902M2",   group: "Motor",       partType: "Manual Override", code: "MT902M2",    desc: "S/Drive Override Eye",                               unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.00,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MT710P0",   group: "Motor",       partType: "Motor Bracket",   code: "MT710P0",    desc: "Seceuroglide Compact spigot plate",                  unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.43,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "MT909M0",   group: "Motor",       partType: "Tool",            code: "MT909M0",    desc: "S/Drive Manual Motor Limit Setting Tool",            unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.00,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "GU501PC",   group: "Guide",       partType: "Powder Coat",     code: "GU501PC",    desc: "PC Cost for Guides Per m",                           unit: "£ / m",  ruleType: "guide_len",    whTag: "H",   qty: 2,   fixedLenMm: 0,   cost: 0.48,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "TEXT",      group: "Packaging",   partType: "Theoretical",     code: "TEXT",       desc: "Theoretical Packaging Cost",                         unit: "£ fixed",ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 13.98,  wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "WI191WS",   group: "Tools",       partType: "Fixing",          code: "WI191WS",    desc: "M12 x 1.1/4 CSK Pozi S/Tap screws",                  unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 0.01,   wasteRate: 0,    stockStepMm: 0,    enabled: true },
        { id: "EC499O0",   group: "Electrical",  partType: "Control Kit",     code: "EC499O0",    desc: "Rollixo Garage Door Remote Control Kit",             unit: "£ each", ruleType: "fixed_each",   whTag: "",    qty: 1,   fixedLenMm: 0,   cost: 106.23, wasteRate: 0,    stockStepMm: 0,    enabled: true }
      ]
    };
  };

  Compact.state = {
    appData: Compact.createDefaultData(),
    stockSourceName: "",
    cd300Slats: [],
    cd300ExcludedSlats: [],
    cd300Groups: [],
    selectedSlatOption: "default",
    stockSyncReport: [],
    currentGrid: [],
    selectedCell: null,
    activePriceView: "bom",
    fitPageActive: false,
    tableZoom: 1,
    hasUnsavedPrices: false,
    nextCustomId: 1,
    drawerState: {
      cellKey: null,
      deselectedKeys: new Set(),
      customLines: []
    }
  };
})(window);