import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Printer,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  X,
  FileSpreadsheet,
  CalendarRange,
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
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(''), 3600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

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
    return { totalTeachers, totalJuPt, totalPencapaian, totalEmasJohan };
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
        : `Rekod kekuatan ${saved.namaGuru} disimpan.`
    );
  };

  const handleDeleteKekuatan = async (id: string) => {
    try {
      await deleteKekuatanRecord(id);
      setKekuatan((prev) => prev.filter((r) => r.id !== id));
      showToast('Rekod kekuatan dipadam.');
    } catch {
      showToast('Gagal memadam rekod.');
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
        : `Rekod pencapaian ${saved.namaAktiviti} disimpan.`
    );
  };

  const handleDeletePencapaian = async (id: string) => {
    try {
      await deletePencapaianRecord(id);
      setPencapaian((prev) => prev.filter((r) => r.id !== id));
      showToast('Rekod pencapaian dipadam.');
    } catch {
      showToast('Gagal memadam rekod.');
    }
  };

  const storageLabel =
    storageMode === 'google-sheet'
      ? 'Google Sheet Berpusat'
      : storageMode === 'local-server'
        ? 'Simpanan Lokal'
        : 'Cache Pelayar';

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Futuristic Pastel Ambient Lighting */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute -top-36 -left-24 h-[480px] w-[480px] rounded-full opacity-60 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(125, 211, 252, 0.65) 0%, rgba(125, 211, 252, 0) 70%)',
          }}
        />
        <div
          className="absolute top-20 right-[-6rem] h-[440px] w-[440px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(110, 231, 183, 0.65) 0%, rgba(110, 231, 183, 0) 70%)',
          }}
        />
        <div
          className="absolute bottom-[-8rem] left-1/3 h-[440px] w-[540px] rounded-full opacity-50 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(165, 180, 252, 0.45) 0%, rgba(165, 180, 252, 0) 70%)',
          }}
        />
      </div>

      {/* Compact Sticky Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-white/90 bg-white/80 backdrop-blur-md shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <a
            href="#ringkasan"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('ringkasan');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            {!crestImgError ? (
              <img
                src="/assets/aistudio/SKM__34c3fb9e.png"
                alt="Lencana SK Morib"
                referrerPolicy="no-referrer"
                onError={() => setCrestImgError(true)}
                className="h-9 w-9 rounded-md object-contain"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-emerald-700 to-teal-700 text-xs font-bold text-white">
                SKM
              </div>
            )}
            <span className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-base">
              Portal SK@S SK Morib
            </span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            {(
              [
                ['ringkasan', 'Ringkasan'],
                ['kekuatan', 'Kekuatan Kami'],
                ['pencapaian', 'Pencapaian Kami'],
                ['guru', 'Senarai Guru'],
                ['laporan', 'Laporan SK@S'],
              ] as [ActiveTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === key
                    ? 'border-teal-600 font-semibold text-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSheetModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white whitespace-nowrap shrink-0"
              title="Tetapan Google Sheet & Drive"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Sheet</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('laporan');
                setTimeout(() => window.print(), 150);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak
            </button>
          </div>
        </div>

        {/* Tablet / Mobile Nav Strip */}
        <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden">
          {(
            [
              ['ringkasan', 'Ringkasan'],
              ['kekuatan', 'Kekuatan Kami'],
              ['pencapaian', 'Pencapaian Kami'],
              ['guru', 'Senarai Guru'],
              ['laporan', 'Laporan SK@S'],
            ] as [ActiveTab, string][]
          ).map(([tabKey, label]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === tabKey
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 font-semibold text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        {loadError && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={fetchRecords}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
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

        {/* RINGKASAN (No Entry Buttons Here) */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-5">
            <section className="no-print glass-surface rounded-2xl px-5 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <CalendarRange className="h-4 w-4 text-teal-700" />
                  <label htmlFor="ringkasan-tahun" className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    Tahun:
                  </label>
                  <select
                    id="ringkasan-tahun"
                    value={ringkasanYear}
                    onChange={(e) => setRingkasanYear(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="Semua">Semua Tahun</option>
                    {availableYears.map((yr) => (
                      <option key={yr} value={String(yr)}>
                        Tahun {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2.5 text-xs text-slate-700">
                  <span>
                    Data: <strong className="text-slate-900">{storageLabel}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSheetModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                    {storageMode === 'google-sheet' ? 'Urus Sheet' : 'Sambung Sheet'}
                  </button>
                </div>
              </div>
            </section>

            {/* Compact Futuristic Gradient KPI Grid */}
            <section className="no-print grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              <div className="glass-surface glass-interactive relative overflow-hidden rounded-2xl p-4">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-slate-700 to-indigo-600" />
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                  Guru Berdaftar
                </div>
                <div className="font-mono-tabular mt-1.5 text-3xl font-extrabold text-slate-900">
                  {metrics.totalTeachers}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">SK Morib</div>
              </div>
              <div className="glass-surface glass-interactive relative overflow-hidden rounded-2xl p-4">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-teal-500" />
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                  Lantikan JU & PT
                </div>
                <div className="font-mono-tabular mt-1.5 text-3xl font-extrabold text-emerald-800">
                  {metrics.totalJuPt}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">{ringkasanYearLabel}</div>
              </div>
              <div className="glass-surface glass-interactive relative overflow-hidden rounded-2xl p-4">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 to-cyan-500" />
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                  Pencapaian Murid
                </div>
                <div className="font-mono-tabular mt-1.5 text-3xl font-extrabold text-blue-900">
                  {metrics.totalPencapaian}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">{ringkasanYearLabel}</div>
              </div>
              <div className="glass-surface glass-interactive relative overflow-hidden rounded-2xl p-4">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                  Johan & Emas
                </div>
                <div className="font-mono-tabular mt-1.5 text-3xl font-extrabold text-amber-700">
                  {metrics.totalEmasJohan}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">Kemenangan tertinggi</div>
              </div>
            </section>

            <RingkasanChart
              kekuatan={ringkasanKekuatan}
              pencapaian={ringkasanPencapaian}
              teachers={teachers}
              selectedYearLabel={ringkasanYearLabel}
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

        {/* KEKUATAN KAMI — Single Unified Compact Card (No Duplicate Banner) */}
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

        {/* PENCAPAIAN KAMI — Single Unified Compact Card (No Duplicate Banner) */}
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

        {activeTab === 'guru' && (
          <TeacherDirectory
            teachers={teachers}
            loading={loading}
            onAdded={(teacher) => {
              setTeachers((prev) => [...prev, teacher]);
              showToast(`Guru ${teacher.nama} ditambah.`);
            }}
            onUpdated={(teacher) => {
              setTeachers((prev) =>
                prev.map((t) => (t.id === teacher.id ? teacher : t))
              );
              showToast(`Maklumat ${teacher.nama} dikemaskini.`);
            }}
            onDeleted={(id) => {
              setTeachers((prev) => prev.filter((t) => t.id !== id));
              showToast('Ahli guru dipadam.');
            }}
          />
        )}

        {activeTab === 'laporan' && (
          <LaporanView kekuatan={kekuatan} pencapaian={pencapaian} />
        )}
      </main>

      <footer className="no-print border-t border-white/90 bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-4 py-3.5 text-xs text-slate-600 sm:flex-row sm:px-6">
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

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage('')}
            className="ml-2 text-slate-400 hover:text-white"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
