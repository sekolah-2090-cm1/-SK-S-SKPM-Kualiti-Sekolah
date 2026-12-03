import React, { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, Download, Plus, ShieldCheck, ExternalLink } from 'lucide-react';
import {
  KekuatanRecord,
  JENIS_KEPAKARAN_OPTIONS,
  PERINGKAT_KEPAKARAN_OPTIONS,
  KATEGORI_KEKUATAN_OPTIONS,
} from '../types/skas';
import {
  formatDateMY,
  downloadCsv,
  extractYearFromIsoDate,
  getKekuatanYears,
} from '../utils/formatters';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface KekuatanTableProps {
  records: KekuatanRecord[];
  loading: boolean;
  onEdit: (record: KekuatanRecord) => void;
  onDelete: (id: string) => Promise<void> | void;
  onOpenCreate: () => void;
  allowCreate?: boolean;
  selectedYear?: string;
}

export const KekuatanTable: React.FC<KekuatanTableProps> = ({
  records,
  loading,
  onEdit,
  onDelete,
  onOpenCreate,
  allowCreate = true,
  selectedYear,
}) => {
  const [search, setSearch] = useState('');
  const [localTahun, setLocalTahun] = useState('Semua');
  const [filterJenis, setFilterJenis] = useState('Semua');
  const [filterKategori, setFilterKategori] = useState('Semua');
  const [filterPeringkat, setFilterPeringkat] = useState('Semua');
  const [deleteTarget, setDeleteTarget] = useState<KekuatanRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveTahun = selectedYear ?? localTahun;

  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const set = new Set<number>([currentYear, currentYear + 1]);
    records.forEach((rec) => {
      getKekuatanYears(rec).forEach((yr) => set.add(yr));
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      const matchesTahun =
        effectiveTahun === 'Semua' ||
        getKekuatanYears(rec).includes(Number(effectiveTahun)) ||
        extractYearFromIsoDate(rec.tarikhLantikanJawatan) === Number(effectiveTahun);
      const matchesJenis =
        filterJenis === 'Semua' ||
        rec.senaraiLantikan.some((l) => l.jenis === filterJenis);
      const matchesKategori =
        filterKategori === 'Semua' ||
        rec.senaraiLantikan.some((l) => l.kategori === filterKategori);
      const matchesPeringkat =
        filterPeringkat === 'Semua' ||
        rec.senaraiLantikan.some((l) => l.peringkat === filterPeringkat);
      const matchesSearch =
        !q ||
        rec.namaGuru.toLowerCase().includes(q) ||
        rec.jawatan.toLowerCase().includes(q) ||
        rec.senaraiLantikan.some(
          (l) =>
            l.bidang.toLowerCase().includes(q) ||
            l.jenis.toLowerCase().includes(q) ||
            l.peringkat.toLowerCase().includes(q) ||
            (l.kategori && l.kategori.toLowerCase().includes(q)) ||
            (l.anjuran && l.anjuran.toLowerCase().includes(q)) ||
            (l.pencapaian && l.pencapaian.toLowerCase().includes(q))
        );
      return (
        matchesTahun &&
        matchesJenis &&
        matchesKategori &&
        matchesPeringkat &&
        matchesSearch
      );
    });
  }, [records, search, effectiveTahun, filterJenis, filterKategori, filterPeringkat]);

  const hasActiveFilters =
    Boolean(search) ||
    (selectedYear === undefined && localTahun !== 'Semua') ||
    filterJenis !== 'Semua' ||
    filterKategori !== 'Semua' ||
    filterPeringkat !== 'Semua';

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
      'BIL',
      'NAMA PENUH',
      'JAWATAN',
      'TARIKH LANTIKAN JAWATAN',
      'PERANAN',
      'PROGRAM / AKTIVITI / KEPAKARAN',
      'PERINGKAT',
      'KATEGORI',
      'ANJURAN',
      'PENCAPAIAN',
      'TARIKH LANTIKAN',
      'EVIDENS',
    ];
    const rows: string[][] = [];
    filteredRecords.forEach((rec, idx) => {
      rec.senaraiLantikan.forEach((lan, lIdx) => {
        rows.push([
          lIdx === 0 ? String(idx + 1) : '',
          lIdx === 0 ? rec.namaGuru : '',
          lIdx === 0 ? rec.jawatan : '',
          lIdx === 0 ? formatDateMY(rec.tarikhLantikanJawatan) : '',
          lan.jenis,
          lan.bidang,
          lan.peringkat,
          lan.kategori || '-',
          lan.anjuran || '-',
          lan.pencapaian || '-',
          formatDateMY(lan.tarikhLantikan),
          lIdx === 0 ? rec.evidensUrl || '-' : '',
        ]);
      });
    });
    const suffix = effectiveTahun === 'Semua' ? 'Semua_Tahun' : effectiveTahun;
    downloadCsv(`SK_Morib_Kekuatan_Kami_${suffix}.csv`, headers, rows);
  };

  return (
    <section className="surface-card overflow-hidden">
      {/* Header & Tapisan */}
      <div className="border-b border-slate-200 bg-white px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Kekuatan Kami · Jawatan, Kepakaran, JU &amp; PT
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Rekod jawatan hakiki, kepakaran bidang, Jurulatih Utama (JU) dan Pegawai Teknikal (PT).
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
                <span>Isi Jawatan / Kepakaran / JU / PT</span>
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
              placeholder="Cari nama guru, program, anjuran, JU atau PT..."
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
          {selectedYear === undefined && (
            <select
              id="tapis-tahun-kekuatan"
              aria-label="Tapis tahun"
              value={localTahun}
              onChange={(e) => setLocalTahun(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-auto sm:min-w-[135px]"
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
            value={filterJenis}
            onChange={(e) => setFilterJenis(e.target.value)}
            aria-label="Tapis mengikut peranan"
            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-auto sm:min-w-[165px]"
          >
            <option value="Semua">Semua Peranan</option>
            {JENIS_KEPAKARAN_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <select
            value={filterKategori}
            onChange={(e) => setFilterKategori(e.target.value)}
            aria-label="Tapis mengikut kategori"
            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-auto sm:min-w-[155px]"
          >
            <option value="Semua">Semua Kategori</option>
            {KATEGORI_KEKUATAN_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <select
            value={filterPeringkat}
            onChange={(e) => setFilterPeringkat(e.target.value)}
            aria-label="Tapis mengikut peringkat lantikan"
            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-auto sm:min-w-[150px]"
          >
            <option value="Semua">Semua Peringkat</option>
            {PERINGKAT_KEPAKARAN_OPTIONS.map((opt) => (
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
              <div className="h-4 w-8 rounded bg-slate-200" />
              <div className="h-4 flex-1 rounded bg-slate-200" />
              <div className="h-4 w-32 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            Tiada rekod kekuatan guru ditemui
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            {allowCreate
              ? 'Klik butang di bawah untuk mula merekod jawatan, kepakaran, JU atau PT guru SK Morib.'
              : 'Tiada rekod kekuatan guru yang sepadan dengan tahun atau tapisan semasa.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setLocalTahun('Semua');
                  setFilterJenis('Semua');
                  setFilterKategori('Semua');
                  setFilterPeringkat('Semua');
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
                Tambah Kekuatan Pertama
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Paparan Mudah Alih (< md) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {filteredRecords.map((rec, index) => (
              <div key={rec.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-500">#{index + 1}</div>
                    <h3 className="text-base font-bold text-slate-900">{rec.namaGuru}</h3>
                    <p className="text-sm text-slate-700">{rec.jawatan}</p>
                    {rec.tarikhLantikanJawatan && (
                      <p className="tabular-nums text-xs text-slate-500">
                        Lantikan Jawatan: {formatDateMY(rec.tarikhLantikanJawatan)}
                      </p>
                    )}
                  </div>
                  <div className="no-print flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEdit(rec)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      aria-label={`Kemaskini ${rec.namaGuru}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rec)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Padam ${rec.namaGuru}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <ul className="space-y-2 rounded-lg bg-slate-50 p-3">
                  {rec.senaraiLantikan.map((lan) => (
                    <li key={lan.id} className="text-sm">
                      <div className="font-semibold text-slate-900">{lan.bidang}</div>
                      <div className="tabular-nums text-xs text-slate-600">
                        {lan.jenis} · Peringkat {lan.peringkat} · {formatDateMY(lan.tarikhLantikan)}
                      </div>
                      {(lan.kategori || lan.anjuran || lan.pencapaian) && (
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                          {lan.kategori && (
                            <span className="font-semibold text-blue-700">{lan.kategori}</span>
                          )}
                          {lan.anjuran && <span>Anjuran: {lan.anjuran}</span>}
                          {lan.pencapaian && (
                            <span className="font-medium text-slate-800">· {lan.pencapaian}</span>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>

                {rec.evidensUrl && (
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <span className="font-medium text-slate-600">Evidens:</span>
                    <a
                      href={rec.evidensUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 underline"
                    >
                      {rec.evidensLabel || 'Lihat Evidens'}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Paparan Jadual Desktop (md+) */}
          <div className="hidden md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-800 text-xs font-bold uppercase tracking-wider text-white">
                  <th className="w-12 border-r border-slate-700 px-3 py-3.5 text-center">BIL</th>
                  <th className="border-r border-slate-700 px-3.5 py-3.5">NAMA PENUH</th>
                  <th className="border-r border-slate-700 px-3.5 py-3.5">JAWATAN</th>
                  <th className="border-r border-slate-700 px-3.5 py-3.5">
                    KEPAKARAN / JURULATIH (JU) / PT
                  </th>
                  <th className="w-28 border-r border-slate-700 px-3 py-3.5">TARIKH</th>
                  <th className="w-28 border-r border-slate-700 px-3 py-3.5 text-center">EVIDENS</th>
                  <th className="no-print w-24 px-2 py-3.5 text-center">TINDAKAN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredRecords.map((rec, index) => (
                  <tr key={rec.id} className="align-top transition-colors hover:bg-slate-50">
                    <td className="tabular-nums border-r border-slate-200 px-3 py-4 text-center text-sm font-semibold text-slate-600">
                      {index + 1}
                    </td>
                    <td className="border-r border-slate-200 px-3.5 py-4 text-[15px] font-semibold text-slate-900">
                      {rec.namaGuru}
                    </td>
                    <td className="border-r border-slate-200 px-3.5 py-4 text-slate-800">
                      <div className="text-[15px] font-medium">{rec.jawatan}</div>
                      {rec.tarikhLantikanJawatan && (
                        <div className="tabular-nums mt-1 text-xs text-slate-500">
                          Lantikan: {formatDateMY(rec.tarikhLantikanJawatan)}
                        </div>
                      )}
                    </td>
                    <td className="border-r border-slate-200 px-3.5 py-4">
                      <ul className="space-y-2.5">
                        {rec.senaraiLantikan.map((lan) => (
                          <li key={lan.id} className="leading-snug">
                            <div className="text-[15px] font-medium text-slate-900">
                              {lan.bidang}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                              <span className="font-semibold text-green-700">{lan.jenis}</span>
                              <span aria-hidden="true">·</span>
                              <span>Peringkat {lan.peringkat}</span>
                            </div>
                            {(lan.kategori || lan.anjuran || lan.pencapaian) && (
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                                {lan.kategori && (
                                  <span className="font-semibold text-blue-700">{lan.kategori}</span>
                                )}
                                {lan.anjuran && <span>Anjuran: {lan.anjuran}</span>}
                                {lan.pencapaian && (
                                  <span className="font-medium text-slate-800">
                                    · {lan.pencapaian}
                                  </span>
                                )}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="border-r border-slate-200 px-3 py-4">
                      <ul className="space-y-2.5">
                        {rec.senaraiLantikan.map((lan) => (
                          <li
                            key={lan.id}
                            className="tabular-nums text-sm font-medium text-slate-700 leading-snug"
                          >
                            <div>{formatDateMY(lan.tarikhLantikan)}</div>
                            <div className="mt-0.5 text-xs text-transparent select-none">.</div>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="border-r border-slate-200 px-3 py-4 text-center text-sm">
                      {rec.evidensUrl ? (
                        <a
                          href={rec.evidensUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-800"
                        >
                          Lihat
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="no-print px-2 py-3.5 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(rec)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                          title="Kemaskini"
                          aria-label={`Kemaskini ${rec.namaGuru}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rec)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                          title="Padam"
                          aria-label={`Padam ${rec.namaGuru}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Padam Rekod Kekuatan Guru"
        itemName={deleteTarget ? `${deleteTarget.namaGuru} (${deleteTarget.jawatan})` : ''}
        deleting={deleting}
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
};
