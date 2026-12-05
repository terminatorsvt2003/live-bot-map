(function () {
  "use strict";
  var M = window.BotMap, t = document.getElementById("ticker");
  M.boot(function (f) {
    t.textContent = "";
    if (!f) { t.appendChild(M.el("span", "item", "Feed unavailable")); return; }
    var names = {}; f.bots.forEach(function (b) { names[b.id] = b.name; });
    var cm = M.clusterMap(f);
    var ev = f.events.slice(0, 30);
    if (!ev.length) {
      t.appendChild(M.el("span", "item", "No bot activity in the last 7 days · " + f.bots.length + " bots across " +
        f.clusters.filter(function (c) { return c.count; }).length + " groups · updated " + M.fmt(f.generated_at)));
      return;
    }
    ev.forEach(function (e) {
      var s = M.el("span", "item");
      var d = M.el("span", "dot"); var c = cm[e.cluster]; if (c) d.style.background = c.color;
      s.appendChild(d);
      s.appendChild(M.el("b", null, M.fmt(e.at) + " "));
      s.appendChild(document.createTextNode(e.text));
      t.appendChild(s);
    });
  });
})();
