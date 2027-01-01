// ===== Edit these and redeploy =====
window.CFA_CONFIG = {
  // Weekly workshop that repeats on its own. The page always shows the next
  // upcoming session (a session counts as over 2 hours after it starts).
  schedule: {
    weekday: "Saturday",   // Sunday ... Saturday
    time: "18:00",         // 24-hour clock, Eastern time
    zoom: "https://us06web.zoom.us/j/89514257607?pwd=wRS4Er2rbsJDrdFR6qlPgX6HvL8UIj.1",
    skip: []               // weeks you're off, e.g. ["2026-11-28"]
  },

  // Optional one-off sessions on a different day/time. They're mixed in with
  // the weekly ones; leave empty if you don't need any.
  // { start: "2026-12-03T19:00:00-05:00", zoom: "https://..." }
  // (Eastern offset: -05:00 Nov–Mar, -04:00 Mar–Nov)
  workshops: [],

  workshopLengthHours: 2,

  // Must match GHL Settings > Business Profile > Time Zone. GHL reads the
  // reminder time in that zone. (Account is on Pacific right now; if you switch
  // it to Eastern, change this to "America/New_York".)
  ghlTimeZone: "America/Los_Angeles",

  // GoHighLevel inbound webhook URL (Automation > Workflow > Inbound Webhook trigger).
  ghlWebhookUrl: "https://services.leadconnectorhq.com/hooks/1BTr0PfdShOJjKXWB7Ab/webhook-trigger/4488126d-6ea2-4080-b360-fb0549a64e36",

  // Short links Dylan drops in the Zoom chat during the workshop. Each click is counted
  // (admin → Landing page → Pages shows /enroll and /call), then forwards here.
  //   couchflippingacademy.com/enroll -> checkout ($799)
  //   couchflippingacademy.com/foundingmember -> $497 Founding Member checkout (evergreen room)
  //   couchflippingacademy.com/call   -> book a call (leave "" until it's ready; the link then goes to the home page)
  links: {
    enroll: "https://app.cope.com/products/prod_kEBGRSl8",
    foundingmember: "https://app.cope.com/products/prod_fal1HLuO", // $497 Founding Member rate (the evergreen training's offer)
    call: "https://api.leadconnectorhq.com/widget/bookings/bookwithcfa",
    // $27 Couch Flipping Masterclass seat (masterclass.html buttons → /getticket → here). "" until the COPE product exists;
    // until then the buttons just bring people back to /masterclass.
    masterclass: "https://app.cope.com/products/prod_xKXpmLLo"
  },

  // Meta (Facebook) Pixel ID from Events Manager (a number, not secret). "" = off.
  metaPixelId: "1820728155877075",

  // Book-a-call answers (couchflippingacademy.com/call) are saved here and emailed to Dylan.
  applyUrl: "https://learn.couchflippingacademy.com/api/apply",
  // ...and also sent to GHL (workflow "CFA Book-a-Call Answers") → contact field Call Application + tag call-application + a note.
  ghlCallWebhookUrl: "https://services.leadconnectorhq.com/hooks/1BTr0PfdShOJjKXWB7Ab/webhook-trigger/2929074d-6102-4e30-8386-10c7b0f23824",

  // Where people land after registering
  thankYouPage: "thank-you.html",

  // Page views and opt-ins are counted here (no cookies, nothing personal).
  // View the numbers at learn.couchflippingacademy.com/admin → Landing page.
  // Set to "" to turn counting off.
  statsUrl: "https://learn.couchflippingacademy.com/api/track",

  // A copy of each sign-up (name, email, phone if they agreed to texts, workshop date) goes here
  // for the pipeline at learn.couchflippingacademy.com/admin → Leads. GHL still gets every lead.
  // Set to "" to turn it off.
  leadsUrl: "https://learn.couchflippingacademy.com/api/lead",

  // ===== Evergreen (automated) training =====
  // Sign-up page: couchflippingacademy.com/training → watch room: couchflippingacademy.com/room?t=<personal token>.
  // Stats, who watched and how far: learn.couchflippingacademy.com/admin → Evergreen.
  evergreen: {
    videoId: "juYLPwlV348",      // YouTube (unlisted) "V2 Couch Flipping Academy Recording", 1:07:25 (was keQQlF2gw3I until 2026-12-07)
    videoSecs: 4045,              // keep in sync with EG_VIDEO_SECS in cfa-academy functions/_eg.js
    everyMinutes: 15,             // a session starts every 15 minutes, around the clock
    primeTimes: ["12:00", "19:00"], // besides the next session, the form offers the next noon / 7 PM (visitor's time zone)
    slotsShown: 3,                // how many start times the form offers
    api: "https://learn.couchflippingacademy.com/api/eg/",
    // Pop-up offers in the room (seconds into the video). Both show together right after Dylan says
    // "you will get all of this for $497 at our founding member rate" (1:00:43); he says "two buttons should have just opened up below" at 1:00:55.
    offers: [
      { at: 3643, kind: "enroll", title: "Join Couch Flipping Academy", text: "Founding member rate: the full program, 1 year of community + 24 coaching calls, and all 3 bonuses. Klarna or Afterpay at checkout.", price: "$497", button: "Enroll Now", url: "https://www.couchflippingacademy.com/foundingmember" },
      { at: 3643, kind: "call", title: "Questions first? Book a call with Dylan", text: "Talk it through with Dylan before you sign up. Grab a quick call and see if it's a fit for you.", button: "Book a Call", url: "https://www.couchflippingacademy.com/call" }
    ],
    // Testimonial videos that loop on the stage before the training starts (YouTube ids, played in this order).
    // Jared, Keon, Brian, Cody, Jacob, Korben, Luke, Nick, Charles.
    waitVideos: ["tI9C-mhf1P4", "08neLxi2O70", "AursKf5fDu4", "aJC1ueLAHWI", "J_PNlIKEieg", "WuWjqxkriXI", "1AD1dkhRoA0", "1Z6J4BZFjaQ", "2va_p0bHc2c"],
    // Simulated "watching" count shown in the room (Dylan's call, 2026-12-06).
    viewers: { start: 38, peak: 120 },
    // Leave empty: evergreen sign-ups are sent to GoHighLevel by the server (cfa-academy register.js, EG_GHL_WEBHOOK in wrangler.toml).
    // "" = not connected yet; sign-ups are still saved in /admin → Evergreen.
    ghlWebhookUrl: ""
  }
};

