(function (global) {
  "use strict";

  const Compact = global.CompactBOM;
  const fmtGBP = Compact.fmtGBP;
  const escapeHtml = Compact.escapeHtml;

  const STOCK_HUB_URL = "https://sws-stock-tool.rob-hyrons.workers.dev/";
  const PART_IMAGES_JSON_URL = "https://sws-stock-tool.rob-hyrons.workers.dev/part-images.json";
  const DEFAULT_IMAGE_BASE_URL = "https://sws-stock-tool.rob-hyrons.workers.dev/images/";

  const imgState = {
    imageMap: {},   // { "AX070L0": "https://sws-stock-tool.rob-hyrons.workers.dev/images/AX070L0.webp?v=1" }
    modalCode: ""
  };

  Compact.partImagesState = imgState;

  // =========================================================================
  // LOOKUP HELPERS (Used by ui.js & bom-image-layout.js)
  // =========================================================================
  Compact.hasPartImage = function (code) {
    const key = String(code || "").trim().toUpperCase();
    return !!(key && imgState.imageMap[key]);
  };

  Compact.getPartImageSrc = function (code) {
    const key = String(code || "").trim().toUpperCase();
    return key ? (imgState.imageMap[key] || "") : "";
  };

  function parseImagesJson(json) {
    if (!json || typeof json !== "object" || Array.isArray(json)) return false;

    const rawBase = String(json.imageBaseUrl || DEFAULT_IMAGE_BASE_URL).trim();
    const base = rawBase.endsWith("/") ? rawBase : rawBase + "/";
    const sourceMap = (json.images && typeof json.images === "object" && !Array.isArray(json.images))
      ? json.images
      : json;

    const cleaned = {};
    Object.keys(sourceMap).forEach(k => {
      const code = String(k || "").trim().toUpperCase();
      const val = sourceMap[k];
      if (!code || !val) return;

      if (typeof val === "string") {
        const p = val.trim();
        if (p) cleaned[code] = p;
      } else if (typeof val === "object" && val.file) {
        const vSuffix = val.v ? `?v=${val.v}` : "";
        cleaned[code] = `${base}${val.file}${vSuffix}`;
      }
    });

    imgState.imageMap = cleaned;
    return true;
  }

  Compact.loadPartImagesMap = async function () {
    // 1. Primary: Live part-images.json from SWS Stock Hub (Cloudflare R2)
    try {
      const resp = await fetch(PART_IMAGES_JSON_URL, { cache: "no-store" });
      if (resp.ok) {
        const json = await resp.json();
        if (parseImagesJson(json)) return true;
      }
    } catch (e) {
      // Network/offline error; try local fallback below
    }

    // 2. Fallback: Local data/part-images.json if still present
    try {
      const resp = await fetch("data/part-images.json", { cache: "no-store" });
      if (resp.ok) {
        const json = await resp.json();
        if (parseImagesJson(json)) return true;
      }
    } catch (e) {
      // Ignore missing local fallback
    }

    return false;
  };

  function findBomPartMeta(code) {
    for (const it of (Compact.state.appData.items || [])) {
      if (String(it.code || "").trim().toUpperCase() === code) {
        return {
          code,
          desc: it.desc || "",
          group: it.group || "BOM",
          bomCost: it.cost,
          bomUnit: it.unit || ""
        };
      }
    }
    for (const s of (Compact.state.cd300Slats || [])) {
      if (String(s.code || "").trim().toUpperCase() === code) {
        return {
          code,
          desc: s.desc || "",
          group: "CD300 Slat",
          pricePerM: s.pricePerM
        };
      }
    }
    return { code, desc: "Part", group: "-" };
  }

  // =========================================================================
  // PART IMAGE PREVIEW MODAL (CLICKING ANY STOCK CODE IN BOM OR LOOKUP)
  // =========================================================================
  Compact.openPartImageModal = function (rawCode) {
    const code = String(rawCode || "").trim().toUpperCase();
    if (!code) return;
    imgState.modalCode = code;

    const part = findBomPartMeta(code);
    const stockEntry = Compact.state.warehouseStockMap ? Compact.state.warehouseStockMap.get(code) : null;
    const imgSrc = Compact.getPartImageSrc(code);

    document.getElementById("partImageModalTitle").textContent = `Part Details — ${code}`;
    document.getElementById("partImageModalFooterNote").textContent = imgSrc
      ? "Image loaded from SWS Stock Hub (R2)"
      : "No image assigned to this stock code yet";

    const previewHtml = imgSrc
      ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(code)}" class="part-preview-img" />`
      : `<div class="part-preview-empty">
           <div style="font-size:28px;margin-bottom:6px;">&#128247;</div>
           <strong>No image assigned to <code>${escapeHtml(code)}</code> yet.</strong>
           <div style="margin-top:4px;font-size:11.5px;">Click <em>Edit Image in Stock Hub &#8599;</em> below to assign one.</div>
         </div>`;

    const bomCostText = part.bomCost !== undefined && part.bomCost !== null
      ? `${fmtGBP(part.bomCost, false)} (${part.bomUnit || ""})`
      : (part.pricePerM ? `${fmtGBP(part.pricePerM, false)} (£/m)` : "-");

    let stockInfoText = "Not in SWS Stock Hub";
    if (stockEntry) {
      const bits = [];
      if (stockEntry.inStock !== undefined) bits.push(`In Stock: ${stockEntry.inStock}`);
      if (stockEntry.stockType) bits.push(stockEntry.stockType);
      bits.push(`Cost: ${fmtGBP(stockEntry.costEach, false)}`);
      if (stockEntry.unitWeight > 0) {
        bits.push(`${stockEntry.unitWeight.toFixed(3)} ${stockEntry.weightPerMetre ? "kg/m" : "kg/ea"}`);
      }
      stockInfoText = bits.join(" • ");
    }

    document.getElementById("partImageModalBody").innerHTML = `
      <div class="part-preview-wrap">${previewHtml}</div>
      <div class="part-meta-grid">
        <div class="part-meta-box"><div class="k">Stock Code</div><div class="v"><code>${escapeHtml(code)}</code></div></div>
        <div class="part-meta-box"><div class="k">Category</div><div class="v">${escapeHtml(part.group || "-")}</div></div>
        <div class="part-meta-box" style="grid-column:1 / -1;"><div class="k">Description</div><div class="v">${escapeHtml((stockEntry && stockEntry.desc) || part.desc || "-")}</div></div>
        <div class="part-meta-box"><div class="k">BOM Unit Cost</div><div class="v">${escapeHtml(bomCostText)}</div></div>
        <div class="part-meta-box"><div class="k">SWS Stock Hub</div><div class="v">${escapeHtml(stockInfoText)}</div></div>
      </div>
    `;

    document.getElementById("partImageModal").classList.add("active");
  };

  // Wire up Part Image Preview Modal controls
  const partModal = document.getElementById("partImageModal");
  const closePartModal = () => {
    if (partModal) partModal.classList.remove("active");
    const body = document.getElementById("partImageModalBody");
    if (body) body.innerHTML = "";
  };
  const closePartBtn = document.getElementById("closePartImageModalBtn");
  if (closePartBtn) closePartBtn.addEventListener("click", closePartModal);
  if (partModal) {
    partModal.addEventListener("click", e => {
      if (e.target.id === "partImageModal") closePartModal();
    });
  }

  const assignBtn = document.getElementById("assignPartImageFromModalBtn");
  if (assignBtn) {
    assignBtn.addEventListener("click", () => {
      global.open(STOCK_HUB_URL, "_blank", "noopener");
    });
  }
})(window);