import React, { useMemo, useState } from 'react';
import { Printer, Download } from 'lucide-react';
import {
  KekuatanRecord,
  PencapaianRecord,
  JENIS_KEPAKARAN_OPTIONS,
  KATEGORI_KEKUATAN_OPTIONS,
  PENCAPAIAN_KEKUATAN_OPTIONS,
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

  // Analisis 1: Kekuatan Guru (mengikut kategori peranan, peringkat, kategori MOEIS & pencapaian)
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

    const kategoriMap = new Map<string, number>();
    KATEGORI_KEKUATAN_OPTIONS.forEach((kat) => kategoriMap.set(kat, 0));
    const pencapaianMap = new Map<string, number>();
    PENCAPAIAN_KEKUATAN_OPTIONS.forEach((pen) => pencapaianMap.set(pen, 0));

    allLantikan.forEach((l) => {
      if (l.kategori) {
        kategoriMap.set(l.kategori, (kategoriMap.get(l.kategori) || 0) + 1);
      }
      if (l.pencapaian) {
        pencapaianMap.set(l.pencapaian, (pencapaianMap.get(l.pencapaian) || 0) + 1);
      }
    });

    const kategoriSummary = Array.from(kategoriMap.entries())
      .filter(([, count]) => count > 0)
      .map(([kategori, count]) => ({ kategori, count }));

    const pencapaianSummary = Array.from(pencapaianMap.entries())
      .filter(([, count]) => count > 0)
      .map(([pencapaian, count]) => ({ pencapaian, count }));

    const uniqueTeacherCount = new Set(
      filteredKekuatan.map((k) => k.namaGuru.trim().replace(/\s+/g, ' ').toUpperCase())
    ).size;

    return {
      rows,
      totalLantikan: allLantikan.length,
      totalGuru: uniqueTeacherCount,
      kategoriSummary,
      pencapaianSummary,
    };
  }, [filteredKekuatan]);

  // Analisis 2: Pencapaian Sekolah (mengikut peringkat & tahap kemenangan)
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
      {
        nama: string;
        jawatan: string;
        lantikanCount: number;
        pencapaianCount: number;
        kategoriCounts: Map<string, number>;
        pencapaianKekuatanCounts: Map<string, number>;
      }
    >();
    const normalizeKey = (name: string) => name.trim().replace(/\s+/g, ' ').toUpperCase();

    filteredKekuatan.forEach((k) => {
      const key = normalizeKey(k.namaGuru);
      if (!key) return;
      let existing = map.get(key);
      if (!existing) {
        existing = {
          nama: k.namaGuru.trim(),
          jawatan: k.jawatan,
          lantikanCount: 0,
          pencapaianCount: 0,
          kategoriCounts: new Map<string, number>(),
          pencapaianKekuatanCounts: new Map<string, number>(),
        };
        map.set(key, existing);
      }
      existing.lantikanCount += k.senaraiLantikan.length;
      k.senaraiLantikan.forEach((l) => {
        if (l.kategori) {
          existing!.kategoriCounts.set(
            l.kategori,
            (existing!.kategoriCounts.get(l.kategori) || 0) + 1
          );
        }
        if (l.pencapaian) {
          existing!.pencapaianKekuatanCounts.set(
            l.pencapaian,
            (existing!.pencapaianKekuatanCounts.get(l.pencapaian) || 0) + 1
          );
        }
      });
    });

    filteredPencapaian.forEach((p) => {
      const key = normalizeKey(p.namaGuru);
      if (!key) return;
      const existing = map.get(key);
      if (existing) {
        existing.pencapaianCount += 1;
      } else {
        map.set(key, {
          nama: p.namaGuru.trim(),
          jawatan: 'Guru SK Morib',
          lantikanCount: 0,
          pencapaianCount: 1,
          kategoriCounts: new Map<string, number>(),
          pencapaianKekuatanCounts: new Map<string, number>(),
        });
      }
    });

    return Array.from(map.values())
      .map((item) => ({
        nama: item.nama,
        jawatan: item.jawatan,
        lantikanCount: item.lantikanCount,
        pencapaianCount: item.pencapaianCount,
        kategoriRingkas: Array.from(item.kategoriCounts.entries())
          .map(([kat, cnt]) => `${kat} (${cnt})`)
          .join(' · '),
        pencapaianKekuatanRingkas: Array.from(item.pencapaianKekuatanCounts.entries())
          .map(([pen, cnt]) => `${pen} (${cnt})`)
          .join(' · '),
      }))
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [filteredKekuatan, filteredPencapaian]);

  const yearLabel = selectedYear === 'Semua' ? 'Semua Tahun' : `Tahun ${selectedYear}`;

  const handleExportMasterCsv = () => {
    const headers = [
      'BIL',
      'NAMA GURU',
      'JAWATAN',
      'JUMLAH REKOD KEKUATAN',
      'PECAHAN KATEGORI KEKUATAN',
      'PECAHAN PENCAPAIAN KEKUATAN',
      'JUMLAH PENCAPAIAN SEKOLAH',
    ];
    const rows = teacherSummary.map((row, idx) => [
      String(idx + 1),
      row.nama,
      row.jawatan,
      String(row.lantikanCount),
      row.kategoriRingkas || '-',
      row.pencapaianKekuatanRingkas || '-',
      String(row.pencapaianCount),
    ]);
    const suffix = selectedYear === 'Semua' ? 'Semua_Tahun' : selectedYear;
    downloadCsv(`SK_Morib_Rumusan_SKAS_${suffix}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-4 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Laporan SK@S · SK Morib ({yearLabel})
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Rumusan Standard 1–3 SKPM · Tarikh jana:{' '}
              <span className="tabular-nums font-semibold text-slate-800">
                {formatDateMY(new Date().toISOString().slice(0, 10))}
              </span>
            </p>
          </div>
          <div className="no-print flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center shrink-0">
            <select
              id="laporan-tahun"
              aria-label="Tahun Laporan"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-auto sm:min-w-[140px]"
            >
              <option value="Semua">Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={String(yr)}>
                  Tahun {yr}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                onClick={handleExportMasterCsv}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Eksport CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <Printer className="h-4 w-4" />
                Cetak
              </button>
            </div>
          </div>
        </div>

        {/* Dua Kad Analisis Berasingan: 1. Analisis Kekuatan, 2. Analisis Pencapaian */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Kad 1: Analisis Kekuatan */}
          <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="bg-slate-800 px-4 py-3 text-sm font-bold text-white">
              Analisis Kekuatan Guru ({yearLabel})
            </div>

            {/* Mudah Alih (< md): Kad menegak tanpa skrol melintang */}
            <div className="divide-y divide-slate-200 md:hidden">
              {kekuatanAnalysis.rows.map((row) => (
                <div key={row.jenis} className="space-y-1.5 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{row.jenis}</span>
                    <span className="tabular-nums text-base font-bold text-slate-900">
                      {row.jumlah}
                    </span>
                  </div>
                  <div className="tabular-nums flex items-center gap-4 text-xs text-slate-600">
                    <span>Sekolah / Daerah: {row.sekolahDaerah}</span>
                    <span className="font-semibold text-green-700">
                      Negeri+: {row.negeriKeAtas}
                    </span>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900">
                <span>Jumlah Rekod Kekuatan ({kekuatanAnalysis.totalGuru} Guru)</span>
                <span className="tabular-nums text-base text-green-700">
                  {kekuatanAnalysis.totalLantikan}
                </span>
              </div>
            </div>

            {/* Desktop (md+) */}
            <table className="hidden w-full text-left text-sm md:table">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700">
                  <th className="px-4 py-3">Kategori Peranan</th>
                  <th className="px-3 py-3 text-right">Sekolah / Daerah</th>
                  <th className="px-3 py-3 text-right">Negeri+</th>
                  <th className="px-4 py-3 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {kekuatanAnalysis.rows.map((row) => (
                  <tr key={row.jenis}>
                    <td className="px-4 py-3 text-[15px] font-medium text-slate-900">{row.jenis}</td>
                    <td className="tabular-nums px-3 py-3 text-right text-slate-700">
                      {row.sekolahDaerah}
                    </td>
                    <td className="tabular-nums px-3 py-3 text-right font-semibold text-green-700">
                      {row.negeriKeAtas}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right font-bold text-slate-900">
                      {row.jumlah}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50 text-sm font-bold text-slate-900">
                  <td className="px-4 py-3" colSpan={3}>
                    Jumlah Rekod Kekuatan ({kekuatanAnalysis.totalGuru} Guru Terlibat)
                  </td>
                  <td className="tabular-nums px-4 py-3 text-right text-base text-green-700">
                    {kekuatanAnalysis.totalLantikan}
                  </td>
                </tr>
              </tfoot>
            </table>

            {(kekuatanAnalysis.kategoriSummary.length > 0 ||
              kekuatanAnalysis.pencapaianSummary.length > 0) && (
              <div className="space-y-1 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
                {kekuatanAnalysis.kategoriSummary.length > 0 && (
                  <div>
                    <span className="font-semibold text-slate-900">Pecahan Kategori: </span>
                    {kekuatanAnalysis.kategoriSummary
                      .map((item) => `${item.kategori} (${item.count})`)
                      .join(' · ')}
                  </div>
                )}
                {kekuatanAnalysis.pencapaianSummary.length > 0 && (
                  <div>
                    <span className="font-semibold text-slate-900">Pencapaian Kekuatan: </span>
                    {kekuatanAnalysis.pencapaianSummary
                      .map((item) => `${item.pencapaian} (${item.count})`)
                      .join(' · ')}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Kad 2: Analisis Pencapaian */}
          <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="bg-slate-800 px-4 py-3 text-sm font-bold text-white">
              Analisis Pencapaian Sekolah ({yearLabel})
            </div>

            {/* Mudah Alih (< md): Kad menegak tanpa skrol melintang */}
            <div className="divide-y divide-slate-200 md:hidden">
              {pencapaianAnalysis.rows.map((row) => (
                <div key={row.peringkat} className="space-y-1.5 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{row.peringkat}</span>
                    <span className="tabular-nums text-base font-bold text-slate-900">
                      {row.jumlah}
                    </span>
                  </div>
                  <div className="tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="font-semibold text-green-700">
                      Johan/Emas: {row.johanEmas}
                    </span>
                    <span>Naib/Perak: {row.naibPerak}</span>
                    <span>Ke-3–5/Lain: {row.lainGangsa}</span>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900">
                <span>Jumlah Rekod Pencapaian</span>
                <span className="tabular-nums text-base text-blue-600">
                  {pencapaianAnalysis.total}
                </span>
              </div>
            </div>

            {/* Desktop (md+) */}
            <table className="hidden w-full text-left text-sm md:table">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700">
                  <th className="px-4 py-3">Peringkat</th>
                  <th className="px-3 py-3 text-right">Johan / Emas</th>
                  <th className="px-3 py-3 text-right">Naib / Perak</th>
                  <th className="px-3 py-3 text-right">Ke-3–5 / Lain</th>
                  <th className="px-4 py-3 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pencapaianAnalysis.rows.map((row) => (
                  <tr key={row.peringkat}>
                    <td className="px-4 py-3 text-[15px] font-medium text-slate-900">
                      {row.peringkat}
                    </td>
                    <td className="tabular-nums px-3 py-3 text-right font-semibold text-green-700">
                      {row.johanEmas}
                    </td>
                    <td className="tabular-nums px-3 py-3 text-right text-slate-700">
                      {row.naibPerak}
                    </td>
                    <td className="tabular-nums px-3 py-3 text-right text-slate-700">
                      {row.lainGangsa}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right font-bold text-slate-900">
                      {row.jumlah}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50 text-sm font-bold text-slate-900">
                  <td className="px-4 py-3" colSpan={4}>
                    Jumlah Rekod Pencapaian Keseluruhan
                  </td>
                  <td className="tabular-nums px-4 py-3 text-right text-base text-blue-600">
                    {pencapaianAnalysis.total}
                  </td>
                </tr>
              </tfoot>
            </table>

            {pencapaianAnalysis.tahapSummary.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Pecahan Tahap: </span>
                {pencapaianAnalysis.tahapSummary
                  .map((item) => `${item.tahap} (${item.count})`)
                  .join(' · ')}
              </div>
            )}
          </div>
        </div>

        {/* Ringkasan Penglibatan Individu Guru */}
        <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-100 px-4 py-3 text-sm font-bold text-slate-900">
            Ringkasan Penglibatan Individu Guru SK Morib ({yearLabel})
          </div>

          {/* Mudah Alih (< md): Kad menegak tanpa skrol melintang */}
          <div className="divide-y divide-slate-200 md:hidden">
            {teacherSummary.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-slate-600">
                Tiada rekod penglibatan guru untuk {yearLabel}.
              </div>
            ) : (
              teacherSummary.map((row, idx) => (
                <div key={row.nama} className="space-y-1.5 px-4 py-3.5">
                  <div className="text-xs font-semibold text-slate-500">#{idx + 1}</div>
                  <div className="text-[15px] font-semibold text-slate-900">{row.nama}</div>
                  <div className="text-xs text-slate-600">{row.jawatan}</div>
                  <div className="tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                    <span className="font-semibold text-green-700">
                      Rekod Kekuatan: {row.lantikanCount}
                    </span>
                    <span className="font-semibold text-blue-600">
                      Pencapaian Sekolah: {row.pencapaianCount}
                    </span>
                  </div>
                  {row.kategoriRingkas && (
                    <div className="text-xs text-slate-600">
                      Kategori: {row.kategoriRingkas}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Desktop (md+) */}
          <table className="hidden w-full text-left text-sm md:table">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-xs font-semibold text-slate-600">
                <th className="w-14 px-4 py-3 text-center">BIL</th>
                <th className="px-4 py-3">NAMA GURU</th>
                <th className="px-4 py-3">JAWATAN</th>
                <th className="px-4 py-3 text-right">REKOD KEKUATAN GURU</th>
                <th className="px-4 py-3 text-right">REKOD PENCAPAIAN SEKOLAH</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {teacherSummary.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-600">
                    Tiada rekod penglibatan guru untuk {yearLabel}.
                  </td>
                </tr>
              ) : (
                teacherSummary.map((row, idx) => (
                  <tr key={row.nama} className="hover:bg-slate-50">
                    <td className="tabular-nums px-4 py-3 text-center text-sm text-slate-600">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3 text-[15px] font-semibold text-slate-900">
                      {row.nama}
                    </td>
                    <td className="px-4 py-3 text-[15px] text-slate-700">{row.jawatan}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="tabular-nums text-[15px] font-semibold text-green-700">
                        {row.lantikanCount}
                      </div>
                      {row.kategoriRingkas && (
                        <div className="mt-0.5 text-xs text-slate-500">
                          {row.kategoriRingkas}
                        </div>
                      )}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right text-[15px] font-semibold text-blue-600">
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
  );
};
