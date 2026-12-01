import React, { useMemo, useState } from 'react';
import { Printer, Download } from 'lucide-react';
import {
  KekuatanRecord,
  PencapaianRecord,
  JENIS_KEPAKARAN_OPTIONS,
  PERINGKAT_PENCAPAIAN_OPTIONS,
  TAHAP_PENCAPAIAN_OPTIONS,
} from '../types/skas';
import {
  downloadCsv,
  formatDateMY,
  getAvailableYears,
  getKekuatanYears,
} from '../utils/formatters';

interface LaporanViewProps {
  kekuatan: KekuatanRecord[];
  pencapaian: PencapaianRecord[];
}

export const LaporanView: React.FC<LaporanViewProps> = ({ kekuatan, pencapaian }) => {
  const [selectedYear, setSelectedYear] = useState<string>('Semua');

  const availableYears = useMemo(
    () => getAvailableYears(kekuatan, pencapaian),
    [kekuatan, pencapaian]
  );

  const filteredKekuatan = useMemo(() => {
    if (selectedYear === 'Semua') return kekuatan;
    const yr = Number(selectedYear);
    return kekuatan.filter((k) => getKekuatanYears(k).includes(yr));
  }, [kekuatan, selectedYear]);

  const filteredPencapaian = useMemo(() => {
    if (selectedYear === 'Semua') return pencapaian;
    const yr = Number(selectedYear);
    return pencapaian.filter((p) => p.tahun === yr);
  }, [pencapaian, selectedYear]);

  // Analisis 1: Kekuatan Guru (mengikut kategori peranan & peringkat)
  const kekuatanAnalysis = useMemo(() => {
    const allLantikan = filteredKekuatan.flatMap((k) => k.senaraiLantikan);
    const rows = JENIS_KEPAKARAN_OPTIONS.map((jenis) => {
      const items = allLantikan.filter((l) => l.jenis === jenis);
      const sekolahDaerah = items.filter(
        (l) => l.peringkat === 'Sekolah' || l.peringkat === 'Daerah'
      ).length;
      const negeriKeAtas = items.filter(
        (l) =>
          l.peringkat === 'Negeri' ||
          l.peringkat === 'Kebangsaan' ||
          l.peringkat === 'Antarabangsa'
      ).length;
      return {
        jenis,
        sekolahDaerah,
        negeriKeAtas,
        jumlah: items.length,
      };
    });
    return {
      rows,
      totalLantikan: allLantikan.length,
      totalGuru: filteredKekuatan.length,
    };
  }, [filteredKekuatan]);

  // Analisis 2: Pencapaian Murid (mengikut peringkat & tahap kemenangan)
  const pencapaianAnalysis = useMemo(() => {
    const rows = PERINGKAT_PENCAPAIAN_OPTIONS.map((peringkat) => {
      const items = filteredPencapaian.filter((p) => p.peringkat === peringkat);
      const johanEmas = items.filter(
        (p) => p.pencapaian === 'Johan' || p.pencapaian === 'Anugerah Emas'
      ).length;
      const naibPerak = items.filter(
        (p) => p.pencapaian === 'Naib Johan' || p.pencapaian === 'Anugerah Perak'
      ).length;
      const lainGangsa = items.length - johanEmas - naibPerak;
      return {
        peringkat,
        johanEmas,
        naibPerak,
        lainGangsa,
        jumlah: items.length,
      };
    });

    const tahapMap = new Map<string, number>();
    TAHAP_PENCAPAIAN_OPTIONS.forEach((t) => tahapMap.set(t, 0));
    filteredPencapaian.forEach((p) => {
      tahapMap.set(p.pencapaian, (tahapMap.get(p.pencapaian) || 0) + 1);
    });
    const tahapSummary = Array.from(tahapMap.entries())
      .filter(([, count]) => count > 0)
      .map(([tahap, count]) => ({ tahap, count }));

    return {
      rows,
      total: filteredPencapaian.length,
      tahapSummary,
    };
  }, [filteredPencapaian]);

  const teacherSummary = useMemo(() => {
    const map = new Map<
      string,
      { nama: string; jawatan: string; lantikanCount: number; pencapaianCount: number }
    >();
    filteredKekuatan.forEach((k) => {
      map.set(k.namaGuru, {
        nama: k.namaGuru,
        jawatan: k.jawatan,
        lantikanCount: k.senaraiLantikan.length,
        pencapaianCount: 0,
      });
    });
    filteredPencapaian.forEach((p) => {
      const existing = map.get(p.namaGuru);
      if (existing) {
        existing.pencapaianCount += 1;
      } else {
        map.set(p.namaGuru, {
          nama: p.namaGuru,
          jawatan: 'Guru SK Morib',
          lantikanCount: 0,
          pencapaianCount: 1,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.nama.localeCompare(b.nama));
  }, [filteredKekuatan, filteredPencapaian]);

  const yearLabel = selectedYear === 'Semua' ? 'Semua Tahun' : `Tahun ${selectedYear}`;

  const handleExportMasterCsv = () => {
    const headers = [
      'BIL',
      'NAMA GURU',
      'JAWATAN',
      'JUMLAH LANTIKAN (JU/PT/KEPAKARAN)',
      'JUMLAH PENCAPAIAN MURID',
    ];
    const rows = teacherSummary.map((row, idx) => [
      String(idx + 1),
      row.nama,
      row.jawatan,
      String(row.lantikanCount),
      String(row.pencapaianCount),
    ]);
    const suffix = selectedYear === 'Semua' ? 'Semua_Tahun' : selectedYear;
    downloadCsv(`SK_Morib_Rumusan_SKAS_${suffix}.csv`, headers, rows);
  };

  return (
    <div className="space-y-5">
      <div className="glass-surface glass-interactive rounded-2xl p-5">
        <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              Laporan SK@S · SK Morib ({yearLabel})
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Rumusan Standard 1–3 SKPM · Tarikh jana:{' '}
              <span className="font-mono-tabular font-semibold text-slate-800">
                {formatDateMY(new Date().toISOString().slice(0, 10))}
              </span>
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <select
              id="laporan-tahun"
              aria-label="Tahun Laporan"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-auto min-w-[140px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none"
            >
              <option value="Semua">Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={String(yr)}>
                  Tahun {yr}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportMasterCsv}
              className="glass-interactive inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Eksport CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="glass-interactive inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak
            </button>
          </div>
        </div>

        {/* Dua Kad Analisis Berasingan: 1. Analisis Kekuatan, 2. Analisis Pencapaian */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Kad 1: Analisis Kekuatan */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="bg-gradient-to-r from-sky-700 via-cyan-700 to-teal-700 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white">
              Analisis Kekuatan Guru ({yearLabel})
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600">
                  <th className="px-4 py-2.5 font-semibold">Kategori Peranan</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Sekolah / Daerah</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Negeri+</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kekuatanAnalysis.rows.map((row) => (
                  <tr key={row.jenis}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{row.jenis}</td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-slate-700">
                      {row.sekolahDaerah}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-emerald-700 font-semibold">
                      {row.negeriKeAtas}
                    </td>
                    <td className="font-mono-tabular px-4 py-2.5 text-right font-bold text-slate-900">
                      {row.jumlah}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50 text-xs font-bold text-slate-900">
                  <td className="px-4 py-2.5" colSpan={3}>
                    Jumlah Lantikan ({kekuatanAnalysis.totalGuru} Guru Terlibat)
                  </td>
                  <td className="font-mono-tabular px-4 py-2.5 text-right text-sm text-teal-800">
                    {kekuatanAnalysis.totalLantikan}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Kad 2: Analisis Pencapaian */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white">
              Analisis Pencapaian Murid ({yearLabel})
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600">
                  <th className="px-4 py-2.5 font-semibold">Peringkat</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Johan / Emas</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Naib / Perak</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Ke-3–5 / Lain</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pencapaianAnalysis.rows.map((row) => (
                  <tr key={row.peringkat}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{row.peringkat}</td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right font-semibold text-amber-700">
                      {row.johanEmas}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-slate-700">
                      {row.naibPerak}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-slate-700">
                      {row.lainGangsa}
                    </td>
                    <td className="font-mono-tabular px-4 py-2.5 text-right font-bold text-slate-900">
                      {row.jumlah}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50 text-xs font-bold text-slate-900">
                  <td className="px-4 py-2.5" colSpan={4}>
                    Jumlah Rekod Pencapaian Keseluruhan
                  </td>
                  <td className="font-mono-tabular px-4 py-2.5 text-right text-sm text-blue-900">
                    {pencapaianAnalysis.total}
                  </td>
                </tr>
              </tfoot>
            </table>

            {pencapaianAnalysis.tahapSummary.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50/60 px-4 py-2.5 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Pecahan Tahap: </span>
                {pencapaianAnalysis.tahapSummary
                  .map((item) => `${item.tahap} (${item.count})`)
                  .join(' · ')}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
            Ringkasan Penglibatan Individu Guru SK Morib ({yearLabel})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-white text-xs text-slate-500">
                  <th className="w-14 px-4 py-2.5 text-center font-semibold">BIL</th>
                  <th className="px-4 py-2.5 font-semibold">NAMA GURU</th>
                  <th className="px-4 py-2.5 font-semibold">JAWATAN</th>
                  <th className="px-4 py-2.5 text-right font-semibold">LANTIKAN JU / PT / KEPAKARAN</th>
                  <th className="px-4 py-2.5 text-right font-semibold">REKOD PENCAPAIAN MURID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teacherSummary.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                      Tiada rekod penglibatan guru untuk {yearLabel}.
                    </td>
                  </tr>
                ) : (
                  teacherSummary.map((row, idx) => (
                    <tr key={row.nama}>
                      <td className="font-mono-tabular px-4 py-2.5 text-center text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{row.nama}</td>
                      <td className="px-4 py-2.5 text-slate-700">{row.jawatan}</td>
                      <td className="font-mono-tabular px-4 py-2.5 text-right font-semibold text-emerald-800">
                        {row.lantikanCount}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-right font-semibold text-blue-900">
                        {row.pencapaianCount}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
