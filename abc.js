/**
 * RevenueCat Subscriber Rewrite — Shadowrocket / Surge / Loon / Quantumult X
 */
(() => {
  "use strict";

  // ============================================================
  // 1. CẤU HÌNH CHUNG
  // ============================================================
  const PRODUCT_ID = "locket_1600_1y";
  const PURCHASE_DATE = "2007-09-02T10:10:14Z";
  const EXPIRES_DATE = "9999-01-09T10:10:14Z";
  const FALLBACK_ENTITLEMENT = "pro";
  const NOTICE_TEXT = "Chúc mừng bạn! Vui lòng không bán hoặc chia sẻ cho người khác!";

  const AGENT_MAPPING = [
    ["%E8%BD%A6%E7%A5%A8%E7%A5%A8", ["vip+watch_vip"]],
    ["Locket", ["Gold"]]
  ];

  // ============================================================
  // 2. HÀM HỖ TRỢ (HELPERS)
  // ============================================================
  function getUserAgent(headers) {
    const safeHeaders = headers || {};
    return safeHeaders["User-Agent"] || safeHeaders["user-agent"] || "";
  }

  function buildSubscription() {
    return {
      auto_resume_date: null,
      display_name: PRODUCT_ID,
      is_sandbox: true,
      ownership_type: "PURCHASED",
      billing_issues_detected_at: null,
      management_url: "https://apps.apple.com/account/subscriptions",
      period_type: "normal",
      price: {
        amount: 399000.0,
        currency: "VND"
      },
      expires_date: EXPIRES_DATE,
      grace_period_expires_date: null,
      refunded_at: null,
      unsubscribe_detected_at: null,
      original_purchase_date: PURCHASE_DATE,
      purchase_date: PURCHASE_DATE,
      store: "app_store",
      store_transaction_id: "2000001108724193"
    };
  }

  function buildEntitlement(productId) {
    return {
      grace_period_expires_date: null,
      purchase_date: PURCHASE_DATE,
      product_identifier: productId || PRODUCT_ID,
      expires_date: EXPIRES_DATE
    };
  }

  function resolveAgentRule(agent) {
    for (const [token, rule] of AGENT_MAPPING) {
      if (agent.includes(token)) {
        return rule;
      }
    }
    return null;
  }

  // ============================================================
  // 3. THỰC THI CHÍNH
  // ============================================================
  const payload = JSON.parse($response.body);
  const userAgent = getUserAgent($request.headers);

  if (payload && payload.subscriber) {
    payload.Attention = NOTICE_TEXT;

    const { subscriptions, entitlements } = payload.subscriber;
    const subscription = buildSubscription();
    const matchedRule = resolveAgentRule(userAgent);

    if (matchedRule) {
      const [entitlementKey, overrideProductId] = matchedRule;
      const targetProductId = overrideProductId || PRODUCT_ID;
      subscriptions[targetProductId] = subscription;
      entitlements[entitlementKey] = buildEntitlement(targetProductId);
    } else {
      subscriptions[PRODUCT_ID] = subscription;
      entitlements[FALLBACK_ENTITLEMENT] = buildEntitlement(PRODUCT_ID);
    }
  }

  $done({ body: JSON.stringify(payload) });
})();
