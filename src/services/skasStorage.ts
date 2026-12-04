import { createSeedTeachers } from '../seeds/seedTeachers';
import {
  DEFAULT_GOOGLE_SHEET_SYNC_URL,
  getGoogleDriveFolderId,
} from '../config/googleConfig';
import type {
  KekuatanRecord,
  PencapaianRecord,
  TeacherRecord,
} from '../types/skas';
import { normalizeIsoDate } from '../utils/formatters';

export interface SkasDataset {
  teachers: TeacherRecord[];
  kekuatan: KekuatanRecord[];
  pencapaian: PencapaianRecord[];
}

export interface SheetConnectionTestResult extends SkasDataset {
  supportsUpload: boolean;
}

function normalizeDatasetDates(dataset: SkasDataset): SkasDataset {
  return {
    teachers: dataset.teachers,
    kekuatan: dataset.kekuatan.map((rec) => {
      const createdYear = Number(String(rec.createdAt || '').slice(0, 4)) || undefined;
      return {
        ...rec,
        tarikhLantikanJawatan: rec.tarikhLantikanJawatan
          ? normalizeIsoDate(rec.tarikhLantikanJawatan, createdYear)
          : undefined,
        senaraiLantikan: Array.isArray(rec.senaraiLantikan)
          ? rec.senaraiLantikan.map((l) => ({
              ...l,
              tarikhLantikan: normalizeIsoDate(l.tarikhLantikan, createdYear),
            }))
          : [],
      };
    }),
    pencapaian: dataset.pencapaian.map((rec) => {
      const fallbackYear =
        (Number.isFinite(rec.tahun) && rec.tahun >= 1990 ? rec.tahun : undefined) ||
        Number(String(rec.timestamp || '').slice(0, 4)) ||
        new Date().getFullYear();
      const normalizedDate = normalizeIsoDate(rec.tarikhAktiviti, fallbackYear);
      const parsedYear = Number(normalizedDate.slice(0, 4));
      return {
        ...rec,
        tarikhAktiviti: normalizedDate,
        tahun:
          Number.isFinite(parsedYear) && parsedYear >= 1990
            ? parsedYear
            : fallbackYear,
      };
    }),
  };
}

export type StorageMode = 'google-sheet' | 'local-server' | 'browser-cache';

const STORAGE_URL_KEY = 'skas_morib_sheet_sync_url';
const CACHE_DATA_KEY = 'skas_morib_dataset_v1';

function getEnvSyncUrl(): string {
  const val = import.meta.env.VITE_GOOGLE_SHEET_SYNC_URL;
  return typeof val === 'string' ? val.trim() : '';
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    return (
      parsed.hostname === 'script.google.com' ||
      parsed.hostname === 'script.googleusercontent.com'
    );
  } catch {
    return false;
  }
}

export function getConfiguredGoogleSheetUrl(): string {
  const envUrl = getEnvSyncUrl();
  if (envUrl && isValidAppsScriptUrl(envUrl)) {
    return envUrl;
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_URL_KEY);
    if (saved === '__DISCONNECTED__') {
      return '';
    }
    if (saved && isValidAppsScriptUrl(saved)) {
      return saved.trim();
    }
  } catch {
    // ignore storage errors
  }
  return isValidAppsScriptUrl(DEFAULT_GOOGLE_SHEET_SYNC_URL)
    ? DEFAULT_GOOGLE_SHEET_SYNC_URL
    : '';
}

export function isUsingEnvSheetUrl(): boolean {
  const envUrl = getEnvSyncUrl();
  return Boolean(envUrl && isValidAppsScriptUrl(envUrl));
}

export function saveGoogleSheetUrl(url: string): void {
  const trimmed = url.trim();
  if (!trimmed) {
    window.localStorage.setItem(STORAGE_URL_KEY, '__DISCONNECTED__');
    return;
  }
  if (!isValidAppsScriptUrl(trimmed)) {
    throw new Error(
      'URL mestilah pautan HTTPS Google Apps Script Web App yang sah (https://script.google.com/...).'
    );
  }
  window.localStorage.setItem(STORAGE_URL_KEY, trimmed);
}

function readBrowserCache(): SkasDataset {
  try {
    const raw = window.localStorage.getItem(CACHE_DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SkasDataset>;
      return {
        teachers:
          Array.isArray(parsed.teachers) && parsed.teachers.length > 0
            ? parsed.teachers
            : createSeedTeachers(),
        kekuatan: Array.isArray(parsed.kekuatan) ? parsed.kekuatan : [],
        pencapaian: Array.isArray(parsed.pencapaian) ? parsed.pencapaian : [],
      };
    }
  } catch {
    // ignore corrupted cache
  }
  const initial: SkasDataset = {
    teachers: createSeedTeachers(),
    kekuatan: [],
    pencapaian: [],
  };
  writeBrowserCache(initial);
  return initial;
}

