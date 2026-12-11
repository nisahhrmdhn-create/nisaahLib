import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Crop, Save, ShieldCheck, Trash2 } from 'lucide-react';
import {
  AdminProfile,
  AdminTier,
  AppLanguage,
  PublicAccount,
} from '../types/library';
import { formatDateId } from '../utils/formatters';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { AccountSecurityCard } from './AccountSecurityCard';
import { CoverCropModal } from './CoverCropModal';

function formatAdminTierLabel(tier: AdminTier | undefined, isEn: boolean): string {
  switch (tier) {
    case 'admin_konten':
      return isEn ? 'Content Admin' : 'Admin Konten';
    case 'admin_keuangan':
      return isEn ? 'Finance Admin' : 'Admin Keuangan';
    case 'super_admin':
    default:
      return 'Super Admin';
  }
}

interface AdminProfileViewProps {
  language: AppLanguage;
  profile: AdminProfile;
  totalBooksCount: number;
  totalLoansHandled: number;
  totalMembersCount: number;
  allAccounts: PublicAccount[];
  currentAccountId: string;
  onSaveProfile: (next: AdminProfile) => void;
  onUpdateCredentials: (payload: {
    newUsername: string;
    newPassword?: string;
  }) => void;
  onNotify: (msg: string) => void;
}

export function AdminProfileView({
  language,
  profile,
  totalBooksCount,
  totalLoansHandled,
  totalMembersCount,
  allAccounts,
  currentAccountId,
  onSaveProfile,
  onUpdateCredentials,
  onNotify,
}: AdminProfileViewProps) {
  const isEn = language === 'en';
  const [form, setForm] = useState<AdminProfile>(profile);
  const [savedFlag, setSavedFlag] = useState(false);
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
  }, [currentAccountId]);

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
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Staff Identity Card */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-gradient-to-br from-[#F6DCE5] via-[#FDF5F7] to-[#EDD0DB] border border-[#E2BAC8] rounded-2xl p-6 text-[#2D2226]">
            <div className="flex items-center justify-between mb-6">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#783447]">
                <ShieldCheck className="w-4 h-4" />
                {isEn ? 'Librarian Duty Card' : 'Kartu Tugas Pustakawan'}
              </span>
              <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-[#FFFFFF]/85 text-[#783447] tabular-nums">
                {profile.staffCode}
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
                  <div className="w-16 h-16 rounded-2xl bg-[#7D3148] text-[#FFFFFF] font-serif text-2xl font-semibold flex items-center justify-center">
                    {form.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Ubah foto profil admin"
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#FFFFFF] border border-[#E2BAC8] text-[#783447] hover:bg-[#FAF2F4] flex items-center justify-center shadow-xs cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-serif text-2xl font-semibold truncate">
                  {profile.name}
                </p>
                <p className="text-xs text-[#6E5A62] truncate">
                  @{profile.username} · {profile.roleTitle}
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#783447] bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] border border-[#E2BAC8] rounded-xl cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#783447] bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] border border-[#E2BAC8] rounded-xl cursor-pointer whitespace-nowrap"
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

            <div className="space-y-2 pt-4 border-t border-[#E2BAC8] text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#7E656E]">
                  {isEn ? 'Access Tier' : 'Tingkat Akses'}
                </span>
                <span className="font-semibold text-[#783447]">
                  {formatAdminTierLabel(profile.adminTier, isEn)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7E656E]">
                  {isEn ? 'Department' : 'Divisi'}
                </span>
                <span className="font-medium text-[#2D2226]">
                  {profile.department}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7E656E]">
                  {isEn ? 'Duty Schedule' : 'Jadwal Tugas'}
                </span>
                <span className="font-medium text-[#2D2226]">
                  {profile.shiftSchedule}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7E656E]">
                  {isEn ? 'Start Date' : 'Mulai Bertugas'}
                </span>
                <span className="font-medium text-[#2D2226] tabular-nums">
                  {formatDateId(profile.joinedAt, language)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5 grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="font-serif text-2xl font-semibold text-[#2D2226] tabular-nums">
                {totalBooksCount}
              </p>
              <p className="text-[11px] text-[#6E5A62] mt-0.5">
                {isEn ? 'Titles' : 'Judul Dikelola'}
              </p>
            </div>
            <div className="border-x border-[#F2E3E8]">
              <p className="font-serif text-2xl font-semibold text-[#2D2226] tabular-nums">
                {totalLoansHandled}
              </p>
              <p className="text-[11px] text-[#6E5A62] mt-0.5">
                {isEn ? 'Circulation' : 'Sirkulasi'}
              </p>
            </div>
            <div>
              <p className="font-serif text-2xl font-semibold text-[#2D2226] tabular-nums">
                {totalMembersCount}
              </p>
              <p className="text-[11px] text-[#6E5A62] mt-0.5">
                {isEn ? 'Members' : 'Anggota'}
              </p>
            </div>
          </div>
        </div>

        {/* Edit Admin Profile Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#F2E3E8] pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
                {isEn ? 'Librarian Profile' : 'Profil Pustakawan'}
              </h2>
              <p className="text-xs text-[#6E5A62] mt-0.5">
                {isEn
                  ? 'Manage administrator identity and service schedule.'
                  : 'Kelola informasi identitas dan jadwal layanan pengelola perpustakaan.'}
              </p>
            </div>
            {savedFlag && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E6B45]">
                <Check className="w-4 h-4" />
                {isEn ? 'Saved' : 'Tersimpan'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Librarian Full Name' : 'Nama Lengkap Pustakawan'}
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
                {isEn ? 'Staff Code' : 'Kode Staf'}
              </label>
              <input
                type="text"
                disabled
                value={form.staffCode}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF2F4] border border-[#EEDCE2] rounded-xl text-[#8C767F]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Role Title' : 'Jabatan'}
              </label>
              <input
                type="text"
                required
                value={form.roleTitle}
                onChange={(e) =>
                  setForm({ ...form, roleTitle: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Service Division' : 'Divisi Layanan'}
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
                {isEn ? 'Official Email' : 'Email Dinas'}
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
                {isEn ? 'Phone / Extension' : 'Nomor Telepon / Ekstensi'}
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              {isEn ? 'Duty Schedule' : 'Jadwal Tugas'}
            </label>
            <input
              type="text"
              value={form.shiftSchedule}
              onChange={(e) =>
                setForm({ ...form, shiftSchedule: e.target.value })
              }
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              {isEn ? 'Role Description' : 'Deskripsi Tugas'}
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
              <span>
                {isEn ? 'Save Admin Profile' : 'Simpan Profil Admin'}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Admin Account Credentials with Email Verification */}
      <AccountSecurityCard
        language={language}
        username={profile.username}
        email={profile.email}
        allAccounts={allAccounts}
        currentAccountId={currentAccountId}
        onUpdateCredentials={onUpdateCredentials}
        onNotify={onNotify}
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
