// The two pages people land on right after paying: /guide-thanks and /get-the-app. No Meta Purchase here: the course app sends it.
(function () {
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var F = (window.CFA_CONFIG || {}).funnel || {}, M = F.masterclass || {}, ORD = window.CFA_ORDER, o = ORD.get();
  var onSale = M.live === true && M.recordingReady !== false && M.price > 0 && /^https:/.test(M.checkout || "");
  var link = function (a, url) { if (a && /^https:\/\/learn\.couchflippingacademy\.com\/guide\/[0-9a-f]{32}$/.test(url || "")) { a.href = url; a.hidden = false; if (a.parentNode.id === "open-guide") a.parentNode.hidden = false; return true; } };

  if ($("#guide-thanks")) {
    if (o.email) $("#sent").textContent = "We're sending your guide to " + o.email + ".";
    // The one automatic Masterclass offer. It shows only once the course app confirms this buyer doesn't have it, on any device.
    var offer = function (r) {
      if (r && r.masterclass === "owned") ORD.owned(true);
      if (onSale && !ORD.owned() && r && r.masterclass === "offer") $("#offer").hidden = false;
    };
    // No order check set up yet (config.js → funnel.statusUrl): offer it to anyone this device hasn't seen buy it.
    if (!F.statusUrl) { offer({ masterclass: "offer" }); return; }
    if (!o.ref) return;
    ORD.wait(F.statusUrl, o.ref).then(function (r) { if (r) link($("#open-guide a"), r.guide); offer(r); });
    return;
  }

  var ua = navigator.userAgent, android = /android/i.test(ua), phone = android || /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  document.body.classList.toggle("on-phone", phone);
  var pick = function (os) { $$("[data-os]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-os") === os); }); $$("[data-steps]").forEach(function (l) { l.hidden = l.getAttribute("data-steps") !== os; }); $$("[data-browser]").forEach(function (b) { b.textContent = os === "ios" ? "Safari" : "Chrome"; }); };
  $$("[data-os]").forEach(function (b) { b.onclick = function () { pick(b.getAttribute("data-os")); }; });
  pick(android ? "android" : "ios");
  $("#inapp").hidden = !(phone && /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Snapchat|Pinterest|LinkedInApp/i.test(ua)); // apps whose built-in browser can't add to the home screen
  if (!$("#inapp").hidden) $$(".phone-only").forEach(function (e) { e.remove(); }); // the link would only open inside that same app
  $("#copy").onclick = function () { var b = this, ok = function () { b.textContent = "Copied"; }; navigator.clipboard ? navigator.clipboard.writeText("https://learn.couchflippingacademy.com").then(ok, function () { b.textContent = "Type learn.couchflippingacademy.com"; }) : (b.textContent = "Type learn.couchflippingacademy.com"); };
  var paid = function () { $("#ga-title").textContent = "You're in. Get the app on your phone"; };
  if (o.masterclass) paid();
  if (o.email) $$("[data-email]").forEach(function (e) { e.textContent = o.email + " "; });
  if (o.ref) ORD.wait(F.statusUrl, o.ref).then(function (r) { if (!r) return; if (r.masterclass === "owned") { ORD.owned(true); paid(); } if (r.guide) { $("#ga-guide").hidden = false; link($("#ga-guide a"), r.guide); } });
  else if (o.guide) $("#ga-guide").hidden = false;
})();
