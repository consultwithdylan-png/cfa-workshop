// Evergreen watch room (room.html?t=<token>). Plays the replay in sync like a live event:
// everyone in the same session sees the same moment, late joiners jump in at the live point, no skipping.
// Reports progress to learn.couchflippingacademy.com/api/eg/beat every 15 s (→ /admin → Evergreen).
(function () {
  var C = window.CFA_CONFIG || {}, E = C.evergreen || {}, API = E.api;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var token = new URLSearchParams(location.search).get("t") || "";
  var S = null, offset = 0, player = null, playing = false, joined = false, ended = false, shownChat = 0, offersShown = {};
  var LEN = E.videoSecs || 5052;
  var now = function () { return Date.now() + offset; };
  var livePos = function () { return (now() - S.sessionAt) / 1000; };
  var stageMsg = $("stageMsg");
  var setMsg = function (html) { stageMsg.hidden = false; stageMsg.innerHTML = html; };
  var post = function (path, body) {
    return fetch(API + path, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body), keepalive: true })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Something went wrong."); return j; }); });
  };
  var fmtTime = function (t) { return new Date(t).toLocaleString("en-US", { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }); };

  // Load YouTube's player script now so tapping "Join" can start the video right away.
  (function () { var s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s); })();
  var ytQ = [];
  window.onYouTubeIframeAPIReady = function () { ytQ.splice(0).forEach(function (f) { f(); }); };
  var ytReady = function (f) { if (window.YT && YT.Player) f(); else ytQ.push(f); };

  if (!token) { setMsg('<h2>Grab your seat first</h2><p>This room needs your personal link.</p><a class="btn inline" href="/training">Pick a time</a>'); return; }

  fetch(API + "session?t=" + encodeURIComponent(token)).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (res) {
    if (!res.ok) throw new Error(res.j.error || "We couldn’t find that seat.");
    S = res.j; offset = S.now - Date.now(); LEN = S.videoSecs || LEN;
    tick(); setInterval(tick, 1000); loadChat();
  }).catch(function (e) {
    setMsg('<h2>Hmm, that link didn’t work</h2><p>' + esc(e.message) + '</p><a class="btn inline" href="/training">Pick a new time</a>');
  });

  // ---- waiting room / gate / ended ----
  function calLinks() {
    var start = new Date(S.sessionAt), end = new Date(S.sessionAt + LEN * 1000), room = location.href.split("#")[0];
    var g = function (d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    var gcal = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("Free Couch Flipping Training") +
      "&dates=" + g(start) + "/" + g(end) + "&details=" + encodeURIComponent("Your watch link: " + room) + "&location=" + encodeURIComponent(room);
    var ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CFA//Training//EN\r\nBEGIN:VEVENT\r\nUID:" + token + "@couchflippingacademy.com\r\nDTSTAMP:" + g(new Date()) +
      "\r\nDTSTART:" + g(start) + "\r\nDTEND:" + g(end) + "\r\nSUMMARY:Free Couch Flipping Training\r\nDESCRIPTION:Your watch link: " + room + "\r\nURL:" + room +
      "\r\nBEGIN:VALARM\r\nTRIGGER:-PT10M\r\nACTION:DISPLAY\r\nDESCRIPTION:Training starts in 10 minutes\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR";
    return '<div class="cal-row"><a class="btn sm-btn ghost" target="_blank" rel="noopener" href="' + gcal + '">Google Calendar</a><a class="btn sm-btn ghost" download="couch-flipping-training.ics" href="data:text/calendar;charset=utf-8,' + encodeURIComponent(ics) + '">Apple / Outlook</a></div>';
  }
  var waitingPainted = false;
  function tick() {
    var pos = livePos();
    if (pos < 0) {
      var s = Math.ceil(-pos), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p2 = function (n) { return String(n).padStart(2, "0"); };
      if (!waitingPainted) {
        waitingPainted = true;
        stageMsg.hidden = true;
        var wi = $("waitInfo"); wi.hidden = false;
        wi.innerHTML = '<div class="kicker">★ You’re in' + (S.first ? ", " + esc(S.first) : "") + ' ★</div><h2>The training starts in</h2><p class="muted">You’re early. Watch my students’ stories above while you wait 👆</p>' +
          '<div class="countdown big4" id="wcd"></div><p class="muted">' + esc(fmtTime(S.sessionAt)) + '</p>' +
          '<p class="muted small-p">Keep this page open, or come back with this link. It’s yours alone.</p>' +
          '<p class="muted small-p">We also emailed you this link. Don’t see it? Check your spam folder and mark it “Not spam” so you get your reminders.</p>' + calLinks() +
          '<button type="button" class="linkbtn" id="copyLink">Copy my watch link</button>';
        var cb = $("copyLink"); if (cb) cb.onclick = function () { navigator.clipboard && navigator.clipboard.writeText(location.href).then(function () { cb.textContent = "Link copied ✓"; }); };
        startPromo();
      }
      var w = $("wcd"); if (w) w.innerHTML = (h ? "<div><b>" + p2(h) + "</b><small>Hrs</small></div>" : "") + "<div><b>" + p2(m) + "</b><small>Min</small></div><div><b>" + p2(x) + "</b><small>Sec</small></div>";
      paintCount(0);
      return;
    }
    if (promo || !$("waitInfo").hidden) stopPromo();
    if (pos >= LEN) { if (!ended) end(); return; }
    if (!joined && !document.getElementById("joinBtn")) {
      setMsg('<div class="kicker">★ We’re live ★</div><h2>The training is playing now</h2><p class="muted">' + (pos > 60 ? "You’ll join at the live point." : "Tap below to join with sound.") + '</p><button type="button" class="btn inline join-btn" id="joinBtn">▶ Join the training</button>');
      $("joinBtn").onclick = join;
    }
    // Chat and offers follow what the viewer actually sees and hears: the video's own clock while it plays
    // (it can sit a few seconds behind the live point after loading or buffering), the live point otherwise.
    var vpos = playing && player && player.getCurrentTime ? player.getCurrentTime() : pos;
    if (joined) { paintCount(pos); paintChat(vpos); paintOffers(vpos); if (playing) milestones(vpos); }
  }

  // ---- waiting room: student testimonials loop on the stage until the training starts ----
  var promo = null;
  function startPromo() {
    var ids = (E.waitVideos || []).filter(Boolean);
    if (!ids.length) { stageMsg.hidden = false; stageMsg.innerHTML = $("waitInfo").innerHTML; $("waitInfo").hidden = true; return; }
    $("promoWrap").hidden = false;
    ytReady(function () {
      if (promo === false) return;
      promo = new YT.Player("promoPlayer", {
        width: "100%", height: "100%",
        playerVars: { autoplay: 1, mute: 1, controls: 0, disablekb: 1, fs: 0, modestbranding: 1, rel: 0, playsinline: 1, iv_load_policy: 3, cc_load_policy: 0, loop: 1, playlist: ids.join(",") },
        events: {
          onReady: function (e) { e.target.mute(); e.target.loadPlaylist(ids, 0, 0); e.target.setLoop(true); },
          onStateChange: function (e) {
            if (e.data === 1) { try { e.target.unloadModule("captions"); e.target.unloadModule("cc"); } catch (x) {} }
            if (e.data === 0 && e.target.getPlaylistIndex() >= ids.length - 1) e.target.playVideoAt(0);
          },
          onError: function (e) { try { e.target.nextVideo(); } catch (x) {} }
        }
      });
    });
    $("promoSound").onclick = function () {
      if (!promo || !promo.isMuted) return;
      if (promo.isMuted()) { promo.unMute(); promo.setVolume(100); promo.playVideo(); this.textContent = "🔊 Sound on"; }
      else { promo.mute(); this.textContent = "🔇 Tap for sound"; }
    };
  }
  function stopPromo() {
    try { if (promo && promo.destroy) promo.destroy(); } catch (e) {}
    promo = false;
    $("promoWrap").hidden = true; $("waitInfo").hidden = true;
  }

  // ---- player (YouTube, locked: no controls, no skipping) ----
  function join() {
    joined = true;
    $("liveTag").hidden = false;
    setMsg('<div class="empty-spin"></div><p class="muted">Joining…</p>');
    var start = function () {
      player = new YT.Player("ytPlayer", {
        videoId: E.videoId, width: "100%", height: "100%",
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, modestbranding: 1, rel: 0, playsinline: 1, iv_load_policy: 3, cc_load_policy: 0, cc_lang_pref: "none", start: Math.max(0, Math.floor(livePos())) },
        events: {
          onReady: function (e) { noCaptions(); e.target.unMute(); e.target.setVolume(100); e.target.seekTo(Math.max(0, livePos()), true); e.target.playVideo(); },
          onStateChange: function (e) {
            if (e.data === 1) { playing = true; stageMsg.hidden = true; $("playerWrap").hidden = false; noCaptions(); sync(); }
            else if (e.data === 2 && !ended) { playing = false; setMsg('<button type="button" class="btn inline join-btn" id="resume">▶ Tap to keep watching</button>'); $("resume").onclick = function () { player.seekTo(livePos(), true); player.playVideo(); }; }
            else if (e.data === 0) { playing = false; end(); }
          }
        }
      });
      $("playerWrap").hidden = false;
    };
    ytReady(start);
    // Phones sometimes block playback with sound until a direct tap on the page. If it hasn't started, ask for one.
    setTimeout(function () {
      if (playing || ended) return;
      setMsg('<button type="button" class="btn inline join-btn" id="resume">▶ Tap to start the training</button>');
      $("resume").onclick = function () { if (player && player.playVideo) { player.seekTo(Math.max(0, livePos()), true); player.playVideo(); } };
    }, 4000);
    beat(); setInterval(beat, 15e3);
    setInterval(sync, 10e3);
    paintChat(livePos(), true);
  }
  // Captions cover the slides. YouTube turns them on for viewers who have them on elsewhere, so switch them off on every play.
  function noCaptions() {
    try { player.unloadModule("captions"); player.unloadModule("cc"); player.setOption("captions", "track", {}); } catch (e) {}
  }
  // Stay on the live point: if the viewer's video drifts more than 2 seconds (buffering, paused tab), jump back.
  function sync() {
    if (!player || !player.getCurrentTime || ended) return;
    var want = livePos();
    if (Math.abs(player.getCurrentTime() - want) > 2) player.seekTo(want, true);
  }
  function beat() {
    if (!joined || ended || document.hidden || !playing) return;
    post("beat", { t: token, pos: Math.floor(player && player.getCurrentTime ? player.getCurrentTime() : livePos()) }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) sync(); });
  $("muteBtn").onclick = function () {
    if (!player) return;
    if (player.isMuted()) { player.unMute(); this.textContent = "🔊"; } else { player.mute(); this.textContent = "🔇"; }
  };
  $("fsBtn").onclick = function () {
    var w = $("playerWrap");
    if (document.fullscreenElement) document.exitFullscreen();
    else if (w.requestFullscreen) w.requestFullscreen();
    else if (w.webkitRequestFullscreen) w.webkitRequestFullscreen();
    else { var f = w.querySelector("iframe"); if (f && f.webkitEnterFullscreen) f.webkitEnterFullscreen(); }
  };

  function end() {
    ended = true; playing = false;
    post("beat", { t: token, pos: LEN }).catch(function () {});
    $("playerWrap").hidden = true; $("liveTag").hidden = true;
    if (player && player.stopVideo) try { player.stopVideo(); } catch (e) {}
    setMsg('<div class="kicker">★ Thanks for watching ★</div><h2>This session has ended</h2><p class="muted">Ready to start? Enroll below, or book a quick call if you have questions.</p>');
    (E.offers || []).forEach(function (o) { showOffer(o); });
    paintChat(LEN);
  }

  // ---- offers ----
  function showOffer(o) {
    if (offersShown[o.kind]) return; offersShown[o.kind] = true;
    var el = document.createElement("div");
    el.className = "offer panel " + (o.kind === "enroll" ? "lit" : "");
    el.innerHTML = '<div class="offer-txt"><h3>' + esc(o.title) + '</h3><p>' + esc(o.text) + '</p>' + (o.price ? '<div class="offer-price">' + esc(o.price) + '</div>' : "") + '</div>' +
      '<a class="btn" target="_blank" rel="noopener" href="' + esc(o.url) + '">' + esc(o.button) + '</a>';
    el.querySelector("a").addEventListener("click", function () { post("beat", { t: token, e: o.kind, pos: Math.floor(livePos()) }).catch(function () {}); });
    var box = $("offers");
    if (o.kind === "enroll") box.insertBefore(el, box.firstChild); else box.appendChild(el);
  }
  function paintOffers(pos) { (E.offers || []).forEach(function (o) { if (pos >= o.at) showOffer(o); }); }

  // ---- chat ----
  var CHAT = (window.CFA_ROOM_CHAT || []).slice().sort(function (a, b) { return a.at - b.at; });
  var list = $("chat");
  function addMsg(m, mine) {
    var d = document.createElement("div");
    d.className = "msg" + (m.r === "h" ? " host" : "") + (mine ? " mine" : "");
    d.innerHTML = '<b>' + esc(m.n) + (m.r === "h" ? ' <span class="tag">Team</span>' : "") + (mine === "chat" ? ' <span class="tag">You</span>' : mine ? ' <span class="tag">Private to Dylan</span>' : "") + '</b><span>' + esc(m.t) + "</span>";
    var stick = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    list.appendChild(d);
    while (list.children.length > 200) list.removeChild(list.firstChild);
    if (stick || mine) list.scrollTop = list.scrollHeight;
    return d;
  }
  function paintChat(pos, catchUp) {
    var start = shownChat;
    while (shownChat < CHAT.length && CHAT[shownChat].at <= pos) shownChat++;
    // Joining late? Show only the last few earlier messages, not the whole backlog.
    var from = catchUp ? Math.max(start, shownChat - 12) : start;
    for (var i = from; i < shownChat; i++) addMsg(CHAT[i]);
  }
  // Real attendee chat: my own comments show instantly; others in my session arrive every 5 s;
  // comments from earlier sessions replay at the moment they were written (merged into CHAT by video position).
  var mode = "chat", lastLive = 0, seenLive = {}, pastLoaded = false;
  document.querySelectorAll(".chat-mode button").forEach(function (b) {
    b.onclick = function () {
      mode = b.getAttribute("data-mode");
      document.querySelectorAll(".chat-mode button").forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
      $("askInput").placeholder = mode === "chat" ? "Say something to the room…" : "Ask Dylan a question (only he sees it)…";
      $("askInput").maxLength = mode === "chat" ? 280 : 800;
      $("askInput").focus();
    };
  });
  function loadChat() {
    if (!S || !API) return;
    fetch(API + "chat?t=" + encodeURIComponent(token) + "&after=" + lastLive).then(function (r) { return r.json(); }).then(function (j) {
      if (!pastLoaded && j.past) {
        pastLoaded = true;
        var have = {}; CHAT.forEach(function (m) { have[m.n + "|" + m.t] = 1; });
        j.past.forEach(function (m) { if (!have[m.n + "|" + m.t]) CHAT.push({ at: m.at, n: m.n, t: m.t }); });
        CHAT.sort(function (a, b) { return a.at - b.at; });
        // Anything that would already have shown before now counts as shown (no burst of old messages).
        if (joined) { var p = livePos(); while (shownChat < CHAT.length && CHAT[shownChat].at <= p - 60) shownChat++; }
      }
      (j.live || []).forEach(function (m) {
        lastLive = Math.max(lastLive, m.id);
        if (seenLive[m.id] || m.mine) return;
        seenLive[m.id] = 1;
        if (joined || ended) addMsg({ n: m.n, t: m.t });
      });
    }).catch(function () {});
  }
  var chatTimer = setInterval(function () { if (S) loadChat(); }, 5000);
  $("askForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var inp = $("askInput"), q = inp.value.trim();
    if (!q || !S) return;
    inp.value = "";
    var pos = Math.floor(Math.max(0, livePos()));
    if (mode === "ask") {
      addMsg({ n: "You", t: q }, true);
      post("ask", { t: token, q: q, pos: pos }).then(function () {
        addMsg({ n: "Dylan's Team", t: "Got it! Dylan will reply to your email.", r: "h" });
      }).catch(function (err) { addMsg({ n: "Dylan's Team", t: err.message || "That didn’t send. Try again.", r: "h" }); });
      return;
    }
    var mine = addMsg({ n: (S.display || S.first || "You"), t: q }, "chat");
    post("chat", { t: token, body: q, pos: pos }).then(function (j) { if (j.id) seenLive[j.id] = 1; }).catch(function (err) {
      if (mine) mine.classList.add("failed");
      addMsg({ n: "Dylan's Team", t: err.message || "That didn’t send. Try again.", r: "h" });
    });
  });

  // ---- Facebook pixel: watch milestones (same names + ids as the server's Conversions API copy, so Meta counts once).
  // Names match EG_MILESTONES in cfa-academy functions/_eg.js. Lead is fired on the sign-up page.
  var MS = [["join", "TrainingJoined", 0], ["p25", "TrainingWatched25", Math.round(LEN * 0.25)], ["p50", "TrainingWatched50", Math.round(LEN * 0.5)],
    ["p75", "TrainingWatched75", Math.round(LEN * 0.75)], ["offer", "TrainingSawOffer", ((E.offers || [])[0] || {}).at || 4365], ["done", "TrainingCompleted", LEN - 60]];
  var fired = {}; try { fired = JSON.parse(localStorage.getItem("cfa_eg_ms_" + token) || "{}"); } catch (e) {}
  function milestones(pos) {
    MS.forEach(function (m) {
      if (fired[m[0]] || pos < m[2]) return;
      fired[m[0]] = 1;
      try { localStorage.setItem("cfa_eg_ms_" + token, JSON.stringify(fired)); } catch (e) {}
      window.CFA_FB && window.CFA_FB(m[1], { content_name: "Evergreen training", event_id: "eg-" + token + "-" + m[0] });
    });
  }

  // ---- "watching" count (simulated; see config.js evergreen.viewers) ----
  var seed = 0;
  function paintCount(pos) {
    if (!S) return;
    if (!seed) seed = (S.sessionAt / 60000) % 97;
    var V = E.viewers || { start: 38, peak: 120 };
    var peak = V.peak * (0.8 + (seed % 20) / 50);
    var ramp = pos <= 0 ? 0 : Math.min(1, pos / 420);
    var fade = pos > 600 ? 1 - Math.min(0.32, (pos - 600) / LEN * 0.4) : 1;
    var n = Math.round((V.start + (peak - V.start) * ramp) * fade + Math.sin(pos / 37 + seed) * 3);
    $("viewers").textContent = "· " + Math.max(V.start, n) + " watching";
  }
})();
