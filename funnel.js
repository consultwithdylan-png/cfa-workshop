// Guide + Masterclass sales pages: price, buy buttons, pending state and Meta events. Settings: config.js → funnel.
// Load after config.js and pixel.js. <html data-offer="guide|masterclass">.
//
// Meta events on these pages (browser pixel, through pixel.js):
//   PageView          pixel.js, once per load
//   ViewContent       here, once per load
//   InitiateCheckout  here, on the first tap of a live buy button. Never while the offer is pending.
//   Purchase          NOT sent here. The course app sends it from the server when COPE confirms the sale.
(function () {
  var C = window.CFA_CONFIG || {}, F = C.funnel || {};
  var key = document.documentElement.getAttribute("data-offer"), O = F[key];
  if (!O) return;

  // Guide price test (config.js → funnel.guideTest). Off, or not fully set up = the normal price for everyone.
  // The visitor id is random and kept in a cookie. The price is worked out from that id, so it never changes for them,
  // and the id goes to checkout so later purchases can be credited to it. Results: course app /admin → Masterclass.
  var T = F.guideTest || {}, https = function (u) { return /^https:\/\//.test(u || ""); }, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  var priceArm = function (test, vid) { // FNV-1a. Same as priceArm in cfa-academy functions/_guide_test.js
    var h = 2166136261, s = test + ":" + vid;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return (h >>> 15) & 1 ? "b" : "a";
  };
  var readVisitor = function () { var m = document.cookie.match(/(?:^|;\s*)cfa_gv=([\w-]+)\.([0-9a-f-]{36})/); return m && m[1] === T.id && UUID.test(m[2]) ? m[2] : ""; };
  var newVisitor = function () {
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    var v = [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
    document.cookie = "cfa_gv=" + T.id + "." + v + "; Path=/; Max-Age=31536000; Secure; SameSite=Lax" + (/couchflippingacademy\.com$/.test(location.hostname) ? "; Domain=couchflippingacademy.com" : "");
    return readVisitor(); // "" when cookies are blocked: they get the normal price and aren't counted
  };
  var visitor = "";
  try {
    visitor = readVisitor();
    if (key === "guide" && O.live === true && T.on === true && T.id && T.half && T.half.price > 0 && https(T.half.checkout) && https(O.checkout) && O.price > 0) {
      visitor = visitor || newVisitor();
      if (visitor) {
        if (priceArm(T.id, visitor) === "b") O = Object.assign({}, O, { price: T.half.price, checkout: T.half.checkout });
        if (https(T.visitUrl)) fetch(T.visitUrl, { method: "POST", credentials: "include", keepalive: true, headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ t: T.id, v: visitor }) }).catch(function () {});
      }
    }
  } catch (e) {}

  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var priced = typeof O.price === "number" && O.price > 0;
  var link = /^https:\/\//.test(O.checkout || "") ? O.checkout : "";
  var pending = [];
  if (O.recordingReady === false) pending.push("recording");
  if (!priced) pending.push("price");
  if (!link) pending.push("checkout link");
  if (O.live !== true) pending = pending.concat(O.waitingOn || []);
  if (!O.refund) pending.push("refund terms");
  var open = O.live === true && priced && !!link && O.recordingReady !== false; // live is the switch: a link alone never opens it
  var money = function (n) { return "$" + (n % 1 ? n.toFixed(2) : n); };

  // What's pending shows as pending
  $$("[data-price]").forEach(function (e) { e.textContent = priced ? money(O.price) + (O.per && e.hasAttribute("data-per") ? O.per : "") : "Price pending"; e.classList.toggle("is-pending", !priced); });
  $$("[data-refund]").forEach(function (e) { e.textContent = O.refund || "Refund terms are pending."; });
  $$("[data-show]").forEach(function (e) { e.hidden = (e.getAttribute("data-show") === "ready") !== (O.recordingReady !== false); });
  if (pending.length) {
    var n = document.createElement("meta"); n.name = "robots"; n.content = "noindex"; document.head.appendChild(n);
    window.CFA_PENDING = pending; // for us, not shown on the page
  }

  // Meta: one ViewContent per load
  var once = {}, params = function () { var p = { content_name: O.content, content_type: "product" }; if (priced) { p.value = O.price; p.currency = "USD"; } return p; };
  var send = function (ev) { if (once[ev]) return; once[ev] = 1; try { window.CFA_FB && window.CFA_FB(ev, params()); } catch (e) {} };
  send("ViewContent");

  // Same ad details go.js passes to COPE, so the server-side Purchase can be matched to the click.
  var UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content"], st = {}, q = new URLSearchParams(location.search);
  try { st = JSON.parse(sessionStorage.getItem("cfa_utm") || "{}"); UTM.concat("fbclid").forEach(function (k) { if (q.get(k)) st[k] = q.get(k); }); if (Object.keys(st).length) sessionStorage.setItem("cfa_utm", JSON.stringify(st)); } catch (e) {}
  var cookie = function (k) { var m = document.cookie.match(new RegExp("(?:^|;\\s*)" + k + "=([^;]+)")); return m ? decodeURIComponent(m[1]) : ""; };
  var productOf = function (u) { var m = String(u || "").match(/\/products\/(prod_\w+)/); return m ? m[1] : ""; };
  var M = F.masterclass || {}, mcReady = M.live === true && M.recordingReady !== false && M.price > 0 && https(M.checkout);
  var ORD = window.CFA_ORDER, owned = !!(ORD && ORD.owned());
  var embedded = open && window.CFA_CHECKOUT && window.CFA_CHECKOUT.ready(F.embed) && productOf(link);
  var openHere = function () {
    var fbc = cookie("_fbc") || (st.fbclid ? "fb.1." + Date.now() + "." + st.fbclid : ""), fbp = cookie("_fbp"), meta = {}, at = {};
    if (fbp) meta.fbp = fbp; if (fbc) meta.fbc = fbc; if (visitor) { meta.gv = visitor; meta.gt = T.id; }
    UTM.forEach(function (k) { if (st[k]) meta[k] = at[k] = st[k]; }); if (st.fbclid) at.fbclid = st.fbclid;
    window.CFA_CHECKOUT.open({ key: key, embed: F.embed, name: O.name, price: O.price, product: productOf(link), meta: meta, attribution: at, fallback: checkout(),
      urls: { success: O.success, cancel: O.cancel }, bump: key === "guide" && mcReady && !owned ? { name: M.name, price: M.price, product: productOf(M.checkout), success: M.success } : null });
  };
  var pendingRef = "";
  var checkout = function () {
    var u = new URL(link), fbc = cookie("_fbc") || (st.fbclid ? "fb.1." + Date.now() + "." + st.fbclid : ""), fbp = cookie("_fbp");
    if (fbp) u.searchParams.set("metadata[fbp]", fbp);
    if (fbc) u.searchParams.set("metadata[fbc]", fbc);
    if (ORD) { var ref = ORD.newRef(); u.searchParams.set("metadata[cfa_ref]", ref); pendingRef = ref; }
    if (visitor) { u.searchParams.set("metadata[gv]", visitor); u.searchParams.set("metadata[gt]", T.id); }
    UTM.forEach(function (k) { if (st[k]) { u.searchParams.set(k, st[k]); u.searchParams.set("metadata[" + k + "]", st[k]); } });
    var id = st.fbclid || fbc.split(".").slice(3).join("."); if (id) u.searchParams.set("fbclid", id);
    return u.toString();
  };

  var label = function (a, t) { var s = a.querySelector("small"); a.textContent = t; if (s && open) { a.appendChild(document.createTextNode(" ")); a.appendChild(s); } };
  var leaving = false;
  addEventListener("pageshow", function () { leaving = false; });
  $$("[data-buy]").forEach(function (a) {
    if (!open) { a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); a.classList.add("off"); label(a, "Opening soon"); return; }
    a.href = link;
    label(a, a.getAttribute("data-buy") + " " + money(O.price) + (O.per ? O.per : ""));
    a.addEventListener("click", function (e) {
      a.href = checkout(); send("InitiateCheckout");
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (embedded) { e.preventDefault(); openHere(); return; }
      if (ORD) ORD.start(pendingRef, key); // leaving for COPE's own page: remember which order to look for when they come back
      if (!window.fbq) return;
      e.preventDefault(); if (leaving) return; leaving = true; // a double tap leaves once
      setTimeout(function () { location.assign(a.href); }, 400); // give the pixel time to send, same as go.js
    });
  });
  // Already have the Masterclass (bought on this device)? Don't sell it to them again.
  if (owned) {
    $$("[data-mc-offer]").forEach(function (e) { e.hidden = true; });
    if (key === "masterclass" && open) $$("[data-buy]").forEach(function (a) {
      var b = a.cloneNode(false); b.textContent = "You have this. Get the app"; b.href = "/get-the-app"; b.removeAttribute("data-buy"); a.replaceWith(b);
      var p = document.createElement("p"), c = document.createElement("a"); p.className = "fine"; c.href = location.pathname; c.textContent = "Not you, or buying for someone else?"; c.onclick = function () { ORD.owned(false); }; p.appendChild(c); b.after(p);
    });
  }
  // Keep ad details when someone moves from the guide page to the Masterclass page
  $$("a[data-next]").forEach(function (a) { var u = new URL(a.getAttribute("href"), location.href); UTM.concat("fbclid").forEach(function (k) { if (st[k]) u.searchParams.set(k, st[k]); }); a.href = u.pathname + u.search; });
})();
