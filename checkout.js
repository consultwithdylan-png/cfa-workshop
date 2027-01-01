// Checkout that stays on the page: a pop-up holding COPE's own embedded checkout (docs.cope.com/checkout-sdk/embedded-checkout).
// Card details are typed inside COPE's frame. This page never sees them. Opened by funnel.js. OFF until config.js → funnel.embed is set.
//
// Never frame a normal COPE product link: COPE refuses it (X-Frame-Options: DENY). Only the SDK's embed address works.
// COPE needs an email, country and ZIP before it can make the checkout, so we ask for those first. We don't send any consent:
// COPE's checkout asks the buyer to agree to its own terms.
(function () {
  var KEY = /^cope_pk_[0-9a-f]{48}$/, SDK = /^https:\/\/(unpkg\.com\/cope-sdk@\d+\.\d+\.\d+\/dist\/index\.global\.js|www\.couchflippingacademy\.com\/[\w./-]+\.js)$/;
  var CC = "US CA GB AU NZ IE AE AT BE BG BR CH CL CO CR CY CZ DE DK DO EE EG ES FI FR GH GR GT HK HR HU ID IL IN IS IT JM JP KE KR LI LT LU LV MA MT MX MY NG NL NO PA PE PH PK PL PR PT RO RS SA SE SG SI SK TH TR TT TW UA UY VN ZA".split(" ");
  var loading, cope, box, last = {};
  var usd = function (n) { return "$" + (n % 1 ? n.toFixed(2) : n); };
  var el = function (tag, a, kids) { var e = document.createElement(tag); Object.keys(a || {}).forEach(function (k) { if (k === "text") e.textContent = a[k]; else if (k in e && k !== "list") e[k] = a[k]; else e.setAttribute(k, a[k]); }); (kids || []).forEach(function (c) { if (c) e.appendChild(c); }); return e; };
  var id = function () { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (x) { return (x + 256).toString(16).slice(1); }).join(""); };
  var country = function (c) { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(c) || c; } catch (e) { return c; } };
  var load = function (E) {
    return loading || (loading = new Promise(function (ok, no) {
      if (window.Cope) return ok();
      var s = el("script", { src: E.sdk, async: true, crossOrigin: "anonymous" }); if (E.integrity) s.integrity = E.integrity;
      s.onload = function () { window.Cope ? ok() : no(new Error("sdk")); }; s.onerror = function () { loading = null; s.remove(); no(new Error("sdk")); };
      document.head.appendChild(s);
    }));
  };
  var why = function (e) {
    var c = String((e && e.code) || ""), f = JSON.stringify((e && e.errors) || "");
    if (c === "not_saleable" || c === "product_unavailable") return "This isn't open to buy right now.";
    if (c === "insufficient_stock") return "This is sold out right now.";
    if (/postal_code/.test(f)) return "Check your ZIP or postal code.";
    if (/email/.test(f)) return "Check your email address.";
    return "";
  };
  var clean = function () { try { if (cope) cope.destroy(); } catch (e) {} cope = null; };

  // o: {embed, name, price, product, bump: {name, price, product, success}|null, urls: {success, cancel}, meta, attribution, fallback}
  var open = function (o) {
    if (box) box.remove();
    var body = el("div", { className: "co-body" }), title = el("h2", { id: "co-title", text: o.name });
    var shut = el("button", { type: "button", className: "co-x", "aria-label": "Close checkout", text: "×" });
    box = el("dialog", { className: "co", "aria-labelledby": "co-title" }, [el("div", { className: "co-top" }, [title, shut]), body]);
    var mine = box; document.body.appendChild(box);
    shut.onclick = function () { mine.close(); };
    box.addEventListener("close", function () { clean(); mine.remove(); if (box === mine) box = null; });
    var show = function (kids) { body.replaceChildren.apply(body, kids); };
    var say = function (h, p, more) { clean(); show([el("h3", { text: h, tabIndex: -1 }), el("p", { text: p })].concat(more || [])); body.firstChild.focus(); };
    var outside = function () { return el("a", { className: "co-out", href: o.fallback, target: "_blank", rel: "noopener", text: "Open COPE's checkout in a new tab" }); };
    var again = function (t) { var b = el("button", { type: "button", className: "btn", text: t || "Try again" }); b.onclick = form; return b; };

    var pay = function (d) {
      var away = o.embed.mode === "redirect"; // COPE's own page instead of the pop-up, same order and same way back
      var lines = [{ productId: o.product, quantity: 1 }].concat(d.bump ? [{ productId: o.bump.product, quantity: 1 }] : []);
      var input = { currency: "USD", lines: lines, buyerIdentity: { email: d.email, country: d.country, postal_code: d.zip }, metadata: Object.assign({}, o.meta), attribution: o.attribution,
        // Always say where to go back to. Left out, COPE uses the first address registered, which is wrong for every product but one.
        checkout: Object.assign({ success_url: d.bump ? o.bump.success : o.urls.success, cancel_url: o.urls.cancel, consents: [] }, away ? {} : { embed_origin: location.origin }) };
      var same = JSON.stringify(input); if (last.key !== same) last = { key: same, ref: id() }; // the same details reopen the same checkout; anything new gets a new one
      input.externalReference = "cfa-" + last.ref; input.metadata.cfa_ref = last.ref; // cfa_ref lets the next page find this order (order.js)
      show([el("p", { className: "co-wait", role: "status", text: "Opening secure checkout…" })]);
      var ref = last.ref, failed = function (e) { if (box !== mine) return; last = {}; var w = why(e); say(w || "The checkout didn't open", w ? "Nothing was charged." : "Nothing was charged. Try again, or use COPE's own page.", w ? [again("Go back")] : [again(), outside()]); };
      var done = function (paid) {
        if (!paid) return say("Your payment is processing", "You don't need to pay again. We'll email " + d.email + " as soon as it clears.");
        var mc = o.key === "masterclass" || d.bump;
        window.CFA_ORDER.save({ ref: ref, email: d.email, guide: o.key === "guide", masterclass: mc });
        location.assign(new URL(d.bump ? o.bump.success : o.urls.success).pathname); // straight to the app steps, or to their guide
      };
      load(o.embed).then(function () {
        if (box !== mine) return;
        cope = new window.Cope({ publishableKey: o.embed.key });
        return cope.createPrefilledCheckout(input);
      }).then(function (session) {
        if (!session || box !== mine) return;
        if (away) {
          window.CFA_ORDER.start(ref, o.key, d.email); last = {}; // not paid yet. The page they come back to asks the course app
          return cope.redirectToCheckout(session);
        }
        show([el("p", { className: "co-wait", role: "status", text: "Opening secure checkout…" }), el("div", { id: "co-frame" })]);
        var over = false, end = function (f) { return function () { if (!over && box === mine) { over = true; f(); } }; };
        return cope.mountCheckout("#co-frame", session, {
          fallback: "error", readyTimeoutMs: 12000, // never whisk the buyer off the page; offer the link instead
          onReady: function () { var w = body.querySelector(".co-wait"); if (w) w.remove(); },
          onResize: function (r) { var f = body.querySelector("#co-frame"); if (f && r && r.height > 0) f.style.minHeight = Math.min(r.height, 4000) + "px"; },
          onSuccess: end(function () { last = {}; done(true); }),
          onCancel: end(function () { last = {}; form(); }),
          onError: end(function () { failed(); }),
          onMessage: function (m) {
            var p = m && (m.payload || m), s = p && p.status; // the SDK's cleaned-up event: {type, status}
            if (s === "processing" || s === "already_completed") end(function () { last = {}; done(s === "already_completed"); })();
            if (s === "expired") end(function () { last = {}; say("That checkout timed out", "Nothing was charged. Start again when you're ready.", [again("Start again")]); })();
          }
        });
      }).catch(failed);
    };

    var kept = {};
    var form = function () {
      clean();
      var email = el("input", { id: "co-email", type: "email", required: true, autocomplete: "email", value: kept.email || "" });
      var zip = el("input", { id: "co-zip", type: "text", required: true, autocomplete: "postal-code", maxLength: 16, value: kept.zip || "" });
      var land = el("select", { id: "co-country", autocomplete: "country" }, CC.map(function (c) { return el("option", { value: c, text: country(c) }); })); land.value = kept.country || "US";
      var add = o.bump ? el("input", { id: "co-bump", type: "checkbox", checked: !!kept.bump }) : null, sum = el("strong", { id: "co-total" });
      var total = function () { sum.textContent = usd(o.price + (add && add.checked ? o.bump.price : 0)); }; if (add) add.onchange = total; total();
      var go = el("button", { type: "submit", className: "btn", text: "Continue to payment" });
      var f = el("form", {}, [
        add ? el("label", { className: "co-bump" }, [add, el("span", {}, [el("b", { text: "Add the " + o.bump.name + " for " + usd(o.bump.price) }), el("small", { text: "In-depth training on finding, improving and selling couches. You watch it in the Couch Flipping Academy app." })])]) : null,
        el("label", { htmlFor: "co-email", text: "Email" }), email, el("small", { text: o.key === "guide" ? "We'll send your guide here." : "You'll sign in to the app with this." }),
        el("div", { className: "co-two" }, [el("div", {}, [el("label", { htmlFor: "co-country", text: "Country" }), land]), el("div", {}, [el("label", { htmlFor: "co-zip", text: "ZIP or postal code" }), zip])]),
        el("p", { className: "co-sum" }, [el("span", { text: "Total before tax" }), sum]), go, el("small", { text: "You'll pay on the next step, in COPE's secure checkout." })]);
      f.onsubmit = function (e) { e.preventDefault(); kept = { email: email.value.trim(), zip: zip.value.trim(), country: land.value, bump: !!(add && add.checked) }; if (!kept.zip) return zip.focus(); go.disabled = true; pay(kept); };
      show([f]); email.focus();
    };
    box.showModal(); form();
  };
  window.CFA_CHECKOUT = { ready: function (E) { return !!(E && E.on === true && KEY.test(E.key || "") && SDK.test(E.sdk || "") && window.CFA_ORDER && window.HTMLDialogElement); }, open: open };
})();
