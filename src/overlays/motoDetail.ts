import { SLIDES, type BikeModel } from '../data/halven';
import type { HeroController } from '../hero/carousel';

export interface MotoDetailDeps {
  hero: HeroController;
  onBeforeOpen?: () => void;
  onActiveBikeChange?: () => void;
  onOpenSpecs: (slideIdx: number) => void;
  onOpenContact: (slideIdx: number) => void;
}

export interface MotoDetailController {
  open: (slideIdx: number, sourceRect?: DOMRect | null, triggerEl?: HTMLElement | null) => void;
  close: (skipReturnFlight?: boolean) => void;
  isOpen: () => boolean;
}

export function initMotoDetailPage(deps: MotoDetailDeps): MotoDetailController {
  const { hero, onBeforeOpen, onActiveBikeChange, onOpenSpecs, onOpenContact } = deps;

  const pageOverlay = document.getElementById('moto-detail-page') as HTMLElement;
  const pageSheet = pageOverlay.querySelector<HTMLElement>('.page-sheet') as HTMLElement;
  const backdrop = pageOverlay.querySelector<HTMLElement>('.overlay-backdrop') as HTMLElement;
  const bgLayer = document.getElementById('detail-bg-layer') as HTMLElement;
  const topbarEl = document.getElementById('detail-topbar') as HTMLElement;
  const stageWashEl = document.getElementById('detail-stage-wash') as HTMLElement;
  const belowEl = document.getElementById('detail-below') as HTMLElement;
  const navSwitcher = document.getElementById('detail-model-nav') as HTMLElement;
  const bikeCanvas = document.getElementById('detail-bike-canvas') as HTMLCanvasElement;
  const bikeFallbackImg = document.getElementById('detail-bike-fallback') as HTMLImageElement;

  const kickerEl = document.getElementById('detail-kicker') as HTMLElement;
  const titleEl = document.getElementById('detail-title') as HTMLElement;
  const paintSwatchEl = document.getElementById('detail-paint-swatch') as HTMLElement;
  const paintPriceEl = document.getElementById('detail-paint-price') as HTMLElement;
  const summaryEl = document.getElementById('detail-summary') as HTMLElement;
  const copyColEl = document.getElementById('detail-hero-copy') as HTMLElement;

  const kpiEngineEl = document.getElementById('detail-kpi-engine') as HTMLElement;
  const kpiPowerEl = document.getElementById('detail-kpi-power') as HTMLElement;
  const kpiTorqueEl = document.getElementById('detail-kpi-torque') as HTMLElement;
  const kpiWeightEl = document.getElementById('detail-kpi-weight') as HTMLElement;
  const kpiSeatEl = document.getElementById('detail-kpi-seat') as HTMLElement;
  const kpiStripEl = document.getElementById('detail-kpi-strip') as HTMLElement;

  const highlightsEl = document.getElementById('detail-highlights') as HTMLElement;
  const modeTabsEl = document.getElementById('detail-mode-tabs') as HTMLElement;
  const modeThrottleEl = document.getElementById('detail-mode-throttle') as HTMLElement;
  const modeTractionEl = document.getElementById('detail-mode-traction') as HTMLElement;
  const modeAbsEl = document.getElementById('detail-mode-abs') as HTMLElement;
  const modeSuspensionEl = document.getElementById('detail-mode-suspension') as HTMLElement;
  const modeSummaryEl = document.getElementById('detail-mode-summary') as HTMLElement;

  const geoWheelbaseEl = document.getElementById('detail-geo-wheelbase') as HTMLElement;
  const geoSeatEl = document.getElementById('detail-geo-seat') as HTMLElement;
  const geoRangeEl = document.getElementById('detail-geo-range') as HTMLElement;
  const geoTopSpeedEl = document.getElementById('detail-geo-topspeed') as HTMLElement;
  const bottomCtaTitleEl = document.getElementById('detail-cta-title') as HTMLElement;

  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  let currentIdx = 0;
  let openState = false;
  let closingAnimationRunning = false;
  let lastTrigger: HTMLElement | null = null;
  let activeAnimations: Animation[] = [];

  function cancelRunningAnimations(): void {
    for (const anim of activeAnimations) {
      try {
        anim.cancel();
      } catch {
        // ignore finished animation
      }
    }
    activeAnimations = [];
  }

  // Build single-line text links in the 3-zone top bar
  SLIDES.forEach((slide, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'detail-nav-link';
    btn.textContent = slide.modelName;
    btn.addEventListener('click', () => {
      if (idx === currentIdx || closingAnimationRunning) return;
      switchModelInsidePage(idx);
    });
    navSwitcher.appendChild(btn);
  });

  // Scroll progress bar & section reveal observer inside detail sheet
  let scrollRaf: number | null = null;
  const updateScrollProgress = () => {
    scrollRaf = null;
    const maxScroll = Math.max(0, pageSheet.scrollHeight - pageSheet.clientHeight);
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, pageSheet.scrollTop / maxScroll)) : 0;
    pageSheet.style.setProperty('--scroll-p', progress.toFixed(4));
  };

  pageSheet.addEventListener(
    'scroll',
    () => {
      if (scrollRaf === null) {
        scrollRaf = requestAnimationFrame(updateScrollProgress);
      }
    },
    { passive: true },
  );

  const revealObserver =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            let stagger = 0;
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              const el = entry.target as HTMLElement;
              el.style.transitionDelay = `${Math.min(stagger * 55, 220)}ms`;
              el.classList.remove('reveal-pending');
              revealObserver?.unobserve(el);
              stagger++;
            }
          },
          { root: pageSheet, threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
        )
      : null;

  function prepareScrollReveals(): void {
    pageSheet.scrollTop = 0;
    pageSheet.style.setProperty('--scroll-p', '0');
    const reduce = reducedMotionMQ.matches;
    const vh = window.innerHeight || 800;
    const targets = Array.from(pageSheet.querySelectorAll<HTMLElement>('[data-scroll-reveal]'));

    for (const el of targets) {
      el.style.transitionDelay = '0ms';
      if (reduce || !revealObserver) {
        el.classList.remove('reveal-pending');
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.92) {
        el.classList.remove('reveal-pending');
        revealObserver.unobserve(el);
      } else {
        el.classList.add('reveal-pending');
        revealObserver.observe(el);
      }
    }
    requestAnimationFrame(updateScrollProgress);
  }

  function renderRideMode(model: BikeModel, modeIdx: number): void {
    const mode = model.rideModes[modeIdx] ?? model.rideModes[0];
    const buttons = modeTabsEl.querySelectorAll<HTMLButtonElement>('.seg-btn');
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', i === modeIdx ? 'true' : 'false');
    });
    modeThrottleEl.textContent = mode.throttle;
    modeTractionEl.textContent = mode.traction;
    modeAbsEl.textContent = mode.abs;
    modeSuspensionEl.textContent = mode.suspension;
    modeSummaryEl.textContent = mode.summary;
  }

  function drawBikeIntoStage(model: BikeModel): void {
    const srcCanvas = hero.getBikeCanvas(model.index);
    const ctx = bikeCanvas.getContext('2d');
    if (srcCanvas && ctx) {
      bikeCanvas.hidden = false;
      bikeFallbackImg.hidden = true;
      ctx.clearRect(0, 0, bikeCanvas.width, bikeCanvas.height);
      ctx.drawImage(srcCanvas, 0, 0, bikeCanvas.width, bikeCanvas.height);
    } else {
      bikeCanvas.hidden = true;
      bikeFallbackImg.hidden = false;
      bikeFallbackImg.src = model.imageUrl;
      bikeFallbackImg.alt = `${model.year} ${model.modelName} studio side profile`;
    }
  }

  function populateModel(slideIdx: number): void {
    currentIdx = ((slideIdx % SLIDES.length) + SLIDES.length) % SLIDES.length;
    const model = SLIDES[currentIdx];
    const [r, g, b] = model.rgb;

    pageOverlay.style.setProperty('--accent-paint', model.hex);
    pageSheet.style.setProperty('--accent-paint', model.hex);

    const topC = `rgb(${Math.round(r * 0.64)}, ${Math.round(g * 0.64)}, ${Math.round(b * 0.64)})`;
    const midC = `rgb(${r}, ${g}, ${b})`;
    const lowC = `rgb(${Math.round(r + (250 - r) * 0.88)}, ${Math.round(g + (250 - g) * 0.88)}, ${Math.round(b + (250 - b) * 0.88)})`;
    stageWashEl.style.background = `linear-gradient(180deg, ${topC} 0%, ${midC} 44%, ${lowC} 92%, #fafafa 100%)`;

    const navBtns = navSwitcher.querySelectorAll<HTMLButtonElement>('.detail-nav-link');
    navBtns.forEach((btn, idx) => {
      btn.setAttribute('aria-current', idx === currentIdx ? 'page' : 'false');
    });

    kickerEl.textContent = `${model.year} ${model.manufacturer} · ${model.category} · ${model.origin}`;
    titleEl.textContent = model.modelName;
    paintSwatchEl.style.backgroundColor = model.hex;
    paintPriceEl.textContent = `${model.name} · ${model.msrp}`;
    summaryEl.textContent = model.summary;

    kpiEngineEl.textContent = model.heroSpecs.engineLayout;
    kpiPowerEl.textContent = model.peakOutput;
    kpiTorqueEl.textContent = model.peakTorque;
    kpiWeightEl.textContent = model.wetWeight;
    kpiSeatEl.textContent = model.seatHeight;

    // 01. Engineering Highlights
    const hlFrag = document.createDocumentFragment();
    for (const item of model.engineeringHighlights) {
      const card = document.createElement('article');
      card.className = 'detail-highlight-item';
      card.setAttribute('data-scroll-reveal', '');

      const headRow = document.createElement('div');
      headRow.className = 'detail-highlight-head';
      const idxSpan = document.createElement('span');
      idxSpan.className = 'detail-highlight-num';
      idxSpan.textContent = item.indexLabel;
      const metricSpan = document.createElement('span');
      metricSpan.className = 'detail-highlight-metric';
      metricSpan.textContent = item.metric;
      headRow.append(idxSpan, metricSpan);

      const h4 = document.createElement('h4');
      h4.textContent = item.title;

      const p = document.createElement('p');
      p.textContent = item.description;

      card.append(headRow, h4, p);
      hlFrag.appendChild(card);
    }
    highlightsEl.replaceChildren(hlFrag);

    // 02. Interactive Ride Modes
    const modeFrag = document.createDocumentFragment();
    model.rideModes.forEach((m, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn';
      btn.textContent = m.name;
      btn.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      btn.addEventListener('click', () => renderRideMode(model, i));
      modeFrag.appendChild(btn);
    });
    modeTabsEl.replaceChildren(modeFrag);
    renderRideMode(model, 0);

    // 03. Proportions
    geoWheelbaseEl.textContent = model.wheelbase;
    geoSeatEl.textContent = model.seatHeight;
    geoRangeEl.textContent = model.heroSpecs.range;
    geoTopSpeedEl.textContent = model.heroSpecs.topSpeed;
    bottomCtaTitleEl.textContent = `Book the ${model.year} ${model.modelName} for a Private Studio Session`;

    drawBikeIntoStage(model);
  }

  function runStaggeredCopyEntrance(baseDelay = 90): void {
    if (reducedMotionMQ.matches || typeof Element.prototype.animate !== 'function') return;
    const copyChildren = Array.from(copyColEl.children) as HTMLElement[];
    copyChildren.forEach((child, i) => {
      const anim = child.animate(
        [
          { opacity: 0, transform: 'translate3d(0, 20px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: 500,
          delay: baseDelay + i * 50,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards',
        },
      );
      activeAnimations.push(anim);
    });

    const kpis = Array.from(kpiStripEl.children) as HTMLElement[];
    kpis.forEach((cell, i) => {
      const anim = cell.animate(
        [
          { opacity: 0, transform: 'translate3d(0, 16px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: 460,
          delay: baseDelay + 90 + i * 40,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards',
        },
      );
      activeAnimations.push(anim);
    });
  }

  function switchModelInsidePage(nextIdx: number): void {
    const dir = nextIdx > currentIdx ? 1 : -1;
    populateModel(nextIdx);
    hero.setSilentSlide(nextIdx);
    onActiveBikeChange?.();
    prepareScrollReveals();

    if (reducedMotionMQ.matches || typeof Element.prototype.animate !== 'function') return;

    cancelRunningAnimations();
    const targetVisual = bikeCanvas.hidden ? bikeFallbackImg : bikeCanvas;
    const bikeAnim = targetVisual.animate(
      [
        { opacity: 0, transform: `translate3d(${dir * 56}px, -8px, 0) scale(0.95)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
      ],
      {
        duration: 480,
        easing: 'cubic-bezier(0.19, 1, 0.22, 1)',
      },
    );
    activeAnimations.push(bikeAnim);

    const washAnim = stageWashEl.animate(
      [
        { opacity: 0.45 },
        { opacity: 1 },
      ],
      {
        duration: 360,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    );
    activeAnimations.push(washAnim);

    runStaggeredCopyEntrance(40);
  }

  function open(slideIdx: number, sourceRect?: DOMRect | null, triggerEl?: HTMLElement | null): void {
    if (closingAnimationRunning) return;
    cancelRunningAnimations();
    onBeforeOpen?.();

    lastTrigger = triggerEl || (document.activeElement as HTMLElement | null);
    openState = true;
    hero.setExternalPause(true);

    populateModel(slideIdx);
    pageOverlay.hidden = false;
    pageOverlay.classList.add('open');
    prepareScrollReveals();

    const focusTarget = pageOverlay.querySelector<HTMLElement>('.detail-close-btn, button');
    if (focusTarget) focusTarget.focus({ preventScroll: true });

    const reduce = reducedMotionMQ.matches || typeof Element.prototype.animate !== 'function';
    if (reduce) {
      hero.setDetailHandoff(null);
      return;
    }

    const activeVisual = bikeCanvas.hidden ? bikeFallbackImg : bikeCanvas;
    const destRect = activeVisual.getBoundingClientRect();

    // Fade backdrop, page background, topbar, and lower sections while the bike itself stays at opacity 1
    for (const layer of [backdrop, bgLayer, stageWashEl, topbarEl, belowEl]) {
      const anim = layer.animate(
        [
          { opacity: 0 },
          { opacity: 1 },
        ],
        {
          duration: layer === belowEl ? 440 : 360,
          delay: layer === belowEl ? 70 : 0,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        },
      );
      activeAnimations.push(anim);
    }

    // Shared-element FLIP flight from hero bike quad to detail studio stage with zero opacity dip
    if (sourceRect && sourceRect.width > 10 && destRect.width > 10) {
      hero.setDetailHandoff(currentIdx);
      const dx = sourceRect.left + sourceRect.width * 0.5 - (destRect.left + destRect.width * 0.5);
      const dy = sourceRect.top + sourceRect.height * 0.5 - (destRect.top + destRect.height * 0.5);
      const sx = sourceRect.width / destRect.width;
      const sy = sourceRect.height / destRect.height;

      const flyAnim = activeVisual.animate(
        [
          { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
        ],
        {
          duration: 580,
          easing: 'cubic-bezier(0.19, 1, 0.22, 1)',
        },
      );
      activeAnimations.push(flyAnim);
      flyAnim.onfinish = () => {
        if (openState && !closingAnimationRunning) {
          hero.setDetailHandoff(null);
        }
      };
    } else {
      const zoomAnim = activeVisual.animate(
        [
          { opacity: 0, transform: 'translate3d(0, 24px, 0) scale(0.92)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        ],
        {
          duration: 540,
          easing: 'cubic-bezier(0.19, 1, 0.22, 1)',
        },
      );
      activeAnimations.push(zoomAnim);
    }

    runStaggeredCopyEntrance(90);
  }

  function finishCloseCleanup(): void {
    openState = false;
    closingAnimationRunning = false;
    pageOverlay.classList.remove('open');
    pageOverlay.hidden = true;
    hero.setDetailHandoff(null);
    hero.setExternalPause(false);
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  function close(skipReturnFlight = false): void {
    if (!openState || closingAnimationRunning) return;
    cancelRunningAnimations();

    // Ensure hero center matches the motorcycle currently viewed on detail page
    if (hero.getCurrentSlideIndex() !== currentIdx) {
      hero.setSilentSlide(currentIdx);
      onActiveBikeChange?.();
    }

    const reduce = reducedMotionMQ.matches || typeof Element.prototype.animate !== 'function';
    if (reduce || skipReturnFlight) {
      finishCloseCleanup();
      return;
    }

    closingAnimationRunning = true;
    const activeVisual = bikeCanvas.hidden ? bikeFallbackImg : bikeCanvas;
    const targetRect = hero.getBikeScreenRect(currentIdx);

    if (pageSheet.scrollTop > 0) {
      pageSheet.scrollTop = 0;
    }
    const fromRect = activeVisual.getBoundingClientRect();

    if (targetRect && targetRect.width > 10 && fromRect.width > 10) {
      hero.setDetailHandoff(currentIdx);
      const dx = targetRect.left + targetRect.width * 0.5 - (fromRect.left + fromRect.width * 0.5);
      const dy = targetRect.top + targetRect.height * 0.5 - (fromRect.top + fromRect.height * 0.5);
      const sx = targetRect.width / fromRect.width;
      const sy = targetRect.height / fromRect.height;

      const returnBikeAnim = activeVisual.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
          { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` },
        ],
        {
          duration: 430,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        },
      );
      activeAnimations.push(returnBikeAnim);
    }

    for (const layer of [copyColEl, belowEl, topbarEl, stageWashEl, bgLayer, backdrop]) {
      const anim = layer.animate(
        [
          { opacity: 1 },
          { opacity: 0 },
        ],
        {
          duration: layer === copyColEl || layer === belowEl ? 220 : 380,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          fill: 'forwards',
        },
      );
      activeAnimations.push(anim);
    }

    const lastAnim = activeAnimations[activeAnimations.length - 1];
    if (lastAnim) {
      lastAnim.onfinish = () => {
        cancelRunningAnimations();
        finishCloseCleanup();
      };
    } else {
      finishCloseCleanup();
    }
  }

  pageOverlay.querySelectorAll('[data-close-detail]').forEach((el) => {
    el.addEventListener('click', () => close(false));
  });

  document.getElementById('detail-to-specs')?.addEventListener('click', () => {
    const idx = currentIdx;
    close(true);
    onOpenSpecs(idx);
  });

  document.getElementById('detail-to-contact')?.addEventListener('click', () => {
    const idx = currentIdx;
    close(true);
    onOpenContact(idx);
  });

  document.getElementById('detail-hero-contact')?.addEventListener('click', () => {
    const idx = currentIdx;
    close(true);
    onOpenContact(idx);
  });

  document.getElementById('detail-bottom-specs')?.addEventListener('click', () => {
    const idx = currentIdx;
    close(true);
    onOpenSpecs(idx);
  });

  document.getElementById('detail-bottom-contact')?.addEventListener('click', () => {
    const idx = currentIdx;
    close(true);
    onOpenContact(idx);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openState) {
      e.preventDefault();
      close(false);
    }
  });

  return {
    open,
    close,
    isOpen: () => openState,
  };
}
