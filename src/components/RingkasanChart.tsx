import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { KekuatanRecord, PencapaianRecord } from '../types/skas';

interface RingkasanChartProps {
  kekuatan: KekuatanRecord[];
  pencapaian: PencapaianRecord[];
  selectedYearLabel: string;
}

type ChartMode = 'detailed' | 'summary';

interface ChartSlice {
  name: string;
  group: 'Peranan Guru' | 'Penglibatan Pertandingan';
  value: number;
  color: string;
}

const ROLE_COLORS: Record<string, string> = {
  'Jurulatih Utama (JU)': '#047857', // emerald-700
  'Pegawai Teknikal (PT)': '#0d9488', // teal-600
  'Kepakaran Bidang': '#0284c7', // sky-600
  'Jurulatih / Pengurus / Pengadil': '#6366f1', // indigo-500
};

const COMP_COLORS: Record<string, string> = {
  Pertandingan: '#1d4ed8', // blue-700
  Karnival: '#d97706', // amber-600
  Konvensyen: '#dc2626', // red-600
};

export const RingkasanChart: React.FC<RingkasanChartProps> = ({
  kekuatan,
  pencapaian,
  selectedYearLabel,
}) => {
  const [chartMode, setChartMode] = useState<ChartMode>('detailed');

  const { detailedSlices, summarySlices, totalRoles, totalParticipations } = useMemo(() => {
    const roleCounts: Record<string, number> = {
      'Jurulatih Utama (JU)': 0,
      'Pegawai Teknikal (PT)': 0,
      'Kepakaran Bidang': 0,
      'Jurulatih / Pengurus / Pengadil': 0,
    };

    kekuatan.forEach((rec) => {
      rec.senaraiLantikan.forEach((lan) => {
        if (roleCounts[lan.jenis] !== undefined) {
          roleCounts[lan.jenis] += 1;
        } else {
          roleCounts['Kepakaran Bidang'] += 1;
        }
      });
    });

    const compCounts: Record<string, number> = {
      Pertandingan: 0,
      Karnival: 0,
      Konvensyen: 0,
    };

    pencapaian.forEach((rec) => {
      if (compCounts[rec.jenisProgram] !== undefined) {
        compCounts[rec.jenisProgram] += 1;
      } else {
        compCounts.Pertandingan += 1;
      }
    });

    const roleTotal = Object.values(roleCounts).reduce((a, b) => a + b, 0);
    const compTotal = Object.values(compCounts).reduce((a, b) => a + b, 0);

    const detailed: ChartSlice[] = [
      ...Object.entries(roleCounts)
        .filter(([, v]) => v > 0)
        .map(([name, value]) => ({
          name,
          group: 'Peranan Guru' as const,
          value,
          color: ROLE_COLORS[name] || '#047857',
        })),
      ...Object.entries(compCounts)
        .filter(([, v]) => v > 0)
        .map(([name, value]) => ({
          name: `Penyertaan ${name}`,
          group: 'Penglibatan Pertandingan' as const,
          value,
          color: COMP_COLORS[name] || '#1d4ed8',
        })),
    ];

    const summary: ChartSlice[] = [
      ...(roleTotal > 0
        ? [
            {
              name: 'Peranan & Kepakaran Guru (JU / PT / Bidang)',
              group: 'Peranan Guru' as const,
              value: roleTotal,
              color: '#047857',
            },
          ]
        : []),
      ...(compTotal > 0
        ? [
            {
              name: 'Penglibatan Aktif Pertandingan Murid',
              group: 'Penglibatan Pertandingan' as const,
              value: compTotal,
              color: '#1d4ed8',
            },
          ]
        : []),
    ];

    return {
      detailedSlices: detailed,
      summarySlices: summary,
      totalRoles: roleTotal,
      totalParticipations: compTotal,
    };
  }, [kekuatan, pencapaian]);

  const activeData = chartMode === 'detailed' ? detailedSlices : summarySlices;
  const grandTotal = activeData.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className="glass-surface glass-interactive rounded-2xl p-5">
      <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <PieChartIcon className="h-4 w-4 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">
              Peranan Guru vs Penglibatan Pertandingan ({selectedYearLabel})
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Nisbah lantikan JU / PT / kepakaran berbanding penyertaan pertandingan murid.
          </p>
        </div>

        <div
          role="group"
          aria-label="Mod paparan carta pai"
          className="inline-flex rounded-xl border border-slate-200 bg-white/90 p-1 shrink-0"
        >
          <button
            type="button"
            onClick={() => setChartMode('detailed')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              chartMode === 'detailed'
                ? 'bg-gradient-to-r from-slate-900 to-indigo-950 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Terperinci
          </button>
          <button
            type="button"
            onClick={() => setChartMode('summary')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              chartMode === 'summary'
                ? 'bg-gradient-to-r from-slate-900 to-indigo-950 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Perbandingan
          </button>
        </div>
      </div>

      {grandTotal === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <PieChartIcon className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Tiada data carta untuk {selectedYearLabel} buat masa ini.
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-600">
            Sila isi rekod melalui tab <strong>Kekuatan Kami</strong> atau{' '}
            <strong>Pencapaian Kami</strong> untuk melihat taburan peranan guru dan penglibatan pertandingan secara automatik.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="h-[300px] w-full lg:col-span-6">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={112}
                  paddingAngle={2.5}
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  {activeData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown, name: unknown) => {
                    const num = Number(value) || 0;
                    const pct = grandTotal > 0 ? Math.round((num / grandTotal) * 100) : 0;
                    return [`${num} rekod (${pct}%)`, String(name)];
                  }}
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.96)',
                    borderColor: '#cbd5e1',
                    borderRadius: '12px',
                    color: '#0f172a',
                    fontSize: '13px',
                    fontWeight: 600,
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.14)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/75 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
                  Peranan Guru (JU / PT / Bidang)
                </div>
                <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-emerald-900">
                  {totalRoles}
                </div>
                <div className="font-mono-tabular mt-0.5 text-xs font-medium text-emerald-800">
                  {grandTotal > 0 ? Math.round((totalRoles / grandTotal) * 100) : 0}% daripada jumlah
                </div>
              </div>
              <div className="rounded-xl border border-blue-200/80 bg-blue-50/75 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-blue-900">
                  Penglibatan Pertandingan
                </div>
                <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-blue-900">
                  {totalParticipations}
                </div>
                <div className="font-mono-tabular mt-0.5 text-xs font-medium text-blue-800">
                  {grandTotal > 0 ? Math.round((totalParticipations / grandTotal) * 100) : 0}% daripada jumlah
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-white/80 p-4">
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                Petunjuk & Pecahan Bilangan
              </h3>
              <ul className="divide-y divide-slate-100">
                {activeData.map((item) => {
                  const pct = grandTotal > 0 ? Math.round((item.value / grandTotal) * 100) : 0;
                  return (
                    <li
                      key={item.name}
                      className="flex items-center justify-between gap-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium text-slate-800">
                          {item.name}
                        </span>
                      </div>
                      <div className="font-mono-tabular shrink-0 text-xs font-bold text-slate-900">
                        {item.value}{' '}
                        <span className="font-normal text-slate-500">({pct}%)</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
