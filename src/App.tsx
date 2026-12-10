import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, UserCheck, X } from 'lucide-react';
import { AdminBooksView } from './components/AdminBooksView';
import { AdminDashboardView } from './components/AdminDashboardView';
import {
  AdminFinesView,
  AdminLoansView,
  AdminMembersView,
} from './components/AdminLoansFinesView';
import { AdminProfileView } from './components/AdminProfileView';
import { AdminSettingsView } from './components/AdminSettingsView';
import { BookDetailModal } from './components/BookDetailModal';
import { BookReader } from './components/BookReader';
import { BorrowModal } from './components/BorrowModal';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { UserCatalogView } from './components/UserCatalogView';
import { UserFinesView } from './components/UserFinesView';
import { UserHistoryView } from './components/UserHistoryView';
import { UserLoansView } from './components/UserLoansView';
import {
  UserProfileView,
  UserSettingsView,
} from './components/UserProfileSettingsView';
import { UserShelfView } from './components/UserShelfView';
import { BOOKS_CATALOG } from './data/books';
import {
  INITIAL_ACCOUNTS,
  INITIAL_ADMIN_PROFILE,
  INITIAL_APP_PREFERENCES,
  INITIAL_FINES,
  INITIAL_LIBRARY_POLICY,
  INITIAL_LOANS,
  INITIAL_MEMBERS,
  INITIAL_PROGRESS_MAP,
  INITIAL_READING_HISTORY,
  INITIAL_USER_NOTIFICATIONS,
  INITIAL_USER_PROFILE,
} from './data/seedState';
import {
  AdminNavTab,
  AdminProfile,
  AppPreferences,
  AuthSession,
  Book,
  BookCategory,
  FineRecord,
  LibraryPolicySettings,
  LoanRecord,
  MemberRecord,
  MemberStatus,
  ReaderSettings,
  ReadingHistoryLog,
  ReadingProgress,
  RegisteredAccount,
  SortOption,
  UserNavTab,
  UserNotificationSettings,
  UserProfile,
} from './types/library';
import { addDaysIso, getDaysDifference, getTodayIso } from './utils/formatters';

const STORAGE_KEYS = {
  session: 'pn_auth_session_v3',
  accounts: 'pn_accounts_v3',
  rememberedId: 'pn_remembered_id_v3',
  appPreferencesMap: 'pn_app_preferences_map_v4',
  books: 'pn_books_v3',
  loans: 'pn_loans_v3',
  fines: 'pn_fines_v3',
  members: 'pn_members_v3',
  userProfile: 'pn_user_profile_v3',
  userProfilesMap: 'pn_user_profiles_map_v3',
  adminProfile: 'pn_admin_profile_v3',
  userNotifMap: 'pn_user_notif_map_v4',
  policy: 'pn_policy_v3',
  bookmarksMap: 'pn_bookmarks_map_v4',
  progressMapByUser: 'pn_progress_map_v4',
  historyMapByUser: 'pn_history_map_v4',
  readerSettingsMap: 'pn_reader_settings_map_v4',
};

