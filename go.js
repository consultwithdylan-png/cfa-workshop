// Short links for the workshop chat (/enroll, /call). Counts the click, then forwards.
// The destinations live in config.js → links.
// Masterclass: /getticket shows a short form first (mc-optin.js) and calls window.CFA_GO() after it's sent.
(function () {
  var C = window.CFA_CONFIG || {};
  var name = (document.documentElement.getAttribute("data-go") || "").trim();
  var deferred = !!document.getElementById("mcOptin");
  var run = function () {
  var to = (C.links || {})[name] || (name === "masterclass" ? "/masterclass" : "/");
  try {
    if (!deferred && C.statsUrl && navigator.sendBeacon) {
      var q = new URLSearchParams(location.search);
      navigator.sendBeacon(C.statsUrl, new Blob([JSON.stringify({ e: "view", p: "/" + name,
        s: q.get("utm_source") || "", c: q.get("utm_campaign") || "", r: document.referrer || "" })], { type: "text/plain" }));
    }
  } catch (e) {}
  // Masterclass: carry the Facebook ids (and UTMs) into the COPE checkout as metadata, so the server-side
  // Purchase (cfa-academy /api/cope-webhook) can be matched to the ad click.
  if (name === "masterclass" && /^https:\/\/app\.cope\.com\//.test(to)) {
    try {
      var ck = function (k) { var m = document.cookie.match(new RegExp("(?:^|;\\s*)" + k + "=([^;]+)")); return m ? decodeURIComponent(m[1]) : ""; };
      var qs = new URLSearchParams(location.search), meta = {};
      var fbc = ck("_fbc") || (qs.get("fbclid") ? "fb.1." + Date.now() + "." + qs.get("fbclid") : "");
      if (ck("_fbp")) meta.fbp = ck("_fbp");
      if (fbc) meta.fbc = fbc;
      var st = {}; try { st = JSON.parse(sessionStorage.getItem("cfa_utm") || "{}"); } catch (e) {}
      ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach(function (k) { var v = qs.get(k) || st[k]; if (v) meta[k] = v; });
      var u = new URL(to);
      Object.keys(meta).forEach(function (k) { u.searchParams.set("metadata[" + k + "]", meta[k]); if (/^utm_/.test(k)) u.searchParams.set(k, meta[k]); });
      // COPE's product link stores fbclid (and utm_*) itself and returns it as attribution.fbclid on the sale.
      var clickId = qs.get("fbclid") || st.fbclid || (fbc ? fbc.split(".").slice(3).join(".") : "");
      if (clickId) u.searchParams.set("fbclid", clickId);
      to = u.toString();
    } catch (e) {}
  }
  var a = document.getElementById("go");
  if (a) a.href = to;
  var fb = !!window.fbq;
  if (fb) window.CFA_FB((name === "enroll" || name === "foundingmember" || name === "masterclass") ? "InitiateCheckout" : "CallLinkClick", { content_name: name });
  setTimeout(function () { if (deferred) location.assign(to); else location.replace(to); }, fb ? 500 : 0);
  };
  if (deferred) window.CFA_GO = run; else run();
})();
