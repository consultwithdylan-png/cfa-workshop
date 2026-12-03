// Visit stats → learn.couchflippingacademy.com/admin → Landing page, and a copy of each sign-up → Leads. No cookies.
// Remembers where the visitor came from (utm tags or referring site) for this tab only,
// so an opt-in is credited to the same source as the visit.
window.CFA_TRACK = (function () {
  var C = window.CFA_CONFIG || {};
  var src = {};
  try {
    var q = new URLSearchParams(location.search);
    var saved = JSON.parse(sessionStorage.getItem("cfa_src") || "null");
    if (q.get("utm_source") || !saved) {
      src = { s: q.get("utm_source") || "", c: q.get("utm_campaign") || "", r: document.referrer || "" };
      sessionStorage.setItem("cfa_src", JSON.stringify(src));
    } else src = saved;
  } catch (e) {}
  var send = function (url, obj) {
    if (!url || !navigator.sendBeacon) return;
    try { navigator.sendBeacon(url, new Blob([JSON.stringify(obj)], { type: "text/plain" })); } catch (e) {}
  };
  var cookie = function (k) { var m = document.cookie.match(new RegExp("(?:^|;\\s*)" + k + "=([^;]+)")); return m ? m[1] : ""; };
  // Facebook click id from an ad click (?fbclid=) if the pixel hasn't stored it yet.
  var fbcFromUrl = function () { try { var id = new URLSearchParams(location.search).get("fbclid"); return id ? "fb.1." + Date.now() + "." + id : ""; } catch (e) { return ""; } };
  var track = function (event) { send(C.statsUrl, { e: event, p: location.pathname, s: src.s, c: src.c, r: src.r }); };
  // Copy of a sign-up for the Leads pipeline (GHL still gets the lead from the form).
  // Resolves with the person's own join link (or "" if anything goes wrong, so the plain Zoom link is used).
  // Never waits more than 3 seconds, so the form can't get stuck.
  track.lead = function (d) {
    if (!C.leadsUrl || !window.fetch) return Promise.resolve("");
    var body = JSON.stringify({ name: d.full_name, email: d.email, phone: d.phone, sms_consent: d.sms_consent,
      workshop_label: d.webinar_label, workshop_iso: d.webinar_iso, zoom: d.webinar_link, s: src.s, c: src.c, r: src.r,
      event_id: d._event_id || "", fbp: cookie("_fbp"), fbc: cookie("_fbc") || fbcFromUrl() });
    var timeout = new Promise(function (res) { setTimeout(function () { res(""); }, 3000); });
    var call = fetch(C.leadsUrl, { method: "POST", headers: { "Content-Type": "text/plain" }, body: body, keepalive: true })
      .then(function (r) { return r.json(); })
      .then(function (j) { track.dup = !!(j && j.dup); return (j && /^https:\/\/learn\.couchflippingacademy\.com\/join\//.test(j.join)) ? j.join : ""; })
      .catch(function () { return ""; });
    return Promise.race([call, timeout]);
  };
  return track;
})();
window.CFA_TRACK("view");

(function () {
  var C = window.CFA_CONFIG || {};

  var TZ = "America/New_York";
  var parts = function (d, opts) {
    var p = {};
    new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: TZ }, opts))
      .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return p;
  };
  var NUM = { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" };

  // Eastern wall-clock time -> real Date (handles EST/EDT)
  var eastern = function (y, m, d, hh, mm) {
    for (var off = 4; off <= 5; off++) {
      var t = new Date(Date.UTC(y, m - 1, d, hh + off, mm));
      var p = parts(t, NUM);
      if (+p.day === d && +p.hour === hh && +p.minute === mm) return t;
    }
    return new Date(Date.UTC(y, m - 1, d, hh + 5, mm));
  };

  // Build the list of sessions: the weekly schedule plus any one-offs
  var lenMs = (C.workshopLengthHours || 2) * 3600000;
  var sessions = [];
  var S = C.schedule;
  if (S && S.weekday && S.time) {
    var days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    var wd = days.indexOf(String(S.weekday).toLowerCase());
    var hm = S.time.split(":");
    var today = parts(new Date(), NUM);
    for (var i = 0; i < 70; i++) {
      var day = new Date(Date.UTC(+today.year, +today.month - 1, +today.day + i));
      if (day.getUTCDay() !== wd) continue;
      var ymd = day.toISOString().slice(0, 10);
      if ((S.skip || []).indexOf(ymd) > -1) continue;
      sessions.push({ date: eastern(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), +hm[0], +hm[1] || 0), zoom: S.zoom });
    }
  }
  (C.workshops || []).forEach(function (w) {
    sessions.push({ date: new Date(w.start), zoom: w.zoom || (S && S.zoom), label: w.label });
  });
  sessions.sort(function (a, b) { return a.date - b.date; });

  // Next session that hasn't ended yet
  var W = null;
  sessions.forEach(function (s) { if (!W && s.date.getTime() + lenMs > Date.now()) W = s; });

  // "Saturday, Nov 7 @ 8:00 PM EST"
  var label = function (d) {
    var p = parts(d, { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
    return p.weekday + ", " + p.month + " " + p.day + " @ " + p.hour + ":" + p.minute + " " + p.dayPeriod + " " + p.timeZoneName;
  };
  // "MM-DD-YYYY HH:MM" in the GHL account's time zone (what its Event Start Date reads)
  var ghlDate = function (d) {
    var p = {};
    new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: C.ghlTimeZone || TZ }, NUM))
      .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return p.month + "-" + p.day + "-" + p.year + " " + p.hour + ":" + p.minute;
  };
  if (W) { W.label = W.label || label(W.date); C.workshopStart = W.date.toISOString(); C.workshopLabel = W.label; }

  document.querySelectorAll("[data-when]").forEach(function (el) {
    el.textContent = C.workshopLabel || "Date & time announced soon";
  });

  // Countdowns: every [data-cd] element (top bar, under video, form)
  var start = C.workshopStart ? new Date(C.workshopStart) : null;
  var cds = document.querySelectorAll("[data-cd]");
  if (cds.length && start && !isNaN(start)) {
    var pad = function (n) { return String(n).padStart(2, "0"); };
    var tick = function () {
      var s = Math.max(0, Math.floor((start - new Date()) / 1000));
      var p = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
      cds.forEach(function (el) {
        var box = el.classList.contains("countdown") ? el : el.querySelector(".countdown");
        if (box) box.querySelectorAll("b").forEach(function (b, i) { b.textContent = pad(p[i]); });
        var t = el.querySelector(".cdt");
        if (t) t.textContent = s > 0 ? pad(p[0]) + "d : " + pad(p[1]) + "h : " + pad(p[2]) + "m : " + pad(p[3]) + "s" : "LIVE NOW";
      });
    };
    cds.forEach(function (el) { el.hidden = false; });
    tick(); setInterval(tick, 1000);
  }

  // Registration form -> GoHighLevel inbound webhook
  var form = document.getElementById("register");
  if (!form) return;
  if (form.sms_consent) form.sms_consent.addEventListener("change", function () {
    var l = form.querySelector(".sms-ok"); if (l) l.classList.remove("nudge");
    if (form.sms_consent.checked) { var m = form.querySelector(".form-msg"); if (m) m.textContent = ""; }
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = form.querySelector(".form-msg");
    var btn = form.querySelector("button");
    var full = form.full_name.value.trim().replace(/\s+/g, " ");
    var sp = full.indexOf(" ");
    var data = {
      full_name: full,
      first_name: sp > 0 ? full.slice(0, sp) : full,
      last_name: sp > 0 ? full.slice(sp + 1) : "",
      email: form.email.value.trim(),
      phone: form.sms_consent && form.sms_consent.checked ? form.phone.value.trim() : "",
      sms_consent: form.sms_consent && form.sms_consent.checked ? "yes" : "no",
      source: "cfa-workshop-landing",
      page: location.href,
      webinar_datetime: W ? ghlDate(W.date) : "",
      webinar_iso: W ? W.date.toISOString() : "",
      webinar_label: W ? W.label : "",
      webinar_link: W ? W.zoom : ""
    };
    if (!data.first_name || !/^\S+@\S+\.\S+$/.test(data.email)) {
      msg.textContent = "Please add your name and a valid email.";
      return;
    }
    // Typed a phone but left the text box unchecked? Ask once, then let them through.
    // The box stays optional and unchecked (A2P): a second tap on the button registers without it.
    var smsBox = form.sms_consent, smsLabel = form.querySelector(".sms-ok");
    if (smsBox && !smsBox.checked && form.phone.value.replace(/\D/g, "").length >= 10 && !form._smsAsked) {
      form._smsAsked = true;
      if (smsLabel) { smsLabel.classList.add("nudge"); smsLabel.scrollIntoView({ block: "center", behavior: "smooth" }); }
      msg.textContent = "Want a text with your link? Check the box above. Or tap the button again to register without texts.";
      return;
    }
    // Already registered for this same workshop from this browser? Skip re-sending (it re-fires
    // the confirmation email/text and Dylan's alert) and go straight to the thank-you page.
    var regKey = "cfa_reg", prev = null, emailKey = data.email.toLowerCase();
    try { prev = JSON.parse(localStorage.getItem(regKey) || "null"); } catch (err) {}
    if (prev && prev.email === emailKey && prev.iso === data.webinar_iso && data.webinar_iso) {
      location.href = (C.thankYouPage || "thank-you.html") + "?name=" + encodeURIComponent(data.first_name);
      return;
    }
    msg.textContent = "";
    btn.disabled = true; btn.textContent = "Saving your seat…";
    try { localStorage.setItem(regKey, JSON.stringify({ email: emailKey, iso: data.webinar_iso })); } catch (err) {}
    window.CFA_TRACK("optin");
    var leadEventId = "lead-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    window.CFA_FB && window.CFA_FB("Lead", { content_name: "Free workshop", event_id: leadEventId },
      { em: data.email.trim().toLowerCase(), fn: (data.first_name || "").toLowerCase(), ln: (data.last_name || "").toLowerCase() });

    var go = function () {
      location.href = (C.thankYouPage || "thank-you.html") + "?name=" + encodeURIComponent(data.first_name);
    };
    // Save the sign-up for the Leads pipeline first; it returns their personal join link, which goes to
    // GHL as webinar_link so the reminders carry it. A tap on it marks them Attended in /admin → Leads.
    window.CFA_TRACK.lead(Object.assign({ _event_id: leadEventId }, data)).then(function (join) {
      if (join) data.webinar_link = join;
      // Already registered for this workshop (any device)? Don't send GHL a second webhook:
      // that would start a second reminder sequence and a second alert.
      if (window.CFA_TRACK.dup) return go();
      if (!C.ghlWebhookUrl) { console.warn("CFA: ghlWebhookUrl not set in config.js — lead not sent."); return go(); }
      fetch(C.ghlWebhookUrl, {
        method: "POST", mode: "no-cors",
        body: new URLSearchParams(data) // form-encoded: works cross-origin without CORS preflight
      }).then(go, go);
    });
  });
})();

// YouTube click-to-play (loads the player only when tapped)
document.querySelectorAll(".yt[data-id]").forEach(function (b) {
  var id = b.getAttribute("data-id");
  b.style.backgroundImage = "url(https://i.ytimg.com/vi/" + id + "/hqdefault.jpg)";
  b.addEventListener("click", function () {
    if (b.querySelector("iframe")) return;
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.title = b.getAttribute("aria-label") || "Video";
    // swap the button for a plain box so taps reach YouTube's own controls
    var box = document.createElement("div");
    box.className = b.className + " on";
    box.appendChild(f);
    b.replaceWith(box);
  });
});
