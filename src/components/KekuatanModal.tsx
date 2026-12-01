import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Check } from 'lucide-react';
import {
  KekuatanRecord,
  LantikanItem,
  TeacherRecord,
  JAWATAN_OPTIONS,
  JENIS_KEPAKARAN_OPTIONS,
  PERINGKAT_KEPAKARAN_OPTIONS,
  JenisKepakaran,
  PeringkatKepakaran,
} from '../types/skas';
import { saveKekuatanRecord } from '../services/skasStorage';

interface KekuatanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (record: KekuatanRecord, isEdit: boolean) => void;
  editingRecord: KekuatanRecord | null;
  teachers: TeacherRecord[];
}

function createEmptyLantikan(): LantikanItem {
  return {
    id: `lan-${Math.random().toString(36).slice(2, 10)}`,
    jenis: 'Jurulatih Utama (JU)',
    bidang: '',
    peringkat: 'Daerah',
    tarikhLantikan: '',
  };
}

export const KekuatanModal: React.FC<KekuatanModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  editingRecord,
  teachers,
}) => {
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [customNamaGuru, setCustomNamaGuru] = useState('');
  const [jawatanSelect, setJawatanSelect] = useState(JAWATAN_OPTIONS[5]);
  const [jawatanCustom, setJawatanCustom] = useState('');
  const [tarikhLantikanJawatan, setTarikhLantikanJawatan] = useState('');
  const [senaraiLantikan, setSenaraiLantikan] = useState<LantikanItem[]>([createEmptyLantikan()]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingRecord) {
      const matched = teachers.find(
        (t) => t.nama.toUpperCase() === editingRecord.namaGuru.toUpperCase()
      );
      if (matched) {
        setSelectedTeacher(matched.nama);
        setCustomNamaGuru('');
      } else {
        setSelectedTeacher('__CUSTOM__');
        setCustomNamaGuru(editingRecord.namaGuru);
      }
      const isPreset = JAWATAN_OPTIONS.includes(editingRecord.jawatan);
      if (isPreset) {
        setJawatanSelect(editingRecord.jawatan);
        setJawatanCustom('');
      } else {
        setJawatanSelect('__OTHER__');
        setJawatanCustom(editingRecord.jawatan);
      }
      setTarikhLantikanJawatan(editingRecord.tarikhLantikanJawatan || '');
      setSenaraiLantikan(
        editingRecord.senaraiLantikan.length > 0
          ? editingRecord.senaraiLantikan.map((l) => ({ ...l }))
          : [createEmptyLantikan()]
      );
    } else {
      setSelectedTeacher(teachers[0]?.nama || '__CUSTOM__');
      setCustomNamaGuru('');
      setJawatanSelect(JAWATAN_OPTIONS[5]);
      setJawatanCustom('');
      setTarikhLantikanJawatan('');
      setSenaraiLantikan([createEmptyLantikan()]);
    }
  }, [isOpen, editingRecord, teachers]);

  if (!isOpen) return null;

  const updateLantikan = (index: number, patch: Partial<LantikanItem>) => {
    setSenaraiLantikan((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  };

  const addLantikanRow = () => {
    if (senaraiLantikan.length >= 20) return;
    setSenaraiLantikan((prev) => [...prev, createEmptyLantikan()]);
  };

  const removeLantikanRow = (index: number) => {
    if (senaraiLantikan.length <= 1) return;
    setSenaraiLantikan((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const namaGuruFinal =
      selectedTeacher === '__CUSTOM__' ? customNamaGuru.trim() : selectedTeacher.trim();
    const jawatanFinal = jawatanSelect === '__OTHER__' ? jawatanCustom.trim() : jawatanSelect;
    if (!namaGuruFinal) {
      setError('Sila pilih atau masukkan nama penuh guru.');
      return;
    }
    if (!jawatanFinal) {
      setError('Sila nyatakan jawatan guru di SK Morib.');
      return;
    }
    for (let i = 0; i < senaraiLantikan.length; i++) {
      const item = senaraiLantikan[i];
      if (!item.bidang.trim()) {
        setError(`Sila isi butiran kepakaran / JU / PT untuk baris #${i + 1}.`);
        return;
      }
      if (!item.tarikhLantikan) {
        setError(`Sila pilih tarikh lantikan untuk baris #${i + 1}.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const saved = await saveKekuatanRecord(
        {
          namaGuru: namaGuruFinal,
          jawatan: jawatanFinal,
          tarikhLantikanJawatan: tarikhLantikanJawatan || undefined,
          senaraiLantikan: senaraiLantikan.map((item) => ({
            ...item,
            bidang: item.bidang.trim(),
          })),
        },
        editingRecord
      );
      onSaved(saved, Boolean(editingRecord));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ralat rangkaian semasa menyimpan rekod.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kekuatan-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="kekuatan-modal-title" className="text-lg font-bold text-slate-900">
              {editingRecord
                ? 'Kemaskini Jawatan, Kepakaran, JU & PT'
                : 'Isi Jawatan / Kepakaran / JU / PT & Tarikh Lantikan'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Rekod Kekuatan Kami · SK Morib untuk dokumentasi SK@S (SKPM Kualiti@Sekolah)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup borang"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Penuh Guru <span className="text-red-600">*</span>
              </label>
              <select
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.nama}>
                    {t.nama}
                  </option>
                ))}
                <option value="__CUSTOM__">Lain-lain (Taip Nama Baharu)</option>
              </select>
              {selectedTeacher === '__CUSTOM__' && (
                <input
                  type="text"
                  value={customNamaGuru}
                  onChange={(e) => setCustomNamaGuru(e.target.value)}
                  placeholder="Taip nama penuh guru..."
                  className="mt-2.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  required
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Jawatan di Sekolah <span className="text-red-600">*</span>
              </label>
              <select
                value={jawatanSelect}
                onChange={(e) => setJawatanSelect(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {JAWATAN_OPTIONS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
                <option value="__OTHER__">Lain-lain (Nyatakan)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tarikh Lantikan Jawatan (Pilihan)
              </label>
              <input
                type="date"
                value={tarikhLantikanJawatan}
                onChange={(e) => setTarikhLantikanJawatan(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            {jawatanSelect === '__OTHER__' && (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Nyatakan Jawatan <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={jawatanCustom}
                  onChange={(e) => setJawatanCustom(e.target.value)}
                  placeholder="Contoh: Penyelaras PPKI / Guru Disiplin"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  required
                />
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Kepakaran / Jurulatih Utama (JU) / Pegawai Teknikal (PT)
                </h3>
                <p className="text-xs text-slate-500">
                  Sertakan peringkat (Sekolah / Daerah / Negeri / Kebangsaan) dan tarikh lantikan bagi setiap peranan.
                </p>
              </div>
              <button
                type="button"
                onClick={addLantikanRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Lantikan
              </button>
            </div>

            <div className="space-y-3">
              {senaraiLantikan.map((item, index) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono-tabular text-xs font-semibold text-slate-600">
                      Lantikan #{index + 1}
                    </span>
                    {senaraiLantikan.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLantikanRow(index)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Buang
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Kategori Peranan
                      </label>
                      <select
                        value={item.jenis}
                        onChange={(e) =>
                          updateLantikan(index, { jenis: e.target.value as JenisKepakaran })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      >
                        {JENIS_KEPAKARAN_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Peringkat Lantikan
                      </label>
                      <select
                        value={item.peringkat}
                        onChange={(e) =>
                          updateLantikan(index, {
                            peringkat: e.target.value as PeringkatKepakaran,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      >
                        {PERINGKAT_KEPAKARAN_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Tarikh Lantikan <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="date"
                        value={item.tarikhLantikan}
                        onChange={(e) =>
                          updateLantikan(index, { tarikhLantikan: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none"
                        required
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Butiran Kepakaran / Jawatan JU / PT <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={item.bidang}
                        onChange={(e) => updateLantikan(index, { bidang: e.target.value })}
                        placeholder="Contoh: JU Pendidikan Digital Daerah Kuala Langat / PT Olahraga MSSD"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {submitting ? 'Menyimpan...' : editingRecord ? 'Simpan Kemaskini' : 'Rekod Kekuatan Guru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
