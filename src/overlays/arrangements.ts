import { SLIDES, type BikeModel } from '../data/halven';
import type { HeroController } from '../hero/carousel';

interface AvailabilitySlot {
  date: string;
  booked: number;
  capacity: number;
  available: number;
}

interface ArrangementDTO {
  ref: string;
  inquiryType: string;
  editionIndex: number;
  modelName?: string;
  editionName: string;
  editionHex: string;
  studio: string;
  preferredDate: string;
  name: string;
  email: string;
  notes: string;
  status: 'Confirmed' | 'Cancelled';
}

export interface OverlaysController {
  syncEditionUI: () => void;
  openSpecs: () => void;
  openContact: (mode?: 'new' | 'manage') => void;
  closeAll: () => void;
}

export function initOverlays(
  hero: HeroController,
  onOpenMotoDetail?: (slideIdx: number) => void,
): OverlaysController {
  const menuBtn = document.getElementById('menu-btn') as HTMLButtonElement;
  const contactBtn = document.getElementById('contact-btn') as HTMLButtonElement;
  const specsBtn = document.getElementById('specs-btn') as HTMLButtonElement;

  const menuDrawer = document.getElementById('menu-drawer') as HTMLElement;
  const specsPage = document.getElementById('specs-page') as HTMLElement;
  const contactPage = document.getElementById('contact-page') as HTMLElement;

  const menuEditionList = document.getElementById('menu-edition-list') as HTMLElement;
  const specsPaintSwitcher = document.getElementById('specs-paint-switcher') as HTMLElement;

  const contactFinishSwatch = document.getElementById('contact-finish-swatch') as HTMLElement;
  const contactFinishName = document.getElementById('contact-finish-name') as HTMLElement;

  const tabNewBtn = document.getElementById('tab-arr-new') as HTMLButtonElement;
  const tabManageBtn = document.getElementById('tab-arr-manage') as HTMLButtonElement;
  const newPanel = document.getElementById('arr-new-panel') as HTMLElement;
  const managePanel = document.getElementById('arr-manage-panel') as HTMLElement;

  const inquiryForm = document.getElementById('inquiry-form') as HTMLFormElement;
  const inquiryConfirm = document.getElementById('inquiry-confirm') as HTMLElement;
  const inqFinishSelect = document.getElementById('inq-finish') as HTMLSelectElement;
  const inqStudio = document.getElementById('inq-studio') as HTMLSelectElement;
  const inqDate = document.getElementById('inq-date') as HTMLSelectElement;
  const inqName = document.getElementById('inq-name') as HTMLInputElement;
  const inqEmail = document.getElementById('inq-email') as HTMLInputElement;
  const inqNotes = document.getElementById('inq-notes') as HTMLTextAreaElement;
  const inqSubmitBtn = document.getElementById('inq-submit-btn') as HTMLButtonElement;
  const errName = document.getElementById('err-name') as HTMLElement;
  const errEmail = document.getElementById('err-email') as HTMLElement;
  const errServer = document.getElementById('err-server') as HTMLElement;
  const availabilityNote = document.getElementById('availability-note') as HTMLElement;

  const lookupForm = document.getElementById('lookup-form') as HTMLFormElement;
  const lookupRef = document.getElementById('lookup-ref') as HTMLInputElement;
  const lookupEmail = document.getElementById('lookup-email') as HTMLInputElement;
  const lookupError = document.getElementById('lookup-error') as HTMLElement;
  const lookupResult = document.getElementById('lookup-result') as HTMLElement;
  const reschedStudio = document.getElementById('resched-studio') as HTMLSelectElement;
  const reschedDate = document.getElementById('resched-date') as HTMLSelectElement;
  const reschedBtn = document.getElementById('resched-btn') as HTMLButtonElement;
  const cancelArrBtn = document.getElementById('cancel-arr-btn') as HTMLButtonElement;
  const manageFeedback = document.getElementById('manage-feedback') as HTMLElement;

  const contactFinishNote = contactPage.querySelector('.selected-finish-bar .edition-code') as HTMLElement;
  const specRangeEl = document.getElementById('spec-range') as HTMLElement;
  const specSpeedEl = document.getElementById('spec-speed') as HTMLElement;
  const specAccelEl = document.getElementById('spec-accel') as HTMLElement;
  const specCoolingEl = document.getElementById('spec-cooling') as HTMLElement;
  const specEngineEl = document.getElementById('spec-engine') as HTMLElement;
  const specSeatsEl = document.getElementById('spec-seats') as HTMLElement;

  const specsModelKicker = document.getElementById('specs-model-kicker') as HTMLElement;
  const specsPageTitle = document.getElementById('specs-page-title') as HTMLElement;
  const specsPageSubtitle = document.getElementById('specs-page-subtitle') as HTMLElement;
  const specsCtaTitle = document.getElementById('specs-cta-title') as HTMLElement;
  const specsSectionsEl = document.getElementById('specs-sections') as HTMLElement;
  const kpiEngineEl = document.getElementById('kpi-engine') as HTMLElement;
  const kpiPowerEl = document.getElementById('kpi-power') as HTMLElement;
  const kpiSpeedEl = document.getElementById('kpi-speed') as HTMLElement;
  const kpiAccelEl = document.getElementById('kpi-accel') as HTMLElement;
  const kpiRangeEl = document.getElementById('kpi-range') as HTMLElement;

  let activeOverlay: HTMLElement | null = null;
  let lastTrigger: HTMLElement | null = null;
  let selectedInquiryType = 'Private Viewing';
  let loadedRecord: ArrangementDTO | null = null;
  let renderedDossierIdx = -1;

  function renderSpecsDossier(model: BikeModel): void {
    specsModelKicker.textContent = `${model.year} ${model.manufacturer} · ${model.category}`;
    specsPageTitle.textContent = `${model.modelName} Technical Specifications`;
    specsPageSubtitle.textContent = model.summary;
    specsCtaTitle.textContent = `Experience the ${model.year} ${model.modelName} in Person`;

    kpiEngineEl.textContent = model.heroSpecs.engineLayout;
    kpiPowerEl.textContent = model.peakOutput;
    kpiSpeedEl.textContent = model.heroSpecs.topSpeed;
    kpiAccelEl.textContent = model.heroSpecs.acceleration;
    kpiRangeEl.textContent = model.heroSpecs.range;

    if (renderedDossierIdx === model.index) return;
    renderedDossierIdx = model.index;

    const frag = document.createDocumentFragment();
    for (const group of model.dossierGroups) {
      const section = document.createElement('section');
      section.className = 'spec-group';
      section.setAttribute('data-scroll-reveal', '');

      const h3 = document.createElement('h3');
      h3.textContent = group.heading;
      section.appendChild(h3);

      const table = document.createElement('table');
      table.className = 'spec-table';
      const tbody = document.createElement('tbody');

      for (const [label, value] of group.rows) {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.textContent = label;
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(th, td);
        tbody.appendChild(tr);
      }

      table.appendChild(tbody);
      section.appendChild(table);
      frag.appendChild(section);
    }

    specsSectionsEl.replaceChildren(frag);
  }

  function syncEditionUI(): void {
    const activeIdx = hero.getCurrentSlideIndex();
    const activeSlide = SLIDES[activeIdx];

    specRangeEl.textContent = activeSlide.heroSpecs.range;
    specSpeedEl.textContent = activeSlide.heroSpecs.topSpeed;
    specAccelEl.textContent = activeSlide.heroSpecs.acceleration;
    specCoolingEl.textContent = activeSlide.heroSpecs.cooling;
    specEngineEl.textContent = activeSlide.heroSpecs.engineLayout;
    specSeatsEl.textContent = activeSlide.heroSpecs.seatCapacity;

    const menuBtns = menuEditionList.querySelectorAll<HTMLButtonElement>('.edition-btn');
    menuBtns.forEach((btn, idx) => {
      const isCur = idx === activeIdx;
      btn.setAttribute('aria-current', isCur ? 'true' : 'false');
      const stateEl = btn.querySelector('.edition-state');
      if (stateEl) stateEl.textContent = isCur ? 'Viewing' : 'Select';
    });

    const tabBtns = specsPaintSwitcher.querySelectorAll<HTMLButtonElement>('.paint-tab');
    tabBtns.forEach((btn, idx) => {
      btn.setAttribute('aria-pressed', idx === activeIdx ? 'true' : 'false');
    });

    contactFinishSwatch.style.backgroundColor = activeSlide.hex;
    contactFinishName.textContent = `${activeSlide.modelName} · ${activeSlide.name}`;
    contactFinishNote.textContent = `${activeSlide.category} · ${activeSlide.heroSpecs.engineLayout} · ${activeSlide.peakOutput}`;
    inqFinishSelect.value = String(activeIdx);
    specsPage.style.setProperty('--accent-paint', activeSlide.hex);
    contactPage.style.setProperty('--accent-paint', activeSlide.hex);

    renderSpecsDossier(activeSlide);
  }

  // Build edition items safely using DOM nodes
  SLIDES.forEach((slide, idx) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'edition-btn';

    const left = document.createElement('span');
    left.className = 'edition-left';
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = slide.hex;

    const textWrap = document.createElement('span');
    const nameSpan = document.createElement('span');
    nameSpan.className = 'edition-name';
    nameSpan.textContent = slide.modelName;
    const codeSpan = document.createElement('span');
    codeSpan.className = 'edition-code';
    codeSpan.style.display = 'block';
    codeSpan.textContent = `${slide.category} · ${slide.name}`;
    textWrap.append(nameSpan, codeSpan);

    left.append(swatch, textWrap);

    const stateSpan = document.createElement('span');
    stateSpan.className = 'edition-state';
    stateSpan.textContent = 'Select';

    btn.append(left, stateSpan);
    btn.addEventListener('click', () => {
      closeOverlay();
      hero.jumpToSlide(idx);
      syncEditionUI();
    });
    li.appendChild(btn);
    menuEditionList.appendChild(li);

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'paint-tab';
    tab.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
    const tabSwatch = document.createElement('span');
    tabSwatch.className = 'swatch';
    tabSwatch.style.background = slide.hex;
    const tabLabel = document.createElement('span');
    tabLabel.textContent = slide.modelName;
    tab.append(tabSwatch, tabLabel);
    tab.addEventListener('click', () => {
      hero.jumpToSlide(idx);
      syncEditionUI();
    });
    specsPaintSwitcher.appendChild(tab);
  });

  async function loadAvailability(studio: string, selectEl: HTMLSelectElement, noteEl?: HTMLElement): Promise<void> {
    try {
      const res = await fetch(`/api/availability?studio=${encodeURIComponent(studio)}`);
      if (!res.ok) throw new Error('Failed to load');
      const data = (await res.json()) as { slots: AvailabilitySlot[] };
      const currentVal = selectEl.value;
      selectEl.replaceChildren();
      for (const slot of data.slots) {
        const opt = document.createElement('option');
        opt.value = slot.date;
        opt.textContent =
          slot.available > 0
            ? `${slot.date} · ${slot.available} of ${slot.capacity} slots open`
            : `${slot.date} · Full`;
        opt.disabled = slot.available <= 0;
        selectEl.appendChild(opt);
      }
      if (currentVal && Array.from(selectEl.options).some((o) => o.value === currentVal && !o.disabled)) {
        selectEl.value = currentVal;
      }
      if (noteEl) {
        const openCount = data.slots.reduce((acc, s) => acc + s.available, 0);
        noteEl.textContent = `${studio}: ${openCount} private session slots open over the next 10 days`;
      }
    } catch {
      if (noteEl) noteEl.textContent = 'Select a preferred date for studio review.';
    }
  }

  function setContactMode(mode: 'new' | 'manage'): void {
    const isNew = mode === 'new';
    tabNewBtn.setAttribute('aria-pressed', isNew ? 'true' : 'false');
    tabManageBtn.setAttribute('aria-pressed', isNew ? 'false' : 'true');
    newPanel.hidden = !isNew;
    managePanel.hidden = isNew;
  }

  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sheetPreparers = new Map<HTMLElement, () => void>();

  function attachSheetScrollAnimations(overlayEl: HTMLElement): void {
    const sheet = overlayEl.querySelector<HTMLElement>('.page-sheet');
    if (!sheet) return;

    let scrollRaf: number | null = null;
    const updateScrollProgress = () => {
      scrollRaf = null;
      const maxScroll = Math.max(0, sheet.scrollHeight - sheet.clientHeight);
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, sheet.scrollTop / maxScroll)) : 0;
      sheet.style.setProperty('--scroll-p', progress.toFixed(4));
    };

    sheet.addEventListener(
      'scroll',
      () => {
        if (scrollRaf === null) {
          scrollRaf = requestAnimationFrame(updateScrollProgress);
        }
      },
      { passive: true },
    );

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              let stagger = 0;
              for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const el = entry.target as HTMLElement;
                el.style.transitionDelay = `${Math.min(stagger * 55, 220)}ms`;
                el.classList.remove('reveal-pending');
                observer?.unobserve(el);
                stagger++;
              }
            },
            { root: sheet, threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
          )
        : null;

    sheetPreparers.set(overlayEl, () => {
      sheet.scrollTop = 0;
      sheet.style.setProperty('--scroll-p', '0');
      const reduce = reducedMotionMQ.matches;
      const vh = window.innerHeight || 800;
      const targets = Array.from(sheet.querySelectorAll<HTMLElement>('[data-scroll-reveal]'));

      for (const el of targets) {
        el.style.transitionDelay = '0ms';
        if (reduce || !observer) {
          el.classList.remove('reveal-pending');
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.92) {
          el.classList.remove('reveal-pending');
          observer.unobserve(el);
        } else {
          el.classList.add('reveal-pending');
          observer.observe(el);
        }
      }
      requestAnimationFrame(updateScrollProgress);
    });
  }

  attachSheetScrollAnimations(specsPage);
  attachSheetScrollAnimations(contactPage);

  function openOverlay(overlayEl: HTMLElement, triggerEl?: HTMLElement, contactMode?: 'new' | 'manage'): void {
    if (activeOverlay && activeOverlay !== overlayEl) {
      activeOverlay.classList.remove('open');
      activeOverlay.hidden = true;
    }
    lastTrigger = triggerEl || lastTrigger || (document.activeElement as HTMLElement | null);
    activeOverlay = overlayEl;
    hero.setExternalPause(true);
    syncEditionUI();

    if (overlayEl === contactPage) {
      setContactMode(contactMode || 'new');
      void loadAvailability(inqStudio.value, inqDate, availabilityNote);
    }

    menuBtn.setAttribute('aria-expanded', overlayEl === menuDrawer ? 'true' : 'false');
    overlayEl.hidden = false;
    overlayEl.classList.add('open');

    sheetPreparers.get(overlayEl)?.();

    const focusTarget = overlayEl.querySelector<HTMLElement>('button, input, select, [tabindex]');
    if (focusTarget) focusTarget.focus();
  }

  function closeOverlay(): void {
    if (!activeOverlay) return;
    activeOverlay.classList.remove('open');
    activeOverlay.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    activeOverlay = null;
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
    hero.setExternalPause(false);
  }

  menuBtn.addEventListener('click', () => openOverlay(menuDrawer, menuBtn));
  specsBtn.addEventListener('click', () => openOverlay(specsPage, specsBtn));
  contactBtn.addEventListener('click', () => openOverlay(contactPage, contactBtn, 'new'));

  document.getElementById('menu-open-detail')?.addEventListener('click', () => {
    const idx = hero.getCurrentSlideIndex();
    const rect = hero.getBikeScreenRect(idx);
    closeOverlay();
    onOpenMotoDetail?.(idx);
    void rect;
  });
  document.getElementById('menu-open-specs')?.addEventListener('click', () => openOverlay(specsPage, menuBtn));
  document.getElementById('menu-open-contact')?.addEventListener('click', () => openOverlay(contactPage, menuBtn, 'new'));
  document.getElementById('menu-open-manage')?.addEventListener('click', () => openOverlay(contactPage, menuBtn, 'manage'));
  document.getElementById('specs-to-contact')?.addEventListener('click', () => openOverlay(contactPage, specsBtn, 'new'));
  document.getElementById('specs-bottom-contact')?.addEventListener('click', () => openOverlay(contactPage, specsBtn, 'new'));
  document.getElementById('contact-to-specs')?.addEventListener('click', () => openOverlay(specsPage, contactBtn));

  tabNewBtn.addEventListener('click', () => setContactMode('new'));
  tabManageBtn.addEventListener('click', () => setContactMode('manage'));

  document.querySelectorAll('[data-close-overlay]').forEach((el) => {
    el.addEventListener('click', closeOverlay);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeOverlay) {
      e.preventDefault();
      closeOverlay();
    }
  });

  document.getElementById('inquiry-type-group')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.seg-btn');
    if (!btn || !btn.dataset.type) return;
    selectedInquiryType = btn.dataset.type;
    document.querySelectorAll<HTMLButtonElement>('#inquiry-type-group .seg-btn').forEach((b) => {
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    });
  });

  inqFinishSelect.addEventListener('change', () => {
    const idx = Number(inqFinishSelect.value);
    if (!Number.isNaN(idx)) {
      hero.jumpToSlide(idx);
      syncEditionUI();
    }
  });

  inqStudio.addEventListener('change', () => {
    void loadAvailability(inqStudio.value, inqDate, availabilityNote);
  });

  reschedStudio.addEventListener('change', () => {
    void loadAvailability(reschedStudio.value, reschedDate);
  });

  function showFieldError(input: HTMLInputElement, errEl: HTMLElement, msg: string): void {
    input.setAttribute('aria-invalid', 'true');
    errEl.textContent = msg;
    errEl.hidden = false;
  }

  function clearFieldError(input: HTMLInputElement, errEl: HTMLElement): void {
    input.removeAttribute('aria-invalid');
    errEl.textContent = '';
    errEl.hidden = true;
  }

  inqName.addEventListener('input', () => clearFieldError(inqName, errName));
  inqEmail.addEventListener('input', () => clearFieldError(inqEmail, errEmail));

  inquiryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errServer.hidden = true;
    errServer.textContent = '';

    let valid = true;
    const nameVal = inqName.value.trim();
    const emailVal = inqEmail.value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal);

    if (nameVal.length < 2) {
      showFieldError(inqName, errName, 'Enter your full name to continue.');
      valid = false;
    } else {
      clearFieldError(inqName, errName);
    }

    if (!emailOk) {
      showFieldError(inqEmail, errEmail, 'Enter a valid email address.');
      valid = false;
    } else {
      clearFieldError(inqEmail, errEmail);
    }

    if (!valid) return;

    inqSubmitBtn.disabled = true;
    inqSubmitBtn.textContent = 'Saving...';

    try {
      const res = await fetch('/api/arrangements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryType: selectedInquiryType,
          editionIndex: Number(inqFinishSelect.value) || 0,
          studio: inqStudio.value,
          preferredDate: inqDate.value,
          name: nameVal,
          email: emailVal,
          notes: inqNotes.value.trim(),
        }),
      });
      const data = (await res.json()) as { arrangement?: ArrangementDTO; error?: string };
      if (!res.ok || !data.arrangement) {
        errServer.textContent = data.error || 'Could not save your arrangement. Please try again.';
        errServer.hidden = false;
        return;
      }

      const arr = data.arrangement;
      const modelLabel = arr.modelName ? `${arr.modelName} · ${arr.editionName}` : arr.editionName;
      (document.getElementById('conf-ref') as HTMLElement).textContent = arr.ref;
      (document.getElementById('conf-status') as HTMLElement).textContent = arr.status;
      (document.getElementById('conf-type') as HTMLElement).textContent = arr.inquiryType;
      (document.getElementById('conf-finish') as HTMLElement).textContent = modelLabel;
      (document.getElementById('conf-studio') as HTMLElement).textContent = arr.studio;
      (document.getElementById('conf-date') as HTMLElement).textContent = arr.preferredDate;
      (document.getElementById('conf-email') as HTMLElement).textContent = arr.email;

      inquiryForm.hidden = true;
      inquiryConfirm.hidden = false;
      void loadAvailability(inqStudio.value, inqDate, availabilityNote);
    } catch {
      errServer.textContent = 'Network error while saving your arrangement.';
      errServer.hidden = false;
    } finally {
      inqSubmitBtn.disabled = false;
      inqSubmitBtn.textContent = 'Confirm Arrangement';
    }
  });

  document.getElementById('conf-done')?.addEventListener('click', () => {
    inquiryConfirm.hidden = true;
    inquiryForm.hidden = false;
    inquiryForm.reset();
    closeOverlay();
  });

  document.getElementById('conf-new')?.addEventListener('click', () => {
    inquiryConfirm.hidden = true;
    inquiryForm.hidden = false;
    inquiryForm.reset();
    syncEditionUI();
    void loadAvailability(inqStudio.value, inqDate, availabilityNote);
    inqName.focus();
  });

  function renderLookupRecord(arr: ArrangementDTO): void {
    loadedRecord = arr;
    const modelLabel = arr.modelName ? `${arr.modelName} · ${arr.editionName}` : arr.editionName;
    (document.getElementById('res-ref') as HTMLElement).textContent = arr.ref;
    (document.getElementById('res-status') as HTMLElement).textContent = arr.status;
    (document.getElementById('res-type') as HTMLElement).textContent = arr.inquiryType;
    (document.getElementById('res-finish') as HTMLElement).textContent = modelLabel;
    (document.getElementById('res-studio') as HTMLElement).textContent = arr.studio;
    (document.getElementById('res-date') as HTMLElement).textContent = arr.preferredDate;
    (document.getElementById('res-name') as HTMLElement).textContent = arr.name;

    reschedStudio.value = arr.studio;
    void loadAvailability(arr.studio, reschedDate).then(() => {
      reschedDate.value = arr.preferredDate;
    });

    const isCancelled = arr.status === 'Cancelled';
    reschedStudio.disabled = isCancelled;
    reschedDate.disabled = isCancelled;
    reschedBtn.disabled = isCancelled;
    cancelArrBtn.disabled = isCancelled;
    cancelArrBtn.textContent = isCancelled ? 'Already Cancelled' : 'Cancel Arrangement';
    lookupResult.hidden = false;
  }

  lookupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    lookupError.hidden = true;
    lookupError.textContent = '';
    manageFeedback.hidden = true;

    const ref = lookupRef.value.trim().toUpperCase();
    const email = lookupEmail.value.trim().toLowerCase();

    try {
      const res = await fetch('/api/arrangements/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref, email }),
      });
      const data = (await res.json()) as { arrangement?: ArrangementDTO; error?: string };
      if (!res.ok || !data.arrangement) {
        lookupResult.hidden = true;
        lookupError.textContent = data.error || 'No arrangement found.';
        lookupError.hidden = false;
        return;
      }
      renderLookupRecord(data.arrangement);
    } catch {
      lookupError.textContent = 'Unable to contact arrangement service.';
      lookupError.hidden = false;
    }
  });

  reschedBtn.addEventListener('click', async () => {
    if (!loadedRecord) return;
    manageFeedback.hidden = true;
    reschedBtn.disabled = true;
    try {
      const res = await fetch(`/api/arrangements/${encodeURIComponent(loadedRecord.ref)}/reschedule`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loadedRecord.email,
          studio: reschedStudio.value,
          preferredDate: reschedDate.value,
        }),
      });
      const data = (await res.json()) as { arrangement?: ArrangementDTO; error?: string };
      if (!res.ok || !data.arrangement) {
        manageFeedback.textContent = data.error || 'Unable to update arrangement.';
        manageFeedback.hidden = false;
        return;
      }
      renderLookupRecord(data.arrangement);
      manageFeedback.textContent = `Updated to ${data.arrangement.studio} on ${data.arrangement.preferredDate}.`;
      manageFeedback.hidden = false;
    } finally {
      reschedBtn.disabled = false;
    }
  });

  cancelArrBtn.addEventListener('click', async () => {
    if (!loadedRecord) return;
    manageFeedback.hidden = true;
    cancelArrBtn.disabled = true;
    try {
      const res = await fetch(`/api/arrangements/${encodeURIComponent(loadedRecord.ref)}/cancel`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loadedRecord.email }),
      });
      const data = (await res.json()) as { arrangement?: ArrangementDTO; error?: string };
      if (!res.ok || !data.arrangement) {
        manageFeedback.textContent = data.error || 'Unable to cancel arrangement.';
        manageFeedback.hidden = false;
        return;
      }
      renderLookupRecord(data.arrangement);
      manageFeedback.textContent = `Arrangement ${data.arrangement.ref} has been cancelled.`;
      manageFeedback.hidden = false;
    } finally {
      if (loadedRecord?.status !== 'Cancelled') cancelArrBtn.disabled = false;
    }
  });

  return {
    syncEditionUI,
    openSpecs: () => openOverlay(specsPage),
    openContact: (mode = 'new') => openOverlay(contactPage, undefined, mode),
    closeAll: closeOverlay,
  };
}
