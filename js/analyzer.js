/**
 * SnoeiGids — Client-side beeldanalyse & slimme snoeilijnen-generator.
 * Analyseert echte pixels van de foto (silhouet, stam, kroon, uitlopers, takken,
 * kleurkenmerken) en plaatst soort-specifieke snoeistrepen op de juiste plekken.
 */

import { PLANTS } from './plants.js';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/**
 * Analyseer een geladen HTMLImageElement en extraheer boom/struik-structuur
 * en visuele kenmerken.
 */
export function analyzePlantImage(img) {
  const maxDim = 220;
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const w = aspect >= 1 ? maxDim : Math.max(60, Math.round(maxDim * aspect));
  const h = aspect >= 1 ? Math.max(60, Math.round(maxDim / aspect)) : maxDim;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  // 1. Schat achtergrondkleur zowel globaal (lucht) als per rij (muur/schutting op zijranden)
  let bgR = 0, bgG = 0, bgB = 0, bgCount = 0;
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < Math.max(3, Math.floor(h * 0.06)); y++) {
      const i = (y * w + x) * 4;
      bgR += data[i];
      bgG += data[i + 1];
      bgB += data[i + 2];
      bgCount++;
    }
  }
  bgR /= Math.max(1, bgCount);
  bgG /= Math.max(1, bgCount);
  bgB /= Math.max(1, bgCount);

  // Per-rij zijrand-achtergrond (pakt schuttingen en bakstenen muren nauwkeurig weg!)
  const rowBgR = new Float32Array(h);
  const rowBgG = new Float32Array(h);
  const rowBgB = new Float32Array(h);
  const edgeStrip = Math.max(3, Math.floor(w * 0.04));
  for (let y = 0; y < h; y++) {
    let rr = 0, rg = 0, rb = 0, rc = 0;
    for (let dx = 0; dx < edgeStrip; dx++) {
      for (const x of [dx, w - 1 - dx]) {
        const i = (y * w + x) * 4;
        rr += data[i];
        rg += data[i + 1];
        rb += data[i + 2];
        rc++;
      }
    }
    rowBgR[y] = rr / Math.max(1, rc);
    rowBgG[y] = rg / Math.max(1, rc);
    rowBgB[y] = rb / Math.max(1, rc);
  }

  // Luminantie-array voor snelle randdetectie (takken tegen lucht/muur)
  const lum = new Float32Array(w * h);
  for (let idx = 0; idx < w * h; idx++) {
    const i = idx * 4;
    lum[idx] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  // Detecteer of de onderste strook (y > 82%) een egale gazon/grondstrook is
  let lawnBottomY = h;
  for (let y = h - 1; y >= Math.floor(h * 0.72); y--) {
    let greenRun = 0;
    let darkSoilRun = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (g > r * 1.05 && g > b * 1.08 && g > 50) greenRun++;
      if (r < 95 && g < 85 && b < 78) darkSoilRun++;
    }
    // Als bijna de hele breedte egaal gras is, hoort die vloerstrook niet bij de boombreedte
    if (greenRun / w > 0.72) {
      lawnBottomY = y;
    } else if (darkSoilRun / w > 0.85 && y > h * 0.88) {
      lawnBottomY = Math.min(lawnBottomY, y);
    } else {
      break;
    }
  }

  // 2. Bouw voorgrond-plantmasker (groen blad, hout/takken, bloemen, hoog contrast t.o.v. achtergrond)
  const rawMask = new Float32Array(w * h);
  const woodyMask = new Uint8Array(w * h);
  const greenMask = new Uint8Array(w * h);
  const flowerMask = new Uint8Array(w * h);

  let greenCount = 0;
  let woodyCount = 0;
  let purpleCount = 0;
  let pinkRedCount = 0;
  let yellowCount = 0;
  let dryFlowerCount = 0;
  let silveryCount = 0;
  let plantPixels = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const i = idx * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const l = lum[idx];

      // Afstand tot achtergrondkleur (lucht én rij-specifieke muur/schutting op zijranden)
      const skyBgDist = Math.hypot(r - bgR, g - bgG, b - bgB);
      const rowBgDist = Math.hypot(r - rowBgR[y], g - rowBgG[y], b - rowBgB[y]);
      const bgDist = Math.min(skyBgDist, rowBgDist);

      // Lokale gradiënt (randsterkte - essentieel voor dunne kale takken!)
      const gx = Math.abs(lum[idx + 1] - lum[idx - 1]);
      const gy = Math.abs(lum[idx + w] - lum[idx - w]);
      const grad = gx + gy;

      // Negeer zeer lichte achtergrondlucht/witte muur of pixel identiek aan zijrand-muur/schutting
      const isSkyLike = l > 185 && sat < 0.16 && skyBgDist < 55;
      const isRowWallLike = rowBgDist < 24 && grad < 26;
      if (isSkyLike || isRowWallLike) continue;

      // Negeer randen helemaal aan de uiterste zijkant (schutting/buurplanten) tenzij groot
      const nx = x / w;
      const ny = y / h;
      const centerDist = Math.hypot((nx - 0.5) * 1.15, (ny - 0.5) * 0.95);
      const spatialWeight = centerDist < 0.58 ? 1.0 : Math.max(0.22, 1.0 - (centerDist - 0.58) * 1.95);

      // Groen blad (inclusief donkergroen taxus & zilvergrijs lavendel/olijf)
      const isGreen = (g > r * 1.04 && g > b * 1.06 && g > 32 && sat > 0.12 && rowBgDist > 16) ||
                      (g >= r && g > b * 1.04 && l > 40 && l < 175 && sat > 0.08 && bgDist > 30);

      // Hout / tak / stam (bruin, donkerbruin, grijsbruin met contrast tegen achtergrond)
      const isWoody = (l < 138 && r >= b * 0.96 && bgDist > 32 && (grad > 14 || (l < 88 && rowBgDist > 26)));

      // Bloemen of gedroogde hortensiakoppen
      const isPurple = (b > g * 1.08 && r > g * 1.02 && sat > 0.18 && l > 50 && rowBgDist > 22);
      const isPinkRed = (r > g * 1.18 && r > b * 1.08 && sat > 0.22 && l > 55 && l < 215 && rowBgDist > 22);
      const isYellow = (r > 155 && g > 135 && b < 95 && sat > 0.35 && rowBgDist > 22);
      const isDryFlower = (r > g * 1.05 && g > b * 1.04 && l > 88 && l < 185 && sat > 0.14 && sat < 0.45 && grad > 20 && bgDist > 32);

      let score = 0;
      if (isGreen && y < lawnBottomY) {
        score = 0.95;
        greenMask[idx] = 1;
      } else if (isPurple || isPinkRed || isYellow || isDryFlower) {
        score = 0.9;
        flowerMask[idx] = 1;
      } else if (isWoody && y < lawnBottomY + Math.floor(h * 0.08)) {
        score = grad > 22 ? 0.92 : 0.72;
        woodyMask[idx] = 1;
      } else if (bgDist > 58 && grad > 28 && l < 175 && y < lawnBottomY) {
        score = 0.65;
      }

      // Beperk lage grond/schutting-strook op de zijkanten
      if (y >= lawnBottomY && Math.abs(nx - 0.5) > 0.16) {
        score *= 0.15;
      }

      score *= spatialWeight;
      if (score >= 0.45) {
        rawMask[idx] = score;
        plantPixels++;
        if (greenMask[idx]) {
          greenCount++;
          if (sat < 0.26 && l > 95) silveryCount++;
        }
        if (woodyMask[idx]) woodyCount++;
        if (isPurple) purpleCount++;
        if (isPinkRed) pinkRedCount++;
        if (isYellow) yellowCount++;
        if (isDryFlower) dryFlowerCount++;
      }
    }
  }

  // 3. 3x3 smoothing om losse ruis weg te filteren maar dunne takken te behouden
  const mask = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      let sum = 0;
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = rawMask[(y + dy) * w + (x + dx)];
          if (v > 0) {
            sum += v;
            neighbors++;
          }
        }
      }
      if (rawMask[idx] > 0.6 || (neighbors >= 3 && sum > 1.7)) {
        mask[idx] = 1;
      }
    }
  }

  // 4. Bereken robuuste bounding box & dichtheidsprofielen
  const rowCount = new Int32Array(h);
  const colCount = new Int32Array(w);
  let totalMask = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) {
        rowCount[y]++;
        colCount[x]++;
        totalMask++;
      }
    }
  }

  // Fallback als de foto erg uniform/donker is
  if (totalMask < w * h * 0.015) {
    return buildFallbackAnalysis();
  }

  const findPercentile = (arr, total, p) => {
    const target = total * p;
    let acc = 0;
    for (let i = 0; i < arr.length; i++) {
      acc += arr[i];
      if (acc >= target) return i;
    }
    return arr.length - 1;
  };

  // Gebruik 1.5%..98.5% voor top/zijkanten zodat uitschieters wel gepakt worden maar 1 ruispixel niet
  const xMinPx = Math.max(2, findPercentile(colCount, totalMask, 0.02));
  const xMaxPx = Math.min(w - 3, findPercentile(colCount, totalMask, 0.98));
  const yMinPx = Math.max(2, findPercentile(rowCount, totalMask, 0.012));
  const yMaxPx = Math.min(h - 3, findPercentile(rowCount, totalMask, 0.985));

  const xMin = clamp(xMinPx / w, 0.05, 0.42);
  const xMax = clamp(xMaxPx / w, 0.58, 0.95);
  const yMin = clamp(yMinPx / h, 0.04, 0.45);
  const yMax = clamp(yMaxPx / h, 0.55, 0.96);
  const boxW = Math.max(0.22, xMax - xMin);
  const boxH = Math.max(0.25, yMax - yMin);

  // Zwaartepunt X
  let weightedX = 0;
  for (let x = xMinPx; x <= xMaxPx; x++) weightedX += x * colCount[x];
  const centerX = clamp(weightedX / Math.max(1, totalMask) / w, xMin + boxW * 0.25, xMax - boxW * 0.25);

  // 5. Analyseer stam vs kroon (onderste kwart t.o.v. middengedeelte)
  const sliceLeft = new Float32Array(h);
  const sliceRight = new Float32Array(h);
  const sliceWidth = new Float32Array(h);

  for (let y = yMinPx; y <= yMaxPx; y++) {
    let l = -1, r = -1;
    for (let x = xMinPx; x <= xMaxPx; x++) {
      if (mask[y * w + x]) {
        if (l === -1) l = x;
        r = x;
      }
    }
    if (l !== -1) {
      sliceLeft[y] = l / w;
      sliceRight[y] = r / w;
      sliceWidth[y] = (r - l) / w;
    }
  }

  const avgWidthRange = (fStart, fEnd) => {
    const y0 = Math.floor(yMinPx + (yMaxPx - yMinPx) * fStart);
    const y1 = Math.floor(yMinPx + (yMaxPx - yMinPx) * fEnd);
    let sum = 0, cnt = 0;
    for (let y = y0; y <= y1; y++) {
      if (sliceWidth[y] > 0) {
        sum += sliceWidth[y];
        cnt++;
      }
    }
    return cnt > 0 ? sum / cnt : boxW * 0.5;
  };

  const upperMidWidth = avgWidthRange(0.22, 0.58);
  const bottomWidth = avgWidthRange(0.76, 0.95);
  const trunkRatio = bottomWidth / Math.max(0.05, upperMidWidth);
  const hasTrunk = trunkRatio < 0.48;

  // Vind exacte stampositie X (onderaan) en kroonbasis Y
  let trunkX = centerX;
  let crownBaseY = yMax - boxH * 0.24;

  if (hasTrunk) {
    let tSum = 0, tCnt = 0;
    const ty0 = Math.floor(yMinPx + (yMaxPx - yMinPx) * 0.72);
    const ty1 = Math.floor(yMinPx + (yMaxPx - yMinPx) * 0.94);
    for (let y = ty0; y <= ty1; y++) {
      for (let x = xMinPx; x <= xMaxPx; x++) {
        if (mask[y * w + x]) {
          tSum += x / w;
          tCnt++;
        }
      }
    }
    if (tCnt > 0) trunkX = clamp(tSum / tCnt, xMin + boxW * 0.2, xMax - boxW * 0.2);

    // Zoek vanaf onderen waar de breedte plotseling flink toeneemt (= start kroon)
    for (let y = Math.floor(yMinPx + (yMaxPx - yMinPx) * 0.85); y >= Math.floor(yMinPx + (yMaxPx - yMinPx) * 0.35); y--) {
      if (sliceWidth[y] > upperMidWidth * 0.52) {
        crownBaseY = y / h;
        break;
      }
    }
  } else {
    crownBaseY = yMax - boxH * 0.14;
  }

  // 6. Bovenste contour (topContour) en detectie van uitstekende toppen / waterloten
  const cols = xMaxPx - xMinPx + 1;
  const topY = new Float32Array(cols);
  for (let cx = 0; cx < cols; cx++) {
    const x = xMinPx + cx;
    let found = yMaxPx;
    for (let y = yMinPx; y <= yMaxPx; y++) {
      if (mask[y * w + x]) {
        found = y;
        break;
      }
    }
    topY[cx] = found / h;
  }

  // Detecteer lokale pieken (waterloten / hoge scheuten) in de bovenste zone
  const topPeaks = [];
  const win = Math.max(4, Math.floor(cols * 0.08));
  for (let cx = win; cx < cols - win; cx += Math.max(2, Math.floor(win * 0.55))) {
    // Minimum Y in dit kleine venster (= hoogste punt in beeld)
    let bestCx = cx;
    let bestVal = 1.0;
    for (let k = -Math.floor(win * 0.45); k <= Math.floor(win * 0.45); k++) {
      const idx = clamp(cx + k, 0, cols - 1);
      if (topY[idx] < bestVal) {
        bestVal = topY[idx];
        bestCx = idx;
      }
    }
    if (bestVal < yMin + boxH * 0.38) {
      const nx = (xMinPx + bestCx) / w;
      if (!topPeaks.some(p => Math.abs(p.x - nx) < boxW * 0.14)) {
        topPeaks.push({ x: nx, y: bestVal });
      }
    }
  }
  topPeaks.sort((a, b) => a.y - b.y);

  // 7. Vind echte stengel-/takposities op een gegeven hoogteband (bijv. voor rozen/hortensia/heesters)
  const sampleStemsAtHeight = (targetNormY, count = 4) => {
    const py = clamp(Math.round(targetNormY * h), yMinPx + 2, yMaxPx - 2);
    const band = Math.max(2, Math.round(h * 0.03));
    const colScore = new Float32Array(cols);
    for (let cx = 0; cx < cols; cx++) {
      const x = xMinPx + cx;
      let s = 0;
      for (let dy = -band; dy <= band; dy++) {
        const y = clamp(py + dy, 1, h - 2);
        const idx = y * w + x;
        if (mask[idx]) s += woodyMask[idx] ? 1.8 : 1.0;
      }
      colScore[cx] = s;
    }

    // Verdeel de breedte in `count` sectoren en pak per sector de sterkste tak
    const results = [];
    const usableStart = Math.floor(cols * 0.08);
    const usableEnd = Math.floor(cols * 0.92);
    const segW = Math.max(1, (usableEnd - usableStart) / count);

    for (let s = 0; s < count; s++) {
      const s0 = Math.floor(usableStart + s * segW);
      const s1 = Math.floor(usableStart + (s + 1) * segW);
      let bestX = Math.floor((s0 + s1) / 2);
      let bestScore = -1;
      for (let cx = s0; cx < s1; cx++) {
        if (colScore[cx] > bestScore) {
          bestScore = colScore[cx];
          bestX = cx;
        }
      }
      if (bestScore > 0) {
        results.push({ x: (xMinPx + bestX) / w, y: targetNormY, strength: bestScore });
      }
    }
    return results;
  };

  // 8. Detecteer bloem-/kopclusters (voor hortensia, sering, forsythia)
  const flowerSpots = [];
  const gridCols = 6, gridRows = 4;
  for (let gr = 0; gr < 3; gr++) { // vooral bovenste 75%
    for (let gc = 0; gc < gridCols; gc++) {
      const gx0 = Math.floor(xMinPx + (gc / gridCols) * (xMaxPx - xMinPx));
      const gx1 = Math.floor(xMinPx + ((gc + 1) / gridCols) * (xMaxPx - xMinPx));
      const gy0 = Math.floor(yMinPx + (gr / gridRows) * (yMaxPx - yMinPx));
      const gy1 = Math.floor(yMinPx + ((gr + 1) / gridRows) * (yMaxPx - yMinPx));
      let fSum = 0, mSum = 0;
      for (let y = gy0; y < gy1; y++) {
        for (let x = gx0; x < gx1; x++) {
          if (flowerMask[y * w + x]) fSum++;
          if (mask[y * w + x]) mSum++;
        }
      }
      if (fSum > 8 || (mSum > 20 && gr <= 1)) {
        flowerSpots.push({
          x: ((gx0 + gx1) / 2) / w,
          y: ((gy0 + gy1) / 2) / h,
          score: fSum * 2 + mSum * 0.25
        });
      }
    }
  }
  flowerSpots.sort((a, b) => b.score - a.score);

  // 9. Bereken visuele kenmerken voor automatische soort-suggesties
  const safePlant = Math.max(1, plantPixels);
  const fillDensity = totalMask / Math.max(1, (xMaxPx - xMinPx) * (yMaxPx - yMinPx));
  const visualFeatures = {
    hasTrunk,
    trunkRatio,
    fillDensity,
    aspectRatio: boxW / Math.max(0.01, boxH),
    greenRatio: greenCount / safePlant,
    woodyRatio: woodyCount / safePlant,
    purpleRatio: purpleCount / safePlant,
    pinkRedRatio: pinkRedCount / safePlant,
    yellowRatio: yellowCount / safePlant,
    dryFlowerRatio: dryFlowerCount / safePlant,
    silveryRatio: silveryCount / safePlant,
    shapeType: hasTrunk ? 'tree' : (fillDensity > 0.56 && trunkRatio > 0.68 ? 'hedge' : 'shrub')
  };

  return {
    bounds: { xMin, xMax, yMin, yMax, width: boxW, height: boxH },
    centerX,
    trunkX,
    crownBaseY,
    hasTrunk,
    topPeaks,
    flowerSpots,
    visualFeatures,
    sampleStemsAtHeight,
    detected: true
  };
}

