import type { TeacherRecord } from '../types/skas';

export const SEED_TEACHERS_RAW: Array<{ nama: string; noKp: string }> = [
  { nama: 'En. Mohamad Ali bin Alimin', noKp: '710922-10-5949' },
  { nama: 'En. Mohd Ayub bin Bakri', noKp: '710912-01-5851' },
  { nama: 'En. Hamaran bin Mohamed Ariff', noKp: '710127-01-5055' },
  { nama: 'En. Norhizam bin Ismail', noKp: '731207-10-5539' },
  { nama: 'Pn. Nora bt Hasan', noKp: '720512-10-5814' },
  { nama: 'En. Hamni bin Mahpol', noKp: '790531-10-5127' },
  { nama: 'Pn. Noor Azian Aini bt Ismangil', noKp: '791006-10-5190' },
  { nama: 'Pn. Normawati bt Mohamed Noor', noKp: '761016-03-5782' },
  { nama: 'Pn. Kamaliah bt Mohd Mokhtar', noKp: '831230-14-5334' },
  { nama: 'En. Mohd Khairul Nizam bin Ghazali', noKp: '810208-02-5077' },
  { nama: 'Pn. Siti Nor Fadhilah bt Sabbar', noKp: '870905-10-5210' },
  { nama: 'Pn. Mariam bt Mohd Ridzuan', noKp: '780828-08-5906' },
  { nama: 'Pn. Anisuhana bt Saparen', noKp: '720919-10-5808' },
  { nama: 'En. Mohd Asri bin Mat Isa', noKp: '690412-06-5435' },
  { nama: 'En. Sallehudin bin Md Ali', noKp: '720104-04-5517' },
  { nama: 'Pn. Intan Maziedah Suzilla bt M. Shahimi', noKp: '780330-06-5676' },
  { nama: 'En. Rasyidi bin Arshad', noKp: '820330-10-5555' },
  { nama: 'Pn. Norzanah bt Md Jais', noKp: '830626-01-5494' },
  { nama: 'Pn. Nor Ramy bt Mohd Lazim', noKp: '900121-06-5446' },
  { nama: 'Pn. Nor Asikin bt Hasan', noKp: '800628-11-5256' },
  { nama: 'Pn. Siti Aslina bt Mohd Nasir', noKp: '840812-08-5436' },
  { nama: 'Pn. Hamidatul Adawiah bt Abas', noKp: '790309-11-5180' },
  { nama: 'Pn. Nur Anis Farhana binti Mohd Nor', noKp: '921121-02-5092' },
  { nama: 'Pn. Nurul Hannani binti Razali', noKp: '971213-10-5984' },
  { nama: 'Cik Jarveseny a/p C.R. Mogana Dass', noKp: '980731-10-5540' },
  { nama: 'Pn. Nur Anis Amielia bt Tarmizi', noKp: '951027-02-5034' },
  { nama: 'Cik Nurul Haslinah bt Hussein', noKp: '010812-10-1456' },
  { nama: 'Cik Nurnatasha bt Mohamad Ali', noKp: '020916-07-0884' },
  { nama: 'Pn. Nurul Tasnim bt Mohamad Tarmizi', noKp: '020923-04-0368' },
  { nama: 'Pn. Siti Noor Aqilah bt Rahmat', noKp: '960721-10-5012' },
  { nama: 'Cik Nurul Athirah binti Abdullah', noKp: '990303-03-6058' },
];

export function createSeedTeachers(): TeacherRecord[] {
  const now = new Date().toISOString();
  return SEED_TEACHERS_RAW.map((t, index) => ({
    id: `guru-${String(index + 1).padStart(2, '0')}`,
    nama: t.nama,
    noKp: t.noKp,
    createdAt: now,
    updatedAt: now,
  }));
}
