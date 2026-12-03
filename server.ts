import express from 'express';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { createSeedTeachers } from './src/seeds/seedTeachers.ts';
import type {
  TeacherRecord,
  KekuatanRecord,
  PencapaianRecord,
  LantikanItem,
  JenisKepakaran,
  PeringkatKepakaran,
  KategoriKekuatan,
  PencapaianKekuatan,
  PerananGuruAktiviti,
  JenisProgram,
  PeringkatPencapaian,
} from './src/types/skas.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'skas-morib.json');

interface DatabasePayload {
  teachers: TeacherRecord[];
  kekuatan: KekuatanRecord[];
  pencapaian: PencapaianRecord[];
}

const VALID_JENIS_KEPAKARAN = new Set<JenisKepakaran>([
  'Jurulatih Utama (JU)',
  'Pegawai Teknikal (PT)',
  'Kepakaran Bidang',
  'Jurulatih / Pengurus / Pengadil',
]);

const VALID_PERINGKAT_KEPAKARAN = new Set<PeringkatKepakaran>([
  'Sekolah',
  'Daerah',
  'Negeri',
  'Kebangsaan',
  'Antarabangsa',
]);

const VALID_KATEGORI_KEKUATAN = new Set<KategoriKekuatan>([
  'Pertandingan',
  'Inovasi',
  'Pensijilan',
  'Anugerah',
  'Pengiktirafan',
]);

const VALID_PENCAPAIAN_KEKUATAN = new Set<PencapaianKekuatan>([
  'Tempat Pertama / Anugerah / Pengiktirafan',
  'Tempat Kedua',
  'Tempat Ketiga',
  'Saguhati',
  'Penyertaan',
]);

const VALID_PERANAN_GURU = new Set<PerananGuruAktiviti>([
  'Jurulatih',
  'Pembentang',
  'Jurulatih & Pembimbing',
  'Pengurus Pasukan',
]);

const VALID_JENIS_PROGRAM = new Set<JenisProgram>([
  'Pertandingan',
  'Karnival',
  'Konvensyen',
]);

const VALID_PERINGKAT_PENCAPAIAN = new Set<PeringkatPencapaian>([
  'Daerah',
  'Negeri',
  'Kebangsaan',
  'Antarabangsa',
]);

const SEED_DATA: DatabasePayload = {
  teachers: createSeedTeachers(),
  kekuatan: [],
  pencapaian: [],
};

let writeLock: Promise<void> = Promise.resolve();

async function ensureStorage(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  if (!fsSync.existsSync(DB_FILE)) {
    await fs.writeFile(DB_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf8');
  }
}

async function readDb(): Promise<DatabasePayload> {
  await ensureStorage();
  const raw = await fs.readFile(DB_FILE, 'utf8');
  const parsed = JSON.parse(raw) as Partial<DatabasePayload>;

  if (!Array.isArray(parsed.teachers)) {
    const migrated: DatabasePayload = {
      teachers: createSeedTeachers(),
      kekuatan: [],
      pencapaian: [],
    };
    const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(migrated, null, 2), 'utf8');
    await fs.rename(tmpFile, DB_FILE);
    return migrated;
  }

  return {
    teachers: parsed.teachers,
    kekuatan: Array.isArray(parsed.kekuatan) ? parsed.kekuatan : [],
    pencapaian: Array.isArray(parsed.pencapaian) ? parsed.pencapaian : [],
  };
}

async function writeDb(mutator: (current: DatabasePayload) => DatabasePayload): Promise<DatabasePayload> {
  let result: DatabasePayload | null = null;
  const run = async () => {
    const current = await readDb();
    const next = mutator(current);
    const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(next, null, 2), 'utf8');
    await fs.rename(tmpFile, DB_FILE);
    result = next;
  };
  writeLock = writeLock.then(run, run);
  await writeLock;
  if (!result) {
    throw new Error('Gagal menyimpan data.');
  }
  return result;
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime());
}

