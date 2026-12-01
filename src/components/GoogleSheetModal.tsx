import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Copy,
  FileSpreadsheet,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Unplug,
} from 'lucide-react';
import { APPS_SCRIPT_CODE } from '../services/appsScriptTemplate';
import {
  getGoogleDriveFolderId,
  getGoogleDriveFolderUrl,
  getGoogleSheetId,
  getGoogleSheetUrl,
} from '../config/googleConfig';
import {
  getConfiguredGoogleSheetUrl,
  isUsingEnvSheetUrl,
  saveGoogleSheetUrl,
  syncLocalDatasetToGoogleSheet,
  testGoogleSheetConnection,
  type SkasDataset,
  type StorageMode,
} from '../services/skasStorage';

interface GoogleSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMode: StorageMode;
  currentDataset: SkasDataset;
  onConnected: () => Promise<void>;
  showToast: (msg: string) => void;
}

export const GoogleSheetModal: React.FC<GoogleSheetModalProps> = ({
  isOpen,
  onClose,
  currentMode,
  currentDataset,
  onConnected,
  showToast,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const envLocked = isUsingEnvSheetUrl();

  useEffect(() => {
    if (!isOpen) return;
    setUrlInput(getConfiguredGoogleSheetUrl());
    setError('');
    setStatusMessage('');
    setConfirmOverwrite(false);
    setCopied(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Tidak dapat menyalin secara automatik. Sila salin fail Code.gs dari repositori.');
    }
  };

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError('Sila masukkan URL Web App Google Apps Script.');
      return;
    }

    setTesting(true);
    try {
      const sheetData = await testGoogleSheetConnection(trimmed);
      saveGoogleSheetUrl(trimmed);
      await onConnected();
      setStatusMessage(
        `Berjaya disambungkan! Rekod ditemui: ${sheetData.teachers.length} guru, ${sheetData.kekuatan.length} kekuatan, ${sheetData.pencapaian.length} pencapaian.`
      );
      showToast('Sambungan Google Sheet berpusat berjaya diaktifkan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyambung ke Google Sheet.');
    } finally {
      setTesting(false);
    }
  };

  const handleConfirmSyncPush = async () => {
    const targetUrl = urlInput.trim() || getConfiguredGoogleSheetUrl();
    if (!targetUrl) {
      setError('Sila simpan URL Web App Google Sheet terlebih dahulu.');
      setConfirmOverwrite(false);
      return;
    }
    setError('');
    setSyncing(true);
    try {
      saveGoogleSheetUrl(targetUrl);
      await syncLocalDatasetToGoogleSheet(targetUrl, currentDataset);
      await onConnected();
      setConfirmOverwrite(false);
      setStatusMessage(
        `Semua ${currentDataset.teachers.length} guru, ${currentDataset.kekuatan.length} kekuatan & ${currentDataset.pencapaian.length} pencapaian telah disegerakkan ke Google Sheet.`
      );
      showToast('Data berjaya dimuat naik ke Google Sheet berpusat.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyegerakkan data ke Google Sheet.');
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    setError('');
    setStatusMessage('');
    saveGoogleSheetUrl('');
    setUrlInput('');
    await onConnected();
    showToast('Sambungan Google Sheet pelayar telah diputuskan.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gsheet-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 id="gsheet-modal-title" className="text-lg font-bold text-slate-900">
                Penyimpanan Berpusat Google Sheet & Vercel
              </h2>
              <p className="text-xs text-slate-600">
                Status semasa:{' '}
                <span className="font-semibold text-slate-900">
                  {currentMode === 'google-sheet'
                    ? 'Tersambung ke Google Sheet Berpusat'
                    : currentMode === 'local-server'
                      ? 'Pelayan Lokal (AI Studio)'
                      : 'Simpanan Pelayar Sementara'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup tetapan Google Sheet"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {statusMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {statusMessage}
            </div>
          )}

          {/* Rekod ID Rasmi Sekolah */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                ID Google Sheet Rasmi
              </div>
              <div className="font-mono-tabular mt-1 truncate text-xs font-semibold text-slate-900">
                {getGoogleSheetId()}
              </div>
              <a
                href={getGoogleSheetUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 underline hover:text-emerald-950"
              >
                Buka Google Sheet SK@S
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-900">
                ID Folder Google Drive (Sijil)
              </div>
              <div className="font-mono-tabular mt-1 truncate text-xs font-semibold text-slate-900">
                {getGoogleDriveFolderId()}
              </div>
              <a
                href={getGoogleDriveFolderUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-800 underline hover:text-blue-950"
              >
                Buka Folder Google Drive
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Step 1: Copy Apps Script */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Langkah 1: Pasang Skrip pada Google Sheet SK Morib (Sekali Sahaja)
              </h3>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Skrip Disalin!' : 'Salin Kod Apps Script'}
              </button>
            </div>
            <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700">
              <li>
                Buka{' '}
                <a
                  href={getGoogleSheetUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 underline"
                >
                  Google Sheet Rasmi SK Morib
                  <ExternalLink className="h-3 w-3" />
                </a>{' '}
                yang telah dipautkan di atas.
              </li>
              <li>
                Klik menu <strong>Extensions &gt; Apps Script</strong>, padam kod asal, dan tampal kod yang disalin di atas (ID Sheet &amp; ID Folder Drive telah dimasukkan secara automatik).
              </li>
              <li>
                Klik <strong>Deploy &gt; New deployment &gt; Web app</strong>. Tetapkan <em>Execute as: Me</em> dan <em>Who has access: Anyone</em>, kemudian luluskan akses Sheets &amp; Drive.
              </li>
              <li>
                Salin <strong>Web App URL</strong> (berakhir dengan <code>/exec</code>) dan tampal di bawah.
              </li>
            </ol>
          </div>

          {/* Step 2: Connect URL */}
          <form onSubmit={handleTestAndSave} className="space-y-3 rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-slate-900">
              Langkah 2: Sambung URL Web App Google Sheet
            </h3>
            {envLocked && (
              <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900">
                URL sedang ditetapkan secara berpusat melalui pemboleh ubah persekitaran <code>VITE_GOOGLE_SHEET_SYNC_URL</code> (Vercel / .env).
              </p>
            )}
            <div>
              <label htmlFor="gsheet-url-input" className="mb-1 block text-xs font-semibold text-slate-700">
                URL Web App Google Apps Script
              </label>
              <input
                id="gsheet-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                disabled={envLocked}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none disabled:bg-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {!envLocked && (
                <button
                  type="submit"
                  disabled={testing}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                  {testing ? 'Menguji Sambungan...' : 'Uji & Simpan Sambungan'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmOverwrite(true)}
                disabled={syncing || !urlInput.trim()}
                className="inline-flex items-center gap-2 rounded-lg border border-blue-300 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-100 disabled:opacity-50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Hantar Data Sedia Ada ke Google Sheet
              </button>

              {!envLocked && getConfiguredGoogleSheetUrl() && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Unplug className="h-3.5 w-3.5" />
                  Putuskan
                </button>
              )}
            </div>
          </form>

          {/* Explicit Confirmation Box for Mutating Google Sheet */}
          {confirmOverwrite && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-amber-950">
                    Sahkan Muat Naik & Ganti Data Google Sheet?
                  </h4>
                  <p className="mt-1 text-xs text-amber-900">
                    Tindakan ini akan menulis semula 3 tab (<strong>Senarai_Guru</strong>: {currentDataset.teachers.length} rekod,{' '}
                    <strong>Kekuatan_Kami</strong>: {currentDataset.kekuatan.length} rekod, dan{' '}
                    <strong>Pencapaian_Kami</strong>: {currentDataset.pencapaian.length} rekod) ke dalam Google Sheet yang disambungkan.
                  </p>
                  <div className="mt-3 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleConfirmSyncPush}
                      disabled={syncing}
                      className="rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
                    >
                      {syncing ? 'Sedang Menyegerak...' : 'Ya, Sahkan & Segerak'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmOverwrite(false)}
                      disabled={syncing}
                      className="rounded-lg border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: GitHub & Vercel Deployment Tip */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-bold text-slate-900">
              Langkah 3: Deploy ke GitHub & Vercel (Untuk Semua Guru SK Morib)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              Muat naik kod ini ke repositori <strong>GitHub</strong> anda dan import ke <strong>Vercel</strong>. Di dalam <em>Vercel Project Settings &gt; Environment Variables</em>, tambah pemboleh ubah bernama{' '}
              <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-semibold text-slate-900">
                VITE_GOOGLE_SHEET_SYNC_URL
              </code>{' '}
              dengan nilai Web App URL tadi supaya semua guru yang membuka pautan Vercel terus menyimpan rekod ke Google Sheet yang sama tanpa perlu tetapan manual.
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
