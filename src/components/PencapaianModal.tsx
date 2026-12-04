import React, { useState, useEffect } from 'react';
import {
  X,
  Upload,
  Link as LinkIcon,
  Check,
  Trophy,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  PencapaianRecord,
  TeacherRecord,
  PERANAN_GURU_OPTIONS,
  JENIS_PROGRAM_OPTIONS,
  PERINGKAT_PENCAPAIAN_OPTIONS,
  TAHAP_PENCAPAIAN_OPTIONS,
  PerananGuruAktiviti,
  JenisProgram,
  PeringkatPencapaian,
  TahapPencapaianStandard,
} from '../types/skas';
import { savePencapaianRecord, uploadEvidensFile } from '../services/skasStorage';
import { getGoogleDriveFolderUrl } from '../config/googleConfig';
import { formatDateMY, normalizeIsoDate } from '../utils/formatters';

interface PencapaianModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (record: PencapaianRecord, isEdit: boolean) => void;
  editingRecord: PencapaianRecord | null;
  teachers: TeacherRecord[];
}

export const PencapaianModal: React.FC<PencapaianModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  editingRecord,
  teachers,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [customNamaGuru, setCustomNamaGuru] = useState('');
  const [perananGuru, setPerananGuru] = useState<PerananGuruAktiviti>('Jurulatih');
  const [tarikhAktiviti, setTarikhAktiviti] = useState('');
  const [jenisProgram, setJenisProgram] = useState<JenisProgram>('Pertandingan');
  const [namaAktiviti, setNamaAktiviti] = useState('');
  const [namaMurid, setNamaMurid] = useState('');
  const [peringkat, setPeringkat] = useState<PeringkatPencapaian>('Daerah');
  const [pencapaianMode, setPencapaianMode] = useState<string>('');
  const [customPencapaian, setCustomPencapaian] = useState('');
  const [evidensMode, setEvidensMode] = useState<'url' | 'file'>('url');
  const [evidensUrl, setEvidensUrl] = useState('');
  const [evidensLabel, setEvidensLabel] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [stepAttempted, setStepAttempted] = useState<Record<number, boolean>>({});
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
      setPerananGuru(editingRecord.perananGuru);
      setTarikhAktiviti(normalizeIsoDate(editingRecord.tarikhAktiviti, editingRecord.tahun));
      setJenisProgram(editingRecord.jenisProgram);
      setNamaAktiviti(editingRecord.namaAktiviti);
      setNamaMurid(editingRecord.namaMurid || '');
      setPeringkat(editingRecord.peringkat);

      const isStandard = TAHAP_PENCAPAIAN_OPTIONS.includes(
        editingRecord.pencapaian as TahapPencapaianStandard
      );
      if (isStandard) {
        setPencapaianMode(editingRecord.pencapaian);
        setCustomPencapaian('');
      } else {
        setPencapaianMode('__OTHER__');
        setCustomPencapaian(editingRecord.pencapaian);
      }

      setEvidensUrl(editingRecord.evidensUrl || '');
      setEvidensLabel(editingRecord.evidensLabel || '');
      setEvidensMode(editingRecord.evidensUrl?.startsWith('/api/uploads/') ? 'file' : 'url');
    } else {
      setSelectedTeacher(teachers[0]?.nama || '__CUSTOM__');
      setCustomNamaGuru('');
      setPerananGuru('Jurulatih');
      setTarikhAktiviti('');
      setJenisProgram('Pertandingan');
      setNamaAktiviti('');
      setNamaMurid('');
      setPeringkat('Daerah');
      setPencapaianMode('');
      setCustomPencapaian('');
      setEvidensUrl('');
      setEvidensLabel('');
      setEvidensMode('url');
    }
  }, [isOpen, editingRecord, teachers]);

  if (!isOpen) return null;

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  // Real-time validation helpers
  const namaGuruFinal =
    selectedTeacher === '__CUSTOM__' ? customNamaGuru.trim() : selectedTeacher.trim();
  const pencapaianFinal =
    pencapaianMode === '__OTHER__' ? customPencapaian.trim() : pencapaianMode.trim();

  const customTeacherErr =
    selectedTeacher === '__CUSTOM__' &&
    (touched.customNamaGuru || stepAttempted[1]) &&
    namaGuruFinal.length < 3
      ? 'Sila taip nama penuh guru pengiring / jurulatih (minimum 3 aksara).'
      : '';

  const tarikhErr =
    (touched.tarikhAktiviti || stepAttempted[1]) && !tarikhAktiviti
      ? 'Sila pilih tarikh aktiviti dijalankan.'
      : '';

  const namaAktivitiErr =
    (touched.namaAktiviti || stepAttempted[1]) && namaAktiviti.trim().length < 3
      ? 'Sila masukkan nama pertandingan, karnival atau konvensyen (minimum 3 aksara).'
      : '';

  const isStep1Valid =
    (selectedTeacher !== '__CUSTOM__' || namaGuruFinal.length >= 3) &&
    Boolean(tarikhAktiviti) &&
    namaAktiviti.trim().length >= 3;

  const pencapaianChoiceErr =
    stepAttempted[2] && !pencapaianMode
      ? 'Sila pilih satu tahap pencapaian kemenangan atau pilih Lain-lain.'
      : '';

  const customPencapaianErr =
    pencapaianMode === '__OTHER__' &&
    (touched.customPencapaian || stepAttempted[2]) &&
    customPencapaian.trim().length < 2
      ? 'Sila nyatakan nama kemenangan khusus (contoh: Anugerah Khas Juri).'
      : '';

  const isStep2Valid = Boolean(pencapaianFinal) && pencapaianFinal.length >= 2;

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

  const handleNext = () => {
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
      const saved = await savePencapaianRecord(
        {
          namaGuru: namaGuruFinal,
          perananGuru,
          tarikhAktiviti,
          jenisProgram,
          namaAktiviti: namaAktiviti.trim(),
          namaMurid: namaMurid.trim() || undefined,
          peringkat,
          pencapaian: pencapaianFinal,
          evidensUrl: evidensUrl.trim() || undefined,
          evidensLabel: evidensLabel.trim() || (evidensUrl.trim() ? 'Lihat Sijil' : undefined),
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
      aria-labelledby="pencapaian-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
          <div>
            <h2 id="pencapaian-modal-title" className="text-lg font-bold text-slate-900">
              {editingRecord
                ? 'Kemaskini Penglibatan & Pencapaian Sekolah'
                : 'Isi Penglibatan & Pencapaian Sekolah'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Langkah {step} daripada 3 ·{' '}
              {step === 1
                ? 'Guru & Butiran Aktiviti'
                : step === 2
                  ? 'Peringkat & Tahap Pencapaian'
                  : 'Evidens Sijil & Semakan'}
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
                [1, 'Aktiviti'],
                [2, 'Pencapaian'],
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
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors min-h-[42px] sm:px-3 sm:text-sm ${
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
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="pen-nama-guru"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Nama Guru (Jurulatih / Pembentang) <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="pen-nama-guru"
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
                        aria-invalid={Boolean(customTeacherErr)}
                        className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          customTeacherErr
                            ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                            : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                        }`}
                      />
                      {customTeacherErr && (
                        <p className="mt-1.5 text-sm text-red-600">{customTeacherErr}</p>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pen-peranan"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Peranan Guru <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="pen-peranan"
                    value={perananGuru}
                    onChange={(e) => setPerananGuru(e.target.value as PerananGuruAktiviti)}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {PERANAN_GURU_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pen-tarikh"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Tarikh Aktiviti <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="pen-tarikh"
                    type="date"
                    value={tarikhAktiviti}
                    onChange={(e) => setTarikhAktiviti(e.target.value)}
                    onBlur={() => markTouched('tarikhAktiviti')}
                    aria-invalid={Boolean(tarikhErr)}
                    className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                      tarikhErr
                        ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                    }`}
                  />
                  {tarikhErr && <p className="mt-1.5 text-sm text-red-600">{tarikhErr}</p>}
                </div>

                <div>
                  <label
                    htmlFor="pen-kategori"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Kategori Program <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="pen-kategori"
                    value={jenisProgram}
                    onChange={(e) => setJenisProgram(e.target.value as JenisProgram)}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {JENIS_PROGRAM_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pen-peringkat"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Peringkat <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="pen-peringkat"
                    value={peringkat}
                    onChange={(e) => setPeringkat(e.target.value as PeringkatPencapaian)}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {PERINGKAT_PENCAPAIAN_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="pen-aktiviti"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Nama Pertandingan / Karnival / Konvensyen{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="pen-aktiviti"
                    type="text"
                    value={namaAktiviti}
                    onChange={(e) => setNamaAktiviti(e.target.value)}
                    onBlur={() => markTouched('namaAktiviti')}
                    placeholder="Contoh: Karnival STEM & Inovasi Digital Daerah Kuala Langat"
                    aria-invalid={Boolean(namaAktivitiErr)}
                    className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      namaAktivitiErr
                        ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                    }`}
                  />
                  {namaAktivitiErr && (
                    <p className="mt-1.5 text-sm text-red-600">{namaAktivitiErr}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="pen-murid"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Nama Wakil / Pasukan Sekolah yang Dibawa (Pilihan)
                  </label>
                  <input
                    id="pen-murid"
                    type="text"
                    value={namaMurid}
                    onChange={(e) => setNamaMurid(e.target.value)}
                    placeholder="Contoh: Pasukan Bola Jaring SK Morib / Pasukan Inovasi Sekolah"
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              </div>
            )}

            {/* LANGKAH 2 */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-700">
                  <div className="font-semibold text-slate-900">{namaAktiviti}</div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {namaGuruFinal} · Peringkat {peringkat}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-blue-600" />
                    <label className="text-sm font-bold text-slate-900">
                      Pilih Pencapaian Kemenangan <span className="text-red-600">*</span>
                    </label>
                  </div>
                  <p className="mb-3 text-sm text-slate-600">
                    Pilih kedudukan rasmi atau pilih <strong>Lain-lain</strong> untuk menyatakan nama kemenangan khusus.
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {TAHAP_PENCAPAIAN_OPTIONS.map((opt) => {
                      const selected = pencapaianMode === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setPencapaianMode(opt)}
                          className={`flex min-h-[44px] items-center justify-center rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                            selected
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setPencapaianMode('__OTHER__')}
                      className={`flex min-h-[44px] items-center justify-center rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                        pencapaianMode === '__OTHER__'
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      Lain-lain (Nyatakan)
                    </button>
                  </div>
                  {pencapaianChoiceErr && (
                    <p className="mt-2 text-sm text-red-600">{pencapaianChoiceErr}</p>
                  )}
                </div>

                {pencapaianMode === '__OTHER__' && (
                  <div>
                    <label
                      htmlFor="pen-custom-pencapaian"
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                    >
                      Nyatakan Nama Kemenangan / Pencapaian{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="pen-custom-pencapaian"
                      type="text"
                      value={customPencapaian}
                      onChange={(e) => setCustomPencapaian(e.target.value)}
                      onBlur={() => markTouched('customPencapaian')}
                      placeholder="Contoh: Anugerah Khas Juri / Pembentang Terbaik / Saguhati"
                      aria-invalid={Boolean(customPencapaianErr)}
                      className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        customPencapaianErr
                          ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                          : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                      }`}
                    />
                    {customPencapaianErr && (
                      <p className="mt-1.5 text-sm text-red-600">{customPencapaianErr}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* LANGKAH 3 */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-sm font-bold text-slate-900">
                      Evidens / Sijil Pencapaian (Pilihan)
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
                            <span>
                              Fail dimuat naik:{' '}
                              <a
                                href={evidensUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-semibold text-blue-600 underline"
                              >
                                {evidensLabel || 'Lihat Sijil'}
                              </a>
                            </span>
                          ) : (
                            <span>
                              Muat naik gambar sijil atau PDF (maksimum 5MB) terus ke Folder Drive Sijil SK Morib.
                            </span>
                          )}
                        </div>
                        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0">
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
                          if (!evidensLabel) setEvidensLabel('Lihat Sijil');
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
                        <span>Muat naik sijil ke folder rasmi dan tampal pautan di atas.</span>
                        <a
                          href={getGoogleDriveFolderUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 underline hover:text-blue-800 whitespace-nowrap"
                        >
                          Buka Folder Drive Sijil
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {/* Semakan Ringkas Sebelum Simpan */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-sm font-bold text-slate-900">Semakan Ringkas Rekod</h3>
                  <dl className="mt-2.5 space-y-1.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Nama Guru</dt>
                      <dd className="text-right font-semibold text-slate-900">{namaGuruFinal}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Aktiviti</dt>
                      <dd className="text-right font-semibold text-slate-900">{namaAktiviti}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Tarikh &amp; Peringkat</dt>
                      <dd className="tabular-nums text-right text-slate-800">
                        {formatDateMY(tarikhAktiviti)} · {peringkat}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Pencapaian</dt>
                      <dd className="text-right font-bold text-green-700">{pencapaianFinal}</dd>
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
                onClick={handleNext}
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
                    {editingRecord ? 'Simpan Kemaskini' : 'Rekod Pencapaian'}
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
