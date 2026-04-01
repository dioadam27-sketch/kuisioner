export interface Question {
  id: string;
  type: 'text' | 'radio' | 'checkbox' | 'scale' | 'select' | 'number';
  label: string;
  description?: string;
  options?: string[];
  required?: boolean;
  googleEntryId: string; // The entry.XXXXX ID from Google Form
}

export interface QuestionnaireConfig {
  formId: string;
  customApiUrl?: string; // New field for cPanel API
  googleSheetUrl?: string; // New field for Google Sheet CSV
  title: string;
  description: string;
  questions: Question[];
}

// Helper to generate PDB classes
const pdbOptions = Array.from({ length: 125 }, (_, i) => `PDB${String(i + 1).padStart(2, '0')}`);

export const DEFAULT_CONFIG: QuestionnaireConfig = {
  formId: '1FAIpQLSdYcZ0aHMaT_By_8qOlPWjbaelXXnuriUHRPh2mrTBUqjcjIg',
  customApiUrl: 'https://pkkii.pendidikan.unair.ac.id/kuisioner/api.php',
  googleSheetUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRoLLQaDff6ceEqvSAVZh1PCcUTYrT0rj6ZQKaRL4liwSxv863RrK3uaYHn2ArGJPB7kNhj69zI7p1x/pub?output=csv',
  title: 'Kuisioner Mahasiswa',
  description: 'Silakan isi kuesioner ini untuk membantu kami dalam pengumpulan data mahasiswa.',
  questions: [
    {
      id: 'name',
      type: 'text',
      label: 'Nama',
      required: true,
      googleEntryId: 'entry.1905335113'
    },
    {
      id: 'nim',
      type: 'number',
      label: 'NIM',
      required: true,
      googleEntryId: 'entry.392636919'
    },
    {
      id: 'pdb_class',
      type: 'select',
      label: 'Kelas PDB',
      options: pdbOptions,
      required: true,
      googleEntryId: 'entry.1338669170'
    },
    {
      id: 'major',
      type: 'radio',
      label: 'Fakultas',
      options: [
        'Kedokteran',
        'Kedokteran Gigi',
        'Hukum',
        'Ekonomi dan Bisnis',
        'Farmasi',
        'Kedokteran Hewan',
        'Ilmu Sosial dan Ilmu Politik',
        'Sains dan Teknologi',
        'Kesehatan Masyarakat',
        'Psikologi',
        'Ilmu Budaya',
        'Keperawatan',
        'Perikanan dan Kelautan',
        'Vokasi',
        'Teknologi Maju dan Multidisiplin',
        'Ilmu Kesehatan, Kedokteran dan Ilmu Alam'
      ],
      required: true,
      googleEntryId: 'entry.1231741282'
    }
  ]
};
