export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const num = (v) =>
  Number.isFinite(v)
    ? v.toLocaleString("zh-CN", { maximumFractionDigits: 1 })
    : "—";
export const pct = (v) => (Number.isFinite(v) ? v.toFixed(1) + "%" : "—");
export const signed = (v) => (v == null ? "—" : (v > 0 ? "+" : "") + num(v));
export const icons = {
  trend: "M3 16l5-6 4 3 7-9 M15 4h4v4",
  trophy:
    "M7 3h10v5a5 5 0 0 1-10 0z M7 5H3v2c0 3 2 5 5 5m9-7h4v2c0 3-2 5-5 5m-4 1v5m-4 3h8m-7-3h6",
  settings:
    "M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  health: "M2 12h5l3-7 4 14 3-7h5",
  refresh: "M20 7v5h-5m4-1a7 7 0 1 0-1 6",
  calendar: "M4 5h16v15H4z M8 3v4m8-4v4M4 10h16",
  filter: "M3 6h18M6 12h12m-9 6h6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  ranked: "M4 5l8-2 8 2v7c0 4-4 7-8 9-4-2-8-5-8-9z M9 12l3-3 3 3",
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-9-5v6l4 2",
  book: "M4 4h14a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2z M7 4v16m3-11h7m-7 4h5",
  pool: "M3 8l9-5 9 5-9 5z M3 12l9 5 9-5M3 16l9 5 9-5",
};
export const icon = (k) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  icons[k] +
  '"/></svg>';
export function table(heads, rows, empty = "当前条件下暂无记录") {
  return rows.length
    ? '<div class="scroll"><table><thead><tr>' +
        heads.map((h) => "<th>" + h + "</th>").join("") +
        "</tr></thead><tbody>" +
        rows
          .map(
            (row) =>
              "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
          )
          .join("") +
        "</tbody></table></div>"
    : '<div class="blank">' + esc(empty) + "</div>";
}
export function chart(
  node,
  { points, kind, axis, formatDate, unit, empty, inspect, openPoint, explain },
) {
  const canvas = node.querySelector("canvas"),
    ctx = canvas.getContext("2d"),
    tip = node.querySelector(".tooltip");
  const rate = kind === "winrate";
  let active = -1,
    coords = [];
  function draw() {
    if (!canvas.isConnected) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      dpr = window.devicePixelRatio || 1;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);
    const css = getComputedStyle(node),
      color = (k) => css.getPropertyValue("--" + k).trim();
    const vs = points.map((p) => p.value),
      min = vs.length ? Math.min(...vs) : 0,
      max = vs.length ? Math.max(...vs) : 100;
    const lo = rate
        ? 0
        : Math.max(0, Math.floor(min - Math.max(1, (max - min) * 0.12))),
      hi = rate ? 100 : Math.ceil(max + Math.max(1, (max - min) * 0.12));
    const left = rate ? 43 : 58,
      right = w - 12,
      top = 12,
      bottom = h - 25;
    ctx.font = "11px system-ui";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      let y = bottom - ((bottom - top) * i) / 4;
      ctx.strokeStyle = color("grid");
      ctx.setLineDash(rate && i === 2 ? [4, 4] : []);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      ctx.fillStyle = color("muted");
      ctx.textAlign = "right";
      ctx.fillText(
        rate ? i * 25 + "%" : num(Math.round(lo + ((hi - lo) * i) / 4)),
        left - 7,
        y + 4,
      );
    }
    ctx.setLineDash([]);
    const xs = points.map((p) => (axis === "index" ? p.i : Date.parse(p.t)));
    coords = points.map((p, i) => [
      xs.at(-1) === xs[0]
        ? (left + right) / 2
        : left + ((right - left) * (xs[i] - xs[0])) / (xs.at(-1) - xs[0]),
      bottom - ((bottom - top) * (p.value - lo)) / (hi - lo),
    ]);
    ctx.strokeStyle = color(kind);
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    coords.forEach(([x, y], i) => {
      const gap =
        i &&
        (points[i].gap ||
          points[i].season !== points[i - 1].season ||
          (!rate && xs[i] - xs[i - 1] > 86400000 * 1.5));
      if (i === 0 || gap) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    const mark = (i, r) => {
      ctx.beginPath();
      ctx.arc(...coords[i], r, 0, 2 * Math.PI);
      ctx.fillStyle = color(kind);
      ctx.fill();
    };
    if (coords.length === 1) mark(0, 4);
    if (active >= 0 && coords[active]) mark(active, 5);
    const indexes =
      points.length === 1 ? [0] : points.length ? [0, points.length - 1] : [];
    for (const i of indexes) {
      ctx.textAlign = points.length === 1 ? "center" : i ? "right" : "left";
      ctx.fillStyle = color("muted");
      ctx.fillText(
        axis === "index"
          ? "第 " + points[i].i + " 局"
          : formatDate(points[i].t),
        coords[i][0],
        h - 4,
      );
    }
  }
  function select(i) {
    if (!points.length) return;
    active = Math.max(0, Math.min(points.length - 1, i));
    const p = points[active];
    draw();
    tip.hidden = false;
    tip.textContent = explain(p);
  }
  function pick(ev) {
    if (!coords.length) return;
    const x = ev.clientX - canvas.getBoundingClientRect().left;
    const nearest = coords.reduce(
      (b, p, i) => (Math.abs(p[0] - x) < Math.abs(coords[b][0] - x) ? i : b),
      0,
    );
    select(nearest);
  }
  canvas.onpointermove = pick;
  canvas.onpointerdown = pick;
  canvas.onclick = () => {
    if (active >= 0) openPoint(points[active]);
  };
  canvas.onpointerleave = () => {
    if (document.activeElement !== canvas) {
      active = -1;
      tip.hidden = true;
      draw();
    }
  };
  canvas.onfocus = () => {
    if (points.length) select(points.length - 1);
  };
  canvas.onblur = () => {
    tip.hidden = true;
    active = -1;
    draw();
  };
  canvas.onkeydown = (e) => {
    if (
      ["ArrowLeft", "ArrowRight", "Home", "End", "Enter"].includes(e.key) &&
      points.length
    ) {
      e.preventDefault();
      if (e.key === "Enter") openPoint(points[active]);
      else
        select(
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? points.length - 1
              : active + (e.key === "ArrowLeft" ? -1 : 1),
        );
    }
  };
  canvas.setAttribute(
    "aria-label",
    empty || unit + "，使用左右方向键查看观测值，回车打开详情",
  );
  node.querySelector(".chart-table").onclick = inspect;
  draw();
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  return () => observer.disconnect();
}
