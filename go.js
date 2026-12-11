// Short links for the workshop chat (/enroll, /call). Counts the click, then forwards.
// The destinations live in config.js → links.
(function () {
  var C = window.CFA_CONFIG || {};
  var name = (document.documentElement.getAttribute("data-go") || "").trim();
  var to = (C.links || {})[name] || (name === "masterclass" ? "/masterclass" : "/");
  try {
    if (C.statsUrl && navigator.sendBeacon) {
      var q = new URLSearchParams(location.search);
      navigator.sendBeacon(C.statsUrl, new Blob([JSON.stringify({ e: "view", p: "/" + name,
        s: q.get("utm_source") || "", c: q.get("utm_campaign") || "", r: document.referrer || "" })], { type: "text/plain" }));
    }
  } catch (e) {}
  var a = document.getElementById("go");
  if (a) a.href = to;
  var fb = !!window.fbq;
  if (fb) window.CFA_FB((name === "enroll" || name === "foundingmember" || name === "masterclass") ? "InitiateCheckout" : "CallLinkClick", { content_name: name });
  setTimeout(function () { location.replace(to); }, fb ? 500 : 0);
})();
