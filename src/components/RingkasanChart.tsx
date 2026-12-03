import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { KekuatanRecord, PencapaianRecord, TeacherRecord } from '../types/skas';

interface RingkasanChartProps {
  kekuatan: KekuatanRecord[];
  pencapaian: PencapaianRecord[];
  teachers: TeacherRecord[];
  selectedYearLabel: string;
  loading?: boolean;
}

type SortMode = 'jumlah' | 'kekuatan' | 'penglibatan';

interface TeacherChartRow {
  key: string;
  namaPenuh: string;
  namaPendek: string;
  kekuatan: number;
  penglibatan: number;
  jumlah: number;
  kategoriRingkas: string;
}

function normalizeNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toUpperCase();
}

function toDisplayCaseFallback(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function shortenLabel(name: string, maxLen = 24): string {
  if (name.length <= maxLen) return name;
  return `${name.slice(0, maxLen - 1).trimEnd()}…`;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: TeacherChartRow }>;
}

const TeacherTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm shadow-lg">
      <p className="font-bold text-slate-900">{row.namaPenuh}</p>
      <div className="mt-2 space-y-1">
        <div className="flex items-center justify-between gap-5">
          <span className="text-slate-600">Kekuatan &amp; Pengiktirafan</span>
          <span className="tabular-nums font-bold text-green-700">{row.kekuatan}</span>
        </div>
        {row.kategoriRingkas && (
          <div className="text-xs text-slate-500">{row.kategoriRingkas}</div>
        )}
        <div className="flex items-center justify-between gap-5">
          <span className="text-slate-600">Penglibatan Sekolah</span>
          <span className="tabular-nums font-bold text-blue-600">{row.penglibatan}</span>
        </div>
        <div className="flex items-center justify-between gap-5 border-t border-slate-200 pt-1.5">
          <span className="font-semibold text-slate-900">Jumlah Rekod</span>
          <span className="tabular-nums font-extrabold text-slate-900">{row.jumlah}</span>
        </div>
      </div>
    </div>
  );
};

