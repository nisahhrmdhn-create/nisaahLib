import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Crop,
  Globe,
  Lock,
  Palette,
  Save,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  AppFontSize,
  AppLanguage,
  AppPreferences,
  AppTheme,
  PublicAccount,
  ReaderFontFamily,
  ReaderFontSize,
  ReaderSettings,
  ReaderTheme,
  UserNotificationSettings,
  UserProfile,
} from '../types/library';
import { formatDateId } from '../utils/formatters';
import { getAppCopy } from '../utils/i18n';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { AccountSecurityCard } from './AccountSecurityCard';
import { CoverCropModal } from './CoverCropModal';
import { MemberActivationBanner } from './MemberActivationBanner';

interface DeleteMyAccountSectionProps {
  language: AppLanguage;
  username: string;
  onDeleteMyAccount: (password: string) => Promise<void>;
}

function DeleteMyAccountSection({
  language,
  username,
  onDeleteMyAccount,
}: DeleteMyAccountSectionProps) {
  const isEn = language === 'en';
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!confirmPassword.trim()) {
      setErrorMsg(
        isEn
          ? 'Please enter your current password to confirm.'
          : 'Masukkan kata sandi Anda saat ini untuk konfirmasi.'
      );
      return;
    }

    setDeleting(true);
    try {
      await onDeleteMyAccount(confirmPassword.trim());
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to delete account. Check your password.'
            : 'Gagal menghapus akun. Periksa kata sandi Anda.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <section className="bg-[#FFFDFD] border border-[#F5C6CC] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#A62639]">
            {isEn ? 'Delete My Account' : 'Hapus Akun Saya'}
          </h3>
          <p className="text-xs text-[#6E5A62] mt-0.5 max-w-xl leading-relaxed">
            {isEn
              ? 'Permanently delete your account, member record, reading history, and saved books across all devices.'
              : 'Hapus akun Anda, data keanggotaan, riwayat baca, dan buku tersimpan secara permanen di semua perangkat.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfirmPassword('');
            setErrorMsg(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] bg-[#A62639] hover:bg-[#8B1E2E] rounded-xl cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{isEn ? 'Delete My Account' : 'Hapus Akun Saya'}</span>
        </button>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2226]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!deleting) setModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#EEDCE2] flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#A62639]">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h2 className="font-serif text-xl font-semibold text-[#2D2226]">
                  {isEn ? 'Confirm Account Deletion' : 'Konfirmasi Hapus Akun'}
                </h2>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setModalOpen(false)}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="p-2 rounded-xl text-[#6E5A62] hover:bg-[#FAF2F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDelete} className="p-6 space-y-4">
              <p className="text-sm text-[#4A3A40] leading-relaxed">
                {isEn ? (
                  <>
                    You are about to permanently delete account{' '}
                    <strong className="text-[#2D2226]">@{username}</strong>. Any
                    active borrowed books will be returned to library stock and
                    this action cannot be undone.
                  </>
                ) : (
                  <>
                    Anda akan menghapus akun{' '}
                    <strong className="text-[#2D2226]">@{username}</strong>{' '}
                    secara permanen. Pinjaman aktif akan ditutup dan stok buku
                    dikembalikan. Tindakan ini tidak dapat dibatalkan.
                  </>
                )}
              </p>

              {errorMsg && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 text-xs text-[#A62639] bg-[#FDE8EA] border border-[#F5C6CC] rounded-xl"
                >
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                  {isEn
                    ? 'Enter your password to confirm'
                    : 'Masukkan kata sandi Anda untuk konfirmasi'}
                </label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="password"
                    autoFocus
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={isEn ? 'Current password' : 'Kata sandi saat ini'}
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#6E5A62] hover:bg-[#FAF2F4] rounded-xl cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="submit"
                  disabled={deleting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-[#FFFFFF] bg-[#A62639] hover:bg-[#8B1E2E] disabled:opacity-60 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {deleting
                      ? isEn
                        ? 'Deleting...'
                        : 'Menghapus...'
                      : isEn
                        ? 'Delete Permanently'
                        : 'Hapus Permanen'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

interface UserProfileViewProps {
  language: AppLanguage;
  profile: UserProfile;
  totalLoansCount: number;
  booksReadCount: number;
  allAccounts: PublicAccount[];
  onSaveProfile: (next: UserProfile) => void;
  onUpdateCredentials: (payload: {
    newUsername: string;
    newPassword?: string;
  }) => Promise<void> | void;
  onDeleteMyAccount: (password: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onResendVerification?: () => void;
}

export function UserProfileView({
  language,
  profile,
  totalLoansCount,
  booksReadCount,
  allAccounts,
  onSaveProfile,
  onUpdateCredentials,
  onDeleteMyAccount,
  onNotify,
  onResendVerification,
}: UserProfileViewProps) {
  const isEn = language === 'en';
  const [form, setForm] = useState<UserProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [rawAvatarSource, setRawAvatarSource] = useState<string | null>(null);
  const [avatarCropSrc, setAvatarCropSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  useEffect(() => {
    setRawAvatarSource(null);
    setAvatarCropSrc(null);
  }, [profile.id]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setRawAvatarSource(dataUrl);
      setAvatarCropSrc(dataUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to load profile photo.'
            : 'Gagal memuat foto profil.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyAvatarCrop = (croppedDataUrl: string) => {
    const updated = { ...form, avatarUrl: croppedDataUrl };
    setForm(updated);
    setAvatarCropSrc(null);
    onSaveProfile(updated);
  };

  const handleRemoveAvatar = () => {
    const updated = { ...form, avatarUrl: undefined };
    setRawAvatarSource(null);
    setAvatarCropSrc(null);
    setForm(updated);
    onSaveProfile(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      <MemberActivationBanner
        language={language}
        status={profile.status}
        verificationRequestedAt={
          profile.verificationRequestedAt ?? profile.registeredAt
        }
        joinedAt={profile.joinedAt}
        verificationResendCount={profile.verificationResendCount}
        onResendVerification={onResendVerification}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Digital Member Card */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-gradient-to-br from-[#F9E3EA] via-[#FDF5F7] to-[#F3D7E1] border border-[#E7C6D1] rounded-2xl p-6 text-[#2D2226] shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <span className="font-serif text-xl font-semibold">
                Pustaka Nirmala
              </span>
              <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-[#FFFFFF]/80 text-[#783447] tabular-nums">
                {profile.memberCode}
              </span>
            </div>

            <div className="flex items-center gap-4 mb-5">
              <div className="relative shrink-0">
                {form.avatarUrl ? (
                  <img
                    src={form.avatarUrl}
                    alt={`Foto profil ${form.name}`}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-[#FFFFFF] shadow-xs"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#B5536E] text-[#FFFFFF] font-serif text-2xl font-semibold flex items-center justify-center">
                    {form.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Ubah foto profil"
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#FFFFFF] border border-[#E7C6D1] text-[#783447] hover:bg-[#FAF2F4] flex items-center justify-center shadow-xs cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-serif text-2xl font-semibold truncate">
                  {profile.name}
                </p>
                <p className="text-xs text-[#6E5A62] truncate">
                  @{profile.username} · {profile.email}
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarChange}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2 mb-5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#783447] bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] border border-[#E5C5D0] rounded-xl cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {form.avatarUrl
                    ? isEn
                      ? 'Change Photo'
                      : 'Ganti Foto Profil'
                    : isEn
                      ? 'Upload Photo'
                      : 'Unggah Foto Profil'}
                </span>
              </button>

              {form.avatarUrl && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setAvatarCropSrc(rawAvatarSource ?? form.avatarUrl ?? null)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#783447] bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] border border-[#E5C5D0] rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Adjust / Crop' : 'Sesuaikan / Crop'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#A62639] bg-[#FDE8EA]/80 hover:bg-[#FDE8EA] rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Remove' : 'Hapus'}</span>
                  </button>
                </>
              )}
            </div>

            {uploadError && (
              <p className="text-xs text-[#A62639] mb-4">{uploadError}</p>
            )}

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E5C5D0] text-xs">
              <div>
                <p className="text-[#7E656E]">Status</p>
                <p
                  className={`font-semibold mt-0.5 ${
                    profile.status === 'aktif'
                      ? 'text-[#1E6B45]'
                      : profile.status === 'menunggu_konfirmasi'
                        ? 'text-[#9A5513]'
                        : 'text-[#A62639]'
                  }`}
                >
                  {profile.status === 'aktif'
                    ? isEn
                      ? 'Active'
                      : 'Aktif'
                    : profile.status === 'menunggu_konfirmasi'
                      ? isEn
                        ? 'Pending'
                        : 'Menunggu'
                      : isEn
                        ? 'Suspended'
                        : 'Ditangguhkan'}
                </p>
              </div>
              <div>
                <p className="text-[#7E656E]">{isEn ? 'Loans' : 'Pinjaman'}</p>
                <p className="font-semibold tabular-nums mt-0.5">
                  {totalLoansCount} {isEn ? 'times' : 'kali'}
                </p>
              </div>
              <div>
                <p className="text-[#7E656E]">
                  {isEn ? 'Joined' : 'Bergabung'}
                </p>
                <p className="font-semibold tabular-nums mt-0.5">
                  {formatDateId(profile.joinedAt, language)}
                </p>
              </div>
            </div>

            {profile.status === 'menunggu_konfirmasi' && (
              <p className="mt-4 pt-3 border-t border-[#E5C5D0] text-[11px] leading-relaxed text-[#7A430F]">
                {isEn
                  ? 'Awaiting librarian confirmation. Book borrowing will be enabled once your account is activated.'
                  : 'Menunggu konfirmasi pustakawan. Fitur peminjaman buku akan terbuka setelah akun Anda diaktifkan.'}
              </p>
            )}
          </div>

          <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5 space-y-2">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#8C767F]">
              {isEn ? 'Literacy Activity Summary' : 'Ringkasan Aktivitas Literasi'}
            </p>
            <p className="text-sm text-[#4A3A40] tabular-nums">
              {isEn ? (
                <>
                  You have read <strong className="text-[#2D2226]">{booksReadCount} books</strong> online and completed{' '}
                  <strong className="text-[#2D2226]">{totalLoansCount} loans</strong>.
                </>
              ) : (
                <>
                  Anda telah membaca <strong className="text-[#2D2226]">{booksReadCount} buku</strong> di ruang baca daring dan menyelesaikan total{' '}
                  <strong className="text-[#2D2226]">{totalLoansCount} transaksi</strong> peminjaman.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Edit Profile Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#F2E3E8] pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
                {isEn
                  ? 'Member Profile Information'
                  : 'Informasi Profil Anggota'}
              </h2>
              <p className="text-xs text-[#6E5A62] mt-0.5">
                {isEn
                  ? 'Update your contact info and personal bio.'
                  : 'Perbarui data kontak dan preferensi biodata anggota Anda.'}
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E6B45]">
                <Check className="w-4 h-4" />
                {isEn ? 'Saved' : 'Tersimpan'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Full Name' : 'Nama Lengkap'}
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Email Address' : 'Alamat Email'}
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Phone Number' : 'Nomor Telepon'}
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Member Code' : 'Kode Anggota'}
              </label>
              <input
                type="text"
                disabled
                value={form.memberCode}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF2F4] border border-[#EEDCE2] rounded-xl text-[#8C767F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              {isEn ? 'Home Address' : 'Alamat Domisili'}
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              {isEn ? 'Reading Interests' : 'Minat Bacaan'}
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isEn ? 'Save Changes' : 'Simpan Perubahan'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Account Credentials with Email Verification */}
      <AccountSecurityCard
        language={language}
        username={profile.username}
        email={profile.email}
        allAccounts={allAccounts}
        currentAccountId={profile.id}
        onUpdateCredentials={onUpdateCredentials}
        onNotify={onNotify}
      />

      <DeleteMyAccountSection
        language={language}
        username={profile.username}
        onDeleteMyAccount={onDeleteMyAccount}
      />

      <CoverCropModal
        language={language}
        variant="avatar"
        imageSrc={avatarCropSrc}
        fallbackBgColor="#F6DCE5"
        onClose={() => setAvatarCropSrc(null)}
        onApply={handleApplyAvatarCrop}
      />
    </div>
  );
}

interface UserSettingsViewProps {
  appPreferences: AppPreferences;
  readerSettings: ReaderSettings;
  notifications: UserNotificationSettings;
  profile: UserProfile;
  allAccounts: PublicAccount[];
  onSavePreferences: (
    nextAppPrefs: AppPreferences,
    nextReader: ReaderSettings,
    nextNotifs: UserNotificationSettings
  ) => void;
  onUpdateCredentials: (payload: {
    newUsername: string;
    newPassword?: string;
  }) => Promise<void> | void;
  onDeleteMyAccount: (password: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function UserSettingsView({
  appPreferences,
  readerSettings,
  notifications,
  profile,
  allAccounts,
  onSavePreferences,
  onUpdateCredentials,
  onDeleteMyAccount,
  onNotify,
}: UserSettingsViewProps) {
  const [draftAppPrefs, setDraftAppPrefs] =
    useState<AppPreferences>(appPreferences);
  const [draftReader, setDraftReader] =
    useState<ReaderSettings>(readerSettings);
  const [draftNotifs, setDraftNotifs] =
    useState<UserNotificationSettings>(notifications);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setDraftAppPrefs(appPreferences);
  }, [appPreferences]);

  useEffect(() => {
    setDraftReader(readerSettings);
  }, [readerSettings]);

  useEffect(() => {
    setDraftNotifs(notifications);
  }, [notifications]);

  const copy = getAppCopy(draftAppPrefs.language);
  const isEn = draftAppPrefs.language === 'en';

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences(draftAppPrefs, draftReader, draftNotifs);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2500);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* Language, Theme & Global Font Size */}
        <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 space-y-5">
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
                <Globe className="w-3.5 h-3.5 text-[#B5536E]" />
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
                        ? 'bg-[#FAF2F4] border-[#B5536E] font-medium text-[#2D2226]'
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
                <Palette className="w-3.5 h-3.5 text-[#B5536E]" />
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
                        ? 'bg-[#FAF2F4] border-[#B5536E] font-medium text-[#2D2226]'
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
                <Type className="w-3.5 h-3.5 text-[#B5536E]" />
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
                        ? 'bg-[#FAF2F4] border-[#B5536E] font-medium text-[#2D2226]'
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

        {/* Reader Appearance */}
        <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 space-y-5">
          <div className="border-b border-[#F2E3E8] pb-4">
            <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
              {isEn ? 'Reading Room Preferences' : 'Preferensi Ruang Baca'}
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              {isEn
                ? 'Set default paper theme and typography when reading books online.'
                : 'Atur tema warna kertas dan tipografi bawaan saat membaca buku secara daring.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs font-medium text-[#6E5A62] mb-2">
                {isEn ? 'Paper Theme' : 'Tema Kertas'}
              </p>
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'hangat', label: isEn ? 'Warm Blush' : 'Blush Hangat' },
                    { id: 'terang', label: isEn ? 'Calm White' : 'Putih Tenang' },
                    { id: 'malam', label: isEn ? 'Night Shade' : 'Malam Teduh' },
                  ] as { id: ReaderTheme; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraftReader({ ...draftReader, theme: item.id })
                    }
                    className={`w-full text-left px-3.5 py-2 text-sm rounded-xl border transition-colors cursor-pointer ${
                      draftReader.theme === item.id
                        ? 'bg-[#FAF2F4] border-[#B5536E] font-medium text-[#2D2226]'
                        : 'border-[#EEDCE2] text-[#6E5A62] hover:bg-[#FDF9FA]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#6E5A62] mb-2">
                {isEn ? 'Reader Font Size' : 'Ukuran Huruf Baca'}
              </p>
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'kecil', label: isEn ? 'Small (16px)' : 'Kecil (16px)' },
                    { id: 'sedang', label: isEn ? 'Medium (18px)' : 'Sedang (18px)' },
                    { id: 'besar', label: isEn ? 'Large (21px)' : 'Besar (21px)' },
                  ] as { id: ReaderFontSize; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraftReader({ ...draftReader, fontSize: item.id })
                    }
                    className={`w-full text-left px-3.5 py-2 text-sm rounded-xl border transition-colors cursor-pointer ${
                      draftReader.fontSize === item.id
                        ? 'bg-[#FAF2F4] border-[#B5536E] font-medium text-[#2D2226]'
                        : 'border-[#EEDCE2] text-[#6E5A62] hover:bg-[#FDF9FA]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#6E5A62] mb-2">
                {isEn ? 'Font Family' : 'Jenis Huruf'}
              </p>
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'serif', label: isEn ? 'Classic Serif' : 'Serif Klasik' },
                    { id: 'sans', label: isEn ? 'Clean Sans' : 'Sans Bersih' },
                  ] as { id: ReaderFontFamily; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraftReader({ ...draftReader, fontFamily: item.id })
                    }
                    className={`w-full text-left px-3.5 py-2 text-sm rounded-xl border transition-colors cursor-pointer ${
                      draftReader.fontFamily === item.id
                        ? 'bg-[#FAF2F4] border-[#B5536E] font-medium text-[#2D2226]'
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

        {/* Notifications + Save Button */}
        <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 space-y-4">
          <div className="border-b border-[#F2E3E8] pb-4">
            <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
              {isEn ? 'Reminders & Notifications' : 'Pengingat & Notifikasi'}
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              {isEn
                ? 'Manage due-date reminders to avoid late returns.'
                : 'Kelola pengingat pengembalian buku agar terhindar dari keterlambatan.'}
            </p>
          </div>

          {(
            [
              {
                key: 'dueReminderH3',
                title: isEn
                  ? '3-Day Due Date Reminder'
                  : 'Pengingat H-3 Jatuh Tempo',
                desc: isEn
                  ? 'Display a reminder three days before book return deadline.'
                  : 'Tampilkan pengingat tiga hari sebelum batas pengembalian buku.',
              },
              {
                key: 'dueReminderH1',
                title: isEn
                  ? '1-Day Due Date Reminder'
                  : 'Pengingat H-1 Jatuh Tempo',
                desc: isEn
                  ? 'Priority notification one day before loan period ends.'
                  : 'Notifikasi prioritas sehari sebelum masa pinjam berakhir.',
              },
              {
                key: 'weeklyDigest',
                title: isEn
                  ? 'Weekly Reading Recommendations'
                  : 'Rekomendasi Bacaan Mingguan',
                desc: isEn
                  ? 'Receive curated new titles every weekend.'
                  : 'Terima kurasi judul baru setiap akhir pekan.',
              },
              {
                key: 'autoSaveProgress',
                title: isEn
                  ? 'Auto-Save Chapter Progress'
                  : 'Simpan Progres Bab Otomatis',
                desc: isEn
                  ? 'Automatically save the last chapter you read in this browser.'
                  : 'Catat bab terakhir yang Anda baca di browser ini.',
              },
            ] as {
              key: keyof UserNotificationSettings;
              title: string;
              desc: string;
            }[]
          ).map((item) => {
            const checked = draftNotifs[item.key];
            return (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 py-2 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-medium text-[#2D2226]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#6E5A62]">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setDraftNotifs({
                      ...draftNotifs,
                      [item.key]: e.target.checked,
                    })
                  }
                  className="w-5 h-5 accent-[#B5536E] rounded cursor-pointer shrink-0"
                />
              </label>
            );
          })}

          <div className="flex justify-end pt-3 border-t border-[#F2E3E8]">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{copy.appearance.saveButton}</span>
            </button>
          </div>
        </section>
      </form>

      {/* Account Security (Change Username / Password with Email Verification) */}
      <AccountSecurityCard
        language={appPreferences.language}
        username={profile.username}
        email={profile.email}
        allAccounts={allAccounts}
        currentAccountId={profile.id}
        onUpdateCredentials={onUpdateCredentials}
        onNotify={onNotify}
      />

      {/* Delete My Account */}
      <DeleteMyAccountSection
        language={appPreferences.language}
        username={profile.username}
        onDeleteMyAccount={onDeleteMyAccount}
      />
    </div>
  );
}