function sanitizeEvidensUrl(value: unknown): { valid: boolean; url: string } {
  const raw = cleanString(value, 600);
  if (!raw) return { valid: true, url: '' };
  if (raw.startsWith('/api/uploads/')) {
    const fileName = raw.slice('/api/uploads/'.length);
    if (/^[a-zA-Z0-9_-]+\.(pdf|png|jpg|jpeg|webp)$/i.test(fileName)) {
      return { valid: true, url: raw };
    }
    return { valid: false, url: '' };
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { valid: true, url: parsed.toString() };
    }
    return { valid: false, url: '' };
  } catch {
    return { valid: false, url: '' };
  }
}

function validateKekuatanBody(body: unknown): { ok: true; data: Omit<KekuatanRecord, 'id' | 'createdAt' | 'updatedAt'> } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Payload tidak sah.' };
  }
  const obj = body as Record<string, unknown>;
  const namaGuru = cleanString(obj.namaGuru, 160);
  const jawatan = cleanString(obj.jawatan, 120);
  const tarikhLantikanJawatan = cleanString(obj.tarikhLantikanJawatan, 20);
  const evidensLabel = cleanString(obj.evidensLabel, 120);
  const evidensCheck = sanitizeEvidensUrl(obj.evidensUrl);

  if (!namaGuru || namaGuru.length < 2) {
    return { ok: false, error: 'Nama penuh guru wajib diisi.' };
  }
  if (!jawatan || jawatan.length < 2) {
    return { ok: false, error: 'Jawatan wajib diisi.' };
  }
  if (tarikhLantikanJawatan && !isValidIsoDate(tarikhLantikanJawatan)) {
    return { ok: false, error: 'Format tarikh lantikan jawatan tidak sah.' };
  }
  if (!evidensCheck.valid) {
    return { ok: false, error: 'Pautan evidens mesti menggunakan http://, https:// atau fail sijil yang dimuat naik.' };
  }

  const rawList = Array.isArray(obj.senaraiLantikan) ? obj.senaraiLantikan : [];
  if (rawList.length === 0 || rawList.length > 20) {
    return { ok: false, error: 'Sila masukkan sekurang-kurangnya satu kepakaran / JU / PT beserta tarikh lantikan (maksimum 20).' };
  }

  const senaraiLantikan: LantikanItem[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Butiran lantikan tidak sah.' };
    }
    const row = item as Record<string, unknown>;
    const jenis = cleanString(row.jenis, 60) as JenisKepakaran;
    const bidang = cleanString(row.bidang, 220);
    const peringkat = cleanString(row.peringkat, 40) as PeringkatKepakaran;
    const tarikhLantikan = cleanString(row.tarikhLantikan, 20);
    const kategoriRaw = cleanString(row.kategori, 40);
    const anjuran = cleanString(row.anjuran, 160);
    const pencapaianRaw = cleanString(row.pencapaian, 80);

    if (!VALID_JENIS_KEPAKARAN.has(jenis)) {
      return { ok: false, error: 'Jenis peranan / kepakaran tidak sah.' };
    }
    if (!bidang || bidang.length < 2) {
      return { ok: false, error: 'Program / aktiviti / butiran kepakaran wajib diisi.' };
    }
    if (!VALID_PERINGKAT_KEPAKARAN.has(peringkat)) {
      return { ok: false, error: 'Peringkat lantikan tidak sah.' };
    }
    if (!isValidIsoDate(tarikhLantikan)) {
      return { ok: false, error: 'Tarikh lantikan wajib diisi dengan format tarikh yang sah.' };
    }
    if (kategoriRaw && !VALID_KATEGORI_KEKUATAN.has(kategoriRaw as KategoriKekuatan)) {
      return { ok: false, error: 'Kategori kekuatan tidak sah.' };
    }
    if (pencapaianRaw && !VALID_PENCAPAIAN_KEKUATAN.has(pencapaianRaw as PencapaianKekuatan)) {
      return { ok: false, error: 'Tahap pencapaian kekuatan tidak sah.' };
    }

    senaraiLantikan.push({
      id: cleanString(row.id, 60) || `lan-${crypto.randomUUID().slice(0, 8)}`,
      jenis,
      bidang,
      peringkat,
      tarikhLantikan,
      kategori: kategoriRaw ? (kategoriRaw as KategoriKekuatan) : undefined,
      anjuran: anjuran || undefined,
      pencapaian: pencapaianRaw ? (pencapaianRaw as PencapaianKekuatan) : undefined,
    });
  }

  return {
    ok: true,
    data: {
      namaGuru: namaGuru.toUpperCase(),
      jawatan,
      tarikhLantikanJawatan: tarikhLantikanJawatan || undefined,
      senaraiLantikan,
      evidensUrl: evidensCheck.url || undefined,
      evidensLabel: evidensCheck.url ? (evidensLabel || 'Lihat Evidens') : undefined,
    },
  };
}