export const RingkasanChart: React.FC<RingkasanChartProps> = ({
  kekuatan,
  pencapaian,
  teachers,
  selectedYearLabel,
  loading = false,
}) => {
  const [sortMode, setSortMode] = useState<SortMode>('jumlah');
  const [showAll, setShowAll] = useState(false);
  const [isNarrowMobile, setIsNarrowMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsNarrowMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const { sortedRows, totalKekuatan, totalPenglibatan } = useMemo(() => {
    const displayNames = new Map<string, string>();
    teachers.forEach((t) => {
      displayNames.set(normalizeNameKey(t.nama), t.nama.trim());
    });

    const stats = new Map<
      string,
      {
        namaPenuh: string;
        kekuatan: number;
        penglibatan: number;
        kategoriMap: Map<string, number>;
      }
    >();

    const ensureEntry = (rawName: string) => {
      const key = normalizeNameKey(rawName);
      if (!key) return null;
      let entry = stats.get(key);
      if (!entry) {
        entry = {
          namaPenuh: displayNames.get(key) || toDisplayCaseFallback(rawName),
          kekuatan: 0,
          penglibatan: 0,
          kategoriMap: new Map<string, number>(),
        };
        stats.set(key, entry);
      }
      return entry;
    };

    let sumKekuatan = 0;
    kekuatan.forEach((rec) => {
      const entry = ensureEntry(rec.namaGuru);
      if (!entry) return;
      const count = rec.senaraiLantikan.length;
      entry.kekuatan += count;
      sumKekuatan += count;
      rec.senaraiLantikan.forEach((l) => {
        if (l.kategori) {
          entry.kategoriMap.set(l.kategori, (entry.kategoriMap.get(l.kategori) || 0) + 1);
        }
      });
    });

    let sumPenglibatan = 0;
    pencapaian.forEach((rec) => {
      const entry = ensureEntry(rec.namaGuru);
      if (!entry) return;
      entry.penglibatan += 1;
      sumPenglibatan += 1;
    });

    const rows: TeacherChartRow[] = Array.from(stats.entries())
      .map(([key, item]) => ({
        key,
        namaPenuh: item.namaPenuh,
        namaPendek: shortenLabel(item.namaPenuh, isNarrowMobile ? 16 : 24),
        kekuatan: item.kekuatan,
        penglibatan: item.penglibatan,
        jumlah: item.kekuatan + item.penglibatan,
        kategoriRingkas: Array.from(item.kategoriMap.entries())
          .map(([kat, cnt]) => `${kat} (${cnt})`)
          .join(' · '),
      }))
      .filter((r) => r.jumlah > 0);

    rows.sort((a, b) => {
      if (sortMode === 'kekuatan') {
        if (b.kekuatan !== a.kekuatan) return b.kekuatan - a.kekuatan;
        if (b.jumlah !== a.jumlah) return b.jumlah - a.jumlah;
      } else if (sortMode === 'penglibatan') {
        if (b.penglibatan !== a.penglibatan) return b.penglibatan - a.penglibatan;
        if (b.jumlah !== a.jumlah) return b.jumlah - a.jumlah;
      } else {
        if (b.jumlah !== a.jumlah) return b.jumlah - a.jumlah;
        if (b.kekuatan !== a.kekuatan) return b.kekuatan - a.kekuatan;
      }
      return a.namaPenuh.localeCompare(b.namaPenuh);
    });

    return {
      sortedRows: rows,
      totalKekuatan: sumKekuatan,
      totalPenglibatan: sumPenglibatan,
    };
  }, [kekuatan, pencapaian, teachers, sortMode, isNarrowMobile]);

  const visibleRows = showAll ? sortedRows : sortedRows.slice(0, 10);
  const chartHeight = Math.max(250, visibleRows.length * 40 + 44);

  return (
    <section className="surface-card p-4 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 shrink-0 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Analisis Nama Guru Mengikut Kekuatan &amp; Penglibatan ({selectedYearLabel})
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Susunan guru paling banyak rekod kekuatan (JU, PT, kepakaran &amp; pengiktirafan) dan penglibatan sekolah.
          </p>
        </div>

        <div
          role="group"
          aria-label="Susunan graf guru"
          className="grid w-full grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 sm:inline-flex sm:w-auto shrink-0"
        >
          {(
            [
              ['jumlah', 'Jumlah'],
              ['kekuatan', 'Kekuatan'],
              ['penglibatan', 'Penglibatan'],
            ] as [SortMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSortMode(mode)}
              className={`min-h-[38px] rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                sortMode === mode
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-9 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : sortedRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <BarChart3 className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            Tiada data graf untuk {selectedYearLabel}
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            Isi rekod melalui tab <strong>Kekuatan Kami</strong> atau{' '}
            <strong>Pencapaian Kami</strong> untuk melihat graf kedudukan guru secara automatik.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Graf Bar Mendatar */}
          <div className="lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2 font-medium">
                  <span
                    className="h-3 w-4 rounded-xs bg-green-600"
                    aria-hidden="true"
                  />
                  Kekuatan ({totalKekuatan})
                </span>
                <span className="inline-flex items-center gap-2 font-medium">
                  <span
                    className="h-3 w-4 rounded-xs bg-blue-600"
                    aria-hidden="true"
                  />
                  Penglibatan ({totalPenglibatan})
                </span>
              </div>

              {sortedRows.length > 10 && (
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="text-sm font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-800"
                >
                  {showAll
                    ? 'Papar 10 Teratas'
                    : `Papar Semua (${sortedRows.length} Guru)`}
                </button>
              )}
            </div>

            <div style={{ height: `${chartHeight}px` }} className="w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={visibleRows}
                  layout="vertical"
                  margin={{ top: 4, right: 28, left: 0, bottom: 4 }}
                  barSize={20}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="namaPendek"
                    width={isNarrowMobile ? 122 : 175}
                    tick={{ fill: '#0f172a', fontSize: isNarrowMobile ? 11 : 13, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<TeacherTooltip />}
                    cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                  />
                  <Bar
                    dataKey="kekuatan"
                    name="Kekuatan"
                    stackId="total"
                    fill="#16a34a"
                  />
                  <Bar
                    dataKey="penglibatan"
                    name="Penglibatan"
                    stackId="total"
                    fill="#2563eb"
                    radius={[0, 4, 4, 0]}
                  >
                    <LabelList
                      dataKey="jumlah"
                      position="right"
                      style={{
                        fill: '#0f172a',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Jadual Kedudukan Ringkas */}
          <div className="border-t border-slate-200 pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2.5">
              <h3 className="text-base font-bold text-slate-900">
                Kedudukan Guru Aktif ({sortedRows.length})
              </h3>
              <span className="tabular-nums text-xs font-medium text-slate-500">
                Kekuatan / Penglibatan = Jumlah
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {visibleRows.map((row, idx) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="tabular-nums w-6 shrink-0 text-xs font-bold text-slate-500">
                      {idx + 1}.
                    </span>
                    <span className="truncate text-[15px] font-medium text-slate-900" title={row.namaPenuh}>
                      {row.namaPenuh}
                    </span>
                  </div>
                  <div className="tabular-nums flex items-center gap-1.5 shrink-0 text-sm">
                    <span className="w-5 text-right font-semibold text-green-700" title="Kekuatan">
                      {row.kekuatan}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">/</span>
                    <span className="w-5 text-right font-semibold text-blue-600" title="Penglibatan">
                      {row.penglibatan}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">=</span>
                    <span className="w-6 text-right font-extrabold text-slate-900" title="Jumlah">
                      {row.jumlah}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
