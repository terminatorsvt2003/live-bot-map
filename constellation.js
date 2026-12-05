(function () {
  "use strict";
  var M = window.BotMap, cv = document.getElementById("sky"), ctx = cv.getContext("2d");
  var tip = document.getElementById("tip"), q = document.getElementById("q"), legend = document.getElementById("legend");
  var stars = [], dust = [], W = 0, H = 0, DPR = window.devicePixelRatio || 1, feed = null;
  function size() {
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    dust = []; for (var i = 0; i < 140; i++) dust.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.2, p: Math.random() * 6 });
  }
  function build(f) {
    stars = []; legend.textContent = "";
    if (!f) return;
    var groups = f.clusters.filter(function (c) { return c.count > 0; });
    groups.forEach(function (c, i) {
      var li = M.el("span"); var d = M.el("span", "dot"); d.style.background = c.color;
      li.appendChild(d); li.appendChild(document.createTextNode(c.label)); legend.appendChild(li);
      var a = i * 2 * Math.PI / groups.length - Math.PI / 2;
      var gx = 0.5 + 0.32 * Math.cos(a), gy = 0.55 + 0.3 * Math.sin(a);
      f.bots.filter(function (b) { return b.cluster === c.id; }).forEach(function (b, j, arr) {
        var ba = j * 2 * Math.PI / Math.max(arr.length, 1);
        var rr = arr.length > 1 ? 0.07 : 0;
        stars.push({ b: b, c: c, bx: gx + rr * Math.cos(ba), by: gy + rr * Math.sin(ba), ph: Math.random() * 6, x: 0, y: 0 });
      });
    });
  }
  function frame(t) {
    t /= 1000; ctx.clearRect(0, 0, W, H);
    dust.forEach(function (d) { ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t + d.p); ctx.fillStyle = "#cbd5ff"; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    var v = (q.value || "").trim().toLowerCase();
    stars.forEach(function (s) { s.x = (s.bx + 0.01 * Math.sin(t * 0.4 + s.ph)) * W; s.y = (s.by + 0.012 * Math.cos(t * 0.3 + s.ph)) * H; });
    for (var i = 0; i < stars.length; i++) for (var j = i + 1; j < stars.length; j++) {
      if (stars[i].c !== stars[j].c) continue;
      ctx.strokeStyle = stars[i].c.color; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(stars[i].x, stars[i].y); ctx.lineTo(stars[j].x, stars[j].y); ctx.stroke();
    }
    stars.forEach(function (s) {
      var hit = !v || (s.b.name + " " + s.b.role + " " + s.c.label).toLowerCase().indexOf(v) >= 0;
      var live = s.b.status === "active" || s.b.status === "recent";
      var r = 5 + (live ? 2 * Math.sin(t * 3 + s.ph) + 2 : 0);
      ctx.globalAlpha = hit ? 1 : 0.15;
      var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 4);
      g.addColorStop(0, s.c.color); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, r * 4, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.6, 0, 7); ctx.fill();
      ctx.fillStyle = "#e6eaf5"; ctx.font = "12px system-ui,sans-serif"; ctx.textAlign = "center";
      ctx.fillText(s.b.name, s.x, s.y + 22);
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  cv.addEventListener("mousemove", function (e) {
    var best = null, bd = 400;
    stars.forEach(function (s) { var d = (s.x - e.clientX) * (s.x - e.clientX) + (s.y - e.clientY) * (s.y - e.clientY); if (d < bd) { bd = d; best = s; } });
    if (!best) { tip.style.display = "none"; return; }
    tip.textContent = best.b.name + " — " + best.b.role + " · last active " + M.fmt(best.b.last_active);
    tip.style.left = (e.clientX + 14) + "px"; tip.style.top = (e.clientY + 10) + "px"; tip.style.display = "block";
  });
  window.addEventListener("resize", size);
  size(); requestAnimationFrame(frame);
  M.boot(function (f) { feed = f; build(f); });
})();
