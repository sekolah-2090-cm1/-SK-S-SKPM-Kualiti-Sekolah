import React, { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, Download, Plus } from 'lucide-react';
import {
  KekuatanRecord,
  JENIS_KEPAKARAN_OPTIONS,
  PERINGKAT_KEPAKARAN_OPTIONS,
} from '../types/skas';
import {
  formatDateMY,
  downloadCsv,
  extractYearFromIsoDate,
  getKekuatanYears,
} from '../utils/formatters';

interface KekuatanTableProps {
  records: KekuatanRecord[];
  loading: boolean;
  onEdit: (record: KekuatanRecord) => void;
  onDelete: (id: string) => void;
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
  const [filterPeringkat, setFilterPeringkat] = useState('Semua');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
            l.peringkat.toLowerCase().includes(q)
        );
      return matchesTahun && matchesJenis && matchesPeringkat && matchesSearch;
    });
  }, [records, search, effectiveTahun, filterJenis, filterPeringkat]);

  const handleExportCsv = () => {
    const headers = [
      'BIL',
      'NAMA PENUH',
      'JAWATAN',
      'TARIKH LANTIKAN JAWATAN',
      'KATEGORI PERANAN',
      'KEPAKARAN / JURULATIH / PT',
      'PERINGKAT',
      'TARIKH LANTIKAN',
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
          formatDateMY(lan.tarikhLantikan),
        ]);
      });
    });
    const suffix = effectiveTahun === 'Semua' ? 'Semua_Tahun' : effectiveTahun;
    downloadCsv(`SK_Morib_Kekuatan_Kami_${suffix}.csv`, headers, rows);
  };

  return (
    <section className="glass-surface glass-interactive overflow-hidden rounded-2xl">
      <div className="border-b border-slate-200/80 bg-gradient-to-r from-white/85 via-emerald-50/45 to-cyan-50/45 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              Kekuatan Kami · Jawatan, Kepakaran, JU & PT
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Rekod jawatan, kepakaran bidang, JU & PT beserta tarikh lantikan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="glass-interactive inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Eksport CSV
            </button>
            {allowCreate && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="glass-interactive inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Isi Jawatan / Kepakaran / JU / PT
              </button>
            )}
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama guru, jawatan, JU atau PT..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>
          {selectedYear === undefined && (
            <select
              id="tapis-tahun-kekuatan"
              aria-label="Tapis tahun"
              value={localTahun}
              onChange={(e) => setLocalTahun(e.target.value)}
              className="w-auto min-w-[140px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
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
            aria-label="Tapis mengikut kategori peranan"
            className="w-auto min-w-[175px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
          >
            <option value="Semua">Semua Kategori</option>
            {JENIS_KEPAKARAN_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <select
            value={filterPeringkat}
            onChange={(e) => setFilterPeringkat(e.target.value)}
            aria-label="Tapis mengikut peringkat lantikan"
            className="w-auto min-w-[165px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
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

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-gradient-to-r from-sky-700 via-cyan-700 to-teal-700 text-xs font-bold uppercase tracking-wider text-white">
              <th className="w-14 border-r border-white/15 px-4 py-3 text-center">BIL</th>
              <th className="min-w-[200px] border-r border-white/15 px-4 py-3">NAMA PENUH</th>
              <th className="min-w-[170px] border-r border-white/15 px-4 py-3">JAWATAN</th>
              <th className="min-w-[300px] border-r border-white/15 px-4 py-3">
                KEPAKARAN / JURULATIH (JU) / PT
              </th>
              <th className="w-36 border-r border-white/15 px-4 py-3">TARIKH LANTIKAN</th>
              <th className="no-print w-28 px-4 py-3 text-center">TINDAKAN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="px-4 py-4">
                    <div className="mx-auto h-4 w-6 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-44 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-32 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-64 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-24 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4" />
                </tr>
              ))
            ) : filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    Tiada rekod kekuatan guru yang sepadan ditemui.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {allowCreate
                      ? 'Tambah rekod jawatan, kepakaran, JU atau PT guru SK Morib menggunakan butang di atas.'
                      : 'Tiada rekod kekuatan guru bagi tapisan semasa.'}
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    {(search ||
                      localTahun !== 'Semua' ||
                      filterJenis !== 'Semua' ||
                      filterPeringkat !== 'Semua') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setLocalTahun('Semua');
                          setFilterJenis('Semua');
                          setFilterPeringkat('Semua');
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Set Semula Tapisan
                      </button>
                    )}
                    {allowCreate && (
                      <button
                        type="button"
                        onClick={onOpenCreate}
                        className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Isi Kekuatan Pertama
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filteredRecords.map((rec, index) => (
                <tr key={rec.id} className="align-top transition-colors hover:bg-slate-50/80">
                  <td className="font-mono-tabular border-r border-slate-200 px-4 py-3.5 text-center text-xs font-semibold text-slate-600">
                    {index + 1}
                  </td>
                  <td className="border-r border-slate-200 px-4 py-3.5 font-semibold text-slate-900">
                    {rec.namaGuru}
                  </td>
                  <td className="border-r border-slate-200 px-4 py-3.5 text-slate-800">
                    <div className="font-medium">{rec.jawatan}</div>
                    {rec.tarikhLantikanJawatan && (
                      <div className="font-mono-tabular mt-1 text-xs text-slate-500">
                        Lantikan: {formatDateMY(rec.tarikhLantikanJawatan)}
                      </div>
                    )}
                  </td>
                  <td className="border-r border-slate-200 px-4 py-3.5">
                    <ul className="space-y-2">
                      {rec.senaraiLantikan.map((lan) => (
                        <li key={lan.id} className="leading-snug">
                          <div className="font-medium text-slate-900">{lan.bidang}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span className="font-medium text-emerald-800">{lan.jenis}</span>
                            <span aria-hidden="true">·</span>
                            <span>Peringkat {lan.peringkat}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="border-r border-slate-200 px-4 py-3.5">
                    <ul className="space-y-2">
                      {rec.senaraiLantikan.map((lan) => (
                        <li
                          key={lan.id}
                          className="font-mono-tabular text-xs font-medium text-slate-700 leading-snug"
                        >
                          <div>{formatDateMY(lan.tarikhLantikan)}</div>
                          <div className="mt-0.5 text-[11px] text-transparent select-none">.</div>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="no-print px-3 py-3.5 text-center">
                    {confirmDeleteId === rec.id ? (
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(rec.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          Padam
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(rec)}
                          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                          title="Kemaskini"
                          aria-label={`Kemaskini ${rec.namaGuru}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(rec.id)}
                          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                          title="Padam"
                          aria-label={`Padam ${rec.namaGuru}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
