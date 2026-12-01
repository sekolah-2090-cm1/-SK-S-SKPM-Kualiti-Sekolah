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

interface PencapaianTableProps {
  records: PencapaianRecord[];
  loading: boolean;
  onEdit: (record: PencapaianRecord) => void;
  onDelete: (id: string) => void;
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  const handleExportCsv = () => {
    const headers = [
      'TIMESTAMP',
      'TARIKH AKTIVITI',
      'NAMA GURU',
      'PERANAN GURU',
      'KATEGORI',
      'PERTANDINGAN & AKTIVITI',
      'MURID / PASUKAN',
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
    <section className="glass-surface glass-interactive overflow-hidden rounded-2xl">
      <div className="border-b border-slate-200/80 bg-gradient-to-r from-white/85 via-blue-50/45 to-indigo-50/45 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              Pencapaian Kami · Penglibatan & Kejayaan Murid
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Jurulatih / pembentang pertandingan, karnival & konvensyen (Johan–Ke-5, Emas/Perak/Gangsa atau Lain-lain).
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
                className="glass-interactive inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Isi Penglibatan & Pencapaian Murid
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
              placeholder="Cari nama guru, pertandingan atau murid..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>

          {selectedYear === undefined && (
            <select
              id="tapis-tahun"
              aria-label="Tapis tahun"
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              className="w-auto min-w-[140px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none"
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
            className="w-auto min-w-[165px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none"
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
            className="w-auto min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none"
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

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 text-xs font-bold uppercase tracking-wider text-white">
              <th className="w-36 border-r border-white/15 px-4 py-3">TIMESTAMP</th>
              <th className="w-32 border-r border-white/15 px-4 py-3">TARIKH AKTIVITI</th>
              <th className="min-w-[180px] border-r border-white/15 px-4 py-3">NAMA GURU</th>
              <th className="min-w-[260px] border-r border-white/15 px-4 py-3">
                PERTANDINGAN & AKTIVITI
              </th>
              <th className="w-32 border-r border-white/15 px-4 py-3">PERINGKAT</th>
              <th className="w-40 border-r border-white/15 px-4 py-3">PENCAPAIAN</th>
              <th className="w-28 border-r border-white/15 px-4 py-3 text-center">EVIDENS</th>
              <th className="no-print w-24 px-3 py-3 text-center">TINDAKAN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="px-4 py-4">
                    <div className="h-4 w-24 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-20 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-36 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-56 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-20 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-24 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="mx-auto h-4 w-14 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-4" />
                </tr>
              ))
            ) : filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    Tiada rekod pencapaian ditemui bagi tapisan semasa.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Rekod penglibatan guru membawa murid ke pertandingan, karnival atau konvensyen akan dipaparkan di sini.
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    {(search ||
                      filterTahun !== 'Semua' ||
                      filterPeringkat !== 'Semua' ||
                      filterPencapaian !== 'Semua') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setFilterTahun('Semua');
                          setFilterPeringkat('Semua');
                          setFilterPencapaian('Semua');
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
                        className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-950"
                      >
                        Isi Pencapaian Pertama
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filteredRecords.map((rec) => {
                const isTopGold =
                  rec.pencapaian === 'Johan' || rec.pencapaian === 'Anugerah Emas';
                return (
                  <tr key={rec.id} className="align-top transition-colors hover:bg-slate-50/80">
                    <td className="font-mono-tabular border-r border-slate-200 px-4 py-3.5 text-xs text-slate-600">
                      {formatTimestampMY(rec.timestamp)}
                    </td>
                    <td className="font-mono-tabular border-r border-slate-200 px-4 py-3.5 text-xs font-medium text-slate-800">
                      {formatDateMY(rec.tarikhAktiviti)}
                    </td>
                    <td className="border-r border-slate-200 px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{rec.namaGuru}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {rec.perananGuru}
                      </div>
                    </td>
                    <td className="border-r border-slate-200 px-4 py-3.5">
                      <div className="font-medium text-slate-900">{rec.namaAktiviti}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        <span>{rec.jenisProgram}</span>
                        {rec.namaMurid && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{rec.namaMurid}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="border-r border-slate-200 px-4 py-3.5 text-sm font-medium text-slate-800">
                      {rec.peringkat}
                    </td>
                    <td className="border-r border-slate-200 px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                          isTopGold ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {isTopGold && <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600" />}
                        {rec.pencapaian}
                      </span>
                    </td>
                    <td className="border-r border-slate-200 px-4 py-3.5 text-center text-xs">
                      {rec.evidensUrl ? (
                        <a
                          href={rec.evidensUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900"
                        >
                          Lihat Sijil
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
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
                            aria-label={`Kemaskini ${rec.namaAktiviti}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(rec.id)}
                            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                            title="Padam"
                            aria-label={`Padam ${rec.namaAktiviti}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