function validateTeacherBody(body: unknown): { ok: true; data: { nama: string; noKp?: string } } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Payload tidak sah.' };
  }
  const obj = body as Record<string, unknown>;
  const nama = cleanString(obj.nama, 160);
  const noKp = cleanString(obj.noKp, 25);

  if (!nama || nama.length < 2) {
    return { ok: false, error: 'Nama penuh guru wajib diisi.' };
  }
  if (noKp && !/^[0-9-]{6,20}$/.test(noKp)) {
    return { ok: false, error: 'Format No. Kad Pengenalan tidak sah (contoh: 710922-10-5949).' };
  }

  return {
    ok: true,
    data: {
      nama,
      noKp: noKp || undefined,
    },
  };
}

function validatePencapaianBody(body: unknown): { ok: true; data: Omit<PencapaianRecord, 'id' | 'timestamp'> } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Payload tidak sah.' };
  }
  const obj = body as Record<string, unknown>;
  const tarikhAktiviti = cleanString(obj.tarikhAktiviti, 20);
  const namaGuru = cleanString(obj.namaGuru, 160);
  const perananGuru = cleanString(obj.perananGuru, 60) as PerananGuruAktiviti;
  const jenisProgram = cleanString(obj.jenisProgram, 40) as JenisProgram;
  const namaAktiviti = cleanString(obj.namaAktiviti, 240);
  const namaMurid = cleanString(obj.namaMurid, 200);
  const peringkat = cleanString(obj.peringkat, 40) as PeringkatPencapaian;
  const pencapaian = cleanString(obj.pencapaian, 120);
  const evidensLabel = cleanString(obj.evidensLabel, 120);
  const evidensCheck = sanitizeEvidensUrl(obj.evidensUrl);

  if (!isValidIsoDate(tarikhAktiviti)) {
    return { ok: false, error: 'Tarikh aktiviti wajib diisi.' };
  }
  if (!namaGuru || namaGuru.length < 2) {
    return { ok: false, error: 'Nama guru wajib diisi.' };
  }
  if (!VALID_PERANAN_GURU.has(perananGuru)) {
    return { ok: false, error: 'Peranan guru tidak sah.' };
  }
  if (!VALID_JENIS_PROGRAM.has(jenisProgram)) {
    return { ok: false, error: 'Jenis program tidak sah.' };
  }
  if (!namaAktiviti || namaAktiviti.length < 3) {
    return { ok: false, error: 'Nama pertandingan / karnival / konvensyen wajib diisi.' };
  }
  if (!VALID_PERINGKAT_PENCAPAIAN.has(peringkat)) {
    return { ok: false, error: 'Peringkat aktiviti tidak sah.' };
  }
  if (!pencapaian || pencapaian.length < 2) {
    return { ok: false, error: 'Sila pilih atau nyatakan pencapaian kemenangan.' };
  }
  if (!evidensCheck.valid) {
    return { ok: false, error: 'Pautan evidens mesti menggunakan http://, https:// atau fail sijil yang dimuat naik.' };
  }

  const tahun = Number(tarikhAktiviti.slice(0, 4));

  return {
    ok: true,
    data: {
      tarikhAktiviti,
      tahun,
      namaGuru: namaGuru.toUpperCase(),
      perananGuru,
      jenisProgram,
      namaAktiviti,
      namaMurid: namaMurid || undefined,
      peringkat,
      pencapaian,
      evidensUrl: evidensCheck.url || undefined,
      evidensLabel: evidensCheck.url ? (evidensLabel || 'Lihat Sijil') : undefined,
    },
  };
}

const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

