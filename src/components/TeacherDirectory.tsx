import React, { useMemo, useState } from 'react';
import {
  Search,
  UserPlus,
  Pencil,
  Trash2,
  Download,
  Eye,
  EyeOff,
  Check,
  X,
} from 'lucide-react';
import { TeacherRecord } from '../types/skas';
import { downloadCsv } from '../utils/formatters';
import { saveTeacherRecord, deleteTeacherRecord } from '../services/skasStorage';

interface TeacherDirectoryProps {
  teachers: TeacherRecord[];
  loading: boolean;
  onAdded: (teacher: TeacherRecord) => void;
  onUpdated: (teacher: TeacherRecord) => void;
  onDeleted: (id: string) => void;
}

function maskIc(noKp?: string): string {
  if (!noKp) return '-';
  if (noKp.length <= 4) return noKp;
  return `${noKp.slice(0, -4)}••••`;
}

export const TeacherDirectory: React.FC<TeacherDirectoryProps> = ({
  teachers,
  loading,
  onAdded,
  onUpdated,
  onDeleted,
}) => {
  const [search, setSearch] = useState('');
  const [showFullIc, setShowFullIc] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherRecord | null>(null);
  const [namaInput, setNamaInput] = useState('');
  const [noKpInput, setNoKpInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.nama.toLowerCase().includes(q) ||
        (t.noKp && t.noKp.toLowerCase().includes(q))
    );
  }, [teachers, search]);

  const openAddForm = () => {
    setEditingTeacher(null);
    setNamaInput('');
    setNoKpInput('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (teacher: TeacherRecord) => {
    setEditingTeacher(teacher);
    setNamaInput(teacher.nama);
    setNoKpInput(teacher.noKp || '');
    setFormError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingTeacher(null);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!namaInput.trim()) {
      setFormError('Sila masukkan nama penuh guru.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await saveTeacherRecord(
        {
          nama: namaInput.trim(),
          noKp: noKpInput.trim() || undefined,
        },
        editingTeacher
      );
      if (editingTeacher) {
        onUpdated(saved);
      } else {
        onAdded(saved);
      }
      closeForm();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Ralat rangkaian semasa menyimpan maklumat guru.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTeacherRecord(id);
      onDeleted(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memadam ahli guru.');
    }
  };

  const handleExportCsv = () => {
    const headers = ['BIL', 'NAMA GURU', 'NO. KAD PENGENALAN'];
    const rows = filteredTeachers.map((t, idx) => [
      String(idx + 1),
      t.nama,
      t.noKp || '-',
    ]);
    downloadCsv('SK_Morib_Senarai_Guru.csv', headers, rows);
  };

  return (
    <section className="glass-surface glass-interactive overflow-hidden rounded-2xl">
      <div className="border-b border-slate-200/80 bg-gradient-to-r from-white/85 via-slate-50/75 to-indigo-50/45 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              Senarai Guru SK Morib
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Tambah, kemaskini atau padam ahli guru untuk pilihan pantas dalam borang SK@S.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFullIc((prev) => !prev)}
              className="glass-interactive inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap shrink-0"
            >
              {showFullIc ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showFullIc ? 'Sembunyi No. KP' : 'Papar No. KP'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="glass-interactive inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Eksport CSV
            </button>
            <button
              type="button"
              onClick={openAddForm}
              className="glass-interactive inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Tambah Guru
            </button>
          </div>
        </div>

        <div className="mt-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama guru atau no. kad pengenalan..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {formOpen && (
        <div className="border-b border-slate-200 bg-emerald-50/40 px-6 py-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingTeacher ? 'Kemaskini Maklumat Guru' : 'Tambah Ahli Guru Baharu'}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                aria-label="Tutup borang guru"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-6">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Penuh Guru <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={namaInput}
                  onChange={(e) => setNamaInput(e.target.value)}
                  placeholder="Contoh: En. Ahmad Firdaus bin Azman"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  required
                />
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  No. Kad Pengenalan (Pilihan)
                </label>
                <input
                  type="text"
                  value={noKpInput}
                  onChange={(e) => setNoKpInput(e.target.value)}
                  placeholder="Contoh: 850412-10-5123"
                  className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5" />
                  {submitting ? 'Simpan...' : 'Simpan'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-gradient-to-r from-slate-800 via-slate-900 to-indigo-950 text-xs font-bold uppercase tracking-wider text-white">
              <th className="w-14 border-r border-white/15 px-4 py-3 text-center">BIL</th>
              <th className="min-w-[260px] border-r border-white/15 px-4 py-3">NAMA GURU</th>
              <th className="w-48 border-r border-white/15 px-4 py-3">NO. KAD PENGENALAN</th>
              <th className="no-print w-32 px-4 py-3 text-center">TINDAKAN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="px-4 py-3">
                    <div className="mx-auto h-4 w-6 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-56 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-32 rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3" />
                </tr>
              ))
            ) : filteredTeachers.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-sm text-slate-600">
                  Tiada ahli guru yang sepadan dengan carian anda.
                </td>
              </tr>
            ) : (
              filteredTeachers.map((teacher, idx) => (
                <tr key={teacher.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="font-mono-tabular border-r border-slate-200 px-4 py-3 text-center text-xs font-semibold text-slate-600">
                    {idx + 1}
                  </td>
                  <td className="border-r border-slate-200 px-4 py-3 font-medium text-slate-900">
                    {teacher.nama}
                  </td>
                  <td className="font-mono-tabular border-r border-slate-200 px-4 py-3 text-xs text-slate-700">
                    {showFullIc ? teacher.noKp || '-' : maskIc(teacher.noKp)}
                  </td>
                  <td className="no-print px-3 py-3 text-center">
                    {confirmDeleteId === teacher.id ? (
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(teacher.id)}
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
                          onClick={() => openEditForm(teacher)}
                          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                          title="Kemaskini"
                          aria-label={`Kemaskini ${teacher.nama}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(teacher.id)}
                          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                          title="Padam"
                          aria-label={`Padam ${teacher.nama}`}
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
