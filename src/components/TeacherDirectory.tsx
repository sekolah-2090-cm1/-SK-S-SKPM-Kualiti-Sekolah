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
  Users,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { TeacherRecord } from '../types/skas';
import { downloadCsv } from '../utils/formatters';
import { saveTeacherRecord, deleteTeacherRecord } from '../services/skasStorage';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface TeacherDirectoryProps {
  teachers: TeacherRecord[];
  loading: boolean;
  onAdded: (teacher: TeacherRecord) => void;
  onUpdated: (teacher: TeacherRecord) => void;
  onDeleted: (id: string) => void;
  onError?: (message: string) => void;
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
  onError,
}) => {
  const [search, setSearch] = useState('');
  const [showFullIc, setShowFullIc] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherRecord | null>(null);
  const [namaInput, setNamaInput] = useState('');
  const [noKpInput, setNoKpInput] = useState('');
  const [touched, setTouched] = useState<{ nama?: boolean; noKp?: boolean }>({});
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<TeacherRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.nama.toLowerCase().includes(q) ||
        (t.noKp && t.noKp.toLowerCase().includes(q))
    );
  }, [teachers, search]);

  const namaErr =
    (touched.nama || formSubmitted) && namaInput.trim().length < 3
      ? 'Sila masukkan nama penuh guru sekurang-kurangnya 3 aksara.'
      : '';

  const trimmedKp = noKpInput.trim();
  const kpErr =
    (touched.noKp || formSubmitted) &&
    trimmedKp.length > 0 &&
    !/^[0-9-]{6,20}$/.test(trimmedKp)
      ? 'Format No. KP hanya boleh mengandungi nombor dan tanda sempang (contoh: 850412-10-5123).'
      : '';

  const openAddForm = () => {
    setEditingTeacher(null);
    setNamaInput('');
    setNoKpInput('');
    setTouched({});
    setFormSubmitted(false);
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (teacher: TeacherRecord) => {
    setEditingTeacher(teacher);
    setNamaInput(teacher.nama);
    setNoKpInput(teacher.noKp || '');
    setTouched({});
    setFormSubmitted(false);
    setFormError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingTeacher(null);
    setFormError('');
    setTouched({});
    setFormSubmitted(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);
    setFormError('');

    if (namaInput.trim().length < 3) return;
    if (trimmedKp && !/^[0-9-]{6,20}$/.test(trimmedKp)) return;

    setSubmitting(true);
    try {
      const saved = await saveTeacherRecord(
        {
          nama: namaInput.trim(),
          noKp: trimmedKp || undefined,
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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTeacherRecord(deleteTarget.id);
      onDeleted(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memadam ahli guru.';
      setFormError(msg);
      if (onError) onError(msg);
    } finally {
      setDeleting(false);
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
    <section className="surface-card overflow-hidden">
      <div className="border-b border-slate-200 bg-white px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Senarai Guru SK Morib
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Tambah, kemaskini atau padam ahli guru untuk pilihan pantas dalam borang SK@S.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center shrink-0">
            <button
              type="button"
              onClick={() => setShowFullIc((prev) => !prev)}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {showFullIc ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showFullIc ? 'Sembunyi No. KP' : 'Papar No. KP'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Download className="h-4 w-4" />
              Eksport CSV
            </button>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <UserPlus className="h-4 w-4" />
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
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
        </div>
      </div>

      {formOpen && (
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-5 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingTeacher ? 'Kemaskini Maklumat Guru' : 'Tambah Ahli Guru Baharu'}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                aria-label="Tutup borang guru"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-start">
              <div className="sm:col-span-6">
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Nama Penuh Guru <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={namaInput}
                  onChange={(e) => setNamaInput(e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, nama: true }))}
                  placeholder="Contoh: En. Ahmad Firdaus bin Azman"
                  aria-invalid={Boolean(namaErr)}
                  className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 focus:outline-none focus:ring-2 ${
                    namaErr
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                      : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                  }`}
                />
                {namaErr && <p className="mt-1 text-xs text-red-600">{namaErr}</p>}
              </div>

              <div className="sm:col-span-4">
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  No. Kad Pengenalan (Pilihan)
                </label>
                <input
                  type="text"
                  value={noKpInput}
                  onChange={(e) => setNoKpInput(e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, noKp: true }))}
                  placeholder="Contoh: 850412-10-5123"
                  aria-invalid={Boolean(kpErr)}
                  className={`tabular-nums min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 focus:outline-none focus:ring-2 ${
                    kpErr
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                      : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                  }`}
                />
                {kpErr && <p className="mt-1 text-xs text-red-600">{kpErr}</p>}
              </div>

              <div className="sm:col-span-2 sm:pt-[26px]">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  {submitting ? 'Simpan...' : 'Simpan'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 p-5 sm:p-6">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex animate-pulse items-center gap-4 rounded-lg bg-slate-100 p-4">
              <div className="h-4 w-8 rounded bg-slate-200" />
              <div className="h-4 flex-1 rounded bg-slate-200" />
              <div className="h-4 w-32 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : filteredTeachers.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <Users className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            Tiada ahli guru ditemui
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            {search
              ? 'Tiada guru yang sepadan dengan carian anda. Cuba kata kunci lain atau set semula carian.'
              : 'Klik butang di bawah untuk menambah ahli guru SK Morib.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Set Semula Carian
              </button>
            )}
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <UserPlus className="h-4 w-4" />
              Tambah Guru
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Paparan Mudah Alih (< md) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {filteredTeachers.map((teacher, idx) => (
              <div key={teacher.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-500">#{idx + 1}</div>
                  <div className="truncate text-[15px] font-semibold text-slate-900">
                    {teacher.nama}
                  </div>
                  <div className="tabular-nums text-xs text-slate-600">
                    No. KP: {showFullIc ? teacher.noKp || '-' : maskIc(teacher.noKp)}
                  </div>
                </div>
                <div className="no-print flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditForm(teacher)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    aria-label={`Kemaskini ${teacher.nama}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(teacher)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Padam ${teacher.nama}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Paparan Jadual Desktop (md+) */}
          <div className="hidden md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-800 text-xs font-bold uppercase tracking-wider text-white">
                  <th className="w-14 border-r border-slate-700 px-4 py-3.5 text-center">BIL</th>
                  <th className="border-r border-slate-700 px-4 py-3.5">NAMA GURU</th>
                  <th className="w-44 border-r border-slate-700 px-4 py-3.5">NO. KAD PENGENALAN</th>
                  <th className="no-print w-28 px-4 py-3.5 text-center">TINDAKAN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredTeachers.map((teacher, idx) => (
                  <tr key={teacher.id} className="transition-colors hover:bg-slate-50">
                    <td className="tabular-nums border-r border-slate-200 px-4 py-3.5 text-center text-sm font-semibold text-slate-600">
                      {idx + 1}
                    </td>
                    <td className="border-r border-slate-200 px-4 py-3.5 text-[15px] font-medium text-slate-900">
                      {teacher.nama}
                    </td>
                    <td className="tabular-nums border-r border-slate-200 px-4 py-3.5 text-sm text-slate-700">
                      {showFullIc ? teacher.noKp || '-' : maskIc(teacher.noKp)}
                    </td>
                    <td className="no-print px-3 py-3 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditForm(teacher)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                          title="Kemaskini"
                          aria-label={`Kemaskini ${teacher.nama}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(teacher)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                          title="Padam"
                          aria-label={`Padam ${teacher.nama}`}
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
        title="Padam Ahli Guru"
        itemName={deleteTarget ? deleteTarget.nama : ''}
        deleting={deleting}
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
};
