import type { KekuatanRecord, PencapaianRecord } from '../types/skas';

export function formatDateMY(isoDate?: string): string {
  if (!isoDate) return '-';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatTimestampMY(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
}

export function extractYearFromIsoDate(isoDate?: string): number | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-\d{2}-\d{2}/.exec(isoDate.trim());
  if (!match) return null;
  const yr = Number(match[1]);
  return Number.isFinite(yr) && yr >= 1990 && yr <= 2100 ? yr : null;
}

export function getKekuatanYears(rec: KekuatanRecord): number[] {
  const set = new Set<number>();
  const mainYear = extractYearFromIsoDate(rec.tarikhLantikanJawatan);
  if (mainYear) set.add(mainYear);
  rec.senaraiLantikan.forEach((l) => {
    const yr = extractYearFromIsoDate(l.tarikhLantikan);
    if (yr) set.add(yr);
  });
  return Array.from(set);
}

export function getAvailableYears(
  kekuatan: KekuatanRecord[],
  pencapaian: PencapaianRecord[]
): number[] {
  const currentYear = new Date().getFullYear();
  const set = new Set<number>([currentYear, currentYear + 1]);

  kekuatan.forEach((k) => {
    getKekuatanYears(k).forEach((yr) => set.add(yr));
  });

  pencapaian.forEach((p) => {
    if (Number.isFinite(p.tahun) && p.tahun >= 1990 && p.tahun <= 2100) {
      set.add(p.tahun);
    }
    const yr = extractYearFromIsoDate(p.tarikhAktiviti);
    if (yr) set.add(yr);
  });

  return Array.from(set).sort((a, b) => b - a);
}

export function downloadCsv(filename: string, headers: string[], rows: string[][]): void {
  const escapeCell = (val: string) => {
    const safe = val.replace(/"/g, '""');
    return `"${safe}"`;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map((c) => escapeCell(c ?? '')).join(',')),
  ];
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
