if (window.renderMathInElement) {
  renderMathInElement(document.body, {
    delimiters: [
      { left: "\\[", right: "\\]", display: true },
      { left: "\\(", right: "\\)", display: false },
    ],
    throwOnError: false,
  });
}

const WORLD = { xmin: -6, xmax: 10, ymin: -6, ymax: 10 };
const CELL = 8;
const COLOR = { g1: "#2563eb", g2: "#dc2626", hyper: "#111827", margin: "#9ca3af", slack: "#f59e0b" };

const canvas = document.getElementById("plot");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;
const wrap = document.getElementById("plotWrap");
const tooltip = document.getElementById("tooltip");

const state = {
  points: [],
  version: 0,
  mode: "hard",
  C: 1,
  result: null,
  hover: -1,
};

let solveTimer = null;
let requestId = 0;

const $ = (id) => document.getElementById(id);

const toPx = (x) => ((x - WORLD.xmin) / (WORLD.xmax - WORLD.xmin)) * W;
const toPy = (y) => H - ((y - WORLD.ymin) / (WORLD.ymax - WORLD.ymin)) * H;
const toWx = (px) => WORLD.xmin + (px / W) * (WORLD.xmax - WORLD.xmin);
const toWy = (py) => WORLD.ymin + ((H - py) / H) * (WORLD.ymax - WORLD.ymin);

const freshResult = () => {
  const r = state.result;
  return r && r.status === "optimal" && r.version === state.version ? r : null;
};

function drawGrid() {
  ctx.lineWidth = 1;
  for (let v = WORLD.xmin; v <= WORLD.xmax; v += 2) {
    ctx.strokeStyle = v === 0 ? "#94a3b8" : "#eef2f7";
    ctx.beginPath();
    ctx.moveTo(toPx(v), 0);
    ctx.lineTo(toPx(v), H);
    ctx.stroke();
  }
  for (let v = WORLD.ymin; v <= WORLD.ymax; v += 2) {
    ctx.strokeStyle = v === 0 ? "#94a3b8" : "#eef2f7";
    ctx.beginPath();
    ctx.moveTo(0, toPy(v));
    ctx.lineTo(W, toPy(v));
    ctx.stroke();
  }
}

function drawRegions(r) {
  const [w1, w2] = r.w;
  for (let px = 0; px < W; px += CELL) {
    for (let py = 0; py < H; py += CELL) {
      const x = toWx(px + CELL / 2);
      const y = toWy(py + CELL / 2);
      const f = w1 * x + w2 * y + r.b;
      ctx.fillStyle = f < 0 ? "rgba(37, 99, 235, 0.08)" : "rgba(220, 38, 38, 0.08)";
      ctx.fillRect(px, py, CELL, CELL);
    }
  }
}

// Dibuja la recta w1*x + w2*y = rhs recortada al recuadro del mundo.
function drawLine(a, c, rhs, color, width, dash) {
  const { xmin, xmax, ymin, ymax } = WORLD;
  const pts = [];
  if (Math.abs(c) > 1e-12) {
    for (const x of [xmin, xmax]) {
      const y = (rhs - a * x) / c;
      if (y >= ymin - 1e-9 && y <= ymax + 1e-9) pts.push([x, y]);
    }
  }
  if (Math.abs(a) > 1e-12) {
    for (const y of [ymin, ymax]) {
      const x = (rhs - c * y) / a;
      if (x >= xmin - 1e-9 && x <= xmax + 1e-9) pts.push([x, y]);
    }
  }
  if (pts.length < 2) return;

  let best = [pts[0], pts[1]];
  let bestD = -1;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      if (d > bestD) {
        bestD = d;
        best = [pts[i], pts[j]];
      }
    }
  }

  ctx.beginPath();
  ctx.moveTo(toPx(best[0][0]), toPy(best[0][1]));
  ctx.lineTo(toPx(best[1][0]), toPy(best[1][1]));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHyperplanes(r) {
  const [a, c] = r.w;
  if ($("showMargins").checked) {
    drawLine(a, c, 1 - r.b, COLOR.margin, 1.5, [6, 5]);
    drawLine(a, c, -1 - r.b, COLOR.margin, 1.5, [6, 5]);
  }
  drawLine(a, c, -r.b, COLOR.hyper, 2.5, []);
}

