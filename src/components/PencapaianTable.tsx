import React, { useMemo, useState } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  Download,
  Plus,
  ExternalLink,
  Trophy,
} from 'lucide-react';
import {
  PencapaianRecord,
  PERINGKAT_PENCAPAIAN_OPTIONS,
  TAHAP_PENCAPAIAN_OPTIONS,
} from '../types/skas';
import { formatDateMY, formatTimestampMY, downloadCsv } from '../utils/formatters';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface PencapaianTableProps {
  records: PencapaianRecord[];
  loading: boolean;
  onEdit: (record: PencapaianRecord) => void;
  onDelete: (id: string) => Promise<void> | void;
  onOpenCreate: () => void;
  allowCreate?: boolean;
  selectedYear?: string;
}

export const PencapaianTable: React.FC<PencapaianTableProps> = ({
  records,
  loading,
  onEdit,
  onDelete,
  onOpenCreate,
  allowCreate = true,
  selectedYear,
}) => {
  const [search, setSearch] = useState('');
  const [filterTahun, setFilterTahun] = useState<string>('Semua');
  const [filterPeringkat, setFilterPeringkat] = useState<string>('Semua');
  const [filterPencapaian, setFilterPencapaian] = useState<string>('Semua');
  const [deleteTarget, setDeleteTarget] = useState<PencapaianRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveTahun = selectedYear ?? filterTahun;

  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const set = new Set<number>([currentYear, currentYear + 1]);
    records.forEach((r) => {
      if (Number.isFinite(r.tahun) && r.tahun >= 1990) set.add(r.tahun);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [records]);

  const availablePencapaianOptions = useMemo(() => {
    const set = new Set<string>(TAHAP_PENCAPAIAN_OPTIONS);
    records.forEach((r) => {
      if (r.pencapaian) set.add(r.pencapaian);
    });
    return Array.from(set);
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      const matchesTahun =
        effectiveTahun === 'Semua' || String(rec.tahun) === effectiveTahun;
      const matchesPeringkat =
        filterPeringkat === 'Semua' || rec.peringkat === filterPeringkat;
      const matchesPencapaian =
        filterPencapaian === 'Semua' || rec.pencapaian === filterPencapaian;
      const matchesSearch =
        !q ||
        rec.namaGuru.toLowerCase().includes(q) ||
        rec.namaAktiviti.toLowerCase().includes(q) ||
        (rec.namaMurid && rec.namaMurid.toLowerCase().includes(q)) ||
        rec.pencapaian.toLowerCase().includes(q);
      return matchesTahun && matchesPeringkat && matchesPencapaian && matchesSearch;
    });
  }, [records, search, effectiveTahun, filterPeringkat, filterPencapaian]);

  const hasActiveFilters =
    Boolean(search) ||
    (selectedYear === undefined && filterTahun !== 'Semua') ||
    filterPeringkat !== 'Semua' ||
    filterPencapaian !== 'Semua';

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'TIMESTAMP',
      'TARIKH AKTIVITI',
      'NAMA GURU',
      'PERANAN GURU',
      'KATEGORI',
      'PERTANDINGAN & AKTIVITI',
      'WAKIL / PASUKAN SEKOLAH',
      'PERINGKAT',
      'PENCAPAIAN',
      'EVIDENS',
    ];
    const rows = filteredRecords.map((rec) => [
      formatTimestampMY(rec.timestamp),
      formatDateMY(rec.tarikhAktiviti),
      rec.namaGuru,
      rec.perananGuru,
      rec.jenisProgram,
      rec.namaAktiviti,
      rec.namaMurid || '-',
      rec.peringkat,
      rec.pencapaian,
      rec.evidensUrl || '-',
    ]);
    const suffix = effectiveTahun === 'Semua' ? 'Semua_Tahun' : effectiveTahun;
    downloadCsv(`SK_Morib_Pencapaian_Kami_${suffix}.csv`, headers, rows);
  };

  return (
    <section className="surface-card overflow-hidden">
      {/* Header & Tapisan */}
      <div className="border-b border-slate-200 bg-white px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Pencapaian Kami · Penglibatan &amp; Kejayaan Sekolah
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Pertandingan, karnival &amp; konvensyen (Johan–Ke-5, Emas/Perak/Gangsa atau Lain-lain).
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Download className="h-4 w-4" />
              Eksport CSV
            </button>
            {allowCreate && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-blue-700 sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Isi Penglibatan &amp; Pencapaian Sekolah</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:min-w-[220px] sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama guru, pertandingan atau pasukan..."
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          {selectedYear === undefined && (
            <select
              id="tapis-tahun"
              aria-label="Tapis tahun"
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-auto sm:min-w-[140px]"
            >
              <option value="Semua">Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={String(yr)}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          )}

          <select
            value={filterPeringkat}
            onChange={(e) => setFilterPeringkat(e.target.value)}
            aria-label="Tapis peringkat"
            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-auto sm:min-w-[160px]"
          >
            <option value="Semua">Semua Peringkat</option>
            {PERINGKAT_PENCAPAIAN_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={filterPencapaian}
            onChange={(e) => setFilterPencapaian(e.target.value)}
            aria-label="Tapis pencapaian"
            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-auto sm:min-w-[175px]"
          >
            <option value="Semua">Semua Pencapaian</option>
            {availablePencapaianOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Loading / Empty / Data */}
      {loading ? (
        <div className="space-y-3 p-5 sm:p-6">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex animate-pulse items-center gap-4 rounded-lg bg-slate-100 p-4">
              <div className="h-4 w-24 rounded bg-slate-200" />
              <div className="h-4 flex-1 rounded bg-slate-200" />
              <div className="h-4 w-28 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <Trophy className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            Tiada rekod pencapaian ditemui
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            {allowCreate
              ? 'Klik butang di bawah untuk merekod penyertaan pertandingan, karnival atau konvensyen sekolah.'
              : 'Tiada rekod pencapaian sekolah yang sepadan dengan tahun atau tapisan semasa.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFilterTahun('Semua');
                  setFilterPeringkat('Semua');
                  setFilterPencapaian('Semua');
                }}
                className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Set Semula Tapisan
              </button>
            )}
            {allowCreate && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Tambah Pencapaian Pertama
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Paparan Mudah Alih (< md) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {filteredRecords.map((rec) => (
              <div key={rec.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="tabular-nums text-xs font-medium text-slate-500">
                      {formatDateMY(rec.tarikhAktiviti)} · Peringkat {rec.peringkat}
                    </div>
                    <h3 className="mt-0.5 text-base font-bold text-slate-900">{rec.namaAktiviti}</h3>
                    <p className="text-sm font-semibold text-slate-800">{rec.namaGuru}</p>
                    <p className="text-xs text-slate-600">
                      {rec.perananGuru} · {rec.jenisProgram}
                      {rec.namaMurid ? ` · ${rec.namaMurid}` : ''}
                    </p>
                  </div>
                  <div className="no-print flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEdit(rec)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      aria-label={`Kemaskini ${rec.namaAktiviti}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rec)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Padam ${rec.namaAktiviti}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className="font-bold text-green-700">{rec.pencapaian}</span>
                  {rec.evidensUrl && (
                    <a
                      href={rec.evidensUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 underline"
                    >
                      Lihat Sijil
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Paparan Jadual Desktop (md+) */}
          <div className="hidden md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-800 text-xs font-bold uppercase tracking-wider text-white">
                  <th className="w-28 border-r border-slate-700 px-3 py-3.5">TIMESTAMP</th>
                  <th className="w-28 border-r border-slate-700 px-3 py-3.5">TARIKH</th>
                  <th className="border-r border-slate-700 px-3 py-3.5">NAMA GURU</th>
                  <th className="border-r border-slate-700 px-3 py-3.5">
                    PERTANDINGAN &amp; AKTIVITI
                  </th>
                  <th className="w-28 border-r border-slate-700 px-3 py-3.5">PERINGKAT</th>
                  <th className="w-32 border-r border-slate-700 px-3 py-3.5">PENCAPAIAN</th>
                  <th className="w-24 border-r border-slate-700 px-3 py-3.5 text-center">EVIDENS</th>
                  <th className="no-print w-24 px-2 py-3.5 text-center">TINDAKAN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredRecords.map((rec) => {
                  const isTopGold =
                    rec.pencapaian === 'Johan' || rec.pencapaian === 'Anugerah Emas';
                  return (
                    <tr key={rec.id} className="align-top transition-colors hover:bg-slate-50">
                      <td className="tabular-nums border-r border-slate-200 px-4 py-4 text-xs text-slate-600">
                        {formatTimestampMY(rec.timestamp)}
                      </td>
                      <td className="tabular-nums border-r border-slate-200 px-4 py-4 text-sm font-medium text-slate-800">
                        {formatDateMY(rec.tarikhAktiviti)}
                      </td>
                      <td className="border-r border-slate-200 px-4 py-4">
                        <div className="text-[15px] font-semibold text-slate-900">
                          {rec.namaGuru}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">{rec.perananGuru}</div>
                      </td>
                      <td className="border-r border-slate-200 px-4 py-4">
                        <div className="text-[15px] font-medium text-slate-900">
                          {rec.namaAktiviti}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          <span>{rec.jenisProgram}</span>
                          {rec.namaMurid && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{rec.namaMurid}</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="border-r border-slate-200 px-4 py-4 text-[15px] font-medium text-slate-800">
                        {rec.peringkat}
                      </td>
                      <td className="border-r border-slate-200 px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[15px] font-semibold ${
                            isTopGold ? 'text-green-700' : 'text-slate-900'
                          }`}
                        >
                          {isTopGold && <Trophy className="h-4 w-4 shrink-0 text-green-600" />}
                          {rec.pencapaian}
                        </span>
                      </td>
                      <td className="border-r border-slate-200 px-4 py-4 text-center text-sm">
                        {rec.evidensUrl ? (
                          <a
                            href={rec.evidensUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-800"
                          >
                            Lihat Sijil
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="no-print px-3 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEdit(rec)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                            title="Kemaskini"
                            aria-label={`Kemaskini ${rec.namaAktiviti}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                            title="Padam"
                            aria-label={`Padam ${rec.namaAktiviti}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Padam Rekod Pencapaian Sekolah"
        itemName={
          deleteTarget ? `${deleteTarget.namaAktiviti} (${deleteTarget.namaGuru})` : ''
        }
        deleting={deleting}
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
};