const DEFAULT_READER_SETTINGS: ReaderSettings = {
  theme: 'hangat',
  fontSize: 'sedang',
  fontFamily: 'serif',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    readStorage<AuthSession | null>(STORAGE_KEYS.session, null)
  );
  const [accounts, setAccounts] = useState<RegisteredAccount[]>(() =>
    readStorage<RegisteredAccount[]>(STORAGE_KEYS.accounts, INITIAL_ACCOUNTS)
  );
  const [rememberedIdentifier, setRememberedIdentifier] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.rememberedId, '')
  );
  const [appPreferencesMap, setAppPreferencesMap] = useState<
    Record<string, AppPreferences>
  >(() =>
    readStorage<Record<string, AppPreferences>>(
      STORAGE_KEYS.appPreferencesMap,
      {}
    )
  );
  const [userTab, setUserTab] = useState<UserNavTab>('katalog');
  const [adminTab, setAdminTab] = useState<AdminNavTab>('ringkasan');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [books, setBooks] = useState<Book[]>(() =>
    readStorage<Book[]>(STORAGE_KEYS.books, BOOKS_CATALOG)
  );
  const [loans, setLoans] = useState<LoanRecord[]>(() =>
    readStorage<LoanRecord[]>(STORAGE_KEYS.loans, INITIAL_LOANS)
  );
  const [fines, setFines] = useState<FineRecord[]>(() =>
    readStorage<FineRecord[]>(STORAGE_KEYS.fines, INITIAL_FINES)
  );
  const [members, setMembers] = useState<MemberRecord[]>(() =>
    readStorage<MemberRecord[]>(STORAGE_KEYS.members, INITIAL_MEMBERS)
  );
  const [userProfilesMap, setUserProfilesMap] = useState<
    Record<string, UserProfile>
  >(() => {
    const savedMap = readStorage<Record<string, UserProfile> | null>(
      STORAGE_KEYS.userProfilesMap,
      null
    );
    if (savedMap && savedMap[INITIAL_USER_PROFILE.id]) {
      return savedMap;
    }
    const legacyProfile = readStorage<UserProfile>(
      STORAGE_KEYS.userProfile,
      INITIAL_USER_PROFILE
    );
    return {
      [legacyProfile.id]: legacyProfile,
    };
  });
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    readStorage<UserProfile>(STORAGE_KEYS.userProfile, INITIAL_USER_PROFILE)
  );
  const [adminProfile, setAdminProfile] = useState<AdminProfile>(() =>
    readStorage<AdminProfile>(STORAGE_KEYS.adminProfile, INITIAL_ADMIN_PROFILE)
  );
  const [userNotificationsByUser, setUserNotificationsByUser] = useState<
    Record<string, UserNotificationSettings>
  >(() =>
    readStorage<Record<string, UserNotificationSettings>>(
      STORAGE_KEYS.userNotifMap,
      { [INITIAL_USER_PROFILE.id]: INITIAL_USER_NOTIFICATIONS }
    )
  );
  const [libraryPolicy, setLibraryPolicy] = useState<LibraryPolicySettings>(
    () =>
      readStorage<LibraryPolicySettings>(
        STORAGE_KEYS.policy,
        INITIAL_LIBRARY_POLICY
      )
  );
  const [bookmarksByUser, setBookmarksByUser] = useState<
    Record<string, string[]>
  >(() =>
    readStorage<Record<string, string[]>>(STORAGE_KEYS.bookmarksMap, {
      [INITIAL_USER_PROFILE.id]: ['catatan-kebun-sunyi', 'surat-musim-hujan'],
    })
  );
  const [progressByUser, setProgressByUser] = useState<
    Record<string, Record<string, ReadingProgress>>
  >(() =>
    readStorage<Record<string, Record<string, ReadingProgress>>>(
      STORAGE_KEYS.progressMapByUser,
      { [INITIAL_USER_PROFILE.id]: INITIAL_PROGRESS_MAP }
    )
  );
  const [historyByUser, setHistoryByUser] = useState<
    Record<string, ReadingHistoryLog[]>
  >(() =>
    readStorage<Record<string, ReadingHistoryLog[]>>(
      STORAGE_KEYS.historyMapByUser,
      { [INITIAL_USER_PROFILE.id]: INITIAL_READING_HISTORY }
    )
  );
  const [readerSettingsByUser, setReaderSettingsByUser] = useState<
    Record<string, ReaderSettings>
  >(() =>
    readStorage<Record<string, ReaderSettings>>(STORAGE_KEYS.readerSettingsMap, {
      [INITIAL_USER_PROFILE.id]: DEFAULT_READER_SETTINGS,
    })
  );

  // Catalog Filters & Modals
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<BookCategory>('Semua');
  const [sortBy, setSortBy] = useState<SortOption>('terbaru');

  const [detailBook, setDetailBook] = useState<Book | null>(null);
  const [borrowBook, setBorrowBook] = useState<Book | null>(null);
  const [adminAddBookOpen, setAdminAddBookOpen] = useState(false);
  const [readerState, setReaderState] = useState<{
    book: Book;
    chapterIndex: number;
  } | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const activeAccount = useMemo(() => {
    if (!authSession) return undefined;
    return accounts.find(
      (a) =>
        a.role === authSession.role &&
        a.username.toLowerCase() === authSession.username.toLowerCase()
    );
  }, [accounts, authSession]);

  // Independent preferences per logged-in account (fallback to default on login screen)
  const appPreferences = useMemo<AppPreferences>(() => {
    if (!activeAccount) return INITIAL_APP_PREFERENCES;
    return appPreferencesMap[activeAccount.id] ?? INITIAL_APP_PREFERENCES;
  }, [activeAccount, appPreferencesMap]);

  const isEn = appPreferences.language === 'en';

  const activeUserId = userProfile.id;
  const userNotifications = useMemo(
    () =>
      userNotificationsByUser[activeUserId] ?? INITIAL_USER_NOTIFICATIONS,
    [userNotificationsByUser, activeUserId]
  );
  const bookmarkedIds = useMemo(
    () => bookmarksByUser[activeUserId] ?? [],
    [bookmarksByUser, activeUserId]
  );
  const progressMap = useMemo(
    () => progressByUser[activeUserId] ?? {},
    [progressByUser, activeUserId]
  );
  const readingHistory = useMemo(
    () => historyByUser[activeUserId] ?? [],
    [historyByUser, activeUserId]
  );
  const readerSettings = useMemo(
    () => readerSettingsByUser[activeUserId] ?? DEFAULT_READER_SETTINGS,
    [readerSettingsByUser, activeUserId]
  );

  // Apply language, theme, and root font size for the active account only
  useEffect(() => {
    document.documentElement.setAttribute(
      'data-app-theme',
      appPreferences.theme
    );
    document.documentElement.lang = appPreferences.language;
    const fontSizePx =
      appPreferences.fontSize === 'kecil'
        ? '14px'
        : appPreferences.fontSize === 'besar'
          ? '18px'
          : '16px';
    document.documentElement.style.fontSize = fontSizePx;
  }, [appPreferences]);

  // Keep active userProfile status and verification fields synced with members registry
  useEffect(() => {
    const matchedMember = members.find((m) => m.id === userProfile.id);
    if (!matchedMember) return;
    const nextVerificationRequestedAt =
      matchedMember.verificationRequestedAt ??
      userProfile.verificationRequestedAt;
    const nextResendCount =
      matchedMember.verificationResendCount ??
      userProfile.verificationResendCount;

    if (
      matchedMember.status !== userProfile.status ||
      nextVerificationRequestedAt !== userProfile.verificationRequestedAt ||
      nextResendCount !== userProfile.verificationResendCount
    ) {
      setUserProfile((prev) => ({
        ...prev,
        status: matchedMember.status,
        verificationRequestedAt:
          matchedMember.verificationRequestedAt ?? prev.verificationRequestedAt,
        verificationResendCount:
          matchedMember.verificationResendCount ?? prev.verificationResendCount,
      }));
    }
  }, [
    members,
    userProfile.id,
    userProfile.status,
    userProfile.verificationRequestedAt,
    userProfile.verificationResendCount,
  ]);

  // Ensure every registered user account appears in the admin members registry
  useEffect(() => {
    const userAccounts = accounts.filter((a) => a.role === 'user');
    const missing = userAccounts.filter(
      (a) => !members.some((m) => m.id === a.id)
    );
    if (missing.length === 0) return;

    const today = getTodayIso();
    const nowIso = new Date().toISOString();
    setMembers((prev) => {
      const existingIds = new Set(prev.map((m) => m.id));
      const additions: MemberRecord[] = missing
        .filter((a) => !existingIds.has(a.id))
        .map((a, idx) => {
          const profile = userProfilesMap[a.id];
          return {
            id: a.id,
            memberCode:
              profile?.memberCode ?? `PN-MBR-${170 + prev.length + idx}`,
            username: a.username,
            name: a.name,
            email: a.email,
            joinedAt: profile?.joinedAt ?? today,
            registeredAt: profile?.registeredAt ?? nowIso,
            verificationRequestedAt:
              profile?.verificationRequestedAt ?? nowIso,
            verificationResendCount: profile?.verificationResendCount ?? 0,
            status: profile?.status ?? 'menunggu_konfirmasi',
            activeLoansCount: 0,
          };
        });
      return additions.length > 0 ? [...additions, ...prev] : prev;
    });
  }, [accounts, members, userProfilesMap]);

  // Cross-tab real-time sync so registrations & admin approvals reflect across open tabs
  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (!e.key || e.newValue === null) return;
      try {
        if (e.key === STORAGE_KEYS.accounts) {
          setAccounts(JSON.parse(e.newValue) as RegisteredAccount[]);
        } else if (e.key === STORAGE_KEYS.members) {
          setMembers(JSON.parse(e.newValue) as MemberRecord[]);
        } else if (e.key === STORAGE_KEYS.userProfilesMap) {
          setUserProfilesMap(
            JSON.parse(e.newValue) as Record<string, UserProfile>
          );
        } else if (e.key === STORAGE_KEYS.loans) {
          setLoans(JSON.parse(e.newValue) as LoanRecord[]);
        } else if (e.key === STORAGE_KEYS.fines) {
          setFines(JSON.parse(e.newValue) as FineRecord[]);
        } else if (e.key === STORAGE_KEYS.books) {
          setBooks(JSON.parse(e.newValue) as Book[]);
        }
      } catch {
        // Ignore malformed storage payload
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // Persist states
  useEffect(() => {
    try {
      const writeIfChanged = (key: string, value: unknown) => {
        const serialized = JSON.stringify(value);
        if (window.localStorage.getItem(key) !== serialized) {
          window.localStorage.setItem(key, serialized);
        }
      };

      writeIfChanged(STORAGE_KEYS.session, authSession);
      writeIfChanged(STORAGE_KEYS.accounts, accounts);
      writeIfChanged(STORAGE_KEYS.rememberedId, rememberedIdentifier);
      writeIfChanged(STORAGE_KEYS.appPreferencesMap, appPreferencesMap);
      writeIfChanged(STORAGE_KEYS.books, books);
      writeIfChanged(STORAGE_KEYS.loans, loans);
      writeIfChanged(STORAGE_KEYS.fines, fines);
      writeIfChanged(STORAGE_KEYS.members, members);
      writeIfChanged(STORAGE_KEYS.userProfile, userProfile);
      writeIfChanged(STORAGE_KEYS.userProfilesMap, userProfilesMap);
      writeIfChanged(STORAGE_KEYS.adminProfile, adminProfile);
      writeIfChanged(STORAGE_KEYS.userNotifMap, userNotificationsByUser);
      writeIfChanged(STORAGE_KEYS.policy, libraryPolicy);
      writeIfChanged(STORAGE_KEYS.bookmarksMap, bookmarksByUser);
      writeIfChanged(STORAGE_KEYS.progressMapByUser, progressByUser);
      writeIfChanged(STORAGE_KEYS.historyMapByUser, historyByUser);
      writeIfChanged(STORAGE_KEYS.readerSettingsMap, readerSettingsByUser);
    } catch {
      // Ignore storage quota errors
    }
  }, [
    authSession,
    accounts,
    rememberedIdentifier,
    appPreferencesMap,
    books,
    loans,
    fines,
    members,
    userProfile,
    userProfilesMap,
    adminProfile,
    userNotificationsByUser,
    libraryPolicy,
    bookmarksByUser,
    progressByUser,
    historyByUser,
    readerSettingsByUser,
  ]);

  // Derived data for current user
  const userLoans = useMemo(
    () => loans.filter((l) => l.memberId === userProfile.id),
    [loans, userProfile.id]
  );

  const userFines = useMemo(
    () => fines.filter((f) => f.memberId === userProfile.id),
    [fines, userProfile.id]
  );

  const unpaidUserFineTotal = useMemo(
    () =>
      userFines
        .filter((f) => f.status === 'belum_lunas')
        .reduce((sum, f) => sum + f.amount, 0),
    [userFines]
  );

  const mostRecentProgress = useMemo(() => {
    const entries = Object.values(progressMap);
    if (entries.length === 0) return undefined;
    return entries.sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt))[0];
  }, [progressMap]);

  const activeRecentBook = useMemo(() => {
    if (!mostRecentProgress) return undefined;
    return books.find((b) => b.id === mostRecentProgress.bookId);
  }, [mostRecentProgress, books]);

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = books.filter((book) => {
      if (selectedCategory !== 'Semua' && book.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      return (
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        book.category.toLowerCase().includes(query) ||
        book.synopsis.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'judul') return a.title.localeCompare(b.title, 'id');
      if (sortBy === 'populer') return b.readCount - a.readCount;
      return b.year - a.year;
    });
  }, [books, searchQuery, selectedCategory, sortBy]);

  const pendingMembers = useMemo(
    () =>
      members
        .filter((m) => m.status === 'menunggu_konfirmasi')
        .sort((a, b) => {
          const timeA =
            a.verificationRequestedAt ?? a.registeredAt ?? a.joinedAt;
          const timeB =
            b.verificationRequestedAt ?? b.registeredAt ?? b.joinedAt;
          return timeB.localeCompare(timeA);
        }),
    [members]
  );

  // Auth Handlers
  const handleRegisterAccount = (newAccount: RegisteredAccount) => {
    setAccounts((prev) => [...prev, newAccount]);
    const nextNumber = 170 + members.length;
    const memberCode = `PN-MBR-${nextNumber}`;
    const today = getTodayIso();
    const nowIso = new Date().toISOString();

    const newMember: MemberRecord = {
      id: newAccount.id,
      memberCode,
      username: newAccount.username,
      name: newAccount.name,
      email: newAccount.email,
      joinedAt: today,
      registeredAt: nowIso,
      verificationRequestedAt: nowIso,
      verificationResendCount: 0,
      status: 'menunggu_konfirmasi',
      activeLoansCount: 0,
    };

    const newProfile: UserProfile = {
      id: newAccount.id,
      memberCode,
      username: newAccount.username,
      name: newAccount.name,
      email: newAccount.email,
      phone: '',
      address: '',
      joinedAt: today,
      registeredAt: nowIso,
      verificationRequestedAt: nowIso,
      verificationResendCount: 0,
      bio: 'Anggota perpustakaan digital Pustaka Nirmala.',
      status: 'menunggu_konfirmasi',
    };

    setMembers((prev) => [newMember, ...prev]);
    setUserProfilesMap((prev) => ({ ...prev, [newAccount.id]: newProfile }));
    setUserProfile(newProfile);
  };

  const handleResetPassword = (accountId: string, newPassword: string) => {
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === accountId ? { ...acc, password: newPassword } : acc
      )
    );
  };

  const handleLoginSuccess = (
    account: RegisteredAccount,
    rememberMe: boolean
  ) => {
    const accountLangEn =
      (appPreferencesMap[account.id] ?? INITIAL_APP_PREFERENCES).language ===
      'en';
    const isBrandNewRegistration = !accounts.some((a) => a.id === account.id);
    setRememberedIdentifier(rememberMe ? account.username : '');
    setAuthSession({
      role: account.role,
      username: account.username,
      loggedInAt: new Date().toISOString(),
    });

    if (account.role === 'admin') {
      setAdminTab('ringkasan');
      showToast(
        accountLangEn
          ? `Welcome back on duty, ${adminProfile.name}.`
          : `Selamat bertugas, ${adminProfile.name}.`
      );
    } else {
      const matchedMember = members.find((m) => m.id === account.id);
      const existingProfile = userProfilesMap[account.id];
      const latestStatus: MemberStatus = isBrandNewRegistration
        ? 'menunggu_konfirmasi'
        : matchedMember?.status ?? existingProfile?.status ?? 'aktif';

      if (!isBrandNewRegistration) {
        if (existingProfile) {
          const syncedProfile: UserProfile = {
            ...existingProfile,
            status: latestStatus,
          };
          setUserProfile(syncedProfile);
          if (syncedProfile.status !== existingProfile.status) {
            setUserProfilesMap((prev) => ({
              ...prev,
              [account.id]: syncedProfile,
            }));
          }
        } else {
          const fallbackProfile: UserProfile = {
            id: account.id,
            memberCode:
              matchedMember?.memberCode ?? `PN-MBR-${170 + members.length}`,
            username: account.username,
            name: account.name,
            email: account.email,
            phone: '',
            address: '',
            joinedAt: matchedMember?.joinedAt ?? getTodayIso(),
            bio: accountLangEn
              ? 'Pustaka Nirmala digital library member.'
              : 'Anggota perpustakaan digital Pustaka Nirmala.',
            status: latestStatus,
          };
          setUserProfilesMap((prev) => ({
            ...prev,
            [account.id]: fallbackProfile,
          }));
          setUserProfile(fallbackProfile);
        }
      }

      setUserTab('katalog');
      if (isBrandNewRegistration) {
        showToast(
          accountLangEn
            ? 'Registration complete! Your account is awaiting admin confirmation before borrowing books.'
            : 'Pendaftaran berhasil! Akun Anda menunggu konfirmasi admin sebelum dapat meminjam buku.'
        );
      } else if (latestStatus === 'menunggu_konfirmasi') {
        showToast(
          accountLangEn
            ? `Welcome, ${account.name}. Your account is awaiting admin activation.`
            : `Selamat datang, ${account.name}. Akun Anda masih menunggu konfirmasi admin.`
        );
      } else {
        showToast(
          accountLangEn
            ? `Welcome back, ${account.name}.`
            : `Selamat datang kembali, ${account.name}.`
        );
      }
    }
  };

  const handleLogout = () => {
    setReaderState(null);
    setDetailBook(null);
    setBorrowBook(null);
    setAdminAddBookOpen(false);
    setMobileSidebarOpen(false);
    setToastMessage(null);
    setAuthSession(null);
  };

  // Reading & History Helpers (scoped per active user account)
  const updateCurrentUserHistory = (
    updater: (prev: ReadingHistoryLog[]) => ReadingHistoryLog[]
  ) => {
    setHistoryByUser((prevMap) => ({
      ...prevMap,
      [activeUserId]: updater(prevMap[activeUserId] ?? []),
    }));
  };

  const updateCurrentUserProgress = (
    updater: (
      prev: Record<string, ReadingProgress>
    ) => Record<string, ReadingProgress>
  ) => {
    setProgressByUser((prevMap) => ({
      ...prevMap,
      [activeUserId]: updater(prevMap[activeUserId] ?? {}),
    }));
  };

  const appendReadingLog = (book: Book, chapterIndex: number) => {
    const chapter = book.chapters[chapterIndex] ?? book.chapters[0];
    if (!chapter) return;
    const nowIso = new Date().toISOString();

    updateCurrentUserHistory((prev) => {
      const latest = prev[0];
      if (
        latest &&
        latest.bookId === book.id &&
        latest.chapterNumber === chapter.number
      ) {
        return [{ ...latest, readAt: nowIso }, ...prev.slice(1)];
      }
      const nextLog: ReadingHistoryLog = {
        id: `rh-${Date.now()}`,
        bookId: book.id,
        chapterNumber: chapter.number,
        chapterTitle: chapter.title,
        readAt: nowIso,
        durationMinutes: chapter.readingTimeMinutes,
      };
      return [nextLog, ...prev].slice(0, 30);
    });
  };

  const toggleBookmark = (bookId: string) => {
    setBookmarksByUser((prevMap) => {
      const current = prevMap[activeUserId] ?? [];
      const next = current.includes(bookId)
        ? current.filter((id) => id !== bookId)
        : [...current, bookId];
      return { ...prevMap, [activeUserId]: next };
    });
  };

  const openBookInReader = (book: Book, chapterIndex?: number) => {
    const targetIndex =
      chapterIndex !== undefined
        ? chapterIndex
        : (progressMap[book.id]?.chapterIndex ?? 0);

    setDetailBook(null);
    setReaderState({ book, chapterIndex: targetIndex });

    if (userNotifications.autoSaveProgress) {
      updateCurrentUserProgress((prev) => ({
        ...prev,
        [book.id]: {
          bookId: book.id,
          chapterIndex: targetIndex,
          lastReadAt: new Date().toISOString(),
          completedChapters: prev[book.id]?.completedChapters ?? [],
        },
      }));
      appendReadingLog(book, targetIndex);
    }
  };

  const handleChangeReaderChapter = (nextIndex: number) => {
    if (!readerState) return;
    const { book } = readerState;
    setReaderState({ book, chapterIndex: nextIndex });
    if (userNotifications.autoSaveProgress) {
      updateCurrentUserProgress((prev) => ({
        ...prev,
        [book.id]: {
          bookId: book.id,
          chapterIndex: nextIndex,
          lastReadAt: new Date().toISOString(),
          completedChapters: prev[book.id]?.completedChapters ?? [],
        },
      }));
      appendReadingLog(book, nextIndex);
    }
  };

  const handleMarkChapterComplete = (chapterId: string) => {
    if (!readerState) return;
    const bookId = readerState.book.id;
    updateCurrentUserProgress((prev) => {
      const existing = prev[bookId] ?? {
        bookId,
        chapterIndex: readerState.chapterIndex,
        lastReadAt: new Date().toISOString(),
        completedChapters: [],
      };
      const done = existing.completedChapters.includes(chapterId);
      return {
        ...prev,
        [bookId]: {
          ...existing,
          lastReadAt: new Date().toISOString(),
          completedChapters: done
            ? existing.completedChapters
            : [...existing.completedChapters, chapterId],
        },
      };
    });
  };

  // Loan & Fine Handlers
  const handleConfirmBorrow = (book: Book, durationDays: number, notes: string) => {
    const activeCount = userLoans.filter(
      (l) => l.status !== 'dikembalikan'
    ).length;

    if (userProfile.status === 'menunggu_konfirmasi') {
      showToast(
        isEn
          ? 'Your account is awaiting admin confirmation before you can borrow books.'
          : 'Akun Anda menunggu konfirmasi admin sebelum dapat meminjam buku.'
      );
      setBorrowBook(null);
      return;
    }

    if (userProfile.status === 'ditangguhkan') {
      showToast(
        isEn
          ? 'Membership is currently suspended. Please contact a librarian.'
          : 'Keanggotaan sedang ditangguhkan. Hubungi admin perpustakaan.'
      );
      setBorrowBook(null);
      return;
    }

    if (activeCount >= libraryPolicy.maxActiveLoansPerUser) {
      showToast(
        isEn
          ? `Maximum active loan limit (${libraryPolicy.maxActiveLoansPerUser} books) reached.`
          : `Batas maksimal peminjaman (${libraryPolicy.maxActiveLoansPerUser} buku) telah tercapai.`
      );
      setBorrowBook(null);
      return;
    }

    const today = getTodayIso();
    const dueDate = addDaysIso(today, durationDays);
    const newLoan: LoanRecord = {
      id: `LN-2026-${Math.floor(200 + Math.random() * 799)}`,
      bookId: book.id,
      memberId: userProfile.id,
      memberName: userProfile.name,
      borrowDate: today,
      dueDate,
      durationDays,
      status: libraryPolicy.autoApproveLoans ? 'dipinjam' : 'menunggu',
      notes: notes || undefined,
    };

    setLoans((prev) => [newLoan, ...prev]);
    setBooks((prev) =>
      prev.map((b) =>
        b.id === book.id
          ? { ...b, availableStock: Math.max(0, b.availableStock - 1) }
          : b
      )
    );
    setMembers((prev) =>
      prev.map((m) =>
        m.id === userProfile.id
          ? { ...m, activeLoansCount: m.activeLoansCount + 1 }
          : m
      )
    );
    setBorrowBook(null);
    showToast(
      libraryPolicy.autoApproveLoans
        ? isEn
          ? `Successfully borrowed "${book.title}" until ${dueDate}.`
          : `Berhasil meminjam "${book.title}" hingga ${dueDate}.`
        : isEn
          ? `Borrow request for "${book.title}" sent to Admin.`
          : `Permohonan pinjam "${book.title}" dikirim ke Admin.`
    );
  };

  const handleCreateManualLoanAdmin = (
    memberId: string,
    bookId: string,
    durationDays: number,
    notes: string
  ) => {
    const member = members.find((m) => m.id === memberId);
    const book = books.find((b) => b.id === bookId);
    if (!member || !book || book.availableStock <= 0) return;

    const today = getTodayIso();
    const dueDate = addDaysIso(today, durationDays);
    const newLoan: LoanRecord = {
      id: `LN-2026-${Math.floor(200 + Math.random() * 799)}`,
      bookId: book.id,
      memberId: member.id,
      memberName: member.name,
      borrowDate: today,
      dueDate,
      durationDays,
      status: 'dipinjam',
      notes: notes || (isEn ? 'Recorded by Librarian' : 'Dicatat oleh Pustakawan'),
    };

    setLoans((prev) => [newLoan, ...prev]);
    setBooks((prev) =>
      prev.map((b) =>
        b.id === book.id
          ? { ...b, availableStock: Math.max(0, b.availableStock - 1) }
          : b
      )
    );
    setMembers((prev) =>
      prev.map((m) =>
        m.id === member.id
          ? { ...m, activeLoansCount: m.activeLoansCount + 1 }
          : m
      )
    );
    showToast(
      isEn
        ? `Loan of "${book.title}" for ${member.name} recorded.`
        : `Peminjaman "${book.title}" untuk ${member.name} berhasil dicatat.`
    );
  };

  const handleExtendLoan = (loanId: string) => {
    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId
          ? {
              ...l,
              dueDate: addDaysIso(l.dueDate, 7),
              durationDays: l.durationDays + 7,
            }
          : l
      )
    );
    showToast(
      isEn
        ? 'Loan period extended by 7 days.'
        : 'Masa peminjaman diperpanjang 7 hari.'
    );
  };

  const handleReturnLoan = (loanId: string) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target || target.status === 'dikembalikan') return;

    const today = getTodayIso();
    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId
          ? { ...l, status: 'dikembalikan', returnDate: today }
          : l
      )
    );

    setBooks((prev) =>
      prev.map((b) =>
        b.id === target.bookId
          ? { ...b, availableStock: Math.min(b.stock, b.availableStock + 1) }
          : b
      )
    );

    setMembers((prev) =>
      prev.map((m) =>
        m.id === target.memberId
          ? { ...m, activeLoansCount: Math.max(0, m.activeLoansCount - 1) }
          : m
      )
    );

    showToast(
      isEn
        ? 'Book successfully returned to the library collection.'
        : 'Buku berhasil dikembalikan ke koleksi perpustakaan.'
    );
  };

  const handleApproveLoan = (loanId: string) => {
    setLoans((prev) =>
      prev.map((l) => (l.id === loanId ? { ...l, status: 'dipinjam' } : l))
    );
    showToast(
      isEn
        ? 'Loan approved and marked as active.'
        : 'Peminjaman disetujui dan berstatus aktif.'
    );
  };

  const handleSimulateOverdue = (loanId: string) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target) return;

    const today = getTodayIso();
    const pastDue = addDaysIso(today, -3);
    const daysLate = Math.max(1, getDaysDifference(pastDue, today));
    const amount = daysLate * libraryPolicy.dailyFineRate;

    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId ? { ...l, status: 'terlambat', dueDate: pastDue } : l
      )
    );

    const alreadyHasFine = fines.some(
      (f) => f.loanId === loanId && f.status === 'belum_lunas'
    );
    if (!alreadyHasFine) {
      const newFine: FineRecord = {
        id: `FN-2026-${Math.floor(100 + Math.random() * 899)}`,
        loanId: target.id,
        bookId: target.bookId,
        memberId: target.memberId,
        memberName: target.memberName,
        daysLate,
        dailyRate: libraryPolicy.dailyFineRate,
        amount,
        status: 'belum_lunas',
        createdAt: today,
      };
      setFines((prev) => [newFine, ...prev]);
    }
    showToast(
      isEn
        ? 'Overdue status recorded & fine bill issued.'
        : 'Status keterlambatan dicatat & tagihan denda diterbitkan.'
    );
  };

  const handlePayFine = (fineId: string, paymentMethod: string) => {
    const today = getTodayIso();
    setFines((prev) =>
      prev.map((f) =>
        f.id === fineId
          ? { ...f, status: 'lunas', paidAt: today, paymentMethod }
          : f
      )
    );
    showToast(
      isEn
        ? `Fine payment via ${paymentMethod} succeeded.`
        : `Pembayaran denda melalui ${paymentMethod} berhasil.`
    );
  };

  const handleMarkFinePaidAdmin = (fineId: string) => {
    const today = getTodayIso();
    setFines((prev) =>
      prev.map((f) =>
        f.id === fineId
          ? {
              ...f,
              status: 'lunas',
              paidAt: today,
              paymentMethod: isEn ? 'Admin Counter' : 'Loket Admin',
            }
          : f
      )
    );
    showToast(
      isEn ? 'Fine bill marked as paid.' : 'Tagihan denda ditandai lunas.'
    );
  };

  const handleWaiveFineAdmin = (fineId: string) => {
    setFines((prev) =>
      prev.map((f) =>
        f.id === fineId
          ? {
              ...f,
              status: 'dibebaskan',
              paymentMethod: isEn ? 'Waived by Admin' : 'Dibebaskan Admin',
            }
          : f
      )
    );
    showToast(isEn ? 'Fine bill waived.' : 'Tagihan denda dibebaskan.');
  };

  const handleSetMemberStatusAdmin = (
    memberId: string,
    nextStatus: MemberStatus
  ) => {
    const targetMember = members.find((m) => m.id === memberId);
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, status: nextStatus } : m))
    );
    setUserProfilesMap((prevMap) => {
      const existing = prevMap[memberId];
      if (!existing) return prevMap;
      return {
        ...prevMap,
        [memberId]: { ...existing, status: nextStatus },
      };
    });
    if (memberId === userProfile.id) {
      setUserProfile((up) => ({
        ...up,
        status: nextStatus,
      }));
    }
    const nameLabel = targetMember?.name ?? '';
    if (nextStatus === 'aktif') {
      showToast(
        isEn
          ? `Member account${nameLabel ? ` "${nameLabel}"` : ''} activated. Borrowing is now enabled.`
          : `Akun anggota${nameLabel ? ` "${nameLabel}"` : ''} diaktifkan. Fitur peminjaman kini terbuka.`
      );
    } else {
      showToast(
        isEn
          ? `Member account${nameLabel ? ` "${nameLabel}"` : ''} suspended.`
          : `Akun anggota${nameLabel ? ` "${nameLabel}"` : ''} ditangguhkan.`
      );
    }
  };

  const handleResendVerification = () => {
    if (userProfile.status !== 'menunggu_konfirmasi') return;
    const nowIso = new Date().toISOString();
    const nextCount = (userProfile.verificationResendCount ?? 0) + 1;

    setUserProfile((prev) => ({
      ...prev,
      verificationRequestedAt: nowIso,
      verificationResendCount: nextCount,
    }));

    setUserProfilesMap((prev) => {
      const existing = prev[userProfile.id];
      if (!existing) return prev;
      return {
        ...prev,
        [userProfile.id]: {
          ...existing,
          verificationRequestedAt: nowIso,
          verificationResendCount: nextCount,
        },
      };
    });

    setMembers((prev) =>
      prev.map((m) =>
        m.id === userProfile.id
          ? {
              ...m,
              verificationRequestedAt: nowIso,
              verificationResendCount: nextCount,
            }
          : m
      )
    );

    showToast(
      isEn
        ? 'Verification resend request has been sent to the admin.'
        : 'Permintaan ulang verifikasi telah dikirim ke admin.'
    );
  };

  const handleAddMemberAdmin = (name: string, email: string) => {
    const nextNumber = 170 + members.length;
    const newMember: MemberRecord = {
      id: `usr-${Date.now()}`,
      memberCode: `PN-MBR-${nextNumber}`,
      name,
      email,
      joinedAt: getTodayIso(),
      status: 'aktif',
      activeLoansCount: 0,
    };
    setMembers((prev) => [newMember, ...prev]);
    showToast(
      isEn
        ? `New member "${name}" successfully registered.`
        : `Anggota baru "${name}" berhasil didaftarkan.`
    );
  };

  const handleUpdateAccountCredentials = ({
    newUsername,
    newPassword,
  }: {
    newUsername: string;
    newPassword?: string;
  }) => {
    if (!authSession || !activeAccount) return;

    const oldUsername = activeAccount.username;
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === activeAccount.id
          ? {
              ...acc,
              username: newUsername,
              password: newPassword ?? acc.password,
            }
          : acc
      )
    );

    setAuthSession({
      ...authSession,
      username: newUsername,
    });

    if (rememberedIdentifier.toLowerCase() === oldUsername.toLowerCase()) {
      setRememberedIdentifier(newUsername);
    }

    if (authSession.role === 'user') {
      setUserProfile((prev) => {
        const updated = { ...prev, username: newUsername };
        setUserProfilesMap((mapPrev) => ({
          ...mapPrev,
          [updated.id]: updated,
        }));
        return updated;
      });
    } else {
      setAdminProfile((prev) => ({ ...prev, username: newUsername }));
    }

    showToast(
      isEn
        ? 'Account username & password updated successfully.'
        : 'Username & kata sandi akun berhasil diperbarui.'
    );
  };

  const handleResetAllData = () => {
    Object.values(STORAGE_KEYS)
      .filter((k) => k !== STORAGE_KEYS.session)
      .forEach((k) => window.localStorage.removeItem(k));
    setAccounts(INITIAL_ACCOUNTS);
    setRememberedIdentifier('');
    setAppPreferencesMap({});
    setBooks(BOOKS_CATALOG);
    setLoans(INITIAL_LOANS);
    setFines(INITIAL_FINES);
    setMembers(INITIAL_MEMBERS);
    setUserProfilesMap({ [INITIAL_USER_PROFILE.id]: INITIAL_USER_PROFILE });
    setUserProfile(INITIAL_USER_PROFILE);
    setAdminProfile(INITIAL_ADMIN_PROFILE);
    setUserNotificationsByUser({
      [INITIAL_USER_PROFILE.id]: INITIAL_USER_NOTIFICATIONS,
    });
    setLibraryPolicy(INITIAL_LIBRARY_POLICY);
    setBookmarksByUser({
      [INITIAL_USER_PROFILE.id]: ['catatan-kebun-sunyi', 'surat-musim-hujan'],
    });
    setProgressByUser({ [INITIAL_USER_PROFILE.id]: INITIAL_PROGRESS_MAP });
    setHistoryByUser({ [INITIAL_USER_PROFILE.id]: INITIAL_READING_HISTORY });
    setReaderSettingsByUser({
      [INITIAL_USER_PROFILE.id]: DEFAULT_READER_SETTINGS,
    });
    showToast(
      isEn
        ? 'All library data has been restored to defaults.'
        : 'Seluruh data perpustakaan dikembalikan ke kondisi awal.'
    );
  };

  const handleTopPrimaryAction = () => {
    if (!authSession) return;
    if (authSession.role === 'user') {
      if (activeRecentBook && mostRecentProgress) {
        openBookInReader(activeRecentBook, mostRecentProgress.chapterIndex);
      } else if (books[0]) {
        openBookInReader(books[0], 0);
      }
    } else {
      setAdminTab('buku');
      setAdminAddBookOpen(true);
    }
  };

  if (!authSession) {
    return (
      <LoginView
        accounts={accounts}
        rememberedIdentifier={rememberedIdentifier}
        onLoginSuccess={handleLoginSuccess}
        onRegisterAccount={handleRegisterAccount}
        onResetPassword={handleResetPassword}
      />
    );
  }

  const role = authSession.role;
  const activeBorrowedBookIds = userLoans
    .filter((l) => l.status !== 'dikembalikan')
    .map((l) => l.bookId);

  return (
    <div className="min-h-screen flex bg-[#FDF9FA] text-[#2D2226]">
      <Sidebar
        language={appPreferences.language}
        role={role}
        userTab={userTab}
        adminTab={adminTab}
        userProfile={userProfile}
        adminProfile={adminProfile}
        activeUserLoansCount={
          userLoans.filter((l) => l.status !== 'dikembalikan').length
        }
        unpaidUserFinesCount={
          userFines.filter((f) => f.status === 'belum_lunas').length
        }
        savedBooksCount={bookmarkedIds.length}
        historyCount={readingHistory.length}
        pendingAdminLoansCount={
          loans.filter(
            (l) => l.status === 'menunggu' || l.status === 'terlambat'
          ).length
        }
        unpaidAdminFinesCount={
          fines.filter((f) => f.status === 'belum_lunas').length
        }
        pendingAdminMembersCount={pendingMembers.length}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectUserTab={setUserTab}
        onSelectAdminTab={setAdminTab}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeader
          language={appPreferences.language}
          role={role}
          userTab={userTab}
          adminTab={adminTab}
          hasActiveReading={Boolean(activeRecentBook)}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          onPrimaryAction={handleTopPrimaryAction}
          onLogout={handleLogout}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {role === 'user' ? (
            <>
              {userTab === 'katalog' && (
                <UserCatalogView
                  language={appPreferences.language}
                  books={filteredBooks}
                  allBooksCount={books.length}
                  userProfile={userProfile}
                  activeLoans={userLoans}
                  unpaidFineTotal={unpaidUserFineTotal}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  selectedCategory={selectedCategory}
                  onCategoryChange={setSelectedCategory}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  bookmarkedIds={bookmarkedIds}
                  progressMap={progressMap}
                  onToggleBookmark={toggleBookmark}
                  onSelectDetail={(b) => setDetailBook(b)}
                  onReadBook={(b) => openBookInReader(b)}
                  onBorrowBook={(b) => setBorrowBook(b)}
                  onNavigateLoans={() => setUserTab('peminjaman')}
                  onNavigateFines={() => setUserTab('denda')}
                  onResendVerification={handleResendVerification}
                />
              )}

              {userTab === 'peminjaman' && (
                <UserLoansView
                  language={appPreferences.language}
                  accountStatus={userProfile.status}
                  verificationRequestedAt={
                    userProfile.verificationRequestedAt ??
                    userProfile.registeredAt
                  }
                  joinedAt={userProfile.joinedAt}
                  verificationResendCount={userProfile.verificationResendCount}
                  loans={userLoans}
                  books={books}
                  policy={libraryPolicy}
                  onExtendLoan={handleExtendLoan}
                  onReturnLoan={handleReturnLoan}
                  onReadBook={(b) => openBookInReader(b)}
                  onBrowseCatalog={() => setUserTab('katalog')}
                  onResendVerification={handleResendVerification}
                />
              )}

              {userTab === 'denda' && (
                <UserFinesView
                  language={appPreferences.language}
                  fines={userFines}
                  books={books}
                  policy={libraryPolicy}
                  onPayFine={handlePayFine}
                />
              )}

              {userTab === 'rak' && (
                <UserShelfView
                  language={appPreferences.language}
                  books={books}
                  bookmarkedIds={bookmarkedIds}
                  progressMap={progressMap}
                  onReadBook={openBookInReader}
                  onRemoveBookmark={toggleBookmark}
                  onBrowseCatalog={() => setUserTab('katalog')}
                />
              )}

              {userTab === 'historis' && (
                <UserHistoryView
                  language={appPreferences.language}
                  books={books}
                  progressMap={progressMap}
                  historyLogs={readingHistory}
                  onReadBook={openBookInReader}
                  onClearHistory={() => {
                    updateCurrentUserHistory(() => []);
                    showToast(
                      isEn
                        ? 'Reading session history log has been cleared.'
                        : 'Log historis sesi membaca telah dibersihkan.'
                    );
                  }}
                  onBrowseCatalog={() => setUserTab('katalog')}
                />
              )}

              {userTab === 'profil' && (
                <UserProfileView
                  language={appPreferences.language}
                  profile={userProfile}
                  totalLoansCount={userLoans.length}
                  booksReadCount={Object.keys(progressMap).length}
                  allAccounts={accounts}
                  onSaveProfile={(next) => {
                    setUserProfile(next);
                    setUserProfilesMap((prev) => ({
                      ...prev,
                      [next.id]: next,
                    }));
                    setMembers((prev) =>
                      prev.map((m) =>
                        m.id === next.id
                          ? { ...m, name: next.name, email: next.email }
                          : m
                      )
                    );
                    setAccounts((prev) =>
                      prev.map((a) =>
                        a.id === next.id
                          ? { ...a, name: next.name, email: next.email }
                          : a
                      )
                    );
                    showToast(
                      isEn
                        ? 'Member profile updated successfully.'
                        : 'Profil anggota berhasil diperbarui.'
                    );
                  }}
                  onUpdateCredentials={handleUpdateAccountCredentials}
                  onNotify={showToast}
                  onResendVerification={handleResendVerification}
                />
              )}

              {userTab === 'pengaturan' && (
                <UserSettingsView
                  appPreferences={appPreferences}
                  readerSettings={readerSettings}
                  notifications={userNotifications}
                  profile={userProfile}
                  allAccounts={accounts}
                  onSavePreferences={(nextAppPrefs, nextReader, nextNotifs) => {
                    if (activeAccount) {
                      setAppPreferencesMap((prev) => ({
                        ...prev,
                        [activeAccount.id]: nextAppPrefs,
                      }));
                    }
                    setReaderSettingsByUser((prev) => ({
                      ...prev,
                      [activeUserId]: nextReader,
                    }));
                    setUserNotificationsByUser((prev) => ({
                      ...prev,
                      [activeUserId]: nextNotifs,
                    }));
                    showToast(
                      nextAppPrefs.language === 'en'
                        ? 'Your account language, theme, font, and reader settings have been saved.'
                        : 'Pengaturan bahasa, tema, font, dan ruang baca akun Anda disimpan.'
                    );
                  }}
                  onUpdateCredentials={handleUpdateAccountCredentials}
                  onNotify={showToast}
                  onResetAllData={handleResetAllData}
                />
              )}
            </>
          ) : (
            <>
              {pendingMembers.length > 0 && adminTab !== 'anggota' && (
                <div
                  role="status"
                  className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 rounded-2xl bg-[#FDF6ED] border border-[#F0D6B8] text-[#7A430F]"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <UserCheck className="w-5 h-5 text-[#9A5513] shrink-0 mt-0.5 sm:mt-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2D2226]">
                        {isEn
                          ? `${pendingMembers.length} New Member ${pendingMembers.length === 1 ? 'Confirmation' : 'Confirmations'} Waiting`
                          : `${pendingMembers.length} Permintaan Konfirmasi Anggota Baru`}
                      </p>
                      <p className="text-xs text-[#6E5A62] truncate">
                        {isEn ? 'Latest:' : 'Terbaru:'} {pendingMembers[0].name}{' '}
                        {pendingMembers[0].username
                          ? `(@${pendingMembers[0].username})`
                          : ''}{' '}
                        · {pendingMembers[0].email}
                        {(pendingMembers[0].verificationResendCount ?? 0) > 0
                          ? isEn
                            ? ` · Resent ${pendingMembers[0].verificationResendCount}x`
                            : ` · Minta Ulang ${pendingMembers[0].verificationResendCount}x`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleSetMemberStatusAdmin(pendingMembers[0].id, 'aktif')
                      }
                      className="px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      {isEn
                        ? `Activate ${pendingMembers[0].name.split(' ')[0]}`
                        : `Aktifkan ${pendingMembers[0].name.split(' ')[0]}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminTab('anggota')}
                      className="px-3.5 py-2 text-xs font-medium text-[#7D3148] bg-[#FFFFFF] hover:bg-[#FAF2F4] border border-[#EEDCE2] rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      {isEn ? 'Review Queue' : 'Lihat Daftar'}
                    </button>
                  </div>
                </div>
              )}

              {adminTab === 'ringkasan' && (
                <AdminDashboardView
                  language={appPreferences.language}
                  books={books}
                  loans={loans}
                  fines={fines}
                  membersCount={members.length}
                  pendingMembers={pendingMembers}
                  onNavigateTab={setAdminTab}
                  onQuickAddBook={() => {
                    setAdminTab('buku');
                    setAdminAddBookOpen(true);
                  }}
                  onApproveLoan={handleApproveLoan}
                  onReturnLoan={handleReturnLoan}
                  onActivateMember={(memberId) =>
                    handleSetMemberStatusAdmin(memberId, 'aktif')
                  }
                />
              )}

              {adminTab === 'buku' && (
                <AdminBooksView
                  language={appPreferences.language}
                  books={books}
                  addModalOpen={adminAddBookOpen}
                  onOpenAddModal={() => setAdminAddBookOpen(true)}
                  onCloseAddModal={() => setAdminAddBookOpen(false)}
                  onAddBook={(newBook) => {
                    setBooks((prev) => [newBook, ...prev]);
                    showToast(
                      isEn
                        ? `Book "${newBook.title}" added to collection.`
                        : `Buku "${newBook.title}" ditambahkan ke koleksi.`
                    );
                  }}
                  onUpdateBook={(updated) => {
                    setBooks((prev) =>
                      prev.map((b) => (b.id === updated.id ? updated : b))
                    );
                    showToast(
                      isEn
                        ? `"${updated.title}" updated successfully.`
                        : `Data "${updated.title}" berhasil diperbarui.`
                    );
                  }}
                  onDeleteBook={(bookId) => {
                    setBooks((prev) => prev.filter((b) => b.id !== bookId));
                    setBookmarksByUser((prevMap) => {
                      const nextMap: Record<string, string[]> = {};
                      for (const [uid, ids] of Object.entries(prevMap)) {
                        nextMap[uid] = ids.filter((id) => id !== bookId);
                      }
                      return nextMap;
                    });
                    showToast(
                      isEn
                        ? 'Book collection item removed successfully.'
                        : 'Koleksi buku berhasil dihapus.'
                    );
                  }}
                />
              )}

              {adminTab === 'peminjaman' && (
                <AdminLoansView
                  language={appPreferences.language}
                  loans={loans}
                  books={books}
                  members={members}
                  maxLoanDays={libraryPolicy.maxLoanDays}
                  onCreateManualLoan={handleCreateManualLoanAdmin}
                  onApproveLoan={handleApproveLoan}
                  onReturnLoan={handleReturnLoan}
                  onExtendLoan={handleExtendLoan}
                  onSimulateOverdue={handleSimulateOverdue}
                />
              )}

              {adminTab === 'denda' && (
                <AdminFinesView
                  language={appPreferences.language}
                  fines={fines}
                  books={books}
                  onMarkFinePaid={handleMarkFinePaidAdmin}
                  onWaiveFine={handleWaiveFineAdmin}
                />
              )}

              {adminTab === 'anggota' && (
                <AdminMembersView
                  language={appPreferences.language}
                  members={members}
                  onAddMember={handleAddMemberAdmin}
                  onActivateMember={(memberId) =>
                    handleSetMemberStatusAdmin(memberId, 'aktif')
                  }
                  onSuspendMember={(memberId) =>
                    handleSetMemberStatusAdmin(memberId, 'ditangguhkan')
                  }
                />
              )}

              {adminTab === 'profil' && (
                <AdminProfileView
                  language={appPreferences.language}
                  profile={adminProfile}
                  totalBooksCount={books.length}
                  totalLoansHandled={loans.length}
                  totalMembersCount={members.length}
                  allAccounts={accounts}
                  currentAccountId={activeAccount?.id ?? 'adm-rani-01'}
                  onSaveProfile={(next) => {
                    setAdminProfile(next);
                    setAccounts((prev) =>
                      prev.map((a) =>
                        a.id === (activeAccount?.id ?? 'adm-rani-01')
                          ? { ...a, name: next.name, email: next.email }
                          : a
                      )
                    );
                    showToast(
                      isEn
                        ? 'Admin profile updated successfully.'
                        : 'Profil admin berhasil diperbarui.'
                    );
                  }}
                  onUpdateCredentials={handleUpdateAccountCredentials}
                  onNotify={showToast}
                />
              )}

              {adminTab === 'pengaturan' && (
                <AdminSettingsView
                  appPreferences={appPreferences}
                  policy={libraryPolicy}
                  adminProfile={adminProfile}
                  allAccounts={accounts}
                  currentAccountId={activeAccount?.id ?? 'adm-rani-01'}
                  onSaveSettings={(nextPolicy, nextAppPrefs) => {
                    setLibraryPolicy(nextPolicy);
                    if (activeAccount) {
                      setAppPreferencesMap((prev) => ({
                        ...prev,
                        [activeAccount.id]: nextAppPrefs,
                      }));
                    }
                    showToast(
                      nextAppPrefs.language === 'en'
                        ? 'Admin system, theme, language & font size settings saved.'
                        : 'Pengaturan sistem, tema, bahasa & ukuran font admin disimpan.'
                    );
                  }}
                  onUpdateCredentials={handleUpdateAccountCredentials}
                  onNotify={showToast}
                  onResetAllData={handleResetAllData}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals & Reader */}
      <BookDetailModal
        language={appPreferences.language}
        accountStatus={userProfile.status}
        book={detailBook}
        isBookmarked={
          detailBook ? bookmarkedIds.includes(detailBook.id) : false
        }
        isBorrowedByUser={
          detailBook ? activeBorrowedBookIds.includes(detailBook.id) : false
        }
        progress={detailBook ? progressMap[detailBook.id] : undefined}
        onClose={() => setDetailBook(null)}
        onToggleBookmark={toggleBookmark}
        onBorrowBook={(b) => setBorrowBook(b)}
        onReadChapter={openBookInReader}
      />

      <BorrowModal
        language={appPreferences.language}
        book={borrowBook}
        policy={libraryPolicy}
        onClose={() => setBorrowBook(null)}
        onConfirmBorrow={handleConfirmBorrow}
      />

      {readerState && (
        <BookReader
          language={appPreferences.language}
          book={readerState.book}
          chapterIndex={readerState.chapterIndex}
          isBookmarked={bookmarkedIds.includes(readerState.book.id)}
          settings={readerSettings}
          completedChapters={
            progressMap[readerState.book.id]?.completedChapters ?? []
          }
          onClose={() => setReaderState(null)}
          onChangeChapter={handleChangeReaderChapter}
          onMarkChapterComplete={handleMarkChapterComplete}
          onToggleBookmark={() => toggleBookmark(readerState.book.id)}
          onUpdateSettings={(nextReader) =>
            setReaderSettingsByUser((prev) => ({
              ...prev,
              [activeUserId]: nextReader,
            }))
          }
        />
      )}

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 bg-[#2D2226] text-[#FDF9FA] text-sm rounded-xl shadow-lg max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-[#F3B5C6] shrink-0" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label={isEn ? 'Close notification' : 'Tutup notifikasi'}
            className="p-1 text-[#D7BFC7] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
