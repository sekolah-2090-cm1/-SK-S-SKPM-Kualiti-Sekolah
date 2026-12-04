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
  Loader2,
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
  isValidAppsScriptUrl,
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
  showToast: (msg: string, variant?: 'success' | 'error') => void;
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
  const [urlTouched, setUrlTouched] = useState(false);
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [versionWarning, setVersionWarning] = useState('');
  const envLocked = isUsingEnvSheetUrl();

  useEffect(() => {
    if (!isOpen) return;
    setUrlInput(getConfiguredGoogleSheetUrl());
    setUrlTouched(false);
    setError('');
    setStatusMessage('');
    setVersionWarning('');
    setConfirmOverwrite(false);
    setCopied(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const trimmedInput = urlInput.trim();
  const urlValidationError =
    urlTouched && trimmedInput && !isValidAppsScriptUrl(trimmedInput)
      ? 'URL mestilah pautan HTTPS Google Apps Script yang sah (https://script.google.com/macros/s/.../exec).'
      : '';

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
    setUrlTouched(true);
    setError('');
    setStatusMessage('');
    setVersionWarning('');
    if (!trimmedInput) {
      setError('Sila masukkan URL Web App Google Apps Script.');
      return;
    }
    if (!isValidAppsScriptUrl(trimmedInput)) {
      return;
    }

    setTesting(true);
    try {
      const sheetData = await testGoogleSheetConnection(trimmedInput);
      saveGoogleSheetUrl(trimmedInput);
      await onConnected();
      setStatusMessage(
        `Berjaya disambungkan! Rekod ditemui: ${sheetData.teachers.length} guru, ${sheetData.kekuatan.length} kekuatan, ${sheetData.pencapaian.length} pencapaian.`
      );
      if (!sheetData.supportsUpload) {
        setVersionWarning(
          'Perhatian: URL ini masih menjalankan versi Apps Script lama (muat naik fail terus ke Google Drive belum aktif). Jika anda memilih "New deployment", sila tampal URL /exec baharu di bawah. Jika mahu kekalkan URL sama, klik Deploy > Manage deployments > ikon pensel > Version: New version > Deploy.'
        );
      }
      showToast('Sambungan Google Sheet berpusat berjaya diaktifkan.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyambung ke Google Sheet.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setTesting(false);
    }
  };

  const handleConfirmSyncPush = async () => {
    const targetUrl = trimmedInput || getConfiguredGoogleSheetUrl();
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
      showToast('Data berjaya dimuat naik ke Google Sheet berpusat.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyegerakkan data ke Google Sheet.';
      setError(msg);
      showToast(msg, 'error');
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
    showToast('Sambungan Google Sheet pelayar telah diputuskan.', 'success');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gsheet-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-800">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 id="gsheet-modal-title" className="text-lg font-bold text-slate-900">
                Penyimpanan Berpusat Google Sheet &amp; Vercel
              </h2>
              <p className="text-xs text-slate-600 sm:text-sm">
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
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
            aria-label="Tutup tetapan Google Sheet"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {statusMessage && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              {statusMessage}
            </div>
          )}

          {versionWarning && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{versionWarning}</span>
            </div>
          )}

          {/* Rekod ID Rasmi Sekolah */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-bold text-slate-700">ID Google Sheet Rasmi</div>
              <div className="tabular-nums mt-1 truncate text-sm font-semibold text-slate-900">
                {getGoogleSheetId()}
              </div>
              <a
                href={getGoogleSheetUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 underline hover:text-blue-800"
              >
                Buka Google Sheet SK@S
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-bold text-slate-700">ID Folder Google Drive (Sijil)</div>
              <div className="tabular-nums mt-1 truncate text-sm font-semibold text-slate-900">
                {getGoogleDriveFolderId()}
              </div>
              <a
                href={getGoogleDriveFolderUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 underline hover:text-blue-800"
              >
                Buka Folder Google Drive
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Langkah 1 */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Langkah 1: Pasang Skrip pada Google Sheet SK Morib (Sekali Sahaja)
              </h3>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Skrip Disalin!' : 'Salin Kod Apps Script'}
              </button>
            </div>
            <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
              <li>
                Buka{' '}
                <a
                  href={getGoogleSheetUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 underline"
                >
                  Google Sheet Rasmi SK Morib
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>{' '}
                yang telah dipautkan di atas.
              </li>
              <li>
                Klik menu <strong>Extensions &gt; Apps Script</strong>, padam kod asal, dan tampal kod yang disalin di atas.
              </li>
              <li>
                <strong>Pemasangan baharu:</strong> Klik <strong>Deploy &gt; New deployment &gt; Web app</strong> (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>), kemudian salin <strong>Web App URL baharu</strong> (<code>/exec</code>) dan tampal di Langkah 2.
              </li>
              <li>
                <strong>Kemaskini skrip sedia ada (kekalkan URL sama):</strong> Klik <strong>Deploy &gt; Manage deployments &gt; ikon pensel (Edit) &gt; Version: New version &gt; Deploy</strong>, dan luluskan kebenaran Google Drive jika diminta.
              </li>
            </ol>
          </div>

          {/* Langkah 2 */}
          <form onSubmit={handleTestAndSave} className="space-y-3 rounded-lg border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-slate-900">
              Langkah 2: Sambung URL Web App Google Sheet
            </h3>
            {envLocked && (
              <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
                URL sedang ditetapkan secara berpusat melalui pemboleh ubah persekitaran{' '}
                <code>VITE_GOOGLE_SHEET_SYNC_URL</code>.
              </p>
            )}
            <div>
              <label htmlFor="gsheet-url-input" className="mb-1.5 block text-sm font-semibold text-slate-800">
                URL Web App Google Apps Script
              </label>
              <input
                id="gsheet-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onBlur={() => setUrlTouched(true)}
                disabled={envLocked}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                aria-invalid={Boolean(urlValidationError)}
                className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-100 ${
                  urlValidationError
                    ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                    : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                }`}
              />
              {urlValidationError && (
                <p className="mt-1.5 text-xs text-red-600">{urlValidationError}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {!envLocked && (
                <button
                  type="submit"
                  disabled={testing}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
                  {testing ? 'Menguji Sambungan...' : 'Uji & Simpan Sambungan'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmOverwrite(true)}
                disabled={syncing || !trimmedInput}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Hantar Data Sedia Ada ke Google Sheet
              </button>

              {!envLocked && getConfiguredGoogleSheetUrl() && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <Unplug className="h-4 w-4" />
                  Putuskan
                </button>
              )}
            </div>
          </form>

          {confirmOverwrite && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-slate-900">
                    Sahkan Muat Naik &amp; Ganti Data Google Sheet?
                  </h4>
                  <p className="mt-1 text-sm text-slate-700">
                    Tindakan ini akan menulis semula 3 tab (<strong>Senarai_Guru</strong>: {currentDataset.teachers.length},{' '}
                    <strong>Kekuatan_Kami</strong>: {currentDataset.kekuatan.length}, dan{' '}
                    <strong>Pencapaian_Kami</strong>: {currentDataset.pencapaian.length}) ke Google Sheet.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleConfirmSyncPush}
                      disabled={syncing}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {syncing && <Loader2 className="h-4 w-4 animate-spin" />}
                      {syncing ? 'Sedang Menyegerak...' : 'Ya, Sahkan & Segerak'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmOverwrite(false)}
                      disabled={syncing}
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Langkah 3 */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-900">
              Langkah 3: Deploy ke GitHub &amp; Vercel
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              Dalam <em>Vercel Project Settings &gt; Environment Variables</em>, tambah{' '}
              <code className="rounded bg-slate-200 px-1.5 py-0.5 font-semibold text-slate-900">
                VITE_GOOGLE_SHEET_SYNC_URL
              </code>{' '}
              dengan nilai Web App URL supaya semua guru menggunakan Google Sheet yang sama.
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center rounded-lg bg-slate-800 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-900"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
