// Evergreen training sign-up (training.html). Offers the next few start times in the visitor's own time zone,
// saves the seat at learn.couchflippingacademy.com/api/eg/register, fires the pixel Lead, sends GHL a copy
// (only if config.js evergreen.ghlWebhookUrl is set), then opens their personal watch room (/room?t=…).
(function () {
  var C = window.CFA_CONFIG || {}, E = C.evergreen || {};
  var form = document.getElementById("egRegister");
  if (!form || !E.api) return;
  var box = document.getElementById("egSlots"), msg = form.querySelector(".form-msg"), btn = form.querySelector("button[type=submit]");
  var every = (E.everyMinutes || 15) * 60e3, chosen = null;
  var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  var tzEl = document.getElementById("egTz");
  if (tzEl) { try { tzEl.textContent = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(new Date()).filter(function (p) { return p.type === "timeZoneName"; })[0].value; } catch (e) {} }

  // Start times offered: the next session (one starts every N minutes, around the clock, so there's always one
  // within 15 minutes, even late at night), plus the next "prime" times (config primeTimes, e.g. noon and 7 PM)
  // at least an hour later, for people who'd rather watch at a better time.
  function slots() {
    var first = Math.ceil((Date.now() + 2 * 60e3) / every) * every, out = [first];
    var primes = (E.primeTimes || ["12:00", "19:00"]).map(function (x) { var p = x.split(":"); return [+p[0], +(p[1] || 0)]; });
    var cand = [];
    for (var dd = 0; dd < 3; dd++) primes.forEach(function (p) {
      var d = new Date(first); d.setDate(d.getDate() + dd); d.setHours(p[0], p[1], 0, 0);
      if (d.getTime() >= first + 60 * 60e3) cand.push(d.getTime());
    });
    cand.sort(function (a, b) { return a - b; });
    for (var i = 0; i < cand.length && out.length < (E.slotsShown || 3); i++) if (out.indexOf(cand[i]) < 0) out.push(cand[i]);
    return out;
  }
  function label(t) {
    var d = new Date(t), now = new Date();
    var time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    var mins = Math.round((t - Date.now()) / 60e3);
    var day = d.toDateString() === now.toDateString() ? "Today" : d.toDateString() === new Date(now.getTime() + 864e5).toDateString() ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    var soon = mins < 60 ? "starts in " + Math.max(1, mins) + " min" : "";
    return { time: day === "Today" ? time : day + " " + time, soon: soon };
  }
  function paint() {
    var list = slots();
    if (chosen && list.indexOf(chosen) < 0) chosen = null;
    if (!chosen) chosen = list[0];
    box.innerHTML = list.map(function (t) {
      var l = label(t);
      return '<button type="button" role="radio" class="eg-slot' + (t === chosen ? " on" : "") + '" aria-checked="' + (t === chosen) + '" data-t="' + t + '"><b>' + l.time + "</b>" + (l.soon ? "<small>" + l.soon + "</small>" : "") + "</button>";
    }).join("");
    var bar = document.getElementById("egNextBar");
    if (bar && list[0]) { bar.hidden = false; bar.querySelector(".cdt").textContent = label(list[0]).soon || label(list[0]).time; }
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest(".eg-slot"); if (!b) return;
    chosen = +b.getAttribute("data-t"); paint();
  });
  paint(); setInterval(paint, 20e3);

  var cookie = function (k) { var m = document.cookie.match(new RegExp("(?:^|;\\s*)" + k + "=([^;]+)")); return m ? m[1] : ""; };
  var src = {}; try { src = JSON.parse(sessionStorage.getItem("cfa_src") || "{}") || {}; } catch (e) {}
  if (form.sms_consent) form.sms_consent.addEventListener("change", function () { var l = form.querySelector(".sms-ok"); if (l) l.classList.remove("nudge"); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var full = form.full_name.value.trim().replace(/\s+/g, " "), email = form.email.value.trim();
    var sp = full.indexOf(" ");
    if (!full || !/^\S+@\S+\.\S+$/.test(email)) { msg.textContent = "Please add your name and a valid email."; return; }
    if (!chosen) { msg.textContent = "Please pick a time."; return; }
    // Typed a phone but left the text box unchecked? Ask once, then let them through (box stays optional, A2P).
    var smsBox = form.sms_consent, smsLabel = form.querySelector(".sms-ok");
    if (smsBox && !smsBox.checked && form.phone.value.replace(/\D/g, "").length >= 10 && !form._smsAsked) {
      form._smsAsked = true;
      if (smsLabel) { smsLabel.classList.add("nudge"); smsLabel.scrollIntoView({ block: "center", behavior: "smooth" }); }
      msg.textContent = "Want a text reminder? Check the box above. Or tap the button again to continue without texts.";
      return;
    }
    var consent = smsBox && smsBox.checked;
    msg.textContent = ""; btn.disabled = true; btn.textContent = "Saving your seat…";
    var eventId = "eglead-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    var first = sp > 0 ? full.slice(0, sp) : full, last = sp > 0 ? full.slice(sp + 1) : "";
    fetch(E.api + "register", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({
      name: full, email: email, phone: consent ? form.phone.value.trim() : "", sms_consent: consent ? "yes" : "no", session_at: chosen, tz: tz,
      s: src.s || "", c: src.c || "", r: src.r || "", event_id: eventId, fbp: cookie("_fbp"), fbc: cookie("_fbc")
    }) }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (res) {
      if (!res.ok || !res.j.token) throw new Error((res.j && res.j.error) || "Something went wrong. Please try again.");
      var room = location.origin + "/room?t=" + res.j.token;
      if (!res.j.dup) window.CFA_FB && window.CFA_FB("Lead", { content_name: "Evergreen training", event_id: eventId }, { em: email.toLowerCase(), fn: first.toLowerCase(), ln: last.toLowerCase() });
      try { localStorage.setItem("cfa_eg_room", room); } catch (err) {}
      var go = function () { location.href = room; };
      if (res.j.dup || !E.ghlWebhookUrl) return go();
      var d = new Date(chosen);
      fetch(E.ghlWebhookUrl, { method: "POST", mode: "no-cors", body: new URLSearchParams({
        full_name: full, first_name: first, last_name: last, email: email, phone: consent ? form.phone.value.trim() : "", sms_consent: consent ? "yes" : "no",
        source: "cfa-evergreen-training", page: location.href, webinar_iso: d.toISOString(),
        webinar_label: d.toLocaleString("en-US", { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }),
        webinar_link: room
      }) }).then(go, go);
      setTimeout(go, 2500);
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = "Save My Seat!";
      msg.textContent = err.message || "Something went wrong. Please try again.";
    });
  });
})();