function writeBrowserCache(dataset: SkasDataset): void {
  try {
    window.localStorage.setItem(CACHE_DATA_KEY, JSON.stringify(dataset));
  } catch {
    // ignore storage quota errors
  }
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 10)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function postToAppsScript<T>(
  sheetUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  // Menggunakan text/plain supaya pelayar tidak menghantar CORS preflight (OPTIONS) ke Apps Script
  const res = await fetch(sheetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Ralat sambungan Google Sheet (${res.status}).`);
  }
  const data = (await res.json()) as T & { ok?: boolean; error?: string };
  if (data && data.ok === false) {
    throw new Error(data.error || 'Google Sheet memulangkan ralat.');
  }
  return data;
}

export async function testGoogleSheetConnection(
  sheetUrl: string
): Promise<SheetConnectionTestResult> {
  if (!isValidAppsScriptUrl(sheetUrl)) {
    throw new Error(
      'Sila masukkan URL Web App Google Apps Script yang sah (bermula dengan https://script.google.com/).'
    );
  }
  const sep = sheetUrl.includes('?') ? '&' : '?';
  const res = await fetch(`${sheetUrl}${sep}action=getAll`);
  if (!res.ok) {
    throw new Error('Tidak dapat menghubungi URL Google Apps Script tersebut.');
  }
  const data = (await res.json()) as Partial<SkasDataset> & {
    ok?: boolean;
    error?: string;
    supportsUpload?: boolean;
    driveFolderId?: string;
  };
  if (data.ok === false) {
    throw new Error(data.error || 'Ralat membaca Google Sheet.');
  }
  const normalized = normalizeDatasetDates({
    teachers: Array.isArray(data.teachers) ? data.teachers : [],
    kekuatan: Array.isArray(data.kekuatan) ? data.kekuatan : [],
    pencapaian: Array.isArray(data.pencapaian) ? data.pencapaian : [],
  });
  return {
    ...normalized,
    supportsUpload: Boolean(data.supportsUpload || data.driveFolderId),
  };
}

export async function loadDataset(): Promise<{
  dataset: SkasDataset;
  mode: StorageMode;
}> {
  const sheetUrl = getConfiguredGoogleSheetUrl();
  if (sheetUrl) {
    const sep = sheetUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${sheetUrl}${sep}action=getAll`);
    if (!res.ok) {
      throw new Error('Gagal memuatkan rekod dari Google Sheet.');
    }
    const data = (await res.json()) as Partial<SkasDataset> & { ok?: boolean; error?: string };
    if (data.ok === false) {
      throw new Error(data.error || 'Google Sheet memulangkan ralat.');
    }

    let teachers = Array.isArray(data.teachers) ? data.teachers : [];
    const kekuatan = Array.isArray(data.kekuatan) ? data.kekuatan : [];
    const pencapaian = Array.isArray(data.pencapaian) ? data.pencapaian : [];

    // Jika tab Senarai_Guru masih kosong pada sambungan pertama, isi 31 guru SK Morib secara automatik
    if (teachers.length === 0) {
      const seedTeachers = createSeedTeachers();
      await postToAppsScript(sheetUrl, {
        action: 'seedTeachers',
        teachers: seedTeachers,
      });
      teachers = seedTeachers;
    }

    const dataset = normalizeDatasetDates({ teachers, kekuatan, pencapaian });
    writeBrowserCache(dataset);
    return { dataset, mode: 'google-sheet' };
  }

  try {
    const res = await fetch('/api/records');
    if (res.ok) {
      const data = (await res.json()) as Partial<SkasDataset>;
      const dataset: SkasDataset = {
        teachers:
          Array.isArray(data.teachers) && data.teachers.length > 0
            ? data.teachers
            : createSeedTeachers(),
        kekuatan: Array.isArray(data.kekuatan) ? data.kekuatan : [],
        pencapaian: Array.isArray(data.pencapaian) ? data.pencapaian : [],
      };
      writeBrowserCache(dataset);
      return { dataset, mode: 'local-server' };
    }
  } catch {
    // Vercel static hosting tidak mempunyai /api/records; guna cache pelayar berbenih 31 guru
  }

  return { dataset: readBrowserCache(), mode: 'browser-cache' };
}

export async function syncLocalDatasetToGoogleSheet(
  sheetUrl: string,
  dataset: SkasDataset
): Promise<void> {
  const payload: SkasDataset = {
    teachers: dataset.teachers.length > 0 ? dataset.teachers : createSeedTeachers(),
    kekuatan: dataset.kekuatan,
    pencapaian: dataset.pencapaian,
  };
  await postToAppsScript(sheetUrl, {
    action: 'syncAll',
    payload,
  });
  writeBrowserCache(payload);
}