async function startServer() {
  await ensureStorage();

  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', school: 'SK Morib' });
  });

  app.get('/api/records', async (_req, res) => {
    try {
      const db = await readDb();
      res.json(db);
    } catch {
      res.status(500).json({ error: 'Gagal memuatkan rekod.' });
    }
  });

  app.post('/api/teachers', async (req, res) => {
    const validated = validateTeacherBody(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    try {
      const now = new Date().toISOString();
      const newTeacher: TeacherRecord = {
        id: `guru-${crypto.randomUUID().slice(0, 10)}`,
        ...validated.data,
        createdAt: now,
        updatedAt: now,
      };
      await writeDb((current) => ({
        ...current,
        teachers: [...current.teachers, newTeacher],
      }));
      res.status(201).json(newTeacher);
    } catch {
      res.status(500).json({ error: 'Gagal menambah ahli guru.' });
    }
  });

  app.put('/api/teachers/:id', async (req, res) => {
    const teacherId = cleanString(req.params.id, 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(teacherId)) {
      res.status(400).json({ error: 'ID guru tidak sah.' });
      return;
    }
    const validated = validateTeacherBody(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    try {
      let updated: TeacherRecord | null = null;
      await writeDb((current) => {
        const idx = current.teachers.findIndex((t) => t.id === teacherId);
        if (idx === -1) return current;
        updated = {
          ...current.teachers[idx],
          ...validated.data,
          updatedAt: new Date().toISOString(),
        };
        const nextList = [...current.teachers];
        nextList[idx] = updated;
        return { ...current, teachers: nextList };
      });
      if (!updated) {
        res.status(404).json({ error: 'Ahli guru tidak dijumpai.' });
        return;
      }
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Gagal mengemaskini ahli guru.' });
    }
  });

  app.delete('/api/teachers/:id', async (req, res) => {
    const teacherId = cleanString(req.params.id, 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(teacherId)) {
      res.status(400).json({ error: 'ID guru tidak sah.' });
      return;
    }
    try {
      let deleted = false;
      await writeDb((current) => {
        const filtered = current.teachers.filter((t) => t.id !== teacherId);
        deleted = filtered.length !== current.teachers.length;
        return { ...current, teachers: filtered };
      });
      if (!deleted) {
        res.status(404).json({ error: 'Ahli guru tidak dijumpai.' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Gagal memadam ahli guru.' });
    }
  });

  app.post('/api/kekuatan', async (req, res) => {
    const validated = validateKekuatanBody(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    try {
      const now = new Date().toISOString();
      const newRecord: KekuatanRecord = {
        id: `kek-${crypto.randomUUID().slice(0, 12)}`,
        ...validated.data,
        createdAt: now,
        updatedAt: now,
      };
      await writeDb((current) => ({
        ...current,
        kekuatan: [...current.kekuatan, newRecord],
      }));
      res.status(201).json(newRecord);
    } catch {
      res.status(500).json({ error: 'Gagal menyimpan rekod kekuatan.' });
    }
  });

  app.put('/api/kekuatan/:id', async (req, res) => {
    const recordId = cleanString(req.params.id, 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(recordId)) {
      res.status(400).json({ error: 'ID rekod tidak sah.' });
      return;
    }
    const validated = validateKekuatanBody(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    try {
      let updated: KekuatanRecord | null = null;
      await writeDb((current) => {
        const idx = current.kekuatan.findIndex((r) => r.id === recordId);
        if (idx === -1) return current;
        updated = {
          ...current.kekuatan[idx],
          ...validated.data,
          updatedAt: new Date().toISOString(),
        };
        const nextList = [...current.kekuatan];
        nextList[idx] = updated;
        return { ...current, kekuatan: nextList };
      });
      if (!updated) {
        res.status(404).json({ error: 'Rekod tidak dijumpai.' });
        return;
      }
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Gagal mengemaskini rekod.' });
    }
  });

  app.delete('/api/kekuatan/:id', async (req, res) => {
    const recordId = cleanString(req.params.id, 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(recordId)) {
      res.status(400).json({ error: 'ID rekod tidak sah.' });
      return;
    }
    try {
      let deleted = false;
      await writeDb((current) => {
        const filtered = current.kekuatan.filter((r) => r.id !== recordId);
        deleted = filtered.length !== current.kekuatan.length;
        return { ...current, kekuatan: filtered };
      });
      if (!deleted) {
        res.status(404).json({ error: 'Rekod tidak dijumpai.' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Gagal memadam rekod.' });
    }
  });

  app.post('/api/pencapaian', async (req, res) => {
    const validated = validatePencapaianBody(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    try {
      const newRecord: PencapaianRecord = {
        id: `pen-${crypto.randomUUID().slice(0, 12)}`,
        timestamp: new Date().toISOString(),
        ...validated.data,
      };
      await writeDb((current) => ({
        ...current,
        pencapaian: [newRecord, ...current.pencapaian],
      }));
      res.status(201).json(newRecord);
    } catch {
      res.status(500).json({ error: 'Gagal menyimpan rekod pencapaian.' });
    }
  });

  app.put('/api/pencapaian/:id', async (req, res) => {
    const recordId = cleanString(req.params.id, 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(recordId)) {
      res.status(400).json({ error: 'ID rekod tidak sah.' });
      return;
    }
    const validated = validatePencapaianBody(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    try {
      let updated: PencapaianRecord | null = null;
      await writeDb((current) => {
        const idx = current.pencapaian.findIndex((r) => r.id === recordId);
        if (idx === -1) return current;
        updated = {
          ...current.pencapaian[idx],
          ...validated.data,
        };
        const nextList = [...current.pencapaian];
        nextList[idx] = updated;
        return { ...current, pencapaian: nextList };
      });
      if (!updated) {
        res.status(404).json({ error: 'Rekod tidak dijumpai.' });
        return;
      }
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Gagal mengemaskini rekod pencapaian.' });
    }
  });

  app.delete('/api/pencapaian/:id', async (req, res) => {
    const recordId = cleanString(req.params.id, 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(recordId)) {
      res.status(400).json({ error: 'ID rekod tidak sah.' });
      return;
    }
    try {
      let deleted = false;
      await writeDb((current) => {
        const filtered = current.pencapaian.filter((r) => r.id !== recordId);
        deleted = filtered.length !== current.pencapaian.length;
        return { ...current, pencapaian: filtered };
      });
      if (!deleted) {
        res.status(404).json({ error: 'Rekod tidak dijumpai.' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Gagal memadam rekod.' });
    }
  });

  app.post('/api/uploads', async (req, res) => {
    try {
      const body = req.body as { fileName?: unknown; mimeType?: unknown; dataBase64?: unknown };
      const mimeType = cleanString(body?.mimeType, 60).toLowerCase();
      const ext = MIME_TO_EXT[mimeType];
      if (!ext) {
        res.status(400).json({ error: 'Hanya fail PDF, PNG, JPG atau WEBP dibenarkan.' });
        return;
      }
      if (typeof body?.dataBase64 !== 'string' || !body.dataBase64) {
        res.status(400).json({ error: 'Kandungan fail tidak sah.' });
        return;
      }
      const base64Part = body.dataBase64.includes(',') ? body.dataBase64.split(',')[1] : body.dataBase64;
      const buffer = Buffer.from(base64Part, 'base64');
      if (buffer.byteLength === 0 || buffer.byteLength > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Saiz fail mestilah antara 1 byte hingga 5MB.' });
        return;
      }

      const safeFileName = `${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Laluan fail tidak sah.' });
        return;
      }

      await fs.writeFile(targetPath, buffer);
      const originalName = cleanString(body?.fileName, 100) || `Sijil.${ext}`;
      res.status(201).json({
        url: `/api/uploads/${safeFileName}`,
        label: originalName,
      });
    } catch {
      res.status(500).json({ error: 'Gagal memuat naik fail evidens.' });
    }
  });

  app.get('/api/uploads/:filename', async (req, res) => {
    const filename = cleanString(req.params.filename, 100);
    if (!/^[a-zA-Z0-9_-]+\.(pdf|png|jpg|jpeg|webp)$/i.test(filename)) {
      res.status(400).json({ error: 'Nama fail tidak sah.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Akses ditolak.' });
      return;
    }
    try {
      await fs.access(resolved);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'inline');
      res.sendFile(resolved);
    } catch {
      res.status(404).json({ error: 'Fail tidak dijumpai.' });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SK@S SK Morib server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
