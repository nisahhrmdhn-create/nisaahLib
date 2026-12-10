import { AppLanguage, BookCategory } from '../types/library';

export interface AppCopy {
  portalUser: string;
  portalAdmin: string;
  sessionActiveUser: string;
  sessionActiveAdmin: string;
  logout: string;
  readContinue: string;
  readStart: string;
  readShort: string;
  addBook: string;
  addShort: string;
  userNav: {
    katalog: string;
    peminjaman: string;
    denda: string;
    rak: string;
    historis: string;
    profil: string;
    pengaturan: string;
  };
  adminNav: {
    ringkasan: string;
    buku: string;
    peminjaman: string;
    denda: string;
    anggota: string;
    profil: string;
    pengaturan: string;
  };
  appearance: {
    sectionTitle: string;
    sectionDesc: string;
    languageLabel: string;
    themeLabel: string;
    fontSizeLabel: string;
    themes: {
      pink: string;
      krem: string;
      malam: string;
    };
    fontSizes: {
      kecil: string;
      sedang: string;
      besar: string;
    };
    saveButton: string;
    savedBadge: string;
  };
}

const ID_COPY: AppCopy = {
  portalUser: 'Portal Pemustaka',
  portalAdmin: 'Panel Admin',
  sessionActiveUser: 'Sesi Pengguna Aktif',
  sessionActiveAdmin: 'Sesi Pustakawan Aktif',
  logout: 'Keluar Akun',
  readContinue: 'Lanjutkan Baca',
  readStart: 'Mulai Membaca',
  readShort: 'Baca',
  addBook: 'Tambah Buku',
  addShort: 'Tambah',
  userNav: {
    katalog: 'Koleksi Buku',
    peminjaman: 'Peminjaman Saya',
    denda: 'Denda & Tagihan',
    rak: 'Buku Tersimpan',
    historis: 'Historis Baca',
    profil: 'Profil Pengguna',
    pengaturan: 'Pengaturan',
  },
  adminNav: {
    ringkasan: 'Ringkasan Admin',
    buku: 'Data Koleksi Buku',
    peminjaman: 'Kelola Peminjaman',
    denda: 'Kelola Denda',
    anggota: 'Data Anggota',
    profil: 'Profil Admin',
    pengaturan: 'Pengaturan Sistem',
  },
  appearance: {
    sectionTitle: 'Bahasa, Tema & Ukuran Font',
    sectionDesc:
      'Sesuaikan bahasa antarmuka, tema warna aplikasi, dan skala huruf sesuai kenyamanan Anda.',
    languageLabel: 'Bahasa Antarmuka',
    themeLabel: 'Tema Warna Aplikasi',
    fontSizeLabel: 'Ukuran Font Antarmuka',
    themes: {
      pink: 'Pink Pastel',
      krem: 'Krem Hangat',
      malam: 'Malam Teduh',
    },
    fontSizes: {
      kecil: 'Kecil (14px)',
      sedang: 'Sedang (16px)',
      besar: 'Besar (18px)',
    },
    saveButton: 'Simpan Perubahan Pengaturan',
    savedBadge: 'Pengaturan Disimpan',
  },
};

const EN_COPY: AppCopy = {
  portalUser: 'Member Portal',
  portalAdmin: 'Admin Panel',
  sessionActiveUser: 'Active Member Session',
  sessionActiveAdmin: 'Active Librarian Session',
  logout: 'Sign Out',
  readContinue: 'Continue Reading',
  readStart: 'Start Reading',
  readShort: 'Read',
  addBook: 'Add Book',
  addShort: 'Add',
  userNav: {
    katalog: 'Book Collection',
    peminjaman: 'My Loans',
    denda: 'Fines & Billing',
    rak: 'Saved Books',
    historis: 'Reading History',
    profil: 'Member Profile',
    pengaturan: 'Settings',
  },
  adminNav: {
    ringkasan: 'Admin Overview',
    buku: 'Collection Data',
    peminjaman: 'Manage Loans',
    denda: 'Manage Fines',
    anggota: 'Member Records',
    profil: 'Admin Profile',
    pengaturan: 'System Settings',
  },
  appearance: {
    sectionTitle: 'Language, Theme & Font Size',
    sectionDesc:
      'Customize interface language, color theme, and global font size for your workspace.',
    languageLabel: 'Interface Language',
    themeLabel: 'Application Theme',
    fontSizeLabel: 'Interface Font Size',
    themes: {
      pink: 'Pastel Pink',
      krem: 'Warm Cream',
      malam: 'Soft Night',
    },
    fontSizes: {
      kecil: 'Small (14px)',
      sedang: 'Medium (16px)',
      besar: 'Large (18px)',
    },
    saveButton: 'Save Settings Changes',
    savedBadge: 'Settings Saved',
  },
};

const EN_CATEGORIES: Record<BookCategory, string> = {
  Semua: 'All',
  'Sastra & Puisi': 'Literature & Poetry',
  Filsafat: 'Philosophy',
  Arsitektur: 'Architecture',
  Sejarah: 'History',
  'Esai & Budaya': 'Essays & Culture',
};

export function getAppCopy(language: AppLanguage): AppCopy {
  return language === 'en' ? EN_COPY : ID_COPY;
}

export function getCategoryLabel(
  category: BookCategory | string,
  language: AppLanguage
): string {
  if (language !== 'en') return category;
  return EN_CATEGORIES[category as BookCategory] ?? category;
}
