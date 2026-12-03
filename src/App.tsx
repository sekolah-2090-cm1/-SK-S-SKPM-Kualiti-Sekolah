import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Printer,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  X,
  FileSpreadsheet,
  CalendarRange,
  ChevronRight,
  Home,
} from 'lucide-react';
import { KekuatanRecord, PencapaianRecord, TeacherRecord } from './types/skas';
import { KekuatanTable } from './components/KekuatanTable';
import { PencapaianTable } from './components/PencapaianTable';
import { KekuatanModal } from './components/KekuatanModal';
import { PencapaianModal } from './components/PencapaianModal';
import { TeacherDirectory } from './components/TeacherDirectory';
import { LaporanView } from './components/LaporanView';
import { RingkasanChart } from './components/RingkasanChart';
import { GoogleSheetModal } from './components/GoogleSheetModal';
import {
  loadDataset,
  deleteKekuatanRecord,
  deletePencapaianRecord,
  type StorageMode,
} from './services/skasStorage';
import { getAvailableYears, getKekuatanYears } from './utils/formatters';

type ActiveTab = 'ringkasan' | 'kekuatan' | 'pencapaian' | 'guru' | 'laporan';

type ToastVariant = 'success' | 'error';

const TAB_LABELS: Record<ActiveTab, string> = {
  ringkasan: 'Ringkasan',
  kekuatan: 'Kekuatan Kami',
  pencapaian: 'Pencapaian Kami',
  guru: 'Senarai Guru',
  laporan: 'Laporan SK@S',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('ringkasan');
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [kekuatan, setKekuatan] = useState<KekuatanRecord[]>([]);
  const [pencapaian, setPencapaian] = useState<PencapaianRecord[]>([]);
  const [storageMode, setStorageMode] = useState<StorageMode>('local-server');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [crestImgError, setCrestImgError] = useState(false);

  const [ringkasanYear, setRingkasanYear] = useState<string>('Semua');

  const [kekuatanModalOpen, setKekuatanModalOpen] = useState(false);
  const [editingKekuatan, setEditingKekuatan] = useState<KekuatanRecord | null>(null);

  const [pencapaianModalOpen, setPencapaianModalOpen] = useState(false);
  const [editingPencapaian, setEditingPencapaian] = useState<PencapaianRecord | null>(null);

  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: ToastVariant } | null>(null);

  const showToast = useCallback((message: string, variant: ToastVariant = 'success') => {
    setToast({ message, variant });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { dataset, mode } = await loadDataset();
      setTeachers(dataset.teachers);
      setKekuatan(dataset.kekuatan);
      setPencapaian(dataset.pencapaian);
      setStorageMode(mode);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat memuatkan rekod SK@S. Sila cuba semula.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const availableYears = useMemo(
    () => getAvailableYears(kekuatan, pencapaian),
    [kekuatan, pencapaian]
  );

  const ringkasanKekuatan = useMemo(() => {
    if (ringkasanYear === 'Semua') return kekuatan;
    const yr = Number(ringkasanYear);
    return kekuatan.filter((k) => getKekuatanYears(k).includes(yr));
  }, [kekuatan, ringkasanYear]);

  const ringkasanPencapaian = useMemo(() => {
    if (ringkasanYear === 'Semua') return pencapaian;
    const yr = Number(ringkasanYear);
    return pencapaian.filter((p) => p.tahun === yr);
  }, [pencapaian, ringkasanYear]);

  const ringkasanYearLabel =
    ringkasanYear === 'Semua' ? 'Semua Tahun' : `Tahun ${ringkasanYear}`;

  const metrics = useMemo(() => {
    const totalTeachers = teachers.length;
    const totalKekuatan = ringkasanKekuatan.reduce(
      (acc, rec) => acc + rec.senaraiLantikan.length,
      0
    );
    const totalJuPt = ringkasanKekuatan.reduce(
      (acc, rec) =>
        acc +
        rec.senaraiLantikan.filter(
          (l) =>
            l.jenis === 'Jurulatih Utama (JU)' ||
            l.jenis === 'Pegawai Teknikal (PT)'
        ).length,
      0
    );
    const totalPencapaian = ringkasanPencapaian.length;
    const totalEmasJohan = ringkasanPencapaian.filter(
      (p) => p.pencapaian === 'Johan' || p.pencapaian === 'Anugerah Emas'
    ).length;
    return { totalTeachers, totalKekuatan, totalJuPt, totalPencapaian, totalEmasJohan };
  }, [teachers, ringkasanKekuatan, ringkasanPencapaian]);

  const handleOpenCreateKekuatan = () => {
    setEditingKekuatan(null);
    setKekuatanModalOpen(true);
  };

  const handleOpenEditKekuatan = (record: KekuatanRecord) => {
    setEditingKekuatan(record);
    setKekuatanModalOpen(true);
  };

  const handleSavedKekuatan = (saved: KekuatanRecord, isEdit: boolean) => {
    setKekuatan((prev) =>
      isEdit ? prev.map((r) => (r.id === saved.id ? saved : r)) : [...prev, saved]
    );
    showToast(
      isEdit
        ? `Rekod kekuatan ${saved.namaGuru} dikemaskini.`
        : `Rekod kekuatan ${saved.namaGuru} disimpan.`,
      'success'
    );
  };

  const handleDeleteKekuatan = async (id: string) => {
    try {
      await deleteKekuatanRecord(id);
      setKekuatan((prev) => prev.filter((r) => r.id !== id));
      showToast('Rekod kekuatan berjaya dipadam.', 'success');
    } catch {
      showToast('Gagal memadam rekod kekuatan.', 'error');
    }
  };

  const handleOpenCreatePencapaian = () => {
    setEditingPencapaian(null);
    setPencapaianModalOpen(true);
  };

  const handleOpenEditPencapaian = (record: PencapaianRecord) => {
    setEditingPencapaian(record);
    setPencapaianModalOpen(true);
  };

  const handleSavedPencapaian = (saved: PencapaianRecord, isEdit: boolean) => {
    setPencapaian((prev) =>
      isEdit ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev]
    );
    showToast(
      isEdit
        ? `Rekod pencapaian ${saved.namaAktiviti} dikemaskini.`
        : `Rekod pencapaian ${saved.namaAktiviti} disimpan.`,
      'success'
    );
  };

  const handleDeletePencapaian = async (id: string) => {
    try {
      await deletePencapaianRecord(id);
      setPencapaian((prev) => prev.filter((r) => r.id !== id));
      showToast('Rekod pencapaian berjaya dipadam.', 'success');
    } catch {
      showToast('Gagal memadam rekod pencapaian.', 'error');
    }
  };

  const storageLabel =
    storageMode === 'google-sheet'
      ? 'Google Sheet Berpusat'
      : storageMode === 'local-server'
        ? 'Simpanan Lokal'
        : 'Cache Pelayar';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Bar Navigasi Atas Minimalist (60-30-10) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a
            href="#ringkasan"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('ringkasan');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
          >
            {!crestImgError ? (
              <img
                src="/assets/aistudio/SKM__34c3fb9e.png"
                alt="Lencana SK Morib"
                referrerPolicy="no-referrer"
                onError={() => setCrestImgError(true)}
                className="h-9 w-9 rounded-lg object-contain"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-white">
                SKM
              </div>
            )}
            <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Portal SK@S SK Morib
            </span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {(Object.keys(TAB_LABELS) as ActiveTab[]).map((key) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`border-b-2 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isActive
                      ? 'border-blue-600 font-bold text-blue-600'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {TAB_LABELS[key]}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSheetModalOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              title="Tetapan Google Sheet & Drive"
            >
              <FileSpreadsheet className="h-4 w-4 text-green-600" />
              <span className="hidden sm:inline">Sheet</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('laporan');
                setTimeout(() => window.print(), 150);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Printer className="h-4 w-4" />
              Cetak
            </button>
          </div>
        </div>

        {/* Navigasi Telefon & Tablet (< lg) — Susunan berbaris tanpa skrol melintang */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200 bg-slate-50 px-4 py-2.5 lg:hidden">
          {(Object.keys(TAB_LABELS) as ActiveTab[]).map((tabKey) => {
            const isActive = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {TAB_LABELS[tabKey]}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] space-y-6 px-4 py-6 sm:px-6">
        {/* Breadcrumb Lokasi Semasa */}
        <nav aria-label="Breadcrumb" className="no-print flex items-center gap-1.5 text-sm text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('ringkasan')}
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            <Home className="h-4 w-4" />
            Portal SK@S
          </button>
          <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span className="font-semibold text-slate-900">{TAB_LABELS[activeTab]}</span>
        </nav>

        {loadError && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={fetchRecords}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4" />
              Cuba Semula
            </button>
          </div>
        )}

        {/* Print Letterhead */}
        <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-6">
          <div className="flex items-center gap-4">
            {!crestImgError && (
              <img
                src="/assets/aistudio/SKM__34c3fb9e.png"
                alt="Lencana SK Morib"
                className="h-14 w-14 object-contain"
              />
            )}
            <div>
              <h1 className="text-xl font-bold uppercase text-slate-900">
                Sekolah Kebangsaan Morib · 42700 Banting, Kuala Langat, Selangor
              </h1>
              <p className="text-sm text-slate-700">
                Portal Perekodan SK@S (SKPM Kualiti@Sekolah)
              </p>
            </div>
          </div>
        </div>

        {/* RINGKASAN (Tiada Butang Isi Borang Di Sini) */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-6">
            <section className="no-print surface-card px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <CalendarRange className="h-4 w-4 text-blue-600" />
                  <label htmlFor="ringkasan-tahun" className="text-sm font-semibold text-slate-800">
                    Tahun:
                  </label>
                  <select
                    id="ringkasan-tahun"
                    value={ringkasanYear}
                    onChange={(e) => setRingkasanYear(e.target.value)}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    <option value="Semua">Semua Tahun</option>
                    {availableYears.map((yr) => (
                      <option key={yr} value={String(yr)}>
                        Tahun {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                  <span>
                    Sumber Data: <strong className="font-semibold text-slate-900">{storageLabel}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSheetModalOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-green-600" />
                    {storageMode === 'google-sheet' ? 'Urus Sheet' : 'Sambung Sheet'}
                  </button>
                </div>
              </div>
            </section>

            {/* Kad Metrik 60-30-10 */}
            <section className="no-print grid grid-cols-2 gap-4 lg:grid-cols-4">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="surface-card animate-pulse p-5">
                    <div className="h-3.5 w-24 rounded bg-slate-200" />
                    <div className="mt-3 h-8 w-14 rounded bg-slate-200" />
                    <div className="mt-2 h-3.5 w-20 rounded bg-slate-100" />
                  </div>
                ))
              ) : (
                <>
                  <div className="surface-card surface-interactive p-5">
                    <div className="text-sm font-semibold text-slate-600">Guru Berdaftar</div>
                    <div className="tabular-nums mt-2 text-3xl font-extrabold text-slate-900">
                      {metrics.totalTeachers}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">SK Morib</div>
                  </div>
                  <div className="surface-card surface-interactive p-5">
                    <div className="text-sm font-semibold text-slate-600">
                      Kekuatan &amp; Kepakaran
                    </div>
                    <div className="tabular-nums mt-2 text-3xl font-extrabold text-green-700">
                      {metrics.totalKekuatan}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      JU &amp; PT: {metrics.totalJuPt} · {ringkasanYearLabel}
                    </div>
                  </div>
                  <div className="surface-card surface-interactive p-5">
                    <div className="text-sm font-semibold text-slate-600">Pencapaian Sekolah</div>
                    <div className="tabular-nums mt-2 text-3xl font-extrabold text-blue-600">
                      {metrics.totalPencapaian}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{ringkasanYearLabel}</div>
                  </div>
                  <div className="surface-card surface-interactive p-5">
                    <div className="text-sm font-semibold text-slate-600">Johan &amp; Emas</div>
                    <div className="tabular-nums mt-2 text-3xl font-extrabold text-slate-900">
                      {metrics.totalEmasJohan}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Kemenangan tertinggi</div>
                  </div>
                </>
              )}
            </section>

            <RingkasanChart
              kekuatan={ringkasanKekuatan}
              pencapaian={ringkasanPencapaian}
              teachers={teachers}
              selectedYearLabel={ringkasanYearLabel}
              loading={loading}
            />

            <PencapaianTable
              records={pencapaian}
              loading={loading}
              onEdit={handleOpenEditPencapaian}
              onDelete={handleDeletePencapaian}
              onOpenCreate={handleOpenCreatePencapaian}
              allowCreate={false}
              selectedYear={ringkasanYear}
            />
            <KekuatanTable
              records={kekuatan}
              loading={loading}
              onEdit={handleOpenEditKekuatan}
              onDelete={handleDeleteKekuatan}
              onOpenCreate={handleOpenCreateKekuatan}
              allowCreate={false}
              selectedYear={ringkasanYear}
            />
          </div>
        )}

        {/* KEKUATAN KAMI */}
        {activeTab === 'kekuatan' && (
          <KekuatanTable
            records={kekuatan}
            loading={loading}
            onEdit={handleOpenEditKekuatan}
            onDelete={handleDeleteKekuatan}
            onOpenCreate={handleOpenCreateKekuatan}
            allowCreate={true}
          />
        )}

        {/* PENCAPAIAN KAMI */}
        {activeTab === 'pencapaian' && (
          <PencapaianTable
            records={pencapaian}
            loading={loading}
            onEdit={handleOpenEditPencapaian}
            onDelete={handleDeletePencapaian}
            onOpenCreate={handleOpenCreatePencapaian}
            allowCreate={true}
          />
        )}

        {/* SENARAI GURU */}
        {activeTab === 'guru' && (
          <TeacherDirectory
            teachers={teachers}
            loading={loading}
            onAdded={(teacher) => {
              setTeachers((prev) => [...prev, teacher]);
              showToast(`Guru ${teacher.nama} berjaya ditambah.`, 'success');
            }}
            onUpdated={(teacher) => {
              setTeachers((prev) =>
                prev.map((t) => (t.id === teacher.id ? teacher : t))
              );
              showToast(`Maklumat ${teacher.nama} dikemaskini.`, 'success');
            }}
            onDeleted={(id) => {
              setTeachers((prev) => prev.filter((t) => t.id !== id));
              showToast('Ahli guru berjaya dipadam.', 'success');
            }}
            onError={(msg) => showToast(msg, 'error')}
          />
        )}

        {/* LAPORAN SK@S */}
        {activeTab === 'laporan' && (
          <LaporanView kekuatan={kekuatan} pencapaian={pencapaian} />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-2 px-4 py-4 text-sm text-slate-600 sm:flex-row sm:px-6">
          <span>Portal SK@S · Sekolah Kebangsaan Morib</span>
          <span>SKPM Kualiti@Sekolah</span>
        </div>
      </footer>

      {/* Modals */}
      <KekuatanModal
        isOpen={kekuatanModalOpen}
        onClose={() => setKekuatanModalOpen(false)}
        onSaved={handleSavedKekuatan}
        editingRecord={editingKekuatan}
        teachers={teachers}
      />

      <PencapaianModal
        isOpen={pencapaianModalOpen}
        onClose={() => setPencapaianModalOpen(false)}
        onSaved={handleSavedPencapaian}
        editingRecord={editingPencapaian}
        teachers={teachers}
      />

      <GoogleSheetModal
        isOpen={sheetModalOpen}
        onClose={() => setSheetModalOpen(false)}
        currentMode={storageMode}
        currentDataset={{ teachers, kekuatan, pencapaian }}
        onConnected={fetchRecords}
        showToast={showToast}
      />

      {/* Toast Notification (Berjaya: Hijau / Ralat: Merah) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-lg border px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.variant === 'error'
              ? 'border-red-700 bg-red-600 text-white'
              : 'border-green-700 bg-green-600 text-white'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="h-5 w-5 shrink-0 text-white" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-white" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
