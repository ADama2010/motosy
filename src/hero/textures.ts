import {
  BIKE_TEX_GROUND,
  BIKE_TEX_LEFT,
  BIKE_TEX_W,
  SLIDES,
  TEX_H,
  TEX_W,
} from '../data/halven';
import { clamp } from './math';

export interface LoadedAssets {
  bikeImages: Map<string, HTMLImageElement>;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

export async function loadAllBikeAssets(): Promise<LoadedAssets> {
  const entries = await Promise.all(
    SLIDES.map(async (slide) => {
      try {
        const img = await loadImage(slide.imageUrl);
        return [slide.imageUrl, img] as const;
      } catch {
        return [slide.imageUrl, null] as const;
      }
    }),
  );

  const bikeImages = new Map<string, HTMLImageElement>();
  for (const [url, img] of entries) {
    if (img) bikeImages.set(url, img);
  }

  return { bikeImages };
}

function drawEllipticalShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  grad.addColorStop(0, `rgba(10,7,10,${alpha})`);
  grad.addColorStop(0.45, `rgba(10,7,10,${alpha * 0.55})`);
  grad.addColorStop(1, 'rgba(10,7,10,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function composeTextureCanvas(
  cropCanvas: HTMLCanvasElement,
  sw: number,
  sh: number,
  rearTyreRatio = 0.165,
  frontTyreRatio = 0.835,
): HTMLCanvasElement {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = TEX_W;
  texCanvas.height = TEX_H;
  const tctx = texCanvas.getContext('2d');
  if (!tctx) return texCanvas;

  const maxH = BIKE_TEX_GROUND - 24;
  const destW = Math.min(BIKE_TEX_W, maxH * (sw / sh));
  const destH = destW * (sh / sw);
  const destLeft = destW === BIKE_TEX_W ? BIKE_TEX_LEFT : 1024 - destW * 0.5;

  drawEllipticalShadow(tctx, 1024, 954, 1010, 58, 0.3);
  drawEllipticalShadow(tctx, 1024, 956, 720, 34, 0.26);
  drawEllipticalShadow(tctx, destLeft + rearTyreRatio * destW, 957, 300, 26, 0.85);
  drawEllipticalShadow(tctx, destLeft + frontTyreRatio * destW, 957, 300, 26, 0.85);

  tctx.imageSmoothingEnabled = true;
  tctx.imageSmoothingQuality = 'high';
  tctx.drawImage(cropCanvas, destLeft, BIKE_TEX_GROUND - destH, destW, destH);

  return texCanvas;
}

function extractStudioPhotoBike(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return work;

  wctx.drawImage(img, 0, 0, w, h);
  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;
  const mask = new Uint8Array(total); // 1 = transparent background

  const isExteriorBg = (idx: number, y: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const chroma = maxC - minC;
    if (y > h * 0.89) {
      return minC >= 198 && chroma <= 18;
    }
    return minC >= 224 && chroma <= 24;
  };

  const isInteriorWhite = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    return minC >= 246 && maxC - minC <= 8;
  };

