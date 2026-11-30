// Book-a-call page: questions first, then the GHL booking calendar (config.js links.call) with name/email/phone filled in.
// Answers go to the course app (config.js applyUrl → /admin → Leads, and an email to Dylan).
(function () {
  var C = window.CFA_CONFIG || {};
  var OPTS = {
    goal: ["Pay off debt", "Save more", "Extra income", "Replace my job"],
    hours: ["Under 5", "5–10", "10–20", "20+"],
    truck: ["I already have a truck or trailer", "Yes, I'd rent one", "No"],
    experience: ["Yes", "A little", "No"],
    invest: ["Yes", "Maybe, want to learn more", "No"]
  };
  var $ = function (s) { return document.querySelector(s); };
  var q = new URLSearchParams(location.search);
  var send = function (obj) { try { if (C.statsUrl && navigator.sendBeacon) navigator.sendBeacon(C.statsUrl, new Blob([JSON.stringify(obj)], { type: "text/plain" })); } catch (e) {} };
  send({ e: "view", p: "/call", s: q.get("utm_source") || "", c: q.get("utm_campaign") || "", r: document.referrer || "" });
  window.CFA_FB && window.CFA_FB("CallLinkClick", { content_name: "call" });

  document.querySelectorAll(".opts").forEach(function (box) {
    var k = box.getAttribute("data-q");
    box.innerHTML = OPTS[k].map(function (o) {
      return '<label class="opt"><input type="radio" name="' + k + '" value="' + o + '"><span>' + o + "</span></label>";
    }).join("");
  });
  ["name", "email", "phone"].forEach(function (k) { if (q.get(k)) $("#" + k).value = q.get(k); });

  var form = $("#apply"), msg = form.querySelector(".form-msg"), btn = form.querySelector("button");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var val = function (id) { return $("#" + id).value.trim(); };
    var pick = function (k) { var r = form.querySelector('input[name="' + k + '"]:checked'); return r ? r.value : ""; };
    var d = { name: val("name"), email: val("email"), phone: val("phone"),
      answers: { work: val("work"), goal: pick("goal"), hours: pick("hours"), truck: pick("truck"), experience: pick("experience"), invest: pick("invest"), notes: val("notes") } };
    if (!d.name) return (msg.textContent = "Please add your name.");
    if (!/^\S+@\S+\.\S+$/.test(d.email)) return (msg.textContent = "Please add a valid email.");
    if (d.phone.replace(/\D/g, "").length < 10) return (msg.textContent = "Please add your phone number.");
    if (!d.answers.work || !d.answers.goal || !d.answers.hours || !d.answers.truck || !d.answers.experience || !d.answers.invest)
      return (msg.textContent = "Please answer each question so I can prep for our call.");
    msg.textContent = ""; btn.disabled = true; btn.textContent = "One sec…";

    var parts = d.name.split(/\s+/);
    window.CFA_FB && window.CFA_FB("SubmitApplication", { content_name: "call", event_id: "apply-" + Date.now() },
      { em: d.email.toLowerCase(), fn: (parts[0] || "").toLowerCase(), ln: parts.slice(1).join(" ").toLowerCase() });
    var save = C.applyUrl && window.fetch
      ? fetch(C.applyUrl, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(d), keepalive: true }).catch(function () {})
      : Promise.resolve();
    var A = d.answers, summary = [
      "Work: " + A.work, "Goal: " + A.goal, "Hours/week: " + A.hours,
      "Willing to rent a U-Haul trailer if no truck: " + A.truck, "Flipped or resold before: " + A.experience,
      "Ready to invest in coaching if it's a fit: " + A.invest, "Notes: " + (A.notes || "—")].join("\n");
    var ghl = C.ghlCallWebhookUrl && window.fetch
      ? fetch(C.ghlCallWebhookUrl, { method: "POST", mode: "no-cors", keepalive: true, body: new URLSearchParams({
          full_name: d.name, first_name: parts[0] || "", last_name: parts.slice(1).join(" "), email: d.email, phone: d.phone,
          source: "book-a-call page", call_application: summary }) }).catch(function () {})
      : Promise.resolve();
    save = Promise.all([save, ghl]);
    var timeout = new Promise(function (r) { setTimeout(r, 3000); });
    Promise.race([save, timeout]).then(function () {
      var url = (C.links || {}).call;
      if (!url) { msg.textContent = "Booking isn't set up yet — I'll reach out to schedule."; btn.disabled = false; btn.textContent = "Next: Pick a Time"; return; }
      var u = new URL(url);
      u.searchParams.set("first_name", parts[0] || "");
      u.searchParams.set("last_name", parts.slice(1).join(" "));
      u.searchParams.set("email", d.email);
      u.searchParams.set("phone", d.phone);
      $("#cal iframe").src = u.toString();
      form.style.display = "none";
      $("#cal").style.display = "block";
      $("#s1").className = ""; $("#s2").className = "on";
      $(".lead").textContent = "Thanks, " + (parts[0] || "friend") + "! Pick a time below and you're all set.";
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
})();
