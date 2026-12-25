/**
 * RevenueCat Header Cleanup — Shadowrocket / Surge / Loon / Quantumult X
 */
(() => {
  "use strict";

  // ============================================================
  // 1. CẤU HÌNH CHUNG
  // ============================================================
  const TARGET_HEADER = "x-revenuecat-etag";

  // ============================================================
  // 2. HÀM HỖ TRỢ (HELPERS)
  // ============================================================
  function removeHeaderIgnoreCase(headerMap, targetName) {
    const normalizedTarget = targetName.toLowerCase();
    for (const key of Object.keys(headerMap)) {
      if (key.toLowerCase() === normalizedTarget) {
        delete headerMap[key];
      }
    }
    return headerMap;
  }

  // ============================================================
  // 3. THỰC THI CHÍNH
  // ============================================================
  const headers = removeHeaderIgnoreCase($request.headers, TARGET_HEADER);
  $done({ headers });
})();
