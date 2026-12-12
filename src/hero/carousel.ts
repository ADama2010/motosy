import {
  BIKE_TEX_W,
  GRADIENT_STOPS,
  LETTERS,
  MOVE_DURATION,
  SIDE_SCALE,
  SLIDES,
  TEX_ANCHOR_Y,
  TEX_H,
  TEX_W,
} from '../data/halven';
import { clamp, ease, inverseEase, mod4 } from './math';
import { BikeRenderer, type RenderQuad } from './renderer';
import { buildBikeCanvases, loadAllBikeAssets } from './textures';

interface HeroGeometry {
  W: number;
  H: number;
  dpr: number;
  tier: 'wide' | 'short' | 'tall';
  wordLeft: number;
  wordTop: number;
  wordW: number;
  wordH: number;
  bikeCx: number;
  bikeCy: number;
  bikeW: number;
  ground: number;
  step: number;
  arrowD: number;
  prevX: number;
  prevY: number;
  nextX: number;
  nextY: number;
}

interface MoveState {
  from: number;
  to: number;
  start: number;
  duration: number;
}

export interface HeroController {
  getCurrentSlideIndex: () => number;
  jumpToSlide: (slideIdx: number) => void;
  setSilentSlide: (slideIdx: number) => void;
  setExternalPause: (paused: boolean) => void;
  setDetailHandoff: (hiddenSlideIdx: number | null) => void;
  getBikeCanvas: (slideIdx: number) => HTMLCanvasElement | null;
  getBikeScreenRect: (slideIdx: number) => DOMRect | null;
}

