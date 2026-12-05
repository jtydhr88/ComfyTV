(function() {
  "use strict";
  const MAX_BINS = 8e6;
  const median = (values) => {
    const s = [...values].sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length / 2)] : 0;
  };
  function buildGround(centers, maxCells = 18e4, preferred = 0.25) {
    const n = centers.length / 3;
    if (n < 64) throw new Error("too_few_points");
    let [minX, minY, minZ, maxX, maxY, maxZ] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      const x = centers[i * 3], y = centers[i * 3 + 1], z = centers[i * 3 + 2];
      if (!Number.isFinite(x + y + z)) continue;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    if (!Number.isFinite(minX)) throw new Error("no_valid_points");
    const area = Math.max(1e-6, (maxX - minX) * (maxZ - minZ));
    const d = Math.max(preferred, Math.sqrt(area / maxCells));
    const cols = Math.max(1, Math.ceil((maxX - minX) / d) + 1);
    const rows = Math.max(1, Math.ceil((maxZ - minZ) / d) + 1);
    const cells = cols * rows;
    const bins = Math.max(1, Math.min(Math.floor(MAX_BINS / cells), Math.min(96, Math.max(8, Math.round((maxY - minY) / d)))));
    const binH = Math.max(1e-6, (maxY - minY) / bins);
    const counts = new Uint16Array(cells * bins);
    for (let i = 0; i < n; i++) {
      const x = centers[i * 3], y = centers[i * 3 + 1], z = centers[i * 3 + 2];
      if (!Number.isFinite(x + y + z)) continue;
      const c = Math.floor((x - minX) / d) + Math.floor((z - minZ) / d) * cols;
      const b = Math.min(bins - 1, Math.floor((y - minY) / binH));
      const k = c * bins + b;
      if (counts[k] < 65535) counts[k]++;
    }
    const heights = new Float32Array(cells);
    const mask = new Uint8Array(cells);
    const lows = [];
    const tops = [];
    const at = (b) => minY + (b + 0.5) * binH;
    for (let c = 0; c < cells; c++) {
      let top = -1;
      let low2 = -1;
      for (let b2 = bins - 1; b2 >= 0; b2--) if (counts[c * bins + b2] >= 2) {
        if (top < 0) top = b2;
        low2 = b2;
      }
      if (top < 0) continue;
      let b = top;
      while (b >= 0 && counts[c * bins + b] >= 2) b--;
      while (b >= 0 && counts[c * bins + b] < 2) b--;
      heights[c] = at(b >= 0 ? b : low2);
      mask[c] = 1;
      lows.push(at(low2));
      tops.push(at(top));
    }
    if (!lows.length) throw new Error("no_valid_points");
    const low = median(lows);
    const limit = low + 0.4 * Math.max(median(tops) - low, 2 * binH);
    for (let c = 0; c < cells; c++) if (mask[c] && heights[c] > limit) mask[c] = 0;
    const near = (c, ring, fn) => {
      const cx = c % cols, cz = Math.floor(c / cols);
      for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
        const x = cx + dx, z = cz + dz;
        if (x >= 0 && z >= 0 && x < cols && z < rows) fn(x + z * cols, Math.hypot(dx, dz));
      }
    };
    const observed = mask.slice();
    for (let c = 0; c < cells; c++) {
      if (!observed[c]) continue;
      const around = [];
      near(c, 1, (j) => {
        if (observed[j]) around.push(heights[j]);
      });
      if (around.length >= 4) {
        const m = median(around);
        if (Math.abs(heights[c] - m) > 2.5) heights[c] = m;
      }
    }
    const global = median([...heights].filter((_, c) => observed[c]));
    for (let c = 0; c < cells; c++) {
      if (observed[c]) continue;
      let sum = 0;
      let weight = 0;
      for (let ring = 1; ring <= 14 && !weight; ring++) {
        near(c, ring, (j, dist) => {
          if (!observed[j]) return;
          sum += heights[j] / (dist * dist);
          weight += 1 / (dist * dist);
        });
      }
      heights[c] = weight ? sum / weight : global;
      mask[c] = 2;
    }
    for (let pass = 0; pass < 2; pass++) {
      const src = heights.slice();
      for (let c = 0; c < cells; c++) {
        if (mask[c] !== 2) continue;
        let sum = 0;
        let k = 0;
        near(c, 1, (j) => {
          sum += src[j];
          k++;
        });
        if (k) heights[c] = 0.45 * src[c] + 0.55 * (sum / k);
      }
    }
    return { originX: minX, originZ: minZ, cellSize: d, cols, rows, heights, mask };
  }
  self.onmessage = (e) => {
    try {
      const field = buildGround(e.data);
      self.postMessage({ field }, { transfer: [field.heights.buffer, field.mask.buffer] });
    } catch (err) {
      self.postMessage({ error: err instanceof Error ? err.message : String(err) });
    }
  };
})();
//# sourceMappingURL=groundWorker-UmH5ibs8.mjs.map
