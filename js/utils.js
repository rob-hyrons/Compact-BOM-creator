(function (global) {
  "use strict";

  const Compact = (global.CompactBOM = global.CompactBOM || {});

  Compact.norm = function (s) {
    return String(s || "").trim().replace(/\s+/g, " ").toLowerCase();
  };

  Compact.num = function (v) {
    if (typeof v === "number" && !isNaN(v)) return v;
    const cleaned = String(v || "").replace(/[^0-9.-]/g, "");
    const n = parseFloat(cleaned);
    return isNaN(n) ? 0 : n;
  };

  Compact.fmtGBP = function (val, whole) {
    if (val === null || val === undefined || isNaN(val)) return "---";
    return "£" + (whole ? Math.round(val).toLocaleString("en-GB") : val.toFixed(2));
  };

  Compact.escapeHtml = function (s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  Compact.downloadCSV = function (filename, rows) {
    const csv = rows.map(function (r) {
      return r.map(function (v) {
        const s = String(v ?? "");
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(",");
    }).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };
})(window);