export function initHeroCarousel(
  onSlideChange?: (idx: number) => void,
  onBikeClick?: (slideIdx: number, bikeRect: DOMRect | null) => void,
): HeroController {
  const hero = document.getElementById('hero') as HTMLElement;
  const dotsEl = document.getElementById('dots') as HTMLElement;
  const wordEl = document.getElementById('word') as HTMLElement;
  const wordSvg = document.getElementById('word-svg') as unknown as SVGSVGElement;
  const canvas = document.getElementById('bikes-canvas') as HTMLCanvasElement;
  const dragSurface = document.getElementById('drag-surface') as HTMLElement;
  const navEl = document.getElementById('nav') as HTMLElement;
  const prevBtn = document.getElementById('prev-btn') as HTMLButtonElement;
  const nextBtn = document.getElementById('next-btn') as HTMLButtonElement;
  const specPanel = document.getElementById('spec-panel') as HTMLElement;
  const liveStatus = document.getElementById('live-status') as HTMLElement;

  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionMQ.matches;

  let geom: HeroGeometry = {
    W: 1440,
    H: 810,
    dpr: 1,
    tier: 'wide',
    wordLeft: 22.5,
    wordTop: 159,
    wordW: 1357,
    wordH: 198.5,
    bikeCx: 710,
    bikeCy: 427,
    bikeW: 762,
    ground: 628,
    step: 776,
    arrowD: 36,
    prevX: 229,
    prevY: 433,
    nextX: 1197.5,
    nextY: 433,
  };

  let pos = 0;
  let move: MoveState | null = null;
  let queuedStep = 0;
  let settled = true;
  let rafId: number | null = null;
  let revealed = false;
  let fontReady = false;
  let texturesReady = false;
  let externalPaused = false;
  let handoffHiddenSlide: number | null = null;
  let bikeCanvasesCache: HTMLCanvasElement[] = [];
  let lastQuads: RenderQuad[] = [];

  const renderer = new BikeRenderer(
    canvas,
    () => {
      stopLoop();
    },
    () => {
      renderFrame();
    },
  );

  const drag = {
    pointerDown: false,
    pointerId: null as number | null,
    active: false,
    startX: 0,
    startY: 0,
    startPos: 0,
    interruptedTo: null as number | null,
    trail: [] as Array<{ x: number; t: number }>,
  };

  function mapRowToScreenY(row: number): number {
    const { wordTop, ground, H } = geom;
    let y: number;
    if (row <= 159) {
      y = (row / 159) * wordTop;
    } else if (row <= 628) {
      y = wordTop + ((row - 159) / (628 - 159)) * (ground - wordTop);
    } else {
      y = ground + ((row - 628) / (810 - 628)) * (H - ground);
    }
    return clamp(y, 0, H);
  }

  function paintBackground(currentPos: number): void {
    const base = Math.floor(currentPos);
    const frac = currentPos - base;
    const c0 = SLIDES[mod4(base)].rgb;
    const c1 = SLIDES[mod4(base + 1)].rgb;

    const r = c0[0] + (c1[0] - c0[0]) * frac;
    const g = c0[1] + (c1[1] - c0[1]) * frac;
    const b = c0[2] + (c1[2] - c0[2]) * frac;

    const stops: string[] = [];
    for (const [row, amount] of GRADIENT_STOPS) {
      let sr: number;
      let sg: number;
      let sb: number;
      if (amount < 0) {
        const k = 1 + amount;
        sr = Math.round(r * k);
        sg = Math.round(g * k);
        sb = Math.round(b * k);
      } else {
        sr = Math.round(r + (255 - r) * amount);
        sg = Math.round(g + (255 - g) * amount);
        sb = Math.round(b + (255 - b) * amount);
      }
      stops.push(`rgb(${sr},${sg},${sb}) ${mapRowToScreenY(row).toFixed(1)}px`);
    }
    hero.style.background = `linear-gradient(to bottom, ${stops.join(', ')})`;
  }

  let activeCenterSlide = 0;

  function renderFrame(): void {
    paintBackground(pos);
    const roundedSlide = mod4(Math.round(pos));
    if (roundedSlide !== activeCenterSlide) {
      activeCenterSlide = roundedSlide;
      onSlideChange?.(roundedSlide);
    }
    if (!renderer.ready || renderer.contextLost) return;

    const { W, H, dpr, bikeCx, bikeCy, bikeW, step } = geom;
    const reach = Math.ceil((W * 0.5 + 0.4 * bikeW) / Math.max(1, step)) + 1;
    const centerIdx = Math.round(pos);
    const items: RenderQuad[] = [];

    for (let i = centerIdx - reach; i <= centerIdx + reach; i++) {
      const o = i - pos;
      const t = Math.min(1, Math.abs(o));
      const s = 1 + (SIDE_SCALE - 1) * t;
      const cx = bikeCx + o * step;
      const q = (bikeW * s) / BIKE_TEX_W;
      const quadW = TEX_W * q;
      const quadH = TEX_H * q;
      const left = cx - 1024 * q;
      const top = bikeCy - TEX_ANCHOR_Y * q;

      if (left + quadW < -20 || left > W + 20 || top + quadH < -20 || top > H + 20) {
        continue;
      }

      const sigma = 4.5 * (bikeW / 762) * t;
      items.push({
        slideIdx: mod4(i),
        dist: Math.abs(o),
        left,
        top,
        quadW,
        quadH,
        sigma,
      });
    }

    items.sort((a, b) => b.dist - a.dist);
    lastQuads = items;
    const visibleItems =
      handoffHiddenSlide === null
        ? items
        : items.filter((it) => !(it.slideIdx === handoffHiddenSlide && it.dist < 1.3));
    renderer.render(visibleItems, W, H, dpr);
  }

  function hitTestBike(clientX: number, clientY: number): RenderQuad | null {
    const heroRect = hero.getBoundingClientRect();
    const lx = clientX - heroRect.left;
    const ly = clientY - heroRect.top;
    // Iterate front-most quad first (lastQuads is sorted back-to-front)
    for (let k = lastQuads.length - 1; k >= 0; k--) {
      const q = lastQuads[k];
      const padX = 0.06 * q.quadW;
      const padTop = 0.08 * q.quadH;
      const padBottom = 0.05 * q.quadH;
      if (
        lx >= q.left + padX &&
        lx <= q.left + q.quadW - padX &&
        ly >= q.top + padTop &&
        ly <= q.top + q.quadH - padBottom
      ) {
        return q;
      }
    }
    return null;
  }

  function toViewportRect(q: RenderQuad): DOMRect {
    const heroRect = hero.getBoundingClientRect();
    return new DOMRect(heroRect.left + q.left, heroRect.top + q.top, q.quadW, q.quadH);
  }

  function computeLayout(): void {
    const W = hero.clientWidth || window.innerWidth;
    const H = hero.clientHeight || window.innerHeight;
    if (!W || !H) return;

    const ratio = W / H;
    let tier: 'wide' | 'short' | 'tall' = 'wide';
    if (ratio < 1.2) tier = 'tall';
    else if (H <= 500 || W < 900) tier = 'short';

    const isCols3 = (tier === 'tall' && W >= 560) || (tier === 'short' && W < 840);
    const isNarrow = tier === 'tall' && W < 360;
    const isRoomy = tier === 'tall' && W < 560 && H >= 720;
    const isTablet = tier === 'tall' && W >= 580 && H >= 900;

    hero.classList.remove('tier-wide', 'tier-short', 'tier-tall', 'cols-3', 'narrow', 'roomy', 'tablet');
    hero.classList.add(`tier-${tier}`);
    if (isCols3) hero.classList.add('cols-3');
    if (isNarrow) hero.classList.add('narrow');
    if (isRoomy) hero.classList.add('roomy');
    if (isTablet) hero.classList.add('tablet');

    const cssU = tier === 'wide' ? Math.min(W / 1440, H / 810) : 1;
    hero.style.setProperty('--u', `${cssU}px`);

    const panelTop = specPanel.offsetTop;

    let wordLeft: number;
    let wordTop: number;
    let wordW: number;
    let wordH: number;
    let bikeCx: number;
    let bikeCy: number;
    let bikeW: number;
    let ground: number;
    let step: number;
    let prevX: number;
    let prevY: number;
    let nextX: number;
    let nextY: number;
    let arrowD: number;

    if (tier === 'wide') {
      const u = cssU;
      const ox = W / 2 - 720 * u;
      let oy = (H - 810 * u) * 0.5;
      const room = panelTop - 8 - (oy + 628 * u);
      if (room < 0) oy += room;

      wordLeft = ox + 22.5 * u;
      wordTop = oy + 159 * u;
      wordW = 1357 * u;
      wordH = 198.5 * u;

      bikeCx = ox + 710 * u;
      bikeCy = oy + 427 * u;
      bikeW = 762 * u;
      ground = oy + 628 * u;
      step = 776 * u;

      arrowD = Math.max(28, 36 * u);
      prevX = ox + 229 * u;
      prevY = oy + 433 * u;
      nextX = ox + 1197.5 * u;
      nextY = oy + 433 * u;
    } else if (tier === 'short') {
      const navBottom = 46;
      const band = panelTop - navBottom;
      const u = Math.min(W / 1440, (band - 10) / 478);
      const ox = W / 2 - 720 * u;
      const oy = 46 + (band - 478 * u) / 2 - 150 * u;

      wordLeft = ox + 22.5 * u;
      wordTop = oy + 159 * u;
      wordW = 1357 * u;
      wordH = 198.5 * u;

      bikeCx = ox + 710 * u;
      bikeCy = oy + 427 * u;
      bikeW = 762 * u;
      ground = oy + 628 * u;
      step = 776 * u;

      arrowD = Math.max(28, 36 * u);
      prevX = ox + 229 * u;
      prevY = oy + 433 * u;
      nextX = ox + 1197.5 * u;
      nextY = oy + 433 * u;
    } else {
      const navBottom = isTablet ? 84 : 58;
      const band = panelTop - navBottom;
      const wordK = (W - 14) / 1357;
      const baseBikeW = 0.92 * W;
      const overlap = 0.34 * 198.5 * wordK;
      const baseBikeH = 0.527 * baseBikeW;
      arrowD = isTablet ? 54 : H >= 720 ? 44 : 38;
      const gap = 12 + arrowD;
      const k = Math.min(1, (band - 16 - gap) / (overlap + baseBikeH));
      const top = navBottom + (band - (overlap + baseBikeH) * k - gap) / 2;

      wordW = 1357 * wordK * k;
      wordH = 198.5 * wordK * k;
      wordLeft = (W - wordW) * 0.5;
      wordTop = top;

      bikeW = baseBikeW * k;
      bikeCx = W * 0.5;
      bikeCy = top + overlap * k + baseBikeH * k * 0.5;
      ground = top + (overlap + baseBikeH) * k;
      step = W * 0.5 - 0.022 * W + bikeW * SIDE_SCALE * 0.5;

      const arrowY = ground + 12 + arrowD * 0.5;
      prevX = W * 0.5 - 0.85 * arrowD;
      prevY = arrowY;
      nextX = W * 0.5 + 0.85 * arrowD;
      nextY = arrowY;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(W * dpr);
    const bh = Math.round(H * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }

    geom = {
      W,
      H,
      dpr,
      tier,
      wordLeft,
      wordTop,
      wordW,
      wordH,
      bikeCx,
      bikeCy,
      bikeW,
      ground,
      step,
      arrowD,
      prevX,
      prevY,
      nextX,
      nextY,
    };

    wordEl.style.left = `${wordLeft}px`;
    wordEl.style.top = `${wordTop}px`;
    wordEl.style.width = `${wordW}px`;
    wordEl.style.height = `${wordH}px`;

    prevBtn.style.left = `${prevX}px`;
    prevBtn.style.top = `${prevY}px`;
    prevBtn.style.width = `${arrowD}px`;
    prevBtn.style.height = `${arrowD}px`;

    nextBtn.style.left = `${nextX}px`;
    nextBtn.style.top = `${nextY}px`;
    nextBtn.style.width = `${arrowD}px`;
    nextBtn.style.height = `${arrowD}px`;

    const s = bikeW / 762;
    const tileW = Math.max(22, 45.4 * s);
    const tileH = Math.max(20, 41 * s);
    const bgX = (((W * 0.5 - tileW * 0.5) % tileW) + tileW) % tileW;
    const bgY = 31 * s - tileH * 0.5;
    dotsEl.style.height = `${Math.max(0, wordTop + 0.75 * wordH)}px`;
    dotsEl.style.backgroundSize = `${tileW}px ${tileH}px`;
    dotsEl.style.backgroundPosition = `${bgX}px ${bgY}px`;

    renderFrame();
  }

  function fitWordLetters(): void {
    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    if (!mctx) return;

    mctx.font = '450 100px "Albert Sans", Arial, sans-serif';
    const tMetric = mctx.measureText('T');
    const ascent = tMetric.actualBoundingBoxAscent || 72;
    const fontSize = (100 * 198.5) / ascent;

    mctx.font = `450 ${fontSize}px "Albert Sans", Arial, sans-serif`;
    const svgNS = 'http://www.w3.org/2000/svg';
    const frag = document.createDocumentFragment();

    for (const item of LETTERS) {
      const m = mctx.measureText(item.ch);
      const bbLeft = m.actualBoundingBoxLeft;
      const bbRight = m.actualBoundingBoxRight;
      const sx = (item.right - item.left) / (bbLeft + bbRight);
      const tx = item.left - 22.5 + bbLeft * sx;

      const textEl = document.createElementNS(svgNS, 'text');
      textEl.setAttribute('x', '0');
      textEl.setAttribute('y', '0');
      textEl.setAttribute('font-size', fontSize.toFixed(3));
      textEl.setAttribute('transform', `translate(${tx.toFixed(3)}, 198.5) scale(${sx.toFixed(6)}, 1)`);
      textEl.textContent = item.ch;
      frag.appendChild(textEl);
    }

    wordSvg.replaceChildren(frag);
  }

  function stopLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function announceSlide(idx: number): void {
    const s = SLIDES[mod4(idx)];
    liveStatus.textContent = `${s.modelName}, ${s.name}`;
  }

  function startMove(
    target: number,
    userInitiated = false,
    customStart: number | null = null,
    fromVal: number | null = null,
  ): void {
    if (userInitiated) announceSlide(target);
    onSlideChange?.(mod4(target));

    if (reducedMotion) {
      move = null;
      queuedStep = 0;
      pos = target;
      settled = true;
      stopLoop();
      renderFrame();
      return;
    }

    const from = fromVal !== null ? fromVal : pos;
    move = {
      from,
      to: target,
      start: customStart !== null ? customStart : performance.now(),
      duration: MOVE_DURATION,
    };
    settled = false;
    if (rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function tick(now: number): void {
    rafId = null;
    if (!move) {
      renderFrame();
      return;
    }
    const x = clamp((now - move.start) / move.duration, 0, 1);
    pos = move.from + (move.to - move.from) * ease(x);
    renderFrame();

    if (x >= 1) {
      pos = move.to;
      move = null;
      settled = true;
      renderFrame();
      onSlideChange?.(mod4(Math.round(pos)));

      if (queuedStep !== 0) {
        const stepDir = queuedStep;
        queuedStep = 0;
        startMove(Math.round(pos) + stepDir, true);
      }
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  function handleArrow(dir: number): void {
    if (drag.active) return;
    if (settled) {
      startMove(Math.round(pos) + dir, true);
    } else {
      queuedStep = dir;
    }
  }

  prevBtn.addEventListener('click', () => handleArrow(-1));
  nextBtn.addEventListener('click', () => handleArrow(1));

  dragSurface.addEventListener('pointerdown', (e) => {
    if (externalPaused) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (drag.pointerDown) return;

    drag.pointerDown = true;
    drag.pointerId = e.pointerId;
    drag.active = false;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.startPos = pos;
    drag.interruptedTo = move ? move.to : null;
    drag.trail = [{ x: e.clientX, t: performance.now() }];

    move = null;
    queuedStep = 0;
    settled = false;
    stopLoop();

    try {
      dragSurface.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture failure
    }
  });

  dragSurface.addEventListener('pointermove', (e) => {
    if (!drag.pointerDown) {
      if (!externalPaused && e.pointerType === 'mouse') {
        const hit = hitTestBike(e.clientX, e.clientY);
        dragSurface.classList.toggle('hover-bike', hit !== null);
      }
      return;
    }
    if (e.pointerId !== drag.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const now = performance.now();

    if (!drag.active) {
      if (Math.hypot(dx, dy) < 5) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        drag.pointerDown = false;
        drag.pointerId = null;
        settled = true;
        try {
          dragSurface.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        return;
      }
      drag.active = true;
      dragSurface.classList.add('dragging');
    }

    pos = drag.startPos - dx / Math.max(1, geom.step);
    drag.trail.push({ x: e.clientX, t: now });
    const cutoff = now - 90;
    while (drag.trail.length > 2 && drag.trail[0].t < cutoff) {
      drag.trail.shift();
    }
    renderFrame();
  });

  function finishDrag(e: PointerEvent, cancelled: boolean): void {
    if (!drag.pointerDown || e.pointerId !== drag.pointerId) return;

    const wasActive = drag.active;
    const interruptedTo = drag.interruptedTo;
    const now = performance.now();

    drag.pointerDown = false;
    drag.pointerId = null;
    drag.active = false;
    dragSurface.classList.remove('dragging');

    try {
      if (dragSurface.hasPointerCapture(e.pointerId)) {
        dragSurface.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    if (!wasActive) {
      const target = interruptedTo !== null ? interruptedTo : Math.round(pos);
      if (Math.abs(target - pos) < 0.001) {
        pos = target;
        settled = true;
        renderFrame();
        if (!cancelled) {
          const hit = hitTestBike(e.clientX, e.clientY);
          if (hit) {
            onBikeClick?.(hit.slideIdx, toViewportRect(hit));
          }
        }
      } else {
        const remaining = clamp(Math.abs(target - pos), 0, 1);
        const dir = Math.sign(target - pos) || 1;
        const virtualStart = now - inverseEase(1 - remaining) * MOVE_DURATION;
        startMove(target, false, virtualStart, target - dir);
      }
      return;
    }

    let speed = 0;
    const latest = drag.trail[drag.trail.length - 1];
    if (!cancelled && latest && now - latest.t < 90 && drag.trail.length >= 2) {
      const earliest = drag.trail[0];
      const dt = latest.t - earliest.t;
      if (dt > 0) speed = (latest.x - earliest.x) / dt;
    }

    let target = Math.round(pos);
    if (!cancelled && Math.abs(speed) > 0.45) {
      target = speed < 0 ? Math.ceil(pos) : Math.floor(pos);
    }

    announceSlide(target);
    onSlideChange?.(mod4(target));

    if (reducedMotion || Math.abs(target - pos) < 0.0005) {
      pos = target;
      settled = true;
      renderFrame();
      return;
    }

    const remaining = clamp(Math.abs(target - pos), 0, 1);
    const dir = Math.sign(target - pos) || 1;
    const virtualStart = now - inverseEase(1 - remaining) * MOVE_DURATION;
    startMove(target, false, virtualStart, target - dir);
  }

  dragSurface.addEventListener('pointerup', (e) => finishDrag(e, false));
  dragSurface.addEventListener('pointercancel', (e) => finishDrag(e, true));
  dragSurface.addEventListener('lostpointercapture', (e) => finishDrag(e, true));

  const wheel = {
    settleTimer: null as ReturnType<typeof setTimeout> | null,
    lastTime: 0,
    vel: 0,
    reducedAcc: 0,
  };

  dragSurface.addEventListener(
    'wheel',
    (e: WheelEvent) => {
      if (externalPaused || e.ctrlKey) return;
      e.preventDefault();

      const scale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1;
      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const delta = raw * scale;
      if (Math.abs(delta) < 0.01) return;

      if (reducedMotion) {
        wheel.reducedAcc += delta;
        if (Math.abs(wheel.reducedAcc) >= 60) {
          const dir = Math.sign(wheel.reducedAcc);
          wheel.reducedAcc = 0;
          startMove(Math.round(pos) + dir, true);
        }
        return;
      }

      const now = performance.now();
      const dt = wheel.lastTime > 0 ? Math.max(8, now - wheel.lastTime) : 16;
      wheel.lastTime = now;
      wheel.vel = -delta / dt;

      move = null;
      queuedStep = 0;
      settled = false;
      stopLoop();

      pos += delta / Math.max(1, geom.step * 1.15);
      renderFrame();

      if (wheel.settleTimer !== null) clearTimeout(wheel.settleTimer);
      wheel.settleTimer = setTimeout(() => {
        wheel.settleTimer = null;
        wheel.lastTime = 0;
        const settleNow = performance.now();
        let target = Math.round(pos);
        if (Math.abs(wheel.vel) > 0.65) {
          target = wheel.vel < 0 ? Math.ceil(pos) : Math.floor(pos);
        }
        wheel.vel = 0;
        announceSlide(target);
        onSlideChange?.(mod4(target));

        if (Math.abs(target - pos) < 0.0005) {
          pos = target;
          settled = true;
          renderFrame();
          return;
        }

        const remaining = clamp(Math.abs(target - pos), 0, 1);
        const dir = Math.sign(target - pos) || 1;
        const virtualStart = settleNow - inverseEase(1 - remaining) * MOVE_DURATION;
        startMove(target, false, virtualStart, target - dir);
      }, 140);
    },
    { passive: false },
  );

  reducedMotionMQ.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    if (reducedMotion && move) {
      pos = move.to;
      move = null;
      settled = true;
      stopLoop();
      renderFrame();
    }
  });

  function tryReveal(): void {
    if (revealed || !fontReady || !texturesReady) return;
    requestAnimationFrame(revealNow);
  }

  function revealNow(): void {
    if (revealed) return;
    revealed = true;
    hero.classList.remove('pending');

    if (!reducedMotion && typeof Element.prototype.animate === 'function') {
      const opts = (delay: number): KeyframeAnimationOptions => ({
        duration: 850,
        delay,
        easing: 'cubic-bezier(.22,1,.36,1)',
        fill: 'backwards',
      });

      const kf: Keyframe[] = [
        { opacity: 0, translate: '0 16px' },
        { opacity: 1, translate: '0 0' },
      ];

      wordEl.animate(kf, opts(0));
      canvas.animate(kf, opts(60));
      navEl.animate(kf, opts(120));
      prevBtn.animate(kf, opts(150));
      nextBtn.animate(kf, opts(150));
      specPanel.animate(kf, opts(150));
    }
  }

  computeLayout();
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => computeLayout());
    ro.observe(hero);
  } else {
    window.addEventListener('resize', computeLayout);
  }

  setTimeout(() => {
    if (!revealed) revealNow();
  }, 6000);

  const fontPromise =
    document.fonts && document.fonts.load
      ? document.fonts.load('450 100px "Albert Sans"').catch(() => [] as FontFace[])
      : Promise.resolve([] as FontFace[]);

  fontPromise.then((faces) => {
    if (faces && faces.length > 0) {
      fitWordLetters();
    }
    fontReady = true;
    computeLayout();
    tryReveal();
  });

  dragSurface.addEventListener('pointerleave', () => {
    dragSurface.classList.remove('hover-bike');
  });

  dragSurface.addEventListener('keydown', (e) => {
    if (externalPaused) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const idx = mod4(Math.round(pos));
      const quad = lastQuads.find((q) => q.slideIdx === idx && q.dist < 0.45) ?? null;
      onBikeClick?.(idx, quad ? toViewportRect(quad) : null);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleArrow(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleArrow(-1);
    }
  });

  loadAllBikeAssets()
    .then((assets) => {
      const canvases = buildBikeCanvases(assets);
      bikeCanvasesCache = canvases;
      renderer.init(canvases);
      texturesReady = true;
      renderFrame();
      tryReveal();
    })
    .catch(() => {
      texturesReady = true;
      tryReveal();
    });

  return {
    getCurrentSlideIndex: () => mod4(Math.round(pos)),
    jumpToSlide: (slideIdx: number) => {
      const currentMod = mod4(Math.round(pos));
      let diff = slideIdx - currentMod;
      if (diff > 2) diff -= 4;
      if (diff < -2) diff += 4;
      const targetPos = Math.round(pos) + diff;
      if (targetPos !== Math.round(pos) || !settled) {
        startMove(targetPos, true);
      }
    },
    setSilentSlide: (slideIdx: number) => {
      move = null;
      queuedStep = 0;
      settled = true;
      stopLoop();
      pos = slideIdx;
      renderFrame();
      onSlideChange?.(mod4(slideIdx));
    },
    setExternalPause: (paused: boolean) => {
      externalPaused = paused;
      if (paused) dragSurface.classList.remove('hover-bike');
    },
    setDetailHandoff: (hiddenSlideIdx: number | null) => {
      handoffHiddenSlide = hiddenSlideIdx;
      renderFrame();
    },
    getBikeCanvas: (slideIdx: number) => bikeCanvasesCache[mod4(slideIdx)] ?? null,
    getBikeScreenRect: (slideIdx: number) => {
      const modIdx = mod4(slideIdx);
      const quad = lastQuads.find((q) => q.slideIdx === modIdx && q.dist < 0.55)
        ?? lastQuads.find((q) => q.slideIdx === modIdx)
        ?? null;
      return quad ? toViewportRect(quad) : null;
    },
  };
}
