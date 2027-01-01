// What this browser bought, so the pages after checkout know what to show. Kept on this device only (localStorage), nothing is sent.
// owned() is what keeps the Masterclass from being offered again to someone who already has it.
(function () {
  var K = "cfa_order", read = function () { try { return JSON.parse(localStorage.getItem(K) || "{}") || {}; } catch (e) { return {}; } };
  var write = function (o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} };
  window.CFA_ORDER = {
    get: function () { var o = read(); return o.at > Date.now() - 1728e5 ? o : { owned: o.owned }; }, // the order itself is forgotten after 2 days
    save: function (o) { write({ ref: o.ref, email: o.email || "", guide: !!o.guide, masterclass: !!o.masterclass, at: Date.now(), owned: !!o.masterclass || !!read().owned }); },
    // Went to COPE's own page. We only know it was paid once the course app says so.
    start: function (ref, key, email) { var o = read(); write({ ref: ref, email: email || "", guide: key === "guide", masterclass: false, started: key, at: Date.now(), owned: !!o.owned }); },
    owned: function (set) { if (set === undefined) return !!read().owned; var o = read(); o.owned = !!set; write(o); },
    newRef: function () { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (x) { return (x + 256).toString(16).slice(1); }).join(""); },
    // Asks the course app if the order is through. Resolves with {ready, guide, masterclass}, or null after about 40 seconds.
    wait: function (url, ref) {
      var gaps = [0, 1500, 2500, 4000, 6000, 10000, 15000];
      return new Promise(function (done) {
        (function next(i) {
          if (!url || !ref || i >= gaps.length) return done(null);
          setTimeout(function () {
            fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ ref: ref }) }).then(function (r) { return r.json(); })
              .then(function (j) { j && j.ready ? done(j) : next(i + 1); }).catch(function () { next(i + 1); });
          }, gaps[i]);
        })(0);
      });
    }
  };
})();
