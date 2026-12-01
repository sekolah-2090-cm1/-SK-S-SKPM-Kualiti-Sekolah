import React, { useState, useEffect } from 'react';
import { X, Upload, Link as LinkIcon, Check, Trophy, ExternalLink } from 'lucide-react';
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
      setPerananGuru(editingRecord.perananGuru);
      setTarikhAktiviti(editingRecord.tarikhAktiviti);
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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Sila muat naik fail PDF, PNG, JPG atau WEBP sahaja.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Saiz fail maksimum ialah 5MB.');
      return;
    }

    setError('');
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
      setError(
        err instanceof Error ? err.message : 'Ralat semasa memuat naik fail evidens.'
      );
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const namaGuruFinal =
      selectedTeacher === '__CUSTOM__' ? customNamaGuru.trim() : selectedTeacher.trim();
    const pencapaianFinal =
      pencapaianMode === '__OTHER__' ? customPencapaian.trim() : pencapaianMode.trim();

    if (!namaGuruFinal) {
      setError('Sila pilih atau masukkan nama guru pengiring / jurulatih / pembentang.');
      return;
    }
    if (!tarikhAktiviti) {
      setError('Sila pilih tarikh aktiviti.');
      return;
    }
    if (!namaAktiviti.trim()) {
      setError('Sila masukkan nama pertandingan / karnival / konvensyen.');
      return;
    }
    if (!pencapaianFinal) {
      setError(
        'Sila pilih pencapaian (Johan hingga Tempat Ke-5, Anugerah Emas/Perak/Gangsa atau nyatakan nama kemenangan Lain-lain).'
      );
      return;
    }

    if (evidensUrl.trim()) {
      const isLocalUpload = evidensUrl.trim().startsWith('/api/uploads/');
      if (!isLocalUpload) {
        try {
          const parsed = new URL(evidensUrl.trim());
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            setError('Pautan evidens mesti bermula dengan https:// atau http://.');
            return;
          }
        } catch {
          setError('Format pautan evidens / URL tidak sah.');
          return;
        }
      }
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
      aria-labelledby="pencapaian-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="pencapaian-modal-title" className="text-lg font-bold text-slate-900">
              {editingRecord
                ? 'Kemaskini Penglibatan & Pencapaian Murid'
                : 'Isi Penglibatan Guru & Pencapaian Murid'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pertandingan, Karnival atau Konvensyen (Jurulatih / Pembentang) · Wajib ada pencapaian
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
                Nama Guru (Jurulatih / Pembentang) <span className="text-red-600">*</span>
              </label>
              <select
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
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
                  className="mt-2.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  required
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Peranan Guru <span className="text-red-600">*</span>
              </label>
              <select
                value={perananGuru}
                onChange={(e) => setPerananGuru(e.target.value as PerananGuruAktiviti)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {PERANAN_GURU_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tarikh Aktiviti <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                value={tarikhAktiviti}
                onChange={(e) => setTarikhAktiviti(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Kategori Program <span className="text-red-600">*</span>
              </label>
              <select
                value={jenisProgram}
                onChange={(e) => setJenisProgram(e.target.value as JenisProgram)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {JENIS_PROGRAM_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Peringkat <span className="text-red-600">*</span>
              </label>
              <select
                value={peringkat}
                onChange={(e) => setPeringkat(e.target.value as PeringkatPencapaian)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {PERINGKAT_PENCAPAIAN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Pertandingan / Karnival / Konvensyen <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={namaAktiviti}
                onChange={(e) => setNamaAktiviti(e.target.value)}
                placeholder="Contoh: Karnival STEM & Inovasi Digital Peringkat Daerah Kuala Langat"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Murid / Pasukan yang Dibawa (Pilihan)
              </label>
              <input
                type="text"
                value={namaMurid}
                onChange={(e) => setNamaMurid(e.target.value)}
                placeholder="Contoh: Pasukan Bola Jaring SK Morib / Aisyah Humaira (6 Bestari)"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <div className="mb-2 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-600" />
              <label className="text-xs font-bold text-slate-900">
                Pencapaian Wajib (Johan–Ke-5, Emas / Perak / Gangsa atau Lain-lain){' '}
                <span className="text-red-600">*</span>
              </label>
            </div>
            <p className="mb-3 text-xs text-slate-500">
              Pilih pencapaian rasmi yang diperoleh atau pilih Lain-lain untuk menyatakan nama kemenangan khusus.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TAHAP_PENCAPAIAN_OPTIONS.map((opt) => {
                const selected = pencapaianMode === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setPencapaianMode(opt)}
                    className={`flex items-center justify-center rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-blue-800 bg-blue-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setPencapaianMode('__OTHER__')}
                className={`flex items-center justify-center rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  pencapaianMode === '__OTHER__'
                    ? 'border-blue-800 bg-blue-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                Lain-lain (Nyatakan)
              </button>
            </div>
            {pencapaianMode === '__OTHER__' && (
              <div className="mt-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nyatakan Nama Kemenangan / Pencapaian <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={customPencapaian}
                  onChange={(e) => setCustomPencapaian(e.target.value)}
                  placeholder="Contoh: Anugerah Khas Juri / Pembentang Terbaik / Saguhati"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  required
                />
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                Evidens / Sijil Pencapaian (Pilihan)
              </label>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setEvidensMode('file')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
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
                  onClick={() => setEvidensMode('url')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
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
                  <div className="text-xs text-slate-600">
                    {evidensUrl ? (
                      <span>
                        Fail dimuat naik:{' '}
                        <a
                          href={evidensUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-blue-700 underline"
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
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0">
                    <Upload className="h-3.5 w-3.5" />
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
                  }}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Muat naik sijil ke folder rasmi dan tampal pautan di atas.</span>
                  <a
                    href={getGoogleDriveFolderUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 underline hover:text-blue-900 whitespace-nowrap"
                  >
                    Buka Folder Drive Sijil
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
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
              disabled={submitting || uploadingFile}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-950 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {submitting
                ? 'Menyimpan...'
                : editingRecord
                  ? 'Simpan Kemaskini'
                  : 'Rekod Pencapaian'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
