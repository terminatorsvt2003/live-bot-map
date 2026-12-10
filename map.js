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
    var n = groups.length;
    var cx = W / 2, cy = H / 2;
    var hubR = Math.max(26, Math.min(44, Math.min(W, H) * 0.06));
    var Rx = Math.min(W / 2 - 110, Math.min(W, H) * 0.50), Ry = Math.min(H / 2 - 90, Math.min(W, H) * 0.40);
        var hubs = groups.map(function (c, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      return { c: c, a: a, x: n === 1 ? cx : cx + Rx * Math.cos(a), y: n === 1 ? cy : cy + Ry * Math.sin(a) };
    });
    var placed = [], botsAll = [];
    function halfW(t, size) { return t.length * size * 0.29; }
    function hit(A, B) { return A.x1 < B.x2 && A.x2 > B.x1 && A.y1 < B.y2 && A.y2 > B.y1; }
    hubs.forEach(function (h) {
      placed.push({ x1: h.x - hubR - 3, y1: h.y - hubR - 3, x2: h.x + hubR + 3, y2: h.y + hubR + 3 });
      var hw = Math.max(halfW(h.c.label, 15), halfW(h.c.count + " bots", 12));
      placed.push({ x1: h.x - hw - 2, y1: h.y - 12, x2: h.x + hw + 2, y2: h.y + 26 });
    });
    // 1) place bot dots on an outward-facing arc around each hub
    hubs.forEach(function (h) {
      var bots = f.bots.filter(function (b) { return b.cluster === h.c.id; });
      var oR = bots.length >= 5 ? hubR + 72 : hubR + 50;
      // angular gap to the nearest neighbouring hub decides how wide the fan may be
      var step = Math.PI, nearDist = 1e9;
      hubs.forEach(function (q) {
        if (q === h) return;
        var d = Math.abs(((q.a - h.a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
        step = Math.min(step, d);
        nearDist = Math.min(nearDist, Math.hypot(q.x - h.x, q.y - h.y));
      });
      var maxFan = n > 1 ? Math.max(Math.PI * 0.5, Math.min(Math.PI * 1.1, 2 * (step - 0.55))) : 2 * Math.PI;
      var fan = Math.min(maxFan, (bots.length - 1) * 0.62);
      if (bots.length >= 5) oR = hubR + 80;
      bots.forEach(function (b, j) {
        var ba = bots.length === 1 ? h.a : h.a - fan / 2 + j * fan / (bots.length - 1);
        if (n === 1 && bots.length > 1) ba = -Math.PI / 2 + j * 2 * Math.PI / bots.length;
        var bx = h.x + oR * Math.cos(ba), by = h.y + oR * Math.sin(ba);
        placed.push({ x1: bx - 11, y1: by - 11, x2: bx + 11, y2: by + 11 });
        botsAll.push({ b: b, h: h, x: bx, y: by, a: ba });
      });
    });
    // 2) place bot labels at a collision-free spot around each dot (prefer outward)
    botsAll.forEach(function (o) {
      var w = halfW(o.b.name, 12), best = null;
      var angs = [o.a, o.a + 0.45, o.a - 0.45, o.a + 0.9, o.a - 0.9, o.a + 1.35, o.a - 1.35,
                  o.a + Math.PI / 2, o.a - Math.PI / 2, o.a + 2.2, o.a - 2.2, o.a + Math.PI];
      [22, 34, 46, 58].some(function (r) {
        return angs.some(function (t) {
          var lx = o.x + r * Math.cos(t), ly = o.y + r * Math.sin(t) + 4;
          var box = { x1: lx - w - 2, y1: ly - 12, x2: lx + w + 2, y2: ly + 4 };
          if (box.x1 < 2 || box.x2 > W - 2 || box.y1 < 2 || box.y2 > H - 2) return false;
          if (placed.some(function (p) { return hit(box, p); })) return false;
          best = { x: lx, y: ly, box: box }; return true;
        });
      });
      if (!best) { best = { x: o.x, y: o.y + 26, box: { x1: o.x - w, y1: o.y + 14, x2: o.x + w, y2: o.y + 30 } }; o.fallback = true; }
      placed.push(best.box); o.l = best;
    });
    // 3) draw
    hubs.forEach(function (h) {
      svg.appendChild(s("line", { x1: cx, y1: cy, x2: h.x, y2: h.y, stroke: h.c.color, "stroke-opacity": .15, "stroke-width": 2 }));
    });
    hubs.forEach(function (h) {
      var li = M.el("span"); var d = M.el("span", "dot"); d.style.background = h.c.color;
      li.appendChild(d); li.appendChild(document.createTextNode(h.c.label + " (" + h.c.count + ")")); legend.appendChild(li);
      svg.appendChild(s("circle", { cx: h.x, cy: h.y, r: hubR, fill: h.c.color, "fill-opacity": .18, stroke: h.c.color, "stroke-width": 2 }));
      svg.appendChild(s("text", { class: "hub-label", x: h.x, y: h.y + 4 }, h.c.label));
      svg.appendChild(s("text", { class: "hub-count", x: h.x, y: h.y + 20 }, h.c.count + (h.c.count === 1 ? " bot" : " bots")));
    });
    botsAll.forEach(function (o) {
      var b = o.b, col = o.h.c.color;
      svg.appendChild(s("line", { x1: o.h.x, y1: o.h.y, x2: o.x, y2: o.y, stroke: col, "stroke-opacity": .3, "stroke-width": 1 }));
      var g = s("g", { class: "bot" });
      if (b.status === "active" || b.status === "recent")
        g.appendChild(s("circle", { class: "pulse", cx: o.x, cy: o.y, r: 9, fill: col }));
      g.appendChild(s("circle", { class: "core", cx: o.x, cy: o.y, r: 9, fill: col, stroke: "#0b1020", "stroke-width": 2 }));
      g.appendChild(s("text", { class: "bot-label", x: o.l.x, y: o.l.y }, b.name));
      g.appendChild(s("title", {}, b.name + " — " + b.role + "\nLast active: " + M.fmt(b.last_active)));
      svg.appendChild(g);
      nodes.push({ g: g, key: (b.name + " " + b.role + " " + o.h.c.label).toLowerCase() });
    });
    if (!f.bots.length) svg.appendChild(s("text", { x: cx, y: cy, class: "hub-label" }, "No bots to show"));
    filter();
  }
  var last = null;
  M.boot(function (f) { last = f; render(f); });
  var to; window.addEventListener("resize", function () { clearTimeout(to); to = setTimeout(function () { render(last); }, 200); });
})();
