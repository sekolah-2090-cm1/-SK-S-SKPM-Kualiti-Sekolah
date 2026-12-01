import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Check,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from 'lucide-react';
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
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [customNamaGuru, setCustomNamaGuru] = useState('');
  const [jawatanSelect, setJawatanSelect] = useState(JAWATAN_OPTIONS[5]);
  const [jawatanCustom, setJawatanCustom] = useState('');
  const [tarikhLantikanJawatan, setTarikhLantikanJawatan] = useState('');
  const [senaraiLantikan, setSenaraiLantikan] = useState<LantikanItem[]>([createEmptyLantikan()]);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [step1Submitted, setStep1Submitted] = useState(false);
  const [step2Submitted, setStep2Submitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setTouched({});
    setStep1Submitted(false);
    setStep2Submitted(false);
    setServerError('');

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

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  // Real-time validation checks
  const namaGuruFinal =
    selectedTeacher === '__CUSTOM__' ? customNamaGuru.trim() : selectedTeacher.trim();
  const jawatanFinal = jawatanSelect === '__OTHER__' ? jawatanCustom.trim() : jawatanSelect;

  const customNameError =
    selectedTeacher === '__CUSTOM__' &&
    (touched.customNamaGuru || step1Submitted) &&
    namaGuruFinal.length < 3
      ? 'Sila taip nama penuh guru (sekurang-kurangnya 3 aksara).'
      : '';

  const customJawatanError =
    jawatanSelect === '__OTHER__' &&
    (touched.jawatanCustom || step1Submitted) &&
    jawatanFinal.length < 2
      ? 'Sila nyatakan nama jawatan guru di SK Morib.'
      : '';

  const isStep1Valid =
    (selectedTeacher !== '__CUSTOM__' || namaGuruFinal.length >= 3) &&
    (jawatanSelect !== '__OTHER__' || jawatanFinal.length >= 2);

  const getRowErrors = (item: LantikanItem, index: number) => {
    const bidangKey = `bidang_${index}`;
    const tarikhKey = `tarikh_${index}`;
    const bidangErr =
      (touched[bidangKey] || step2Submitted) && item.bidang.trim().length < 2
        ? 'Sila masukkan nama bidang kepakaran, JU atau PT (contoh: JU Pendidikan Digital).'
        : '';
    const tarikhErr =
      (touched[tarikhKey] || step2Submitted) && !item.tarikhLantikan
        ? 'Sila pilih tarikh lantikan bagi peranan ini.'
        : '';
    return { bidangErr, tarikhErr };
  };

  const isStep2Valid = senaraiLantikan.every(
    (item) => item.bidang.trim().length >= 2 && Boolean(item.tarikhLantikan)
  );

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

  const handleNextStep = () => {
    setStep1Submitted(true);
    setServerError('');
    if (!isStep1Valid) return;
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep2Submitted(true);
    setServerError('');

    if (!isStep1Valid) {
      setStep1Submitted(true);
      setStep(1);
      return;
    }
    if (!isStep2Valid) return;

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
      setServerError(err instanceof Error ? err.message : 'Ralat rangkaian semasa menyimpan rekod.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kekuatan-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
          <div>
            <h2 id="kekuatan-modal-title" className="text-lg font-bold text-slate-900">
              {editingRecord
                ? 'Kemaskini Rekod Kekuatan Guru'
                : 'Isi Jawatan, Kepakaran, JU & PT'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Langkah {step} daripada 2 ·{' '}
              {step === 1 ? 'Maklumat Guru & Jawatan' : 'Butiran Kepakaran, JU & PT'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Tutup borang"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Penunjuk Langkah */}
        <div className="border-b border-slate-200 bg-white px-5 py-3 sm:px-6">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors min-h-[42px] ${
                step === 1
                  ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/30'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                  step === 1 ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'
                }`}
              >
                {step > 1 ? <Check className="h-3.5 w-3.5" /> : '1'}
              </span>
              <span className="truncate">Guru &amp; Jawatan</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isStep1Valid) setStep(2);
                else setStep1Submitted(true);
              }}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors min-h-[42px] ${
                step === 2
                  ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/30'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                  step === 2 ? 'bg-blue-600 text-white' : 'bg-slate-300 text-slate-700'
                }`}
              >
                2
              </span>
              <span className="truncate">Kepakaran / JU / PT</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{serverError}</span>
              </div>
            )}

            {step === 1 ? (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="kekuatan-nama-guru"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Nama Penuh Guru <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="kekuatan-nama-guru"
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.nama}>
                        {t.nama}
                      </option>
                    ))}
                    <option value="__CUSTOM__">Lain-lain (Taip Nama Baharu)</option>
                  </select>

                  {selectedTeacher === '__CUSTOM__' && (
                    <div className="mt-2.5">
                      <input
                        type="text"
                        value={customNamaGuru}
                        onChange={(e) => setCustomNamaGuru(e.target.value)}
                        onBlur={() => markTouched('customNamaGuru')}
                        placeholder="Taip nama penuh guru..."
                        aria-invalid={Boolean(customNameError)}
                        className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          customNameError
                            ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                            : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                        }`}
                      />
                      {customNameError && (
                        <p className="mt-1.5 text-sm text-red-600">{customNameError}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="kekuatan-jawatan"
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                    >
                      Jawatan di Sekolah <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="kekuatan-jawatan"
                      value={jawatanSelect}
                      onChange={(e) => setJawatanSelect(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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
                    <label
                      htmlFor="kekuatan-tarikh-jawatan"
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                    >
                      Tarikh Lantikan Jawatan (Pilihan)
                    </label>
                    <input
                      id="kekuatan-tarikh-jawatan"
                      type="date"
                      value={tarikhLantikanJawatan}
                      onChange={(e) => setTarikhLantikanJawatan(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                {jawatanSelect === '__OTHER__' && (
                  <div>
                    <label
                      htmlFor="kekuatan-jawatan-custom"
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                    >
                      Nyatakan Jawatan <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="kekuatan-jawatan-custom"
                      type="text"
                      value={jawatanCustom}
                      onChange={(e) => setJawatanCustom(e.target.value)}
                      onBlur={() => markTouched('jawatanCustom')}
                      placeholder="Contoh: Penyelaras PPKI / Guru Disiplin"
                      aria-invalid={Boolean(customJawatanError)}
                      className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        customJawatanError
                          ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                          : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                      }`}
                    />
                    {customJawatanError && (
                      <p className="mt-1.5 text-sm text-red-600">{customJawatanError}</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100 px-4 py-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{namaGuruFinal}</div>
                    <div className="text-xs text-slate-600">{jawatanFinal}</div>
                  </div>
                  <button
                    type="button"
                    onClick={addLantikanRow}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah Lantikan
                  </button>
                </div>

                <div className="space-y-4">
                  {senaraiLantikan.map((item, index) => {
                    const { bidangErr, tarikhErr } = getRowErrors(item, index);
                    return (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span className="tabular-nums text-sm font-bold text-slate-800">
                            Lantikan #{index + 1}
                          </span>
                          {senaraiLantikan.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeLantikanRow(index)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                              Buang
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                              Kategori Peranan
                            </label>
                            <select
                              value={item.jenis}
                              onChange={(e) =>
                                updateLantikan(index, {
                                  jenis: e.target.value as JenisKepakaran,
                                })
                              }
                              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                            >
                              {JENIS_KEPAKARAN_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                              Peringkat Lantikan
                            </label>
                            <select
                              value={item.peringkat}
                              onChange={(e) =>
                                updateLantikan(index, {
                                  peringkat: e.target.value as PeringkatKepakaran,
                                })
                              }
                              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                            >
                              {PERINGKAT_KEPAKARAN_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                              Tarikh Lantikan <span className="text-red-600">*</span>
                            </label>
                            <input
                              type="date"
                              value={item.tarikhLantikan}
                              onChange={(e) =>
                                updateLantikan(index, { tarikhLantikan: e.target.value })
                              }
                              onBlur={() => markTouched(`tarikh_${index}`)}
                              aria-invalid={Boolean(tarikhErr)}
                              className={`min-h-[44px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                                tarikhErr
                                  ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                                  : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                              }`}
                            />
                            {tarikhErr && (
                              <p className="mt-1 text-xs text-red-600">{tarikhErr}</p>
                            )}
                          </div>

                          <div className="sm:col-span-3">
                            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                              Butiran Kepakaran / Jawatan JU / PT{' '}
                              <span className="text-red-600">*</span>
                            </label>
                            <input
                              type="text"
                              value={item.bidang}
                              onChange={(e) => updateLantikan(index, { bidang: e.target.value })}
                              onBlur={() => markTouched(`bidang_${index}`)}
                              placeholder="Contoh: JU Pendidikan Digital Daerah Kuala Langat / PT Olahraga MSSD"
                              aria-invalid={Boolean(bidangErr)}
                              className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                                bidangErr
                                  ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                                  : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                              }`}
                            />
                            {bidangErr && (
                              <p className="mt-1 text-xs text-red-600">{bidangErr}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer Tindakan */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
            <div>
              {step === 2 ? (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Kembali
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Batal
                </button>
              )}
            </div>

            {step === 1 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                Seterusnya
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    {editingRecord ? 'Simpan Kemaskini' : 'Simpan Rekod Kekuatan'}
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
