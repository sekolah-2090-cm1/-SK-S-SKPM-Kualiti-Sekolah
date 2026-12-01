import React, { useMemo, useState } from 'react';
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
}

type SortMode = 'jumlah' | 'kekuatan' | 'penglibatan';

interface TeacherChartRow {
  key: string;
  namaPenuh: string;
  namaPendek: string;
  kekuatan: number;
  penglibatan: number;
  jumlah: number;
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
    <div className="rounded-xl border border-slate-200 bg-white/98 px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-bold text-slate-900">{row.namaPenuh}</p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-600">Kekuatan (JU / PT / Bidang)</span>
          <span className="font-mono-tabular font-bold text-emerald-700">{row.kekuatan}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-600">Penglibatan Murid</span>
          <span className="font-mono-tabular font-bold text-blue-700">{row.penglibatan}</span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1">
          <span className="font-semibold text-slate-900">Jumlah Rekod</span>
          <span className="font-mono-tabular font-extrabold text-slate-900">{row.jumlah}</span>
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
}) => {
  const [sortMode, setSortMode] = useState<SortMode>('jumlah');
  const [showAll, setShowAll] = useState(false);

  const { sortedRows, totalKekuatan, totalPenglibatan } = useMemo(() => {
    const displayNames = new Map<string, string>();
    teachers.forEach((t) => {
      displayNames.set(normalizeNameKey(t.nama), t.nama.trim());
    });

    const stats = new Map<string, { namaPenuh: string; kekuatan: number; penglibatan: number }>();

    const ensureEntry = (rawName: string) => {
      const key = normalizeNameKey(rawName);
      if (!key) return null;
      let entry = stats.get(key);
      if (!entry) {
        entry = {
          namaPenuh: displayNames.get(key) || toDisplayCaseFallback(rawName),
          kekuatan: 0,
          penglibatan: 0,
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
        namaPendek: shortenLabel(item.namaPenuh, 24),
        kekuatan: item.kekuatan,
        penglibatan: item.penglibatan,
        jumlah: item.kekuatan + item.penglibatan,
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
  }, [kekuatan, pencapaian, teachers, sortMode]);

  const visibleRows = showAll ? sortedRows : sortedRows.slice(0, 10);
  const chartHeight = Math.max(250, visibleRows.length * 40 + 44);

  return (
    <section className="glass-surface glass-interactive rounded-2xl p-5">
      <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">
              Analisis Nama Guru Mengikut Kekuatan &amp; Penglibatan ({selectedYearLabel})
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Susunan guru paling banyak lantikan kekuatan (JU / PT / Bidang) dan penglibatan murid.
          </p>
        </div>

        <div
          role="group"
          aria-label="Susunan graf guru"
          className="inline-flex rounded-xl border border-slate-200 bg-white/90 p-1 shrink-0 self-start sm:self-auto"
        >
          {(
            [
              ['jumlah', 'Jumlah Terbanyak'],
              ['kekuatan', 'Kekuatan'],
              ['penglibatan', 'Penglibatan'],
            ] as [SortMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSortMode(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                sortMode === mode
                  ? 'bg-gradient-to-r from-slate-900 to-indigo-950 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {sortedRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <BarChart3 className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Tiada rekod kekuatan atau penglibatan guru untuk {selectedYearLabel}.
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-600">
            Sila isi rekod di tab <strong>Kekuatan Kami</strong> atau{' '}
            <strong>Pencapaian Kami</strong> untuk menjana graf kedudukan guru secara automatik.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Graf Bar Mendatar */}
          <div className="lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="h-2.5 w-4 rounded-xs bg-emerald-600"
                    aria-hidden="true"
                  />
                  Kekuatan ({totalKekuatan})
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="h-2.5 w-4 rounded-xs bg-blue-600"
                    aria-hidden="true"
                  />
                  Penglibatan ({totalPenglibatan})
                </span>
              </div>

              {sortedRows.length > 10 && (
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="text-xs font-semibold text-teal-800 underline underline-offset-2 hover:text-teal-950 whitespace-nowrap"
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
                  margin={{ top: 4, right: 36, left: 4, bottom: 4 }}
                  barSize={18}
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
                    width={175}
                    tick={{ fill: '#0f172a', fontSize: 12, fontWeight: 500 }}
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
                    fill="#059669"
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
          <div className="border-t border-slate-200/80 pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200/80">
              <h3 className="text-sm font-bold text-slate-800">
                Kedudukan Guru Aktif ({sortedRows.length})
              </h3>
              <span className="font-mono-tabular text-xs text-slate-500">
                Kekuatan / Penglibatan = Jumlah
              </span>
            </div>

            <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-100">
              {visibleRows.map((row, idx) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="font-mono-tabular w-5 shrink-0 text-xs font-semibold text-slate-500">
                      {idx + 1}.
                    </span>
                    <span className="truncate font-medium text-slate-900" title={row.namaPenuh}>
                      {row.namaPenuh}
                    </span>
                  </div>
                  <div className="font-mono-tabular flex items-center gap-2 shrink-0 text-xs">
                    <span className="w-6 text-right font-semibold text-emerald-700" title="Kekuatan">
                      {row.kekuatan}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">/</span>
                    <span className="w-6 text-right font-semibold text-blue-700" title="Penglibatan">
                      {row.penglibatan}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">=</span>
                    <span className="w-7 text-right font-extrabold text-slate-900" title="Jumlah">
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
