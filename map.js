(function () {
  "use strict";
  var M = window.BotMap, svg = document.getElementById("map"), NS = "http://www.w3.org/2000/svg";
  var q = document.getElementById("q"), legend = document.getElementById("legend"), nodes = [];
  function s(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function filter() {
    var v = (q.value || "").trim().toLowerCase();
    nodes.forEach(function (n) {
      var hit = v && n.key.indexOf(v) >= 0;
      n.g.classList.toggle("dim", !!v && !hit);
      n.g.classList.toggle("hit", !!hit);
    });
  }
  q.addEventListener("input", filter);
  function render(f) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    legend.textContent = ""; nodes = [];
    if (!f) return;
    var W = svg.clientWidth || 1000, H = svg.clientHeight || 640;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var groups = f.clusters.filter(function (c) { return c.count > 0; });
    var cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.32;
    var hubR = Math.max(26, Math.min(44, Math.min(W, H) * 0.06));
    groups.forEach(function (c, i) {
      var li = M.el("span"); var d = M.el("span", "dot"); d.style.background = c.color;
      li.appendChild(d); li.appendChild(document.createTextNode(c.label + " (" + c.count + ")")); legend.appendChild(li);
      var a = -Math.PI / 2 + i * 2 * Math.PI / groups.length;
      var hx = groups.length === 1 ? cx : cx + R * Math.cos(a) * (W > H ? 1.25 : 1);
      var hy = groups.length === 1 ? cy : cy + R * Math.sin(a);
      svg.appendChild(s("line", { x1: cx, y1: cy, x2: hx, y2: hy, stroke: c.color, "stroke-opacity": .18, "stroke-width": 2 }));
      var hub = s("g", { transform: "translate(" + hx + "," + hy + ")" });
      hub.appendChild(s("circle", { r: hubR, fill: c.color, "fill-opacity": .18, stroke: c.color, "stroke-width": 2 }));
      hub.appendChild(s("text", { class: "hub-label", y: 4 }, c.label));
      hub.appendChild(s("text", { class: "hub-count", y: 20 }, c.count + (c.count === 1 ? " bot" : " bots")));
      var bots = f.bots.filter(function (b) { return b.cluster === c.id; });
      var orbit = s("g", { class: "orbit" });
      var oR = hubR + 58;
      orbit.appendChild(s("circle", { r: oR, fill: "none", stroke: c.color, "stroke-opacity": .25, "stroke-dasharray": "3 5" }));
      bots.forEach(function (b, j) {
        var ba = -Math.PI / 2 + j * 2 * Math.PI / bots.length;
        var bx = oR * Math.cos(ba), by = oR * Math.sin(ba);
        var g = s("g", { class: "bot", transform: "translate(" + bx + "," + by + ")" });
        var inner = s("g", { class: "counter" });
        if (b.status === "active" || b.status === "recent")
          inner.appendChild(s("circle", { class: "pulse", r: 9, fill: c.color }));
        inner.appendChild(s("circle", { class: "core", r: 9, fill: c.color, stroke: "#0b1020", "stroke-width": 2 }));
        inner.appendChild(s("text", { class: "bot-label", y: 24 }, b.name));
        var t = s("title", {}, b.name + " — " + b.role + "\nLast active: " + M.fmt(b.last_active));
        g.appendChild(t); g.appendChild(inner); orbit.appendChild(g);
        nodes.push({ g: g, key: (b.name + " " + b.role + " " + c.label).toLowerCase() });
      });
      hub.insertBefore(orbit, hub.firstChild);
      svg.appendChild(hub);
    });
    if (!f.bots.length) svg.appendChild(s("text", { x: cx, y: cy, class: "hub-label" }, "No bots to show"));
    filter();
  }
  var last = null;
  M.boot(function (f) { last = f; render(f); });
  var to; window.addEventListener("resize", function () { clearTimeout(to); to = setTimeout(function () { render(last); }, 200); });
})();
