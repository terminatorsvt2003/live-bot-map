(function () {
  "use strict";
  var M = window.BotMap, root = document.getElementById("list"), q = document.getElementById("q"), last = null;
  function render(f) {
    root.textContent = "";
    if (!f) { root.appendChild(M.el("div", "empty", "Nothing to show until the live feed loads.")); return; }
    var v = (q.value || "").trim().toLowerCase(), shown = 0;
    f.clusters.forEach(function (c) {
      var bots = f.bots.filter(function (b) {
        return b.cluster === c.id && (!v || (b.name + " " + b.role + " " + c.label).toLowerCase().indexOf(v) >= 0);
      });
      if (!bots.length) return;
      var g = M.el("section", "group"), h = M.el("h2"), d = M.el("span", "dot");
      d.style.background = c.color; h.appendChild(d); h.appendChild(document.createTextNode(c.label + " · " + bots.length));
      g.appendChild(h);
      var cards = M.el("div", "cards");
      bots.forEach(function (b) {
        var k = M.el("article", "card"); k.style.setProperty("--c", c.color);
        var n = M.el("div", "n", b.name); n.appendChild(M.el("span", "badge " + b.status, b.status));
        k.appendChild(n); k.appendChild(M.el("div", "r", b.role));
        k.appendChild(M.el("div", "s", "Last active: " + M.fmt(b.last_active) + (b.last_active ? " (" + M.ago(b.last_active) + ")" : "")));
        k.appendChild(M.el("div", "s", "Messages: " + b.msgs_24h + " in 24h · " + b.msgs_7d + " in 7 days"));
        cards.appendChild(k); shown++;
      });
      g.appendChild(cards); root.appendChild(g);
    });
    if (!shown) root.appendChild(M.el("div", "empty", v ? "No bots match that search." : "No bots to show."));
  }
  q.addEventListener("input", function () { render(last); });
  M.boot(function (f) { last = f; render(f); });
})();