function buildFallbackAnalysis() {
  return {
    bounds: { xMin: 0.16, xMax: 0.84, yMin: 0.10, yMax: 0.88, width: 0.68, height: 0.78 },
    centerX: 0.5,
    trunkX: 0.5,
    crownBaseY: 0.66,
    hasTrunk: false,
    topPeaks: [
      { x: 0.34, y: 0.16 },
      { x: 0.51, y: 0.12 },
      { x: 0.67, y: 0.18 }
    ],
    flowerSpots: [
      { x: 0.32, y: 0.26, score: 10 },
      { x: 0.50, y: 0.22, score: 12 },
      { x: 0.68, y: 0.27, score: 10 }
    ],
    visualFeatures: {
      hasTrunk: false,
      trunkRatio: 0.65,
      fillDensity: 0.45,
      aspectRatio: 0.9,
      greenRatio: 0.4,
      woodyRatio: 0.3,
      purpleRatio: 0,
      pinkRedRatio: 0,
      yellowRatio: 0,
      dryFlowerRatio: 0,
      silveryRatio: 0,
      shapeType: 'shrub'
    },
    sampleStemsAtHeight: (y, count = 4) => {
      const res = [];
      for (let i = 0; i < count; i++) {
        res.push({ x: 0.24 + (i / Math.max(1, count - 1)) * 0.52, y, strength: 1 });
      }
      return res;
    },
    detected: false
  };
}