// ===== TEACHERS CRUD =====
export async function saveTeacherRecord(
  input: { nama: string; noKp?: string },
  editing?: TeacherRecord | null
): Promise<TeacherRecord> {
  const sheetUrl = getConfiguredGoogleSheetUrl();
  const now = new Date().toISOString();

  if (sheetUrl) {
    const record: TeacherRecord = editing
      ? { ...editing, nama: input.nama, noKp: input.noKp || undefined, updatedAt: now }
      : {
          id: generateId('guru'),
          nama: input.nama,
          noKp: input.noKp || undefined,
          createdAt: now,
          updatedAt: now,
        };
    await postToAppsScript(sheetUrl, {
      action: editing ? 'updateTeacher' : 'createTeacher',
      record,
    });
    const cached = readBrowserCache();
    cached.teachers = editing
      ? cached.teachers.map((t) => (t.id === record.id ? record : t))
      : [...cached.teachers, record];
    writeBrowserCache(cached);
    return record;
  }

  try {
    const endpoint = editing ? `/api/teachers/${editing.id}` : '/api/teachers';
    const res = await fetch(endpoint, {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Gagal menyimpan maklumat guru.');
      return data as TeacherRecord;
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Gagal')) throw err;
  }

  const cached = readBrowserCache();
  const record: TeacherRecord = editing
    ? { ...editing, nama: input.nama, noKp: input.noKp || undefined, updatedAt: now }
    : {
        id: generateId('guru'),
        nama: input.nama,
        noKp: input.noKp || undefined,
        createdAt: now,
        updatedAt: now,
      };
  cached.teachers = editing
    ? cached.teachers.map((t) => (t.id === record.id ? record : t))
    : [...cached.teachers, record];
  writeBrowserCache(cached);
  return record;
}

export async function deleteTeacherRecord(id: string): Promise<void> {
  const sheetUrl = getConfiguredGoogleSheetUrl();
  if (sheetUrl) {
    await postToAppsScript(sheetUrl, { action: 'deleteTeacher', id });
    const cached = readBrowserCache();
    cached.teachers = cached.teachers.filter((t) => t.id !== id);
    writeBrowserCache(cached);
    return;
  }

  try {
    const res = await fetch(`/api/teachers/${id}`, { method: 'DELETE' });
    if (res.ok) return;
  } catch {
    // fallback to browser cache
  }

  const cached = readBrowserCache();
  cached.teachers = cached.teachers.filter((t) => t.id !== id);
  writeBrowserCache(cached);
}

// ===== KEKUATAN CRUD =====
export async function saveKekuatanRecord(
  input: Omit<KekuatanRecord, 'id' | 'createdAt' | 'updatedAt'>,
  editing?: KekuatanRecord | null
): Promise<KekuatanRecord> {
  const sheetUrl = getConfiguredGoogleSheetUrl();
  const now = new Date().toISOString();
  const normalizedInput = {
    ...input,
    namaGuru: input.namaGuru.toUpperCase(),
  };

  if (sheetUrl) {
    const record: KekuatanRecord = editing
      ? { ...editing, ...normalizedInput, updatedAt: now }
      : {
          id: generateId('kek'),
          ...normalizedInput,
          createdAt: now,
          updatedAt: now,
        };
    await postToAppsScript(sheetUrl, {
      action: editing ? 'updateKekuatan' : 'createKekuatan',
      record,
    });
    const cached = readBrowserCache();
    cached.kekuatan = editing
      ? cached.kekuatan.map((r) => (r.id === record.id ? record : r))
      : [...cached.kekuatan, record];
    writeBrowserCache(cached);
    return record;
  }

  try {
    const endpoint = editing ? `/api/kekuatan/${editing.id}` : '/api/kekuatan';
    const res = await fetch(endpoint, {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(normalizedInput),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Gagal menyimpan rekod kekuatan.');
      return data as KekuatanRecord;
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Gagal')) throw err;
  }

  const cached = readBrowserCache();
  const record: KekuatanRecord = editing
    ? { ...editing, ...normalizedInput, updatedAt: now }
    : {
        id: generateId('kek'),
        ...normalizedInput,
        createdAt: now,
        updatedAt: now,
      };
  cached.kekuatan = editing
    ? cached.kekuatan.map((r) => (r.id === record.id ? record : r))
    : [...cached.kekuatan, record];
  writeBrowserCache(cached);
  return record;
}

export async function deleteKekuatanRecord(id: string): Promise<void> {
  const sheetUrl = getConfiguredGoogleSheetUrl();
  if (sheetUrl) {
    await postToAppsScript(sheetUrl, { action: 'deleteKekuatan', id });
    const cached = readBrowserCache();
    cached.kekuatan = cached.kekuatan.filter((r) => r.id !== id);
    writeBrowserCache(cached);
    return;
  }

  try {
    const res = await fetch(`/api/kekuatan/${id}`, { method: 'DELETE' });
    if (res.ok) return;
  } catch {
    // fallback
  }

  const cached = readBrowserCache();
  cached.kekuatan = cached.kekuatan.filter((r) => r.id !== id);
  writeBrowserCache(cached);
}

// ===== PENCAPAIAN CRUD =====
export async function savePencapaianRecord(
  input: Omit<PencapaianRecord, 'id' | 'timestamp' | 'tahun'>,
  editing?: PencapaianRecord | null
): Promise<PencapaianRecord> {
  const sheetUrl = getConfiguredGoogleSheetUrl();
  const now = new Date().toISOString();
  const normalizedTarikh = normalizeIsoDate(
    input.tarikhAktiviti,
    editing?.tahun || new Date().getFullYear()
  );
  const tahun =
    Number(normalizedTarikh.slice(0, 4)) || editing?.tahun || new Date().getFullYear();
  const normalizedInput = {
    ...input,
    tarikhAktiviti: normalizedTarikh,
    tahun,
    namaGuru: input.namaGuru.toUpperCase(),
  };

  if (sheetUrl) {
    const record: PencapaianRecord = editing
      ? { ...editing, ...normalizedInput }
      : {
          id: generateId('pen'),
          timestamp: now,
          ...normalizedInput,
        };
    await postToAppsScript(sheetUrl, {
      action: editing ? 'updatePencapaian' : 'createPencapaian',
      record,
    });
    const cached = readBrowserCache();
    cached.pencapaian = editing
      ? cached.pencapaian.map((r) => (r.id === record.id ? record : r))
      : [record, ...cached.pencapaian];
    writeBrowserCache(cached);
    return record;
  }

  try {
    const endpoint = editing ? `/api/pencapaian/${editing.id}` : '/api/pencapaian';
    const res = await fetch(endpoint, {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(normalizedInput),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Gagal menyimpan rekod pencapaian.');
      return data as PencapaianRecord;
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Gagal')) throw err;
  }

  const cached = readBrowserCache();
  const record: PencapaianRecord = editing
    ? { ...editing, ...normalizedInput }
    : {
        id: generateId('pen'),
        timestamp: now,
        ...normalizedInput,
      };
  cached.pencapaian = editing
    ? cached.pencapaian.map((r) => (r.id === record.id ? record : r))
    : [record, ...cached.pencapaian];
  writeBrowserCache(cached);
  return record;
}

export async function deletePencapaianRecord(id: string): Promise<void> {
  const sheetUrl = getConfiguredGoogleSheetUrl();
  if (sheetUrl) {
    await postToAppsScript(sheetUrl, { action: 'deletePencapaian', id });
    const cached = readBrowserCache();
    cached.pencapaian = cached.pencapaian.filter((r) => r.id !== id);
    writeBrowserCache(cached);
    return;
  }

  try {
    const res = await fetch(`/api/pencapaian/${id}`, { method: 'DELETE' });
    if (res.ok) return;
  } catch {
    // fallback
  }

  const cached = readBrowserCache();
  cached.pencapaian = cached.pencapaian.filter((r) => r.id !== id);
  writeBrowserCache(cached);
}

export async function uploadEvidensFile(payload: {
  fileName: string;
  mimeType: string;
  dataBase64: string;
}): Promise<{ url: string; label: string }> {
  const sheetUrl = getConfiguredGoogleSheetUrl();
  if (sheetUrl) {
    try {
      const res = await postToAppsScript<{ url: string; label: string }>(sheetUrl, {
        action: 'uploadEvidens',
        folderId: getGoogleDriveFolderId(),
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        dataBase64: payload.dataBase64,
      });
      return { url: res.url, label: res.label || payload.fileName };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('tidak dikenali')) {
        throw new Error(
          'URL Apps Script yang sedang disambung masih versi lama (belum menyokong muat naik Drive). Tampal URL deployment baharu melalui butang Sheet (atau guna Manage deployments > New version), atau gunakan tab "Pautan Drive / URL".'
        );
      }
      if (/DriveApp|permission|access denied|not authorized/i.test(msg)) {
        throw new Error(
          'Kebenaran Google Drive belum diluluskan pada Apps Script. Buka Apps Script, luluskan akses Google Drive semasa deploy, atau guna tab "Pautan Drive / URL".'
        );
      }
      throw err;
    }
  }

  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Sambungkan Google Sheet dahulu untuk muat naik terus ke Google Drive, atau pilih "Pautan Drive / URL".'
    );
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Gagal memuat naik fail evidens.');
  }
  return data as { url: string; label: string };
}
