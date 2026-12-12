import express, { type Request, type Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'arrangements.json');

const INQUIRY_TYPES = ['Private Viewing', 'Track Test Ride', 'Build Allocation'] as const;
const STUDIOS = [
  'Munich Flagship',
  'Milan Design Atelier',
  'Zurich Showroom',
  'Tokyo Aoyama Lounge',
] as const;

const EDITIONS = [
  { index: 0, slug: 'ducati-panigale-v4-s', modelName: 'Ducati Panigale V4 S', name: 'Ducati Red', hex: '#9e1b24' },
  { index: 1, slug: 'yamaha-mt-09-sp', modelName: 'Yamaha MT-09 SP', name: 'Liquid Metal / Raven', hex: '#193b72' },
  { index: 2, slug: 'triumph-scrambler-1200-xe', modelName: 'Triumph Scrambler 1200 XE', name: 'Phantom / Copper', hex: '#6d3c28' },
  { index: 3, slug: 'bmw-r-1300-gs', modelName: 'BMW R 1300 GS', name: 'Aurelius Green', hex: '#214835' },
] as const;

type InquiryType = (typeof INQUIRY_TYPES)[number];
type StudioName = (typeof STUDIOS)[number];
type ArrangementStatus = 'Confirmed' | 'Cancelled';

interface ArrangementRecord {
  ref: string;
  inquiryType: InquiryType;
  editionIndex: number;
  modelName?: string;
  editionName: string;
  editionHex: string;
  studio: StudioName;
  preferredDate: string;
  name: string;
  email: string;
  notes: string;
  status: ArrangementStatus;
  createdAt: string;
  updatedAt: string;
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureStore(): Promise<ArrangementRecord[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ArrangementRecord[]) : [];
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      await fs.writeFile(STORE_FILE, '[]\n', 'utf8');
      return [];
    }
    throw err;
  }
}