/**
 * Lokale visuele herkenning: geef de top 4 meest waarschijnlijke planten terug
 * op basis van silhouet (stam/kroon/haag), bladkleur, kaal winterhout en bloemtinten.
 */
export function identifyPlantLocally(analysis) {
  const f = analysis.visualFeatures;
  const scored = PLANTS.map(plant => {
    let score = 42;
    const vp = plant.visualProfile;

    // 1. Vorm / silhouet (stam vs struik vs haag)
    if (f.hasTrunk && vp.shape === 'tree') score += 26;
    if (!f.hasTrunk && (vp.shape === 'shrub' || vp.shape === 'low_shrub')) score += 20;
    if (f.shapeType === 'hedge' && vp.shape === 'hedge') score += 30;
    if (f.hasTrunk && vp.shape === 'hedge') score -= 24;
    if (f.hasTrunk && vp.shape === 'low_shrub') score -= 20;
    if (!f.hasTrunk && vp.shape === 'tree') score -= 12;

    // 2. Kaal winterhout vs dicht groen blad
    if (f.woodyRatio > 0.36 && f.greenRatio < 0.25) {
      if (vp.foliage === 'deciduous_or_bare' || vp.foliage === 'bare_or_thorny') score += 20;
      if (vp.foliage === 'dark_evergreen' || vp.foliage === 'evergreen') score -= 20;
    }
    if (f.greenRatio > 0.52) {
      if (vp.foliage === 'dark_evergreen' || vp.foliage === 'evergreen' || vp.foliage === 'leafy') score += 14;
      if (vp.foliage === 'bare_or_thorny') score -= 12;
    }
    if (f.silveryRatio > 0.14 && vp.foliage === 'silvery_green') {
      score += 18;
    }

    // 3. Bloemkleur & verdorde bloemkoppen
    if (f.purpleRatio > 0.04 && vp.flowerHue === 'purple') score += 24;
    if (f.pinkRedRatio > 0.04 && (vp.flowerHue === 'red_pink' || vp.flowerHue === 'pink_blue_dry' || vp.flowerHue === 'pink_white')) score += 16;
    if (f.yellowRatio > 0.04 && vp.flowerHue === 'yellow') score += 28;
    if (f.dryFlowerRatio > 0.06 && (vp.flowerHue === 'pink_blue_dry' || vp.flowerHue === 'white_dry')) score += 22;

    // 4. Dichtheid
    if (f.fillDensity > 0.55 && (vp.density === 'very_high' || vp.density === 'high')) score += 10;
    if (f.fillDensity < 0.35 && (vp.density === 'low' || vp.density === 'medium')) score += 10;

    return { plant, rawScore: score };
  });

  scored.sort((a, b) => b.rawScore - a.rawScore);
  const top = scored.slice(0, 4);
  const maxRaw = Math.max(70, top[0].rawScore);

  return top.map((item, idx) => ({
    plant: item.plant,
    confidence: Math.round(clamp((item.rawScore / maxRaw) * (idx === 0 ? 84 : 78) - idx * 6, 38, 88)),
    source: 'local'
  }));
}