function drawPoints(r) {
  const support = new Set(r ? r.support : []);
  const showSV = $("showSV").checked;
  const showSlack = $("showSlack").checked;

  state.points.forEach((p, i) => {
    const px = toPx(p.x);
    const py = toPy(p.y);

    if (r && showSlack && r.xi[i] > 1e-6) {
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.strokeStyle = COLOR.slack;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (r && showSV && support.has(i)) {
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.strokeStyle = COLOR.hyper;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = p.label === 1 ? COLOR.g2 : COLOR.g1;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#fff";
    ctx.stroke();

    if (r && r.f[i] < 0) {
      ctx.strokeStyle = COLOR.g2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 16, py - 16);
      ctx.lineTo(px + 16, py + 16);
      ctx.moveTo(px + 16, py - 16);
      ctx.lineTo(px - 16, py + 16);
      ctx.stroke();
    }

    if (state.hover === i) {
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  const r = state.result && state.result.status === "optimal" ? state.result : null;

  if (r && $("showRegions").checked) drawRegions(r);
  drawGrid();
  if (r) drawHyperplanes(r);
  drawPoints(freshResult());
}

function fmt(v, d = 3) {
  return Number.isFinite(v) ? v.toFixed(d) : "–";
}

function fmtTerm(c, name) {
  return `${c >= 0 ? "+ " : "− "}${Math.abs(c).toFixed(3)}${name}`;
}

function setValues(values) {
  for (const [id, v] of Object.entries(values)) $(id).textContent = v;
}

function renderResults() {
  const r = state.result;
  const pill = $("statusPill");
  const msg = $("statusMsg");
  const empty = {
    eq: "–", wVal: "–", bVal: "–", marginVal: "–",
    objVal: "–", svVal: "–", errVal: "–", xiVal: "–",
  };

  if (!r || r.status === "need") {
    pill.textContent = "Esperando datos";
    pill.className = "pill";
    msg.textContent = "Agrega puntos de ambos grupos o genera un dataset.";
    setValues(empty);
    return;
  }

  if (r.status === "error") {
    pill.textContent = "Error";
    pill.className = "pill bad";
    msg.textContent = r.message;
    setValues(empty);
    return;
  }

  if (r.status === "infeasible") {
    pill.textContent = "Infactible";
    pill.className = "pill bad";
    msg.textContent = r.message;
    setValues(empty);
    return;
  }

  pill.textContent = "Óptimo";
  pill.className = "pill ok";
  msg.textContent = r.mode === "hard"
    ? "Hard margin: ningún punto cae dentro de la franja del margen."
    : `Soft margin con C = ${fmt(r.C, 2)}. Los puntos con ξ > 0 están dentro de la franja o mal clasificados.`;

  const [w1, w2] = r.w;
  setValues({
    eq: `${fmtTerm(w1, "·x")} ${fmtTerm(w2, "·y")} ${r.b >= 0 ? "+ " : "− "}${Math.abs(r.b).toFixed(3)} = 0`.replace(/^\+ /, ""),
    wVal: `(${fmt(w1)}, ${fmt(w2)})`,
    bVal: fmt(r.b),
    marginVal: r.margin == null ? "∞" : fmt(r.margin),
    objVal: fmt(r.objective),
    svVal: String(r.support.length),
    errVal: String(r.misclassified),
    xiVal: fmt(r.sumXi),
  });
}

function updateCounts() {
  const g1 = state.points.filter((p) => p.label === -1).length;
  const g2 = state.points.filter((p) => p.label === 1).length;
  $("counts").textContent = `Grupo 1: ${g1} · Grupo 2: ${g2}`;
}

function changed() {
  state.version++;
  state.hover = -1;
  updateCounts();
  draw();
  scheduleSolve();
}

function scheduleSolve() {
  clearTimeout(solveTimer);
  solveTimer = setTimeout(solveNow, 250);
}

async function solveNow() {
  const id = ++requestId;
  const version = state.version;
  const pts = state.points;
  const hasBoth = pts.some((p) => p.label === -1) && pts.some((p) => p.label === 1);

  if (pts.length < 2 || !hasBoth) {
    state.result = { status: "need" };
    renderResults();
    draw();
    return;
  }

  try {
    const res = await fetch("/api/solve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: pts, mode: state.mode, C: state.C }),
    });
    const data = await res.json();
    if (id !== requestId) return;
    if (!res.ok) throw new Error(data.error || "Error desconocido");
    state.result = { ...data, version };
  } catch (err) {
    if (id !== requestId) return;
    state.result = { status: "error", message: err.message };
  }
  renderResults();
  draw();
}

async function generateDataset(kind) {
  const body = {
    kind,
    n: parseInt($("n").value, 10),
    seed: parseInt($("seed").value, 10) || 0,
  };
  const res = await fetch("/api/dataset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  state.points = data.points;
  changed();
}

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    px: ((e.clientX - rect.left) * W) / rect.width,
    py: ((e.clientY - rect.top) * H) / rect.height,
  };
}

function nearestPoint(px, py, maxDist = 12) {
  let best = -1;
  let bestD = maxDist;
  state.points.forEach((p, i) => {
    const d = Math.hypot(toPx(p.x) - px, toPy(p.y) - py);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

function currentAddLabel() {
  return parseInt(document.querySelector('input[name="addLabel"]:checked').value, 10);
}

canvas.addEventListener("click", (e) => {
  const { px, py } = canvasPos(e);
  state.points.push({
    x: Math.round(toWx(px) * 100) / 100,
    y: Math.round(toWy(py) * 100) / 100,
    label: currentAddLabel(),
  });
  changed();
});

canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  const { px, py } = canvasPos(e);
  const i = nearestPoint(px, py);
  if (i >= 0) {
    state.points.splice(i, 1);
    changed();
  }
});

canvas.addEventListener("mousemove", (e) => {
  const { px, py } = canvasPos(e);
  const i = nearestPoint(px, py);
  if (i !== state.hover) {
    state.hover = i;
    draw();
  }
  if (i < 0) {
    tooltip.classList.add("hidden");
    return;
  }

  const p = state.points[i];
  const r = freshResult();
  let html = `<b>${p.label === 1 ? "Grupo 2 (y = +1)" : "Grupo 1 (y = −1)"}</b><br>x = (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`;
  if (r) {
    html += `<br>y·(wᵀx + b) = ${r.f[i].toFixed(3)}<br>ξ = ${r.xi[i].toFixed(3)}`;
  }
  tooltip.innerHTML = html;
  tooltip.classList.remove("hidden");

  const wrapRect = wrap.getBoundingClientRect();
  tooltip.style.left = `${e.clientX - wrapRect.left + 14}px`;
  tooltip.style.top = `${e.clientY - wrapRect.top + 14}px`;
});

canvas.addEventListener("mouseleave", () => {
  state.hover = -1;
  tooltip.classList.add("hidden");
  draw();
});

document.querySelectorAll('input[name="mode"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    state.mode = radio.value;
    $("cField").classList.toggle("disabled", state.mode === "hard");
    changed();
  });
});

$("C").addEventListener("input", (e) => {
  state.C = parseFloat(e.target.value);
  $("cVal").textContent = state.C.toFixed(2);
  scheduleSolve();
});

$("n").addEventListener("input", (e) => {
  $("nVal").textContent = e.target.value;
});

["showRegions", "showMargins", "showSV", "showSlack"].forEach((id) => {
  $(id).addEventListener("change", draw);
});

document.querySelectorAll("button.gen").forEach((btn) => {
  btn.addEventListener("click", () => generateDataset(btn.dataset.kind));
});

$("clear").addEventListener("click", () => {
  state.points = [];
  state.result = null;
  changed();
  renderResults();
});

$("solve").addEventListener("click", solveNow);

$("cField").classList.toggle("disabled", state.mode === "hard");
updateCounts();
generateDataset("separated");
renderResults();
