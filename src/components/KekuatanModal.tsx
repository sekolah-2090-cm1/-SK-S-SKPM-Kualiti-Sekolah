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
  Upload,
  Link as LinkIcon,
  ExternalLink,
} from 'lucide-react';
import {
  KekuatanRecord,
  LantikanItem,
  TeacherRecord,
  JAWATAN_OPTIONS,
  JENIS_KEPAKARAN_OPTIONS,
  PERINGKAT_KEPAKARAN_OPTIONS,
  KATEGORI_KEKUATAN_OPTIONS,
  PENCAPAIAN_KEKUATAN_OPTIONS,
  JenisKepakaran,
  PeringkatKepakaran,
  KategoriKekuatan,
  PencapaianKekuatan,
} from '../types/skas';
import { saveKekuatanRecord, uploadEvidensFile } from '../services/skasStorage';
import { getGoogleDriveFolderUrl } from '../config/googleConfig';
import { formatDateMY, normalizeIsoDate } from '../utils/formatters';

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
    kategori: undefined,
    anjuran: '',
    pencapaian: undefined,
  };
}

export const KekuatanModal: React.FC<KekuatanModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  editingRecord,
  teachers,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [customNamaGuru, setCustomNamaGuru] = useState('');
  const [jawatanSelect, setJawatanSelect] = useState(JAWATAN_OPTIONS[5]);
  const [jawatanCustom, setJawatanCustom] = useState('');
  const [tarikhLantikanJawatan, setTarikhLantikanJawatan] = useState('');
  const [senaraiLantikan, setSenaraiLantikan] = useState<LantikanItem[]>([createEmptyLantikan()]);
  const [evidensMode, setEvidensMode] = useState<'url' | 'file'>('file');
  const [evidensUrl, setEvidensUrl] = useState('');
  const [evidensLabel, setEvidensLabel] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [stepAttempted, setStepAttempted] = useState<Record<number, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setTouched({});
    setStepAttempted({});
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
      const createdYear = Number(String(editingRecord.createdAt || '').slice(0, 4)) || undefined;
      setTarikhLantikanJawatan(
        editingRecord.tarikhLantikanJawatan
          ? normalizeIsoDate(editingRecord.tarikhLantikanJawatan, createdYear)
          : ''
      );
      setSenaraiLantikan(
        editingRecord.senaraiLantikan.length > 0
          ? editingRecord.senaraiLantikan.map((l) => ({
              ...l,
              tarikhLantikan: normalizeIsoDate(l.tarikhLantikan, createdYear),
            }))
          : [createEmptyLantikan()]
      );
      setEvidensUrl(editingRecord.evidensUrl || '');
      setEvidensLabel(editingRecord.evidensLabel || '');
      setEvidensMode(
        editingRecord.evidensUrl && !editingRecord.evidensUrl.startsWith('/api/uploads/')
          ? 'url'
          : 'file'
      );
    } else {
      setSelectedTeacher(teachers[0]?.nama || '__CUSTOM__');
      setCustomNamaGuru('');
      setJawatanSelect(JAWATAN_OPTIONS[5]);
      setJawatanCustom('');
      setTarikhLantikanJawatan('');
      setSenaraiLantikan([createEmptyLantikan()]);
      setEvidensUrl('');
      setEvidensLabel('');
      setEvidensMode('file');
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
    (touched.customNamaGuru || stepAttempted[1]) &&
    namaGuruFinal.length < 3
      ? 'Sila taip nama penuh guru (sekurang-kurangnya 3 aksara).'
      : '';

  const customJawatanError =
    jawatanSelect === '__OTHER__' &&
    (touched.jawatanCustom || stepAttempted[1]) &&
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
      (touched[bidangKey] || stepAttempted[2]) && item.bidang.trim().length < 2
        ? 'Sila taip nama program / aktiviti / pertandingan atau butiran kepakaran.'
        : '';
    const tarikhErr =
      (touched[tarikhKey] || stepAttempted[2]) && !item.tarikhLantikan
        ? 'Sila pilih tarikh lantikan bagi peranan ini.'
        : '';
    return { bidangErr, tarikhErr };
  };

  const isStep2Valid = senaraiLantikan.every(
    (item) => item.bidang.trim().length >= 2 && Boolean(item.tarikhLantikan)
  );

  let evidensUrlErr = '';
  if (evidensUrl.trim() && (touched.evidensUrl || stepAttempted[3])) {
    const trimmed = evidensUrl.trim();
    if (!trimmed.startsWith('/api/uploads/')) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          evidensUrlErr = 'Pautan evidens mesti bermula dengan https:// atau http://.';
        }
      } catch {
        evidensUrlErr =
          'Format pautan tidak sah. Contoh yang betul: https://drive.google.com/file/d/...';
      }
    }
  }

  const isStep3Valid = !evidensUrlErr;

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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setServerError('Sila muat naik fail PDF, PNG, JPG atau WEBP sahaja.');
      inputEl.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setServerError('Saiz fail maksimum ialah 5MB.');
      inputEl.value = '';
      return;
    }

    setServerError('');
    setUploadingFile(true);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Gagal membaca fail'));
        reader.readAsDataURL(file);
      });

      const uploaded = await uploadEvidensFile({
        fileName: file.name,
        mimeType: file.type,
        dataBase64,
      });
      setEvidensUrl(uploaded.url);
      setEvidensLabel(uploaded.label || file.name);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Ralat semasa memuat naik fail evidens.'
      );
    } finally {
      setUploadingFile(false);
      inputEl.value = '';
    }
  };

  const handleNextStep = () => {
    setServerError('');
    setStepAttempted((prev) => ({ ...prev, [step]: true }));
    if (step === 1 && isStep1Valid) {
      setStep(2);
    } else if (step === 2 && isStep2Valid) {
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepAttempted({ 1: true, 2: true, 3: true });
    setServerError('');

    if (!isStep1Valid) {
      setStep(1);
      return;
    }
    if (!isStep2Valid) {
      setStep(2);
      return;
    }
    if (!isStep3Valid) {
      setStep(3);
      return;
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
            kategori: item.kategori || undefined,
            anjuran: item.anjuran?.trim() || undefined,
            pencapaian: item.pencapaian || undefined,
          })),
          evidensUrl: evidensUrl.trim() || undefined,
          evidensLabel: evidensLabel.trim() || (evidensUrl.trim() ? 'Lihat Evidens' : undefined),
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
              Langkah {step} daripada 3 ·{' '}
              {step === 1
                ? 'Maklumat Guru & Jawatan'
                : step === 2
                  ? 'Butiran Kepakaran, JU, PT & Pengiktirafan'
                  : 'Muat Naik Evidens & Semakan'}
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

        {/* Penunjuk 3 Langkah */}
        <div className="border-b border-slate-200 bg-white px-5 py-3 sm:px-6">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                [1, 'Jawatan'],
                [2, 'Kepakaran / JU / PT'],
                [3, 'Evidens'],
              ] as [1 | 2 | 3, string][]
            ).map(([num, label]) => {
              const isDone =
                (num === 1 && step > 1 && isStep1Valid) ||
                (num === 2 && step > 2 && isStep2Valid);
              const isCurrent = step === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setServerError('');
                    if (num === 1) setStep(1);
                    else if (num === 2) {
                      if (isStep1Valid) setStep(2);
                      else setStepAttempted((p) => ({ ...p, 1: true }));
                    } else if (num === 3) {
                      if (isStep1Valid && isStep2Valid) setStep(3);
                      else setStepAttempted((p) => ({ ...p, 1: true, 2: true }));
                    }
                  }}
                  className={`flex min-h-[42px] items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                    isCurrent
                      ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/30'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                      isCurrent
                        ? 'bg-blue-600 text-white'
                        : isDone
                          ? 'bg-green-600 text-white'
                          : 'bg-slate-300 text-slate-700'
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : num}
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {serverError && (
              <div
                role="alert"
                className="flex items-start justify-between gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div className="space-y-2">
                    <p>{serverError}</p>
                    {step === 3 && evidensMode === 'file' && serverError.includes('Pautan Drive') && (
                      <button
                        type="button"
                        onClick={() => {
                          setEvidensMode('url');
                          setServerError('');
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <LinkIcon className="h-3.5 w-3.5" />
                        Tukar ke Pautan Drive / URL
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setServerError('')}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-red-500 hover:bg-red-100 hover:text-red-700"
                  aria-label="Tutup mesej ralat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* LANGKAH 1 */}
            {step === 1 && (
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
            )}

            {/* LANGKAH 2 */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100 px-4 py-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{namaGuruFinal}</div>
                    <div className="text-xs text-slate-600">{jawatanFinal}</div>
                  </div>
                  <button
                    type="button"
                    onClick={addLantikanRow}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 shrink-0"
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
                              Program / Aktiviti / Pertandingan / Butiran Kepakaran{' '}
                              <span className="text-red-600">*</span>
                            </label>
                            <input
                              type="text"
                              value={item.bidang}
                              onChange={(e) => updateLantikan(index, { bidang: e.target.value })}
                              onBlur={() => markTouched(`bidang_${index}`)}
                              placeholder="Sila taip nama program / aktiviti / pertandingan atau butiran JU / PT"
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

                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                              Kategori <span className="text-xs font-normal text-slate-500">(Pilihan)</span>
                            </label>
                            <select
                              value={item.kategori || ''}
                              onChange={(e) =>
                                updateLantikan(index, {
                                  kategori: (e.target.value || undefined) as
                                    | KategoriKekuatan
                                    | undefined,
                                })
                              }
                              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                            >
                              <option value="">-- Sila Pilih --</option>
                              {KATEGORI_KEKUATAN_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                              Anjuran <span className="text-xs font-normal text-slate-500">(Pilihan)</span>
                            </label>
                            <input
                              type="text"
                              value={item.anjuran || ''}
                              onChange={(e) => updateLantikan(index, { anjuran: e.target.value })}
                              placeholder="Sila isi anjuran disini"
                              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                            />
                          </div>

                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                              Pencapaian <span className="text-xs font-normal text-slate-500">(Pilihan)</span>
                            </label>
                            <select
                              value={item.pencapaian || ''}
                              onChange={(e) =>
                                updateLantikan(index, {
                                  pencapaian: (e.target.value || undefined) as
                                    | PencapaianKekuatan
                                    | undefined,
                                })
                              }
                              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                            >
                              <option value="">-- Sila Pilih --</option>
                              {PENCAPAIAN_KEKUATAN_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* LANGKAH 3: EVIDENS & SEMAKAN */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-sm font-bold text-slate-900">
                      Evidens Surat Lantikan / Sijil Kepakaran (Pilihan)
                    </label>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEvidensMode('file');
                          setServerError('');
                        }}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          evidensMode === 'file'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Muat Naik Fail
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEvidensMode('url');
                          setServerError('');
                        }}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          evidensMode === 'url'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <LinkIcon className="h-3.5 w-3.5" />
                        Pautan Drive / URL
                      </button>
                    </div>
                  </div>

                  {evidensMode === 'file' ? (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
                      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="text-sm text-slate-600">
                          {evidensUrl ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <span>
                                Fail dimuat naik:{' '}
                                <a
                                  href={evidensUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-blue-600 underline"
                                >
                                  {evidensLabel || 'Lihat Evidens'}
                                </a>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEvidensUrl('');
                                  setEvidensLabel('');
                                }}
                                className="text-xs font-semibold text-red-600 hover:underline"
                              >
                                Buang
                              </button>
                            </div>
                          ) : (
                            <span>
                              Muat naik surat lantikan atau sijil (PDF, PNG, JPG, maksimum 5MB) terus ke Folder Drive SK Morib.
                            </span>
                          )}
                        </div>
                        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 shrink-0">
                          {uploadingFile ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          {uploadingFile ? 'Memuat naik...' : evidensUrl ? 'Tukar Fail' : 'Pilih Fail'}
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.webp"
                            onChange={handleFileChange}
                            className="hidden"
                            disabled={uploadingFile}
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <input
                        type="url"
                        value={evidensUrl}
                        onChange={(e) => {
                          setEvidensUrl(e.target.value);
                          if (!evidensLabel) setEvidensLabel('Lihat Evidens');
                          if (serverError) setServerError('');
                        }}
                        onBlur={() => markTouched('evidensUrl')}
                        placeholder="https://drive.google.com/file/d/..."
                        aria-invalid={Boolean(evidensUrlErr)}
                        className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          evidensUrlErr
                            ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                            : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                        }`}
                      />
                      {evidensUrlErr && (
                        <p className="text-sm text-red-600">{evidensUrlErr}</p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <span>Muat naik surat/sijil ke folder rasmi dan tampal pautan di atas.</span>
                        <a
                          href={getGoogleDriveFolderUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 underline hover:text-blue-800"
                        >
                          Buka Folder Drive Sijil
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {/* Semakan Ringkas Rekod */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-sm font-bold text-slate-900">Semakan Ringkas Rekod</h3>
                  <dl className="mt-2.5 space-y-1.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Nama Guru</dt>
                      <dd className="text-right font-semibold text-slate-900">{namaGuruFinal}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Jawatan</dt>
                      <dd className="text-right font-semibold text-slate-900">{jawatanFinal}</dd>
                    </div>
                    {tarikhLantikanJawatan && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-slate-600">Tarikh Lantikan Jawatan</dt>
                        <dd className="tabular-nums text-right text-slate-800">
                          {formatDateMY(tarikhLantikanJawatan)}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Bil. Kepakaran / JU / PT</dt>
                      <dd className="tabular-nums text-right font-bold text-green-700">
                        {senaraiLantikan.length} lantikan
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Evidens</dt>
                      <dd className="text-right font-medium text-slate-800">
                        {evidensUrl ? evidensLabel || 'Disertakan' : 'Tiada (Pilihan)'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}
          </div>

          {/* Footer Tindakan */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
            <div>
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setServerError('');
                    setStep((prev) => (prev === 3 ? 2 : 1));
                  }}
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

            {step < 3 ? (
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
                disabled={submitting || uploadingFile}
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