/**
 * Optionele externe herkenning via de officiële PlantNet API (als gebruiker een eigen gratis API key instelt).
 */
export async function identifyWithPlantNet(blob, apiKey) {
  const formData = new FormData();
  formData.append('images', blob, 'plant.jpg');
  formData.append('organs', 'auto');

  const url = `https://my-api.plantnet.org/v2/identify/all?include-related-images=false&no-reject=false&lang=nl&api-key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { method: 'POST', body: formData });
  if (!res.ok) {
    throw new Error(`PlantNet API fout (${res.status})`);
  }
  const json = await res.json();
  const results = (json.results || []).slice(0, 4);

  return results.map(r => {
    const sci = (r.species?.scientificNameWithoutAuthor || '').toLowerCase();
    const common = (r.species?.commonNames || []).join(' ').toLowerCase();
    const genus = sci.split(' ')[0] || '';

    // Koppel aan onze rijke Nederlandse snoeidatabase
    const matched = PLANTS.find(p =>
      p.latin.toLowerCase().includes(sci) ||
      (genus && p.latin.toLowerCase().startsWith(genus)) ||
      p.aliases.some(a => common.includes(a) || sci.includes(a))
    );

    return {
      plant: matched || null,
      detectedName: r.species?.commonNames?.[0] || r.species?.scientificNameWithoutAuthor || 'Onbekende soort',
      scientificName: r.species?.scientificNameWithoutAuthor || '',
      confidence: Math.round((r.score || 0) * 100),
      source: 'plantnet'
    };
  });
}

/**
 * Genereer de concrete snoeilijnen, doelvorm en uitleg op basis van de geanalyseerde foto,
 * gekozen plantensoort, intensiteit ('light' | 'normal' | 'heavy') en maand (1..12).
 */
export function generatePruningPlan(analysis, plant, options = {}) {
  const intensity = options.intensity || 'normal'; // 'light' | 'normal' | 'heavy'
  const intFactor = intensity === 'light' ? -0.06 : intensity === 'heavy' ? 0.08 : 0;

  const { bounds, centerX, trunkX, crownBaseY, topPeaks, flowerSpots, sampleStemsAtHeight } = analysis;
  const { xMin, xMax, yMin, yMax, width: bw, height: bh } = bounds;

  const cuts = [];
  let targetShape = null;
  let removeZones = [];
  let summaryNote = '';

  const addCut = (cut) => {
    cuts.push({
      id: `cut_${cuts.length + 1}`,
      number: cuts.length + 1,
      type: cut.type || 'primary', // 'primary' (rood) | 'secondary' (oranje)
      ...cut
    });
  };

  switch (plant.pruningStyle) {
    case 'fruit_open': {
      // Ideale open kroon-silhouet (brede vaas/boog)
      const crownTopY = clamp(yMin + bh * (0.17 + intFactor * 0.7), yMin + 0.04, crownBaseY - 0.12);
      const crownMidY = (crownTopY + crownBaseY) / 2;
      const spreadL = clamp(xMin + bw * (0.08 + intFactor * 0.4), 0.05, centerX - 0.12);
      const spreadR = clamp(xMax - bw * (0.08 + intFactor * 0.4), centerX + 0.12, 0.95);

      targetShape = buildArcPoints(centerX, crownMidY + bh * 0.04, (spreadR - spreadL) / 2, (crownBaseY - crownTopY) * 0.56);

      // 1-3. Waterloten bovenin (echte gedetecteerde pieken of verdeelde posities)
      const peaks = topPeaks.length >= 2
        ? topPeaks.slice(0, intensity === 'light' ? 2 : 3)
        : [
            { x: centerX - bw * 0.18, y: yMin + bh * 0.08 },
            { x: centerX + bw * 0.02, y: yMin + bh * 0.04 },
            { x: centerX + bw * 0.20, y: yMin + bh * 0.10 }
          ];

      peaks.forEach((p, idx) => {
        const cutY = clamp(Math.max(p.y + bh * 0.11, crownTopY + bh * 0.02), yMin + 0.08, crownMidY);
        const halfSpan = clamp(bw * 0.085, 0.045, 0.08);
        addCut({
          type: 'primary',
          x1: clamp(p.x - halfSpan, 0.05, 0.95),
          y1: cutY + 0.015,
          x2: clamp(p.x + halfSpan, 0.05, 0.95),
          y2: cutY - 0.018,
          title: idx === 0 ? 'Hoogste waterlot verwijderen' : 'Steile topscheut inkorten',
          reason: 'Steil omhoog groeiende waterloten zijn snelgroeiende, gladde scheuten die zonlicht uit de kroon wegnemen en nauwelijks vrucht geven.',
          howTo: 'Volg de steile scheut omlaag tot aan de dikkere gesteltak en knip hem vlak buiten de verdikte takkraag weg, of zet hem in een hoek van 45° terug boven een naar buiten wijzend oog.',
          effect: 'De boom stuurt zijn groeikracht naar de zijwaartse vruchttakken, waardoor meer zonlicht bij het fruit komt.',
          tip: 'Zoom gerust in op de foto om de vertakking onder de rode streep goed te bekijken.'
        });
      });

      // 4. Kruisende takken in het hart van de kroon (open kroon voor zonlicht)
      addCut({
        type: 'primary',
        x1: clamp(centerX - bw * 0.11, 0.08, 0.92),
        y1: clamp(crownMidY - bh * 0.04, 0.15, 0.85),
        x2: clamp(centerX + bw * 0.09, 0.08, 0.92),
        y2: clamp(crownMidY + bh * 0.06, 0.15, 0.85),
        title: 'Kruisende tak in het hart uitdunnen',
        reason: 'Takken die naar binnen groeien of tegen elkaar aan schuren maken het hart te dicht, houden zon tegen en kunnen schuurwonden en schimmels veroorzaken.',
        howTo: 'Kies de zwakste of meest naar binnen groeiende tak van het kruisende paar en zaag/knip die net buiten de takkraag (het verdikte randje bij de aanhechting) weg.',
        effect: 'Je krijgt een open, luchtige kroon ("een duif moet erdoorheen kunnen vliegen") waardoor bladeren sneller opdrogen na regen.',
        tip: 'Zaag dikkere takken (>3 cm) in 2 stappen zodat de bast niet inscheurt.'
      });

      // 5. Uitstekende zijtak links of rechts in balans brengen
      if (intensity !== 'light') {
        addCut({
          type: 'secondary',
          x1: clamp(spreadR - 0.02, 0.1, 0.92),
          y1: clamp(crownMidY - bh * 0.09, 0.15, 0.8),
          x2: clamp(spreadR + 0.04, 0.12, 0.95),
          y2: clamp(crownMidY + bh * 0.08, 0.2, 0.85),
          title: 'Te lange zijtak terugzetten',
          reason: 'Zijtakken die te ver uitwaaieren kunnen doorbuigen onder het gewicht van vruchten en maken de kroon uit balans.',
          howTo: 'Kort de tak schuin in (45°) vlak boven een gezonde zijtak of knop die licht naar buiten en omhoog wijst.',
          effect: 'De kroon blijft stevig, compact en goed plukbaar.',
          tip: 'Spaar korte, dikke vruchttwijgjes met ronde bloemknoppen langs de gesteltak.'
        });
      }

      // 6. Stamopslag / lage takken onderaan
      addCut({
        type: 'secondary',
        x1: clamp(trunkX - bw * 0.14, 0.08, 0.9),
        y1: clamp(crownBaseY + bh * 0.06, 0.35, 0.92),
        x2: clamp(trunkX + bw * 0.14, 0.1, 0.92),
        y2: clamp(crownBaseY + bh * 0.09, 0.38, 0.94),
        title: 'Lage opslag & afhangende twijgen weg',
        reason: 'Wortel- en stamopslag onder de kroon (en takken die bijna de grond raken) slurpen onnodig voeding weg en belemmeren het maaien.',
        howTo: 'Knip jonge scheuten zo vlak mogelijk langs de stam weg; haal afhangende onderste twijgen terug op een omhoog wijzende zijscheut.',
        effect: 'Alle sapstroom gaat naar de vruchtkroon en de stam blijft droog en gezond.',
        tip: 'Trek wilde wortelopslag bij de grond indien mogelijk voorzichtig los tot op de wortel.'
      });

      // Verwijderzone boven de ideale kroon
      removeZones = [[
        [xMin, yMin],
        [xMax, yMin],
        [xMax, crownTopY + bh * 0.04],
        [centerX, crownTopY - bh * 0.02],
        [xMin, crownTopY + bh * 0.04]
      ]];

      summaryNote = `Kroon & stam gedetecteerd · ${cuts.length} gerichte snoeistrepen voor een open, zonnige vruchtkroon`;
      break;
    }

    case 'new_wood_hard': {
      // Struiken op nieuw hout (Rozenstruik, Vlinderstruik, Pluimhortensia, Clematis, Herfstframboos)
      const baseRatio = plant.cutHeightRatio || 0.32;
      const effectiveHeightFromBottom = clamp(baseRatio - intFactor * 0.75, 0.12, 0.55);
      const cutY = clamp(yMax - bh * effectiveHeightFromBottom, yMin + bh * 0.30, yMax - bh * 0.10);

      // Hoofd-terugsnoeilijn (licht gebogen over de hele breedte van de struik)
      addCut({
        type: 'primary',
        isCurved: true,
        x1: clamp(xMin + bw * 0.04, 0.05, 0.45),
        y1: clamp(cutY + bh * 0.03, 0.15, 0.92),
        cx: centerX,
        cy: clamp(cutY - bh * 0.04, 0.12, 0.88),
        x2: clamp(xMax - bw * 0.04, 0.55, 0.95),
        y2: clamp(cutY + bh * 0.03, 0.15, 0.92),
        title: 'Hoofd-terugsnoeilijn (bloei op nieuw hout)',
        reason: `De ${plant.name.toLowerCase()} bloeit op takken die dit voorjaar nieuw uitlopen. Door terug te snoeien tot ongeveer ${Math.round(effectiveHeightFromBottom * 100)}% van de huidige hoogte verjongt de struik volledig.`,
        howTo: 'Gebruik deze rode boog als richtlijn voor de eindhoogte en knip elke hoofdtak afzonderlijk schuin af vlak boven een dik knoppenpaar of naar buiten wijzend oog.',
        effect: 'Je krijgt stevige nieuwe scheuten vanaf onderuit en aanzienlijk grotere, rijkere bloemen.',
        tip: plant.angleAdvice
      });

      // Individuele 45°-snedes direct op de gedetecteerde takken!
      const stems = sampleStemsAtHeight(cutY, intensity === 'light' ? 3 : 4);
      stems.forEach((st, idx) => {
        const span = clamp(bw * 0.06, 0.032, 0.055);
        const tilt = idx % 2 === 0 ? -0.022 : 0.022;
        addCut({
          type: 'primary',
          x1: clamp(st.x - span, 0.05, 0.95),
          y1: clamp(cutY + tilt, 0.1, 0.94),
          x2: clamp(st.x + span, 0.05, 0.95),
          y2: clamp(cutY - tilt, 0.1, 0.94),
          title: `Hoofdtak ${idx + 1} schuin afknippen (45°)`,
          reason: 'Door elke stevige hoofdtak apart boven een goed oog in te korten stuur je precies waar de nieuwe bloeitakken heen groeien.',
          howTo: 'Zoek op deze tak een gezond oog dat naar de buitenkant van de struik wijst. Knip ca. 0,5–1 cm erboven schuin af (hoge kant bij de knop, lage kant ertegenover).',
          effect: 'De nieuwe scheut groeit naar buiten zodat het hart van de struik open en schimmelvrij blijft.',
          tip: 'Zoom in op de foto om te zien hoe de schuine 45°-snede op de tak ligt.'
        });
      });

      // Dood / dun hout onderaan weghalen
      addCut({
        type: 'secondary',
        x1: clamp(centerX - bw * 0.14, 0.08, 0.88),
        y1: clamp(yMax - bh * 0.08, 0.4, 0.94),
        x2: clamp(centerX + bw * 0.12, 0.12, 0.92),
        y2: clamp(yMax - bh * 0.05, 0.42, 0.95),
        title: 'Dode, dunne & kruisende takjes bij basis weg',
        reason: 'Ingedroogde bruine/zwarte takken en sprieterige dunne twijgen geven geen mooie bloemen en houden licht en lucht bij de basis tegen.',
        howTo: 'Knip dood, ziekelijk of heel dun hout (< potlooddikte bij rozen) helemaal vlak boven de grond weg. Houd de 3 tot 5 stevigste groene hoofdtakken over.',
        effect: 'De struik steekt alle energie in krachtige bloeistengels en droogt sneller op na een regenbui.',
        tip: 'Twijfel je of een tak dood is? Kras lichtjes met je nagel in de bast: groen eronder = levend, bruin/droog = dood.'
      });

      // Gewenste compacte vorm na snoei
      targetShape = [
        [xMin + bw * 0.10, yMax],
        [xMin + bw * 0.06, cutY + bh * 0.04],
        [centerX, cutY - bh * 0.03],
        [xMax - bw * 0.06, cutY + bh * 0.04],
        [xMax - bw * 0.10, yMax]
      ];

      removeZones = [[
        [xMin, yMin],
        [xMax, yMin],
        [xMax, cutY + bh * 0.03],
        [centerX, cutY - bh * 0.03],
        [xMin, cutY + bh * 0.03]
      ]];

      summaryNote = `Struikbasis en ${stems.length} hoofdtakken gevonden · Terugsnoeilijn op ideale hoogte geplaatst`;
      break;
    }

    case 'old_wood_light': {
      // Boerenhortensia, Forsythia, Sering, Blauwe bes — ALLEEN oude bloemen + 1/3 oudste takken laag!
      const spots = flowerSpots.length >= 3
        ? flowerSpots.slice(0, intensity === 'heavy' ? 4 : 3)
        : [
            { x: centerX - bw * 0.24, y: yMin + bh * 0.20 },
            { x: centerX, y: yMin + bh * 0.14 },
            { x: centerX + bw * 0.24, y: yMin + bh * 0.22 }
          ];

      spots.sort((a, b) => a.x - b.x);
      spots.forEach((sp, idx) => {
        const cutY = clamp(sp.y + bh * (0.07 + intFactor * 0.25), yMin + bh * 0.10, yMin + bh * 0.52);
        const span = clamp(bw * 0.085, 0.045, 0.08);
        addCut({
          type: 'primary',
          x1: clamp(sp.x - span, 0.06, 0.94),
          y1: cutY + 0.012,
          x2: clamp(sp.x + span, 0.06, 0.94),
          y2: cutY - 0.012,
          title: `Oude bloemkop #${idx + 1} wegknippen`,
          reason: 'Deze soort bloeit op oud hout: de knoppen voor de bloemen van dit jaar zitten al kant-en-klaar vlak onder de uitgebloeide bloem.',
          howTo: 'Zoom in op de tak onder de oude bloem en zoek het eerste paar dikke, gezonde knoppen. Knip ca. 1 cm boven die knoppen recht of licht schuin af.',
          effect: 'De oude bloemen maken plaats voor frisse scheuten die dit seizoen direct rijk gaan bloeien.',
          tip: 'Knip nooit diep in jonge takken zonder oude bloem — daar zit de bloemknop juist op het puntje!'
        });
      });

      // Verjongingssnoei: 1 op de 3/4 oudste takken laag bij de basis weg
      const rejuvCount = intensity === 'light' ? 1 : 2;
      const baseStems = sampleStemsAtHeight(yMax - bh * 0.15, rejuvCount + 1);
      for (let i = 0; i < Math.min(rejuvCount, baseStems.length); i++) {
        const st = baseStems[i];
        const span = clamp(bw * 0.07, 0.04, 0.07);
        addCut({
          type: 'secondary',
          x1: clamp(st.x - span, 0.08, 0.92),
          y1: clamp(yMax - bh * 0.13, 0.45, 0.93),
          x2: clamp(st.x + span, 0.08, 0.92),
          y2: clamp(yMax - bh * 0.10, 0.48, 0.95),
          title: `Verjongingssnoei: oudste tak #${i + 1} laag weg`,
          reason: 'Oude, dikke, grijze takken bloeien na 3–4 jaar minder uitbundig en maken de struik houterig en te groot.',
          howTo: 'Volg de oudste, meest verhoutte tak tot helemaal onderaan bij de grond en knip deze zo laag mogelijk (op ca. 5 cm) weg.',
          effect: 'De struik vormt vanaf de wortel nieuwe jonge scheuten die volgend jaar weer volop bloeien, zonder dat je dit jaar bloei verliest.',
          tip: 'Verwijder elk jaar maximaal 20–25% van de oudste takken (1 op de 4).'
        });
      }

      targetShape = buildArcPoints(centerX, yMin + bh * 0.56, bw * 0.44, bh * 0.38);

      removeZones = [[
        [xMin + bw * 0.04, yMin],
        [xMax - bw * 0.04, yMin],
        [xMax - bw * 0.04, yMin + bh * 0.22],
        [xMin + bw * 0.04, yMin + bh * 0.22]
      ]];

      summaryNote = `Bloeit op oud hout! Alleen bovenste bloemkoppen + verjonging van oudste basistakken gemarkeerd`;
      break;
    }

    case 'hedge_trapezoid': {
      // Trapeziumvormige haag: boven smaller dan onder!
      const trimDepth = clamp(0.08 + intFactor * 0.5, 0.04, 0.14);
      const topY = clamp(yMin + bh * trimDepth, 0.06, 0.55);
      const topLeft = clamp(xMin + bw * (trimDepth + 0.06), 0.08, centerX - 0.10);
      const topRight = clamp(xMax - bw * (trimDepth + 0.06), centerX + 0.10, 0.92);
      const botLeft = clamp(xMin + bw * (trimDepth * 0.45), 0.04, topLeft);
      const botRight = clamp(xMax - bw * (trimDepth * 0.45), topRight, 0.96);

      // 1. Bovenkant strak
      addCut({
        type: 'primary',
        x1: topLeft - 0.02,
        y1: topY,
        x2: topRight + 0.02,
        y2: topY,
        title: 'Bovenkant waterpas toppen',
        reason: 'Door de uitstekende topscheuten gelijk te knippen vertakt de haag veel dichter aan de bovenkant.',
        howTo: 'Houd de heggenschaar horizontaal en knip in vloeiende bewegingen alle jonge uitlopers terug tot de rode lijn. Span bij een lange haag een touwtje.',
        effect: 'Een strakke, volle bovenrand zonder gaten.',
        tip: 'Snoei bij bewolkt weer om verbranding van vers geknipt blad te voorkomen.'
      });

      // 2. Linker zijkant (schuin taps toelopend!)
      addCut({
        type: 'primary',
        x1: botLeft,
        y1: yMax - bh * 0.03,
        x2: topLeft,
        y2: topY,
        title: 'Linkerzijde in trapeziumvorm',
        reason: 'Als een haag boven breder is dan onder, valt de onderkant in de schaduw en wordt deze bruin en kaal.',
        howTo: 'Begin onderaan en beweeg de schaar rustig omhoog, waarbij je naar de top toe 5–10 cm meer naar binnen snoeit (volg de schuine rode lijn).',
        effect: 'Zowel de top als de voet van de haag krijgen volop zonlicht en blijven tot aan de grond dichtgroen.',
        tip: 'Doe na elke meter een stapje achteruit om te kijken of de lijn recht loopt.'
      });

      // 3. Rechter zijkant (schuin taps toelopend!)
      addCut({
        type: 'primary',
        x1: botRight,
        y1: yMax - bh * 0.03,
        x2: topRight,
        y2: topY,
        title: 'Rechterzijde in trapeziumvorm',
        reason: 'Door beide kanten onder dezelfde lichte hoek te snoeien blijft de haag symmetrisch en sterk tegen zware sneeuw in de winter.',
        howTo: 'Werk net als links van onder naar boven in dezelfde schuine hoek naar de bovenrand toe.',
        effect: 'Een strakke, compacte haag die jarenlang mooi in model blijft.',
        tip: 'Gebruik bij grootbladige hagen (zoals laurierkers) liever een snoeischaar per tak om bruine bladranden te voorkomen.'
      });

      targetShape = [
        [botLeft, yMax],
        [topLeft, topY],
        [topRight, topY],
        [botRight, yMax]
      ];

      removeZones = [
        [[xMin, yMin], [xMax, yMin], [topRight, topY], [topLeft, topY]],
        [[xMin, yMin], [topLeft, topY], [botLeft, yMax], [xMin, yMax]],
        [[xMax, yMin], [xMax, yMax], [botRight, yMax], [topRight, topY]]
      ];

      summaryNote = `Haagcontour herkend · Trapezium-snoeilijnen geplaatst (boven smaller voor licht aan de basis)`;
      break;
    }

    case 'subshrub_dome': {
      // Lavendel & halfheesters: bolle koepel in het groene deel, BOVEN het kale hout!
      const trimFrac = clamp(0.32 + intFactor * 0.6, 0.22, 0.44);
      const domeTopY = clamp(yMin + bh * trimFrac, yMin + 0.08, yMax - bh * 0.34);
      const domeSideY = clamp(yMax - bh * 0.28, domeTopY + 0.08, yMax - 0.08);
      const woodyLimitY = clamp(yMax - bh * 0.22, domeSideY + 0.02, yMax - 0.04);

      addCut({
        type: 'primary',
        isCurved: true,
        x1: clamp(xMin + bw * 0.06, 0.06, 0.42),
        y1: domeSideY,
        cx: centerX,
        cy: clamp(domeTopY - bh * 0.14, 0.06, domeSideY - 0.08),
        x2: clamp(xMax - bw * 0.06, 0.58, 0.94),
        y2: domeSideY,
        title: 'Koepelvormig terugknippen (in het groen!)',
        reason: 'Zonder jaarlijkse koepelsnoei wordt de plant snel lang, houtig en valt hij in het midden open.',
        howTo: 'Pak plukjes scheuten vast of volg de rode boog met een scherpe schaar en knip ongeveer 1/3 van het groene loof en oude bloemstelen bolvormig af.',
        effect: 'De plant vertakt direct onder de snede en vormt een compact, bol kussen vol bloemen.',
        tip: 'Blijf ALTIJD minstens 5–10 cm boven het kale, grijze oude hout!'
      });

      addCut({
        type: 'secondary',
        x1: clamp(xMin + bw * 0.12, 0.08, 0.45),
        y1: woodyLimitY,
        x2: clamp(xMax - bw * 0.12, 0.55, 0.92),
        y2: woodyLimitY,
        title: 'STOP-grens: niet in het kale hout snoeien',
        reason: 'Het oude, grijze hout onderin heeft nauwelijks slapende knoppen. Als je hierin knipt blijft de struik vaak kaal en herstelt hij niet.',
        howTo: 'Gebruik deze oranje lijn als veiligheidsgrens: knip nergens onder deze lijn en controleer voor elke knip of er onder je schaar nog groen blad zit.',
        effect: 'De plant loopt gegarandeerd weer fris en dicht uit.',
        tip: 'Laat onderaan altijd een kraag van groen blad zitten.'
      });

      targetShape = buildArcPoints(centerX, yMax - bh * 0.10, bw * 0.44, (yMax - domeTopY) * 0.85);

      removeZones = [[
        [xMin, yMin],
        [xMax, yMin],
        [xMax, domeSideY],
        [centerX, domeTopY],
        [xMin, domeSideY]
      ]];

      summaryNote = `Halfheester herkend · Bolle koepellijn geplaatst met veilige marge boven het oude hout`;
      break;
    }

    case 'climber_spur': {
      // Klimroos / Druif: hoofdtakken behouden, zijscheuten terug op 2-3 ogen
      const rows = intensity === 'light' ? [0.28, 0.56] : [0.24, 0.48, 0.72];
      rows.forEach((rf, idx) => {
        const y = clamp(yMin + bh * rf, 0.12, 0.86);
        const sideX = idx % 2 === 0 ? xMin + bw * 0.28 : xMax - bw * 0.28;
        const span = clamp(bw * 0.12, 0.06, 0.11);
        addCut({
          type: 'primary',
          x1: clamp(sideX - span, 0.06, 0.94),
          y1: y - 0.025,
          x2: clamp(sideX + span, 0.06, 0.94),
          y2: y + 0.025,
          title: `Zijscheuten laag ${idx + 1} inkorten op 2–3 ogen`,
          reason: 'De lange hoofdtakken zorgen voor de hoogte en breedte; de bloemen of druiventrossen groeien op de korte zijscheuten die daarop ontstaan.',
          howTo: 'Laat de dikke gesteltak heel en knip alle eenjarige zijtakjes die ervan af groeien terug tot 2 à 3 gezonde ogen (ca. 5–10 cm van de hoofdtak).',
          effect: 'De plant geeft langs de hele lengte bloemen of vruchten in plaats van alleen helemaal bovenin.',
          tip: 'Bind lange hoofdtakken zo horizontaal mogelijk aan voor maximale bloei of vruchtzetting.'
        });
      });

      addCut({
        type: 'secondary',
        x1: clamp(centerX - bw * 0.10, 0.08, 0.92),
        y1: clamp(yMax - bh * 0.14, 0.45, 0.93),
        x2: clamp(centerX + bw * 0.10, 0.08, 0.92),
        y2: clamp(yMax - bh * 0.10, 0.48, 0.95),
        title: '1 oudste, verhoutte tak verjongen',
        reason: 'Na een paar jaar raken de alleroudste hoofdtakken uitgeput en kaal onderaan.',
        howTo: 'Alleen als de plant te dicht wordt: knip één heel oude, dikke hoofdtak laag bij de grond weg en leid een jonge scheut op die plek.',
        effect: 'De klimplant blijft jong, vitaal en rijk bloeien van onder tot boven.',
        tip: plant.angleAdvice
      });

      summaryNote = `Klimstructuur geanalyseerd · Snoeilijnen gericht op zijscheuten (gesteltakken blijven behouden)`;
      break;
    }

    case 'berry_cane': {
      // Zwarte bes, Zomerframboos, Braam, Taybes, Jostabes, Vlierbes:
      // Oude / afgedragen takken vlak bij de grond weg, jonge scheuten sparen!
      const baseCutY = clamp(yMax - bh * (0.14 + intFactor * 0.2), yMin + bh * 0.58, yMax - 0.05);
      const caneCount = intensity === 'light' ? 2 : intensity === 'heavy' ? 4 : 3;
      const baseStems = sampleStemsAtHeight(baseCutY, caneCount);

      baseStems.forEach((st, idx) => {
        const span = clamp(bw * 0.072, 0.04, 0.072);
        const tilt = idx % 2 === 0 ? -0.014 : 0.014;
        addCut({
          type: 'primary',
          x1: clamp(st.x - span, 0.06, 0.94),
          y1: clamp(baseCutY + tilt, 0.45, 0.94),
          x2: clamp(st.x + span, 0.06, 0.94),
          y2: clamp(baseCutY - tilt, 0.45, 0.94),
          title: `Oude / afgedragen stengel #${idx + 1} laag bij de grond weg`,
          reason: `Bij de ${plant.name.toLowerCase()} haal je de donkere, oudste of al afgedragen takken helemaal onderaan weg zodat jonge, lichtere scheuten volop zon en voeding krijgen.`,
          howTo: 'Zoek de dikste, donkerste of vertakte oude tak bij de basis en knip hem zo laag mogelijk (op ca. 5 cm boven de grond) helemaal weg.',
          effect: 'De struik verjongt continu vanaf de wortel en geeft grotere, sappigere bessen op de jonge scheuten.',
          tip: 'Laat de frisse, gladde eenjarige scheuten staan — daar groeit je volgende oogst aan!'
        });
      });

      // Kruisende / zwakke scheuten in het hart uitdunnen
      addCut({
        type: 'secondary',
        x1: clamp(centerX - bw * 0.11, 0.08, 0.92),
        y1: clamp(yMin + bh * 0.46, 0.22, 0.78),
        x2: clamp(centerX + bw * 0.09, 0.08, 0.92),
        y2: clamp(yMin + bh * 0.54, 0.26, 0.82),
        title: 'Zwakke & kruisende takjes in het hart uitdunnen',
        reason: 'Dunne, slappe scheuten en takjes die naar binnen groeien geven kleine bessen en verhogen de kans op schimmel en meeldauw.',
        howTo: 'Knip dunne, zwakke sprieten en tegen elkaar schurende twijgen helemaal weg bij de basis of aanhechting.',
        effect: 'Wind en zon bereiken de hele struik, waardoor bessen beter rijpen en makkelijker te plukken zijn.',
        tip: 'Houd ongeveer 5 tot 8 sterke, goed gespreide jonge scheuten over.'
      });

      // Optioneel: te hoog uitstekende toppen bijsturen (vooral bij framboos/braam/vlier)
      if (topPeaks.length > 0 && intensity !== 'light') {
        const p = topPeaks[0];
        addCut({
          type: 'secondary',
          x1: clamp(p.x - 0.065, 0.06, 0.94),
          y1: clamp(p.y + bh * 0.09, 0.08, 0.55),
          x2: clamp(p.x + 0.065, 0.06, 0.94),
          y2: clamp(p.y + bh * 0.07, 0.08, 0.55),
          title: 'Alleen te ver uitstekende top bijsturen (optioneel)',
          reason: 'Alleen als een rank of stengel ver boven het rek of plukhoogte uitsteekt, kun je het uiterste puntje innemen.',
          howTo: 'Knip bij zwarte bes NIET alle jonge toppen in; kort bij zomerframboos of braam in februari eventueel enkel de bovenste 10–15 cm boven een gezonde knop in.',
          effect: 'De plant blijft netjes binnen het rek en makkelijk plukbaar zonder oogstverlies.',
          tip: plant.angleAdvice
        });
      }

      targetShape = buildArcPoints(centerX, yMin + bh * 0.54, bw * 0.44, bh * 0.42);
      removeZones = [];
      summaryNote = `Bessenstruik geanalyseerd · ${baseStems.length} lage verjongingssnedes op oud hout (jonge scheuten sparen)`;
      break;
    }

    case 'ornamental_min':
    default: {
      // Japanse esdoorn, Magnolia, Krentenboompje: minimale, respectvolle vormsnoei
      const crownMidY = (yMin + crownBaseY) / 2;

      addCut({
        type: 'primary',
        x1: clamp(centerX - bw * 0.11, 0.08, 0.92),
        y1: clamp(crownMidY - bh * 0.03, 0.15, 0.80),
        x2: clamp(centerX + bw * 0.08, 0.08, 0.92),
        y2: clamp(crownMidY + bh * 0.06, 0.18, 0.84),
        title: 'Dode & schurende takken in het hart weg',
        reason: `De ${plant.name.toLowerCase()} groeit van nature in een sierlijke, open vorm. Te veel snoeien verstoort dat karakter en veroorzaakt lelijke waterloten.`,
        howTo: 'Knip enkel dode (grijze, broze) twijgen en takken die tegen een andere tak aan schuren terug tot op de eerstvolgende gezonde vertakking.',
        effect: 'De natuurlijke kroon blijft gezond en luchtig zonder verlies van sierwaarde.',
        tip: 'Minder is meer — knip nooit de hele buitenkant rond als een bol.'
      });

      if (topPeaks.length > 0) {
        const p = topPeaks[0];
        addCut({
          type: 'secondary',
          x1: clamp(p.x - 0.06, 0.06, 0.94),
          y1: clamp(p.y + bh * 0.10, 0.10, 0.65),
          x2: clamp(p.x + 0.06, 0.06, 0.94),
          y2: clamp(p.y + bh * 0.08, 0.10, 0.65),
          title: 'Enkele storende uitschieter corrigeren (optioneel)',
          reason: 'Soms schiet één enkele tak te ver buiten het natuurlijke silhouet uit.',
          howTo: 'Volg deze tak iets terug de kroon in tot een naar buiten wijzende zijtak en knip hem vlak boven die splitsing af.',
          effect: 'Het silhouet komt weer mooi in evenwicht zonder dat er een kale stomp zichtbaar blijft.',
          tip: 'Knip altijd terug op een vertakking, niet halverwege een kale tak.'
        });
      }

      addCut({
        type: 'secondary',
        x1: clamp(trunkX - bw * 0.16, 0.08, 0.90),
        y1: clamp(crownBaseY + bh * 0.05, 0.35, 0.92),
        x2: clamp(trunkX + bw * 0.16, 0.10, 0.92),
        y2: clamp(crownBaseY + bh * 0.08, 0.38, 0.94),
        title: 'Licht opkronen (optioneel)',
        reason: 'Door de allerlaagste twijgen weg te halen komt de mooie stamstructuur beter tot zijn recht en blijft er loop- of maairuimte over.',
        howTo: 'Knip alleen de laagste dunne zijtakjes vlak buiten de takkraag weg; verwijder per jaar niet meer dan 10–15% van de totale kroon.',
        effect: 'Een verzorgde, open basis met blijvend natuurlijk karakter.',
        tip: 'Check de snoeikalender zodat je niet tijdens de vroege sapstroom snoeit.'
      });

      targetShape = buildArcPoints(centerX, crownMidY + bh * 0.05, bw * 0.47, (crownBaseY - yMin) * 0.56);

      summaryNote = `Siervorm herkend · Spaarzame onderhoudssnoei (natuurlijke vorm blijft behouden)`;
      break;
    }
  }

  return { cuts, targetShape, removeZones, summaryNote };
}

function buildArcPoints(cx, cy, rx, ry, steps = 18) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const angle = Math.PI + (i / steps) * Math.PI; // 180° -> 360° (bovenboog)
    pts.push([
      clamp(cx + Math.cos(angle) * rx, 0.04, 0.96),
      clamp(cy + Math.sin(angle) * ry, 0.04, 0.96)
    ]);
  }
  return pts;
}
