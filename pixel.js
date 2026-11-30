// Meta (Facebook) Pixel. Off until config.js has metaPixelId.
// PageView on every page; Lead on sign-up (app.js); InitiateCheckout / CallLinkClick on /enroll and /call (go.js).
// Only name + email are passed for matching (hashed by Meta). Phone numbers are never sent (SMS consent terms).
(function () {
  var id = String((window.CFA_CONFIG || {}).metaPixelId || "").trim();
  window.CFA_FB = function () {};
  if (!/^\d{6,20}$/.test(id)) return;
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq("init", id);
  fbq("track", "PageView");
  // CFA_FB(event, params, match): match = {em, fn, ln} re-inits with matching data before the event.
  window.CFA_FB = function (event, params, match) {
    try {
      if (match) fbq("init", id, match);
      var std = /^(Lead|InitiateCheckout|Purchase|ViewContent|Schedule|CompleteRegistration|Contact|SubmitApplication)$/.test(event);
      fbq(std ? "track" : "trackCustom", event, params || {}, { eventID: (params && params.event_id) || undefined });
    } catch (e) {}
  };
})();