  // BFS from outer borders to remove studio backdrop & subtle floor shadow
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x: number, y: number) => {
    const idx = y * w + x;
    if (mask[idx] === 0 && isExteriorBg(idx, y)) {
      mask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) pushIfBg(x - 1, y);
    if (x + 1 < w) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y + 1 < h) pushIfBg(x, y + 1);
  }

  // Flood enclosed studio pockets (spokes, brake rotors, frame cutouts) while preserving white decals & emblems
  const visitedHole = new Uint8Array(total);
  const compPixels: number[] = [];

  for (let i = 0; i < total; i++) {
    if (mask[i] !== 0 || visitedHole[i] !== 0 || !isInteriorWhite(i)) continue;

    head = 0;
    tail = 0;
    compPixels.length = 0;
    let saturatedPerimeter = 0;
    let totalPerimeter = 0;

    visitedHole[i] = 1;
    queue[tail++] = i;

    while (head < tail) {
      const idx = queue[head++];
      compPixels.push(idx);
      const x = idx % w;
      const y = (idx - x) / w;

      const checkNeighbor = (nx: number, ny: number) => {
        const nIdx = ny * w + nx;
        if (mask[nIdx] === 1 || visitedHole[nIdx] === 1) return;
        const no = nIdx * 4;
        const nr = data[no];
        const ng = data[no + 1];
        const nb = data[no + 2];
        const nMin = Math.min(nr, ng, nb);
        const nMax = Math.max(nr, ng, nb);
        const nChroma = nMax - nMin;
        if (nMin >= 234 && nChroma <= 14) {
          visitedHole[nIdx] = 1;
          queue[tail++] = nIdx;
        } else {
          totalPerimeter++;
          if (nChroma > 30) saturatedPerimeter++;
        }
      };

      if (x > 0) checkNeighbor(x - 1, y);
      if (x + 1 < w) checkNeighbor(x + 1, y);
      if (y > 0) checkNeighbor(x, y - 1);
      if (y + 1 < h) checkNeighbor(x, y + 1);
    }

    // Keep white tank decals/roundels surrounded by paint, remove enclosed background holes
    const saturatedShare = totalPerimeter > 0 ? saturatedPerimeter / totalPerimeter : 0;
    if (saturatedShare < 0.25 && compPixels.length >= 6) {
      for (const pIdx of compPixels) {
        mask[pIdx] = 1;
      }
    }
  }

  // Apply transparency, decontaminate bright halo edges, and compute tight bounding box
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      if (mask[idx] === 1) {
        data[o + 3] = 0;
        continue;
      }

      const touchesBg =
        (x > 0 && mask[idx - 1] === 1) ||
        (x + 1 < w && mask[idx + 1] === 1) ||
        (y > 0 && mask[idx - w] === 1) ||
        (y + 1 < h && mask[idx + w] === 1);

      if (touchesBg) {
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const luma = (r + g + b) / 3;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        if (luma > 165 && chroma < 28) {
          const a = clamp((242 - luma) / 77, 0.05, 1);
          data[o] = clamp(Math.round((r - (1 - a) * 255) / a), 0, 255);
          data[o + 1] = clamp(Math.round((g - (1 - a) * 255) / a), 0, 255);
          data[o + 2] = clamp(Math.round((b - (1 - a) * 255) / a), 0, 255);
          data[o + 3] = Math.round(a * 255);
        }
      }

      if (data[o + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  wctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return composeTextureCanvas(work, w, h);
  }

  const sw = maxX - minX + 1;
  const sh = maxY - minY + 1;

  // Detect rear & front tyre contact ratios along bottom 3.5% of tight crop
  const bandTop = Math.max(minY, maxY - Math.max(4, Math.round(sh * 0.035)));
  const midX = minX + sw * 0.5;
  let rearSum = 0;
  let rearCount = 0;
  let frontSum = 0;
  let frontCount = 0;

  for (let y = bandTop; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 40) {
        if (x < midX) {
          rearSum += x - minX;
          rearCount++;
        } else {
          frontSum += x - minX;
          frontCount++;
        }
      }
    }
  }

  const rearRatio = rearCount > 0 ? clamp(rearSum / rearCount / sw, 0.1, 0.35) : 0.17;
  const frontRatio = frontCount > 0 ? clamp(frontSum / frontCount / sw, 0.65, 0.9) : 0.83;

  const crop = document.createElement('canvas');
  crop.width = sw;
  crop.height = sh;
  const cctx = crop.getContext('2d');
  if (cctx) {
    cctx.drawImage(work, minX, minY, sw, sh, 0, 0, sw, sh);
  }

  return composeTextureCanvas(crop, sw, sh, rearRatio, frontRatio);
}

export function buildBikeCanvases(assets: LoadedAssets): HTMLCanvasElement[] {
  return SLIDES.map((slide) => {
    const img = assets.bikeImages.get(slide.imageUrl);
    if (img) {
      return extractStudioPhotoBike(img);
    }
    const fallback = document.createElement('canvas');
    fallback.width = TEX_W;
    fallback.height = TEX_H;
    return fallback;
  });
}