// ===== Paid funnels (built 2027-01-01, not live yet) =====
// Funnel 1: /first-flip ($7 guide, Masterclass as the order bump) → /guide-thanks (Masterclass offer if they skipped it)
//           → /masterclass-training → /academy-offer ($49/month) → /get-the-app
// Funnel 2: /masterclass-training ($27 recorded Masterclass) → /academy-offer ($49/month) → /get-the-app
// The live $27 Saturday seat page (/masterclass) is separate and unchanged.
// Buttons stay on "Opening soon" until an offer has live: true, a price, a COPE checkout link and (Masterclass) recordingReady: true.
// Funnel pages load funnel.js (sales pages) or after.js (after checkout). funnel.js reads <html data-offer="...">.
window.CFA_CONFIG.funnel = {
  guide: { name: "Your First Couch Flip", content: "first-flip-guide", price: 7, checkout: null,
    success: "https://www.couchflippingacademy.com/guide-thanks", cancel: "https://www.couchflippingacademy.com/first-flip",
    refund: null, live: false, waitingOn: ["COPE product", "guide PDF delivery"] },
  // $7 vs $1 guide price test. OFF. Needs the cfa-academy side (GUIDE_TEST_ID, /api/guide-visit) before it can run.
  guideTest: { on: false, id: "guide-price-1", half: { price: 1, checkout: null }, visitUrl: "https://learn.couchflippingacademy.com/api/guide-visit" },
  masterclass: { name: "Couch Flipping Masterclass", content: "masterclass-training", price: 27, checkout: null,
    success: "https://www.couchflippingacademy.com/academy-offer", cancel: "https://www.couchflippingacademy.com/masterclass-training",
    refund: null, recordingReady: false, live: false, waitingOn: ["COPE product", "recording", "app access"] },
  academy: { name: "Couch Flipping Academy founding membership", content: "academy-monthly", price: 49, per: "/month", checkout: null,
    success: "https://www.couchflippingacademy.com/get-the-app", cancel: "https://www.couchflippingacademy.com/get-the-app",
    refund: null, live: false, waitingOn: ["COPE monthly plan"] },
  statusUrl: "", // cfa-academy order check for /guide-thanks and /get-the-app. "" = not built on this branch
  embed: { on: false, mode: "page", key: "", sdk: "https://unpkg.com/cope-sdk@0.1.10/dist/index.global.js", integrity: "" }
};

// Preview copies (*.pages.dev): no Meta pixel or visit stats, buttons look the way buyers will see them, and no checkout opens.
(function () {
  if (!/\.pages\.dev$/.test(location.hostname)) return;
  var C = window.CFA_CONFIG, F = C.funnel;
  C.metaPixelId = ""; C.statsUrl = "";
  ["guide", "masterclass", "academy"].forEach(function (k) { F[k].live = true; F[k].recordingReady = true; F[k].refund = F[k].refund || "Refund terms are pending."; F[k].checkout = "https://app.cope.com/products/preview-only"; });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-buy]"); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var t = document.getElementById("cfa-pv") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "cfa-pv" }));
    t.textContent = "Preview only. Checkout is off."; t.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#ffd34d;color:#1a1400;font:600 15px Inter,sans-serif;padding:12px 18px;border-radius:10px;z-index:99";
    clearTimeout(t.h); t.h = setTimeout(function () { t.style.display = "none"; }, 2500);
  }, true);
})();
