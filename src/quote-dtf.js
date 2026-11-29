// Each group places a grid of identical prints in a free rectangle. Keeping
// grids as groups lets a large order reuse a sheet pattern without expanding copies.
const tolerance = 1e-8;
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0;
const count = (length, step) => Math.floor((length + tolerance) / step);

function fillSheet(width, height, gap, designs, remaining, transposed, prioritizeCount) {
  const free = [{x: 0, y: 0, w: width + gap, h: height + gap}];
  const grids = [];
  const used = designs.map(() => 0);
  while (free.length) {
    const rect = free.shift();
    let best;
    designs.forEach((design, index) => {
      const available = remaining[index] - used[index];
      if (available <= 0) return;
      for (const [w, h] of [[design.width, design.height], [design.height, design.width]]) {
        const columns = Math.min(available, count(rect.w, w + gap));
        const rows = Math.min(Math.ceil(available / columns), count(rect.h, h + gap));
        const copies = Math.min(available, columns * rows);
        if (!copies) continue;
        const score = prioritizeCount ? copies : copies * w * h;
        if (!best || score > best.score) best = {index, w, h, columns, rows, copies, score};
      }
    });
    if (!best) continue;
    const {index, w, h, columns, rows, copies} = best;
    const stepX = w + gap;
    const stepY = h + gap;
    const occupiedWidth = columns * stepX;
    const occupiedHeight = rows * stepY;
    const tail = copies % columns;
    grids.push({x: rect.x, y: rect.y, w, h, columns, copies, stepX, stepY, index, transposed});
    used[index] += copies;
    free.push(
      {x: rect.x + occupiedWidth, y: rect.y, w: rect.w - occupiedWidth, h: occupiedHeight},
      {x: rect.x, y: rect.y + occupiedHeight, w: rect.w, h: rect.h - occupiedHeight}
    );
    if (tail) free.push({x: rect.x + tail * stepX, y: rect.y + (rows - 1) * stepY, w: occupiedWidth - tail * stepX, h: stepY});
  }
  return {grids, used, count: used.reduce((total, value) => total + value, 0)};
}

export function planQuoteDtf(sheet, designs) {
  const [width, height, price, gap, margin] = ['width', 'height', 'price', 'gap', 'margin'].map(key => Number(sheet[key]));
  const area = width * height || 0;
  const empty = {area, sheets: 0, cost: 0, use: 0, leftovers: 0, perPrint: 0, capacity: 0, layouts: []};
  if (!designs.length) return empty;
  if (!positive(width) || !positive(height) || sheet.price === '' || !Number.isSafeInteger(price) || price < 0 ||
      !Number.isFinite(gap) || gap < 0 || !Number.isFinite(margin) || margin < 0 || Math.min(width, height) <= 2 * margin) {
    return {...empty, error: 'Revisa las medidas, el margen y el precio de la plancha.'};
  }
  const prints = designs.map((design, index) => ({
    name: design.name || `Diseño ${index + 1}`, width: Number(design.width),
    height: Number(design.height), quantity: Number(design.quantity)
  }));
  const innerW = width - 2 * margin;
  const innerH = height - 2 * margin;
  for (const print of prints) {
    if (!positive(print.width) || !positive(print.height) || !Number.isSafeInteger(print.quantity) || print.quantity < 1) {
      return {...empty, error: `Completa las medidas y la cantidad de ${print.name}.`};
    }
    const fits = (w, h) => w <= innerW + tolerance && h <= innerH + tolerance;
    if (!fits(print.width, print.height) && !fits(print.height, print.width)) {
      return {...empty, error: `${print.name} no cabe en la plancha con el margen indicado.`};
    }
    if (!Number.isSafeInteger(count(innerW + gap, Math.min(print.width, print.height) + gap) *
      count(innerH + gap, Math.min(print.width, print.height) + gap))) {
      return {...empty, error: 'Revisa la escala de las medidas en centímetros.'};
    }
  }
  const pack = (remaining, transposed, prioritizeCount) => fillSheet(
    transposed ? innerH : innerW, transposed ? innerW : innerH, gap,
    transposed ? prints.map(print => ({...print, width: print.height, height: print.width})) : prints,
    remaining, transposed, prioritizeCount
  );
  const strategies = [[false, false], [true, false], [false, true], [true, true]];
  const trials = strategies.map(([transposed, prioritizeCount]) => {
    const remaining = prints.map(print => print.quantity);
    const layouts = [];
    let sheets = 0;
    while (remaining.some(Boolean)) {
      const layout = pack(remaining, transposed, prioritizeCount);
      if (!layout.count) return {sheets: Infinity, layouts: []};
      const repeat = Math.min(...layout.used.map((used, index) => used ? Math.floor(remaining[index] / used) : Infinity));
      layout.used.forEach((used, index) => { remaining[index] -= used * repeat; });
      layouts.push({...layout, repeat, first: sheets + 1});
      sheets += repeat;
    }
    return {sheets, layouts};
  });
  const best = trials.reduce((a, b) => a.sheets <= b.sheets ? a : b);
  const quantity = prints.reduce((sum, print) => sum + print.quantity, 0);
  const usedArea = prints.reduce((sum, print) => sum + print.quantity * print.width * print.height, 0);
  const boughtArea = area * best.sheets;
  const cost = best.sheets * price;
  if (!Number.isFinite(boughtArea) || !Number.isSafeInteger(quantity) || !Number.isSafeInteger(cost)) {
    return {...empty, error: 'Revisa las cantidades y el costo total de las planchas.'};
  }
  const uniform = prints.every(print => [prints[0].width, prints[0].height].includes(print.width) &&
    (print.width === prints[0].width ? print.height === prints[0].height : print.height === prints[0].width));
  const capacity = uniform ? Math.max(...strategies.map(([transposed, prioritizeCount]) =>
    pack(prints.map((_, index) => index ? 0 : Number.MAX_SAFE_INTEGER), transposed, prioritizeCount).count
  )) : best.layouts[0].count;
  return {
    ...best, width, height, margin, area, quantity, capacity, uniform, cost,
    perPrint: cost / quantity, use: 100 * usedArea / boughtArea, leftovers: Math.max(0, boughtArea - usedArea)
  };
}

export function quoteDtfPreview(layout, margin, limit = 250) {
  const placements = [];
  layout.grids.forEach(grid => {
    for (let index = 0; index < grid.copies && placements.length < limit; index++) {
      const x = grid.x + index % grid.columns * grid.stepX + margin;
      const y = grid.y + Math.floor(index / grid.columns) * grid.stepY + margin;
      placements.push(grid.transposed ?
        {x: y, y: x, w: grid.h, h: grid.w, index: grid.index} :
        {x, y, w: grid.w, h: grid.h, index: grid.index});
    }
  });
  return placements;
}
