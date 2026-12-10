/* Live Bot Map shared helpers. Fail closed: any feed problem shows an error
   and renders no bot data. All feed text goes through textContent only. */
(function () {
  "use strict";
  var TZ = window.DISPLAY_TZ || "America/Phoenix";
  var ABBR = window.DISPLAY_TZ_ABBR || "MST";
  var STALE_MIN = 26 * 60; // feed refreshes once a day
  var RE_ID = /^[a-z0-9-]{1,40}$/, RE_COLOR = /^#[0-9a-fA-F]{6}$/,
      RE_TS = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/,
      RE_TEXT = /^[^<>@\\]{0,80}$/, STATUSES = ["active", "recent", "idle", "quiet"];

  function txt(v) { return typeof v === "string" && RE_TEXT.test(v) && !/:\/\/|www\./i.test(v); }
  function validate(f) {
    if (!f || f.schema !== 1 || !RE_TS.test(f.generated_at)) return "bad header";
    if (!Array.isArray(f.clusters) || !Array.isArray(f.bots) || !Array.isArray(f.events)) return "bad lists";
    var ids = {};
    for (var i = 0; i < f.clusters.length; i++) {
      var c = f.clusters[i];
      if (!RE_ID.test(c.id) || !txt(c.label) || !RE_COLOR.test(c.color)) return "bad cluster";
      ids[c.id] = c;
    }
    for (i = 0; i < f.bots.length; i++) {
      var b = f.bots[i];
      if (!RE_ID.test(b.id) || !txt(b.name) || !txt(b.role) || !ids[b.cluster] ||
          STATUSES.indexOf(b.status) < 0 || (b.last_active !== null && !RE_TS.test(b.last_active)))
        return "bad bot";
    }
    for (i = 0; i < f.events.length; i++) {
      var e = f.events[i];
      if (!RE_ID.test(e.bot) || !RE_TS.test(e.at) || !txt(e.text)) return "bad event";
    }
    return null;
  }
  function fmt(iso) {
    if (!iso) return "No recent activity";
    var d = new Date(iso);
    return d.toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric",
      hour: "numeric", minute: "2-digit" }) + " " + ABBR;
  }
  function ago(iso) {
    if (!iso) return "";
    var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + "m ago";
    var h = Math.round(m / 60); if (h < 48) return h + "h ago";
    return Math.round(h / 24) + "d ago";
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function banner(msg, kind) {
    var b = document.getElementById("banner");
    if (!b) return;
    b.textContent = msg || "";
    b.className = "banner" + (msg ? " show " + (kind || "") : "");
  }
  function load(render) {
    var url = (window.FEED_URL || "status.json") + "?t=" + Date.now();
    fetch(url, { cache: "no-store", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (f) {
        var err = validate(f);
        if (err) throw new Error(err);
        var age = (Date.now() - new Date(f.generated_at).getTime()) / 60000;
        banner(age > STALE_MIN ? "Feed is stale: last updated " + fmt(f.generated_at) + " (" + ago(f.generated_at) + ")" : "", "warn");
        var u = document.getElementById("updated");
        if (u) u.textContent = "Updated " + fmt(f.generated_at);
        render(f);
      })
      .catch(function () {
        banner("Live feed unavailable. Nothing is shown until it loads cleanly.", "err");
        render(null);
      });
  }
  function boot(render) {
    load(render);
    setInterval(function () { load(render); }, 5 * 60 * 1000);
  }
  function clusterMap(f) { var m = {}; f.clusters.forEach(function (c) { m[c.id] = c; }); return m; }
  window.BotMap = { boot: boot, fmt: fmt, ago: ago, el: el, clusterMap: clusterMap };
})();
