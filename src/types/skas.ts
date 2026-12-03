export type PeringkatKepakaran =
  | 'Sekolah'
  | 'Daerah'
  | 'Negeri'
  | 'Kebangsaan'
  | 'Antarabangsa';

export type JenisKepakaran =
  | 'Jurulatih Utama (JU)'
  | 'Pegawai Teknikal (PT)'
  | 'Kepakaran Bidang'
  | 'Jurulatih / Pengurus / Pengadil';

export type KategoriKekuatan =
  | 'Pertandingan'
  | 'Inovasi'
  | 'Pensijilan'
  | 'Anugerah'
  | 'Pengiktirafan';

export type PencapaianKekuatan =
  | 'Tempat Pertama / Anugerah / Pengiktirafan'
  | 'Tempat Kedua'
  | 'Tempat Ketiga'
  | 'Saguhati'
  | 'Penyertaan';

export interface LantikanItem {
  id: string;
  jenis: JenisKepakaran;
  bidang: string;
  peringkat: PeringkatKepakaran;
  tarikhLantikan: string;
  kategori?: KategoriKekuatan;
  anjuran?: string;
  pencapaian?: PencapaianKekuatan;
}

export interface KekuatanRecord {
  id: string;
  namaGuru: string;
  jawatan: string;
  tarikhLantikanJawatan?: string;
  senaraiLantikan: LantikanItem[];
  evidensUrl?: string;
  evidensLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export type PerananGuruAktiviti =
  | 'Jurulatih'
  | 'Pembentang'
  | 'Jurulatih & Pembimbing'
  | 'Pengurus Pasukan';

export type JenisProgram = 'Pertandingan' | 'Karnival' | 'Konvensyen';

export type PeringkatPencapaian =
  | 'Daerah'
  | 'Negeri'
  | 'Kebangsaan'
  | 'Antarabangsa';

export interface TeacherRecord {
  id: string;
  nama: string;
  noKp?: string;
  createdAt: string;
  updatedAt: string;
}

export type TahapPencapaianStandard =
  | 'Johan'
  | 'Naib Johan'
  | 'Tempat Ke-3'
  | 'Tempat Ke-4'
  | 'Tempat Ke-5'
  | 'Anugerah Emas'
  | 'Anugerah Perak'
  | 'Anugerah Gangsa';

export type TahapPencapaian = TahapPencapaianStandard | (string & {});

export interface PencapaianRecord {
  id: string;
  timestamp: string;
  tarikhAktiviti: string;
  tahun: number;
  namaGuru: string;
  perananGuru: PerananGuruAktiviti;
  jenisProgram: JenisProgram;
  namaAktiviti: string;
  namaMurid?: string;
  peringkat: PeringkatPencapaian;
  pencapaian: TahapPencapaian;
  evidensUrl?: string;
  evidensLabel?: string;
}

export const JENIS_KEPAKARAN_OPTIONS: JenisKepakaran[] = [
  'Jurulatih Utama (JU)',
  'Pegawai Teknikal (PT)',
  'Kepakaran Bidang',
  'Jurulatih / Pengurus / Pengadil',
];

export const PERINGKAT_KEPAKARAN_OPTIONS: PeringkatKepakaran[] = [
  'Sekolah',
  'Daerah',
  'Negeri',
  'Kebangsaan',
  'Antarabangsa',
];

export const KATEGORI_KEKUATAN_OPTIONS: KategoriKekuatan[] = [
  'Pertandingan',
  'Inovasi',
  'Pensijilan',
  'Anugerah',
  'Pengiktirafan',
];

export const PENCAPAIAN_KEKUATAN_OPTIONS: PencapaianKekuatan[] = [
  'Tempat Pertama / Anugerah / Pengiktirafan',
  'Tempat Kedua',
  'Tempat Ketiga',
  'Saguhati',
  'Penyertaan',
];

export const JAWATAN_OPTIONS: string[] = [
  'Guru Besar',
  'PK Pentadbiran',
  'PK Hal Ehwal Murid (HEM)',
  'PK Kokurikulum',
  'PK Pendidikan Khas',
  'Guru Akademik Biasa',
  'Guru Penyelaras Bestari (ICT)',
  'Guru Bimbingan & Kaunseling',
  'Guru Pendidikan Islam',
  'Guru Perpustakaan & Media',
  'Guru Pemulihan Khas',
  'Guru Prasekolah',
  'Guru Data',
];

export const PERANAN_GURU_OPTIONS: PerananGuruAktiviti[] = [
  'Jurulatih',
  'Pembentang',
  'Jurulatih & Pembimbing',
  'Pengurus Pasukan',
];

export const JENIS_PROGRAM_OPTIONS: JenisProgram[] = [
  'Pertandingan',
  'Karnival',
  'Konvensyen',
];

export const PERINGKAT_PENCAPAIAN_OPTIONS: PeringkatPencapaian[] = [
  'Daerah',
  'Negeri',
  'Kebangsaan',
  'Antarabangsa',
];

export const TAHAP_PENCAPAIAN_OPTIONS: TahapPencapaianStandard[] = [
  'Johan',
  'Naib Johan',
  'Tempat Ke-3',
  'Tempat Ke-4',
  'Tempat Ke-5',
  'Anugerah Emas',
  'Anugerah Perak',
  'Anugerah Gangsa',
];
