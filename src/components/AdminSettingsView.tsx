import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Type,
} from 'lucide-react';
import {
  AdminProfile,
  AppFontSize,
  AppLanguage,
  AppPreferences,
  AppTheme,
  LibraryPolicySettings,
  PublicAccount,
} from '../types/library';
import { getAppCopy } from '../utils/i18n';
import { AccountSecurityCard } from './AccountSecurityCard';

interface AdminSettingsViewProps {
  appPreferences: AppPreferences;
  policy: LibraryPolicySettings;
  adminProfile: AdminProfile;
  adminInviteCode?: string;
  allAccounts: PublicAccount[];
  currentAccountId: string;
  onSaveSettings: (
    nextPolicy: LibraryPolicySettings,
    nextAppPrefs: AppPreferences
  ) => void;
  onUpdateCredentials: (payload: {
    newUsername: string;
    newPassword?: string;
  }) => void;
  onRotateAdminInviteCode?: () => Promise<void> | void;
  onNotify: (msg: string) => void;
  onResetAllData: () => void;
}

export function AdminSettingsView({
  appPreferences,
  policy,
  adminProfile,
  adminInviteCode,
  allAccounts,
  currentAccountId,
  onSaveSettings,
  onUpdateCredentials,
  onRotateAdminInviteCode,
  onNotify,
  onResetAllData,
}: AdminSettingsViewProps) {
  const [policyForm, setPolicyForm] = useState<LibraryPolicySettings>(policy);
  const [draftAppPrefs, setDraftAppPrefs] =
    useState<AppPreferences>(appPreferences);
  const [savedFlag, setSavedFlag] = useState(false);
  const [showInviteCode, setShowInviteCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [rotatingInvite, setRotatingInvite] = useState(false);

  useEffect(() => {
    setPolicyForm(policy);
  }, [policy]);

  useEffect(() => {
    setDraftAppPrefs(appPreferences);
  }, [appPreferences]);

  const copy = getAppCopy(draftAppPrefs.language);
  const isEn = draftAppPrefs.language === 'en';

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(policyForm, draftAppPrefs);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2500);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* Language, Theme & Font Size */}
        <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F2E3E8] pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
                {copy.appearance.sectionTitle}
              </h2>
              <p className="text-xs text-[#6E5A62] mt-0.5">
                {copy.appearance.sectionDesc}
              </p>
            </div>
            {savedFlag && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E6B45] shrink-0">
                <Check className="w-4 h-4" />
                {copy.appearance.savedBadge}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E5A62] mb-2">
                <Globe className="w-3.5 h-3.5 text-[#7D3148]" />
                <span>{copy.appearance.languageLabel}</span>
              </p>
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'id', label: 'Bahasa Indonesia' },
                    { id: 'en', label: 'English' },
                  ] as { id: AppLanguage; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraftAppPrefs({ ...draftAppPrefs, language: item.id })
                    }
                    className={`w-full text-left px-3.5 py-2 text-sm rounded-xl border transition-colors cursor-pointer ${
                      draftAppPrefs.language === item.id
                        ? 'bg-[#FAF2F4] border-[#7D3148] font-medium text-[#2D2226]'
                        : 'border-[#EEDCE2] text-[#6E5A62] hover:bg-[#FDF9FA]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E5A62] mb-2">
                <Palette className="w-3.5 h-3.5 text-[#7D3148]" />
                <span>{copy.appearance.themeLabel}</span>
              </p>
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'pink', label: copy.appearance.themes.pink },
                    { id: 'krem', label: copy.appearance.themes.krem },
                    { id: 'malam', label: copy.appearance.themes.malam },
                  ] as { id: AppTheme; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraftAppPrefs({ ...draftAppPrefs, theme: item.id })
                    }
                    className={`w-full text-left px-3.5 py-2 text-sm rounded-xl border transition-colors cursor-pointer ${
                      draftAppPrefs.theme === item.id
                        ? 'bg-[#FAF2F4] border-[#7D3148] font-medium text-[#2D2226]'
                        : 'border-[#EEDCE2] text-[#6E5A62] hover:bg-[#FDF9FA]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E5A62] mb-2">
                <Type className="w-3.5 h-3.5 text-[#7D3148]" />
                <span>{copy.appearance.fontSizeLabel}</span>
              </p>
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'kecil', label: copy.appearance.fontSizes.kecil },
                    { id: 'sedang', label: copy.appearance.fontSizes.sedang },
                    { id: 'besar', label: copy.appearance.fontSizes.besar },
                  ] as { id: AppFontSize; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraftAppPrefs({ ...draftAppPrefs, fontSize: item.id })
                    }
                    className={`w-full text-left px-3.5 py-2 text-sm rounded-xl border transition-colors cursor-pointer ${
                      draftAppPrefs.fontSize === item.id
                        ? 'bg-[#FAF2F4] border-[#7D3148] font-medium text-[#2D2226]'
                        : 'border-[#EEDCE2] text-[#6E5A62] hover:bg-[#FDF9FA]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Policy Settings */}
        <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="border-b border-[#F2E3E8] pb-4">
            <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
              {isEn
                ? 'Loan & Fine Policies'
                : 'Kebijakan Peminjaman & Denda'}
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              {isEn
                ? 'Rule changes apply immediately to all member borrowing transactions.'
                : 'Perubahan aturan berlaku langsung pada seluruh transaksi peminjaman anggota.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Daily Fine Rate (Rp)' : 'Tarif Denda per Hari (Rp)'}
              </label>
              <input
                type="number"
                min={0}
                step={500}
                required
                value={policyForm.dailyFineRate}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    dailyFineRate: Number(e.target.value),
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl tabular-nums focus:outline-none focus:border-[#B5536E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn
                  ? 'Max Loan Duration (Days)'
                  : 'Maksimal Durasi Pinjam (Hari)'}
              </label>
              <input
                type="number"
                min={3}
                max={60}
                required
                value={policyForm.maxLoanDays}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    maxLoanDays: Number(e.target.value),
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl tabular-nums focus:outline-none focus:border-[#B5536E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn
                  ? 'Max Books per Member'
                  : 'Maksimal Buku per Anggota'}
              </label>
              <input
                type="number"
                min={1}
                max={15}
                required
                value={policyForm.maxActiveLoansPerUser}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    maxActiveLoansPerUser: Number(e.target.value),
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl tabular-nums focus:outline-none focus:border-[#B5536E]"
              />
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 pt-2 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#2D2226]">
                {isEn
                  ? 'Auto-Approve Online Borrowing'
                  : 'Persetujuan Otomatis Peminjaman Daring'}
              </p>
              <p className="text-xs text-[#6E5A62]">
                {isEn
                  ? 'When enabled, user loan requests become active immediately without manual approval.'
                  : 'Jika diaktifkan, permintaan peminjaman dari pengguna langsung aktif tanpa antre persetujuan manual.'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={policyForm.autoApproveLoans}
              onChange={(e) =>
                setPolicyForm({
                  ...policyForm,
                  autoApproveLoans: e.target.checked,
                })
              }
              className="w-5 h-5 accent-[#B5536E] rounded cursor-pointer shrink-0"
            />
          </label>
        </section>

        {/* Library Identity + Save */}
        <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="border-b border-[#F2E3E8] pb-4">
            <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
              {isEn
                ? 'Library Service Identity'
                : 'Identitas Layanan Perpustakaan'}
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              {isEn
                ? 'Configure library name and official support email.'
                : 'Atur nama perpustakaan dan alamat email resmi dukungan anggota.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Library Name' : 'Nama Perpustakaan'}
              </label>
              <input
                type="text"
                required
                value={policyForm.libraryName}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, libraryName: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Member Support Email' : 'Email Layanan Anggota'}
              </label>
              <input
                type="email"
                value={policyForm.supportEmail}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, supportEmail: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{copy.appearance.saveButton}</span>
            </button>
          </div>
        </section>
      </form>

      {/* Admin Account Credentials with Email Verification */}
      <AccountSecurityCard
        language={appPreferences.language}
        username={adminProfile.username}
        email={adminProfile.email}
        allAccounts={allAccounts}
        currentAccountId={currentAccountId}
        onUpdateCredentials={onUpdateCredentials}
        onNotify={onNotify}
      />

      {adminInviteCode && (
        <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F2E3E8] pb-4">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#2D2226] inline-flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#7D3148]" />
                <span>
                  {isEn
                    ? 'Admin Registration Invite Token'
                    : 'Token Undangan Pendaftaran Admin'}
                </span>
              </h3>
              <p className="text-xs text-[#6E5A62] mt-0.5">
                {isEn
                  ? 'Share this access token only with authorized librarians registering through the Admin Registration Portal.'
                  : 'Bagikan token akses ini hanya kepada calon pustakawan resmi yang mendaftar melalui Portal Daftar Admin.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 flex items-center justify-between gap-2 px-4 py-2.5 bg-[#FAF2F4] border border-[#EEDCE2] rounded-xl">
              <code className="font-mono text-sm font-semibold text-[#7D3148] tracking-wide select-all">
                {showInviteCode ? adminInviteCode : 'PN-ADM-••••-••••'}
              </code>
              <button
                type="button"
                onClick={() => setShowInviteCode((prev) => !prev)}
                aria-label={
                  showInviteCode
                    ? isEn
                      ? 'Hide invite token'
                      : 'Sembunyikan token'
                    : isEn
                      ? 'Show invite token'
                      : 'Tampilkan token'
                }
                className="p-1.5 text-[#6E5A62] hover:text-[#2D2226] rounded-lg cursor-pointer"
              >
                {showInviteCode ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(adminInviteCode);
                    setCopiedInvite(true);
                    onNotify(
                      isEn
                        ? 'Admin invite token copied to clipboard.'
                        : 'Token undangan admin disalin ke clipboard.'
                    );
                    setTimeout(() => setCopiedInvite(false), 2000);
                  } catch {
                    setShowInviteCode(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#7D3148] bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-xl cursor-pointer whitespace-nowrap"
              >
                {copiedInvite ? (
                  <Check className="w-3.5 h-3.5 text-[#1E6B45]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedInvite
                    ? isEn
                      ? 'Copied'
                      : 'Disalin'
                    : isEn
                      ? 'Copy Token'
                      : 'Salin Token'}
                </span>
              </button>

              {onRotateAdminInviteCode && (
                <button
                  type="button"
                  disabled={rotatingInvite}
                  onClick={async () => {
                    setRotatingInvite(true);
                    try {
                      await onRotateAdminInviteCode();
                      setShowInviteCode(true);
                    } finally {
                      setRotatingInvite(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] disabled:opacity-60 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${rotatingInvite ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {isEn ? 'Rotate Token' : 'Perbarui Token'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#2D2226]">
            {isEn ? 'Reset All System Data' : 'Reset Seluruh Data Sistem'}
          </h3>
          <p className="text-xs text-[#6E5A62] mt-0.5">
            {isEn
              ? 'Restore catalog, loan transactions, fines, and member list to initial seed data.'
              : 'Mengembalikan katalog, transaksi peminjaman, denda, dan daftar anggota ke data awal.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAllData}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#A62639] bg-[#FDE8EA] hover:bg-[#FAD6DA] rounded-xl cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isEn ? 'Reset System Data' : 'Reset Data Sistem'}</span>
        </button>
      </section>
    </div>
  );
}