function enqueueStoreMutation<T>(fn: (records: ArrangementRecord[]) => Promise<{ records: ArrangementRecord[]; result: T }>): Promise<T> {
  const task = writeQueue.then(async () => {
    const current = await ensureStore();
    const { records, result } = await fn(current);
    const tempFile = path.resolve(DATA_DIR, `arrangements.${crypto.randomUUID()}.tmp`);
    await fs.writeFile(tempFile, JSON.stringify(records, null, 2) + '\n', 'utf8');
    await fs.rename(tempFile, STORE_FILE);
    return result;
  });
  writeQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function getDefaultDateString(): string {
  const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function generateReference(existing: Set<string>): string {
  for (let i = 0; i < 16; i++) {
    const num = crypto.randomInt(100000, 999999);
    const ref = `HM-${num}`;
    if (!existing.has(ref)) return ref;
  }
  return `HM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function toPublicArrangement(record: ArrangementRecord) {
  return {
    ref: record.ref,
    inquiryType: record.inquiryType,
    editionIndex: record.editionIndex,
    modelName: record.modelName ?? EDITIONS[record.editionIndex]?.modelName ?? 'Ducati Panigale V4 S',
    editionName: record.editionName,
    editionHex: record.editionHex,
    studio: record.studio,
    preferredDate: record.preferredDate,
    name: record.name,
    email: record.email,
    notes: record.notes,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function getUpcomingStudioAvailability(records: ArrangementRecord[], studio: StudioName) {
  const days: Array<{ date: string; booked: number; capacity: number; available: number }> = [];
  const today = new Date();
  for (let offset = 1; offset <= 10; offset++) {
    const d = new Date(today.getTime() + offset * 24 * 60 * 60 * 1000);
    const dayOfWeek = d.getUTCDay();
    if (dayOfWeek === 0) continue; // Closed Sundays
    const dateStr = d.toISOString().slice(0, 10);
    const booked = records.filter(
      (r) => r.studio === studio && r.preferredDate === dateStr && r.status === 'Confirmed',
    ).length;
    const capacity = 4;
    days.push({
      date: dateStr,
      booked,
      capacity,
      available: Math.max(0, capacity - booked),
    });
  }
  return days;
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/editions', (_req: Request, res: Response) => {
    res.json({
      model: '2025 Production Superbike & Adventure Lineup',
      editions: EDITIONS,
      studios: STUDIOS,
      inquiryTypes: INQUIRY_TYPES,
    });
  });

  app.get('/api/availability', async (req: Request, res: Response) => {
    try {
      const studioParam = typeof req.query.studio === 'string' ? req.query.studio.trim() : STUDIOS[0];
      if (!STUDIOS.includes(studioParam as StudioName)) {
        res.status(400).json({ error: 'Unknown studio requested.' });
        return;
      }
      const records = await ensureStore();
      const slots = getUpcomingStudioAvailability(records, studioParam as StudioName);
      res.json({ studio: studioParam, slots });
    } catch {
      res.status(500).json({ error: 'Unable to load studio availability.' });
    }
  });

  app.post('/api/arrangements', async (req: Request, res: Response) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const inquiryType = typeof body.inquiryType === 'string' ? body.inquiryType.trim() : '';
      const studio = typeof body.studio === 'string' ? body.studio.trim() : '';
      const editionIndex = Number(body.editionIndex);
      const preferredDate =
        typeof body.preferredDate === 'string' && body.preferredDate.trim()
          ? body.preferredDate.trim()
          : getDefaultDateString();
      const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 600) : '';

      if (name.length < 2 || name.length > 100) {
        res.status(400).json({ field: 'name', error: 'Please provide your full name (2–100 characters).' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ field: 'email', error: 'Please provide a valid email address.' });
        return;
      }
      if (!INQUIRY_TYPES.includes(inquiryType as InquiryType)) {
        res.status(400).json({ field: 'inquiryType', error: 'Select a valid inquiry type.' });
        return;
      }
      if (!STUDIOS.includes(studio as StudioName)) {
        res.status(400).json({ field: 'studio', error: 'Select a valid studio location.' });
        return;
      }
      if (!Number.isInteger(editionIndex) || editionIndex < 0 || editionIndex >= EDITIONS.length) {
        res.status(400).json({ field: 'editionIndex', error: 'Select a valid paint edition.' });
        return;
      }
      if (!isValidDateString(preferredDate)) {
        res.status(400).json({ field: 'preferredDate', error: 'Select a valid preferred date.' });
        return;
      }

      const edition = EDITIONS[editionIndex];
      const created = await enqueueStoreMutation<ArrangementRecord | 'FULL'>(async (records) => {
        const bookedCount = records.filter(
          (r) => r.studio === studio && r.preferredDate === preferredDate && r.status === 'Confirmed',
        ).length;
        if (bookedCount >= 4) {
          return { records, result: 'FULL' as const };
        }
        const existingRefs = new Set(records.map((r) => r.ref));
        const nowIso = new Date().toISOString();
        const record: ArrangementRecord = {
          ref: generateReference(existingRefs),
          inquiryType: inquiryType as InquiryType,
          editionIndex: edition.index,
          modelName: edition.modelName,
          editionName: edition.name,
          editionHex: edition.hex,
          studio: studio as StudioName,
          preferredDate,
          name,
          email,
          notes,
          status: 'Confirmed',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        return {
          records: [record, ...records],
          result: record,
        };
      });

      if (created === 'FULL') {
        res.status(409).json({ error: 'All session slots for that studio and date are booked. Choose another date.' });
        return;
      }

      res.status(201).json({ arrangement: toPublicArrangement(created) });
    } catch {
      res.status(500).json({ error: 'Unable to save arrangement right now.' });
    }
  });

  app.get('/api/arrangements/lookup', async (req: Request, res: Response) => {
    try {
      const ref = typeof req.query.ref === 'string' ? req.query.ref.trim().toUpperCase() : '';
      const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
      if (!/^HM-[A-Z0-9]{6}$/.test(ref) || !isValidEmail(email)) {
        res.status(400).json({ error: 'Enter a valid reference code (HM-XXXXXX) and email address.' });
        return;
      }
      const records = await ensureStore();
      const match = records.find((r) => r.ref === ref && r.email === email);
      if (!match) {
        res.status(404).json({ error: 'No arrangement matched that reference code and email.' });
        return;
      }
      res.json({ arrangement: toPublicArrangement(match) });
    } catch {
      res.status(500).json({ error: 'Unable to look up arrangement.' });
    }
  });

  app.patch('/api/arrangements/:ref/reschedule', async (req: Request, res: Response) => {
    try {
      const ref = String(req.params.ref || '').trim().toUpperCase();
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const preferredDate = typeof body.preferredDate === 'string' ? body.preferredDate.trim() : '';
      const studio = typeof body.studio === 'string' ? body.studio.trim() : '';

      if (!/^HM-[A-Z0-9]{6}$/.test(ref) || !isValidEmail(email)) {
        res.status(400).json({ error: 'Valid reference code and email are required.' });
        return;
      }
      if (!isValidDateString(preferredDate)) {
        res.status(400).json({ error: 'Select a valid preferred date.' });
        return;
      }
      if (!STUDIOS.includes(studio as StudioName)) {
        res.status(400).json({ error: 'Select a valid studio location.' });
        return;
      }

      const updated = await enqueueStoreMutation<ArrangementRecord | 'NOT_FOUND' | 'FULL'>(async (records) => {
        const idx = records.findIndex((r) => r.ref === ref && r.email === email);
        if (idx === -1) return { records, result: 'NOT_FOUND' as const };
        const bookedCount = records.filter(
          (r, i) => i !== idx && r.studio === studio && r.preferredDate === preferredDate && r.status === 'Confirmed',
        ).length;
        if (bookedCount >= 4) {
          return { records, result: 'FULL' as const };
        }
        const next: ArrangementRecord = {
          ...records[idx],
          preferredDate,
          studio: studio as StudioName,
          status: 'Confirmed',
          updatedAt: new Date().toISOString(),
        };
        const copy = records.slice();
        copy[idx] = next;
        return { records: copy, result: next };
      });

      if (updated === 'NOT_FOUND') {
        res.status(404).json({ error: 'No arrangement matched that reference code and email.' });
        return;
      }
      if (updated === 'FULL') {
        res.status(409).json({ error: 'All session slots for that studio and date are booked.' });
        return;
      }
      res.json({ arrangement: toPublicArrangement(updated) });
    } catch {
      res.status(500).json({ error: 'Unable to update arrangement.' });
    }
  });

  app.patch('/api/arrangements/:ref/cancel', async (req: Request, res: Response) => {
    try {
      const ref = String(req.params.ref || '').trim().toUpperCase();
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

      if (!/^HM-[A-Z0-9]{6}$/.test(ref) || !isValidEmail(email)) {
        res.status(400).json({ error: 'Valid reference code and email are required.' });
        return;
      }

      const cancelled = await enqueueStoreMutation(async (records) => {
        const idx = records.findIndex((r) => r.ref === ref && r.email === email);
        if (idx === -1) return { records, result: null };
        const next: ArrangementRecord = {
          ...records[idx],
          status: 'Cancelled',
          updatedAt: new Date().toISOString(),
        };
        const copy = records.slice();
        copy[idx] = next;
        return { records: copy, result: next };
      });

      if (!cancelled) {
        res.status(404).json({ error: 'No arrangement matched that reference code and email.' });
        return;
      }
      res.json({ arrangement: toPublicArrangement(cancelled) });
    } catch {
      res.status(500).json({ error: 'Unable to cancel arrangement.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HalvenMotos server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
