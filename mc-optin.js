// /getticket step 1: name, email, phone (+ optional SMS box) → cfa-academy /api/mc-optin → COPE checkout (go.js).
// Never blocks checkout: if saving fails or takes over 3 seconds, it still moves on.
(function () {
  var C = window.CFA_CONFIG || {};
  var form = document.getElementById("mcOptin");
  if (!form) return;
  var KEY = "cfa_mc_optin";
  try { var saved = JSON.parse(localStorage.getItem(KEY) || "null"); if (saved) { form.full_name.value = saved.n || ""; form.email.value = saved.e || ""; form.phone.value = saved.p || ""; } } catch (e) {}
  var cookie = function (k) { var m = document.cookie.match(new RegExp("(?:^|;\\s*)" + k + "=([^;]+)")); return m ? decodeURIComponent(m[1]) : ""; };
  var busy = false;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var msg = form.querySelector(".form-msg"), btn = form.querySelector("button");
    var name = form.full_name.value.trim().replace(/\s+/g, " ");
    var email = form.email.value.trim();
    var phone = form.phone.value.trim();
    msg.textContent = "";
    if (!name) { msg.textContent = "Please enter your name."; form.full_name.focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = "Please enter a valid email."; form.email.focus(); return; }
    if (phone.replace(/\D/g, "").length < 10) { msg.textContent = "Please enter your phone number."; form.phone.focus(); return; }
    busy = true; btn.disabled = true; btn.textContent = "One sec…";
    try { localStorage.setItem(KEY, JSON.stringify({ n: name, e: email, p: phone })); } catch (e2) {}
    var st = {}; try { st = JSON.parse(sessionStorage.getItem("cfa_utm") || "{}"); } catch (e3) {}
    var q = new URLSearchParams(location.search);
    var fbc = cookie("_fbc") || (q.get("fbclid") ? "fb.1." + Date.now() + "." + q.get("fbclid") : "");
    var body = JSON.stringify({ name: name, email: email, phone: phone, sms_consent: form.sms_consent.checked ? "yes" : "no",
      website: form.website.value, s: q.get("utm_source") || st.utm_source || "", c: q.get("utm_campaign") || st.utm_campaign || "",
      fbp: cookie("_fbp"), fbc: fbc });
    var url = (C.leadsUrl || "https://learn.couchflippingacademy.com/api/lead").replace(/\/api\/lead$/, "/api/mc-optin");
    var go = function () { if (go.done) return; go.done = true; if (window.CFA_GO) window.CFA_GO(); };
    setTimeout(go, 3000);
    if (!window.fetch) return go();
    fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: body, keepalive: true }).then(go, go);
  });
})();
