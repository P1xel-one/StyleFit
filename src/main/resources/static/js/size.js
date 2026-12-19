const BODY_LIMITS = {
  height: { min: 130, max: 220, label: "рост" },
  chest:  { min: 60,  max: 160, label: "обхват груди" },
  waist:  { min: 45,  max: 150, label: "обхват талии" },
  hips:   { min: 60,  max: 170, label: "обхват бёдер" }
};

function validateBodyParams(p) {
  const errors = [];
  if (p.height == null || isNaN(p.height)) errors.push("Укажите рост");
  else if (p.height < BODY_LIMITS.height.min || p.height > BODY_LIMITS.height.max)
    errors.push(`Рост должен быть от ${BODY_LIMITS.height.min} до ${BODY_LIMITS.height.max} см`);

  for (const key of ["chest", "waist", "hips"]) {
    const v = p[key];
    const lim = BODY_LIMITS[key];
    if (v == null || isNaN(v)) errors.push(`Укажите ${lim.label}`);
    else if (v < lim.min || v > lim.max)
      errors.push(`${lim.label} должен быть от ${lim.min} до ${lim.max} см`);
  }
  return { ok: errors.length === 0, errors };
}

function inRange(value, min, max) { return value >= min && value <= max; }
function distToRange(value, min, max) {
  if (value < min) return min - value;
  if (value > max) return value - max;
  return 0;
}

function analyzeSize(product, p) {
  const v = validateBodyParams(p);
  if (!v.ok) return { error: v.errors.join("; ") };
  if (!product || !product.sizeChart) return { error: "У этого товара нет размерной сетки" };

  const charts = product.sizeChart;
  const candidates = [];

  for (const [sizeName, chart] of Object.entries(charts)) {
    const universal = chart.height[0] === 0 && chart.height[1] === 999;

    const exact =
      universal ||
      (inRange(p.height, chart.height[0], chart.height[1]) &&
       inRange(p.chest,  chart.chest[0],  chart.chest[1]) &&
       inRange(p.waist,  chart.waist[0],  chart.waist[1]) &&
       inRange(p.hips,   chart.hips[0],   chart.hips[1]));

    const devH  = distToRange(p.height, chart.height[0], chart.height[1]);
    const devC  = distToRange(p.chest,  chart.chest[0],  chart.chest[1]);
    const devW  = distToRange(p.waist,  chart.waist[0],  chart.waist[1]);
    const devHp = distToRange(p.hips,   chart.hips[0],   chart.hips[1]);

    const score = devC * 1.0 + devW * 0.7 + devHp * 0.9 + devH * 0.3;

    const cMid = (chart.chest[0] + chart.chest[1]) / 2;
    const wMid = (chart.waist[0] + chart.waist[1]) / 2;
    const hMid = (chart.hips[0]  + chart.hips[1])  / 2;
    const centerDist = Math.abs(p.chest - cMid) + Math.abs(p.waist - wMid) + Math.abs(p.hips - hMid);

    candidates.push({ size: sizeName, exact, universal, score, centerDist });
  }

  if (candidates.length === 0) return { error: "Нет размеров для этого товара" };

  const exacts = candidates.filter(c => c.exact);
  if (exacts.length > 0) {
    exacts.sort((a, b) => a.centerDist - b.centerDist);
    const best = exacts[0];
    return {
      size: best.size,
      accuracy: 100,
      inside: true,
      exact: true,
      top: exacts.slice(0, 3)
    };
  }

  candidates.sort((a, b) => a.score - b.score);
  const best = candidates[0];

  if (best.score > 25) {
    return {
      error: `Ни один размер не подходит близко. Ваши параметры ` +
             `(${p.height} см, грудь ${p.chest}, талия ${p.waist}, бёдра ${p.hips}) ` +
             `сильно отличаются от размерной сетки этого товара.`
    };
  }

  let accuracy;
  if (best.score <= 2)       accuracy = 95;
  else if (best.score <= 5)  accuracy = 88;
  else if (best.score <= 10) accuracy = 78;
  else if (best.score <= 18) accuracy = 65;
  else                       accuracy = 55;

  return {
    size: best.size,
    accuracy,
    inside: false,
    exact: false,
    top: candidates.slice(0, 3)
  };
}