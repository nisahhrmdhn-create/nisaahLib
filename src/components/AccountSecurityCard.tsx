import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  Send,
  ShieldAlert,
  User,
} from 'lucide-react';
import { apiSendAccountOtp, apiVerifyAccountOtp } from '../services/libraryApi';
import { AppLanguage, PublicAccount } from '../types/library';

interface AccountSecurityCardProps {
  language: AppLanguage;
  username: string;
  email: string;
  allAccounts: PublicAccount[];
  currentAccountId: string;
  onUpdateCredentials: (payload: {
    newUsername: string;
    newPassword?: string;
  }) => Promise<void> | void;
  onNotify?: (message: string) => void;
}

export function AccountSecurityCard({
  language,
  username,
  email,
  allAccounts,
  currentAccountId,
  onUpdateCredentials,
  onNotify,
}: AccountSecurityCardProps) {
  const isEn = language === 'en';

  const [emailInput, setEmailInput] = useState(email);
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);

  const [newUsername, setNewUsername] = useState(username);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setNewUsername(username);
  }, [username]);

  useEffect(() => {
    setEmailInput(email);
    setIsEmailVerified(false);
    setGeneratedOtp(null);
    setOtpInput('');
  }, [email]);

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = emailInput.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMsg(
        isEn
          ? 'Please enter your registered email address.'
          : 'Masukkan alamat email yang terdaftar pada akun ini.'
      );
      return;
    }

    setBusy(true);
    try {
      const res = await apiSendAccountOtp(trimmedEmail);
      setGeneratedOtp(res.previewCode);
      setOtpInput('');
      onNotify?.(
        isEn
          ? `Verification code sent to ${res.email}: ${res.previewCode}`
          : `Kode verifikasi dikirim ke ${res.email}: ${res.previewCode}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to send verification code.'
            : 'Gagal mengirim kode verifikasi.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!generatedOtp) {
      setErrorMsg(
        isEn
          ? 'Request a verification code first.'
          : 'Kirim kode verifikasi terlebih dahulu.'
      );
      return;
    }

    setBusy(true);
    try {
      await apiVerifyAccountOtp(otpInput.trim());
      setIsEmailVerified(true);
      setGeneratedOtp(null);
      setOtpInput('');
      setSuccessMsg(
        isEn
          ? 'Email verified. You can now update your username and password.'
          : 'Email terverifikasi. Anda sekarang dapat mengubah username dan kata sandi.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'The verification code is incorrect.'
            : 'Kode verifikasi 6 digit tidak sesuai.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isEmailVerified) {
      setErrorMsg(
        isEn
          ? 'Please verify your email before saving credential changes.'
          : 'Harap verifikasi email terlebih dahulu sebelum menyimpan perubahan akun.'
      );
      return;
    }

    const cleanUsername = newUsername.trim().toLowerCase().replace(/\s+/g, '');
    if (cleanUsername.length < 4) {
      setErrorMsg(
        isEn
          ? 'Username must be at least 4 characters without spaces.'
          : 'Username minimal terdiri dari 4 karakter tanpa spasi.'
      );
      return;
    }

    const duplicate = allAccounts.some(
      (acc) =>
        acc.id !== currentAccountId &&
        acc.username.toLowerCase() === cleanUsername
    );
    if (duplicate) {
      setErrorMsg(
        isEn
          ? 'That username is already used by another account.'
          : 'Username tersebut sudah digunakan oleh akun lain.'
      );
      return;
    }

    const trimmedPass = newPassword.trim();
    if (trimmedPass.length > 0) {
      if (trimmedPass.length < 6) {
        setErrorMsg(
          isEn
            ? 'New password must be at least 6 characters.'
            : 'Kata sandi baru minimal 6 karakter.'
        );
        return;
      }
      if (trimmedPass !== confirmPassword.trim()) {
        setErrorMsg(
          isEn
            ? 'Password confirmation does not match.'
            : 'Konfirmasi kata sandi baru tidak cocok.'
        );
        return;
      }
    }

    if (cleanUsername === username && trimmedPass.length === 0) {
      setErrorMsg(
        isEn
          ? 'Enter a new username or a new password to update.'
          : 'Masukkan username baru atau kata sandi baru untuk disimpan.'
      );
      return;
    }

    setBusy(true);
    try {
      await onUpdateCredentials({
        newUsername: cleanUsername,
        newPassword: trimmedPass.length > 0 ? trimmedPass : undefined,
      });

      setNewPassword('');
      setConfirmPassword('');
      setIsEmailVerified(false);
      setSuccessMsg(
        isEn
          ? 'Account username and password changes saved successfully.'
          : 'Perubahan username & kata sandi akun berhasil disimpan.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to update credentials.'
            : 'Gagal memperbarui kredensial akun.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2E3E8] pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
            {isEn
              ? 'Account Security (Username & Password)'
              : 'Keamanan Akun (Username & Kata Sandi)'}
          </h2>
          <p className="text-xs text-[#6E5A62] mt-0.5">
            {isEn
              ? 'Email verification is required before updating your username or password.'
              : 'Wajib verifikasi email terlebih dahulu sebelum mengubah username atau kata sandi akun.'}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 ${
            isEmailVerified
              ? 'bg-[#E6F4EC] text-[#1E6B45]'
              : 'bg-[#FAF2F4] text-[#783447] border border-[#EEDCE2]'
          }`}
        >
          {isEmailVerified ? (
            <>
              <MailCheck className="w-3.5 h-3.5" />
              <span>{isEn ? 'Email Verified' : 'Email Terverifikasi'}</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {isEn ? 'Verification Required' : 'Perlu Verifikasi Email'}
              </span>
            </>
          )}
        </span>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 text-xs sm:text-sm text-[#A62639] bg-[#FDE8EA] border border-[#F5C6CC] rounded-xl"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="px-4 py-3 text-xs sm:text-sm text-[#1E6B45] bg-[#E6F4EC] border border-[#C5E4D2] rounded-xl flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Step 1: Email Verification */}
      {!isEmailVerified && (
        <div className="bg-[#FAF2F4] border border-[#EEDCE2] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#2D2226]">
                {isEn
                  ? 'Step 1: Verify Your Registered Email'
                  : 'Langkah 1: Verifikasi Email Terdaftar'}
              </p>
              <p className="text-xs text-[#6E5A62] mt-0.5">
                {isEn ? 'Registered account email:' : 'Email akun saat ini:'}{' '}
                <strong className="text-[#2D2226]">{email}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder={
                isEn ? 'Confirm registered email' : 'Konfirmasi alamat email'
              }
              className="flex-1 px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
            <button
              type="button"
              disabled={busy}
              onClick={handleSendOtp}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {generatedOtp
                  ? isEn
                    ? 'Resend Code'
                    : 'Kirim Ulang Kode'
                  : isEn
                    ? 'Send Verification Code'
                    : 'Kirim Kode Verifikasi'}
              </span>
            </button>
          </div>

          {generatedOtp && (
            <div className="pt-2 border-t border-[#EEDCE2] space-y-3">
              <div className="px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E7C9D3] rounded-xl text-xs text-[#4A3A40]">
                {isEn
                  ? 'Verification code sent to your inbox:'
                  : 'Simulasi Kotak Masuk — Kode verifikasi 6 digit Anda:'}{' '}
                <span className="font-mono font-bold text-[#7D3148] tracking-widest ml-1">
                  {generatedOtp}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Enter 6-digit verification code'
                      : 'Masukkan 6 digit kode verifikasi'
                  }
                  className="flex-1 px-3.5 py-2.5 text-sm font-mono tracking-widest bg-[#FFFFFF] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleVerifyOtp}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] bg-[#1E6B45] hover:bg-[#175536] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MailCheck className="w-4 h-4" />
                  <span>{isEn ? 'Verify Email' : 'Verifikasi Email'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 2: Change Username & Password */}
      <form onSubmit={handleSaveCredentials} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              {isEn ? 'Account Username' : 'Username Akun'}
            </label>
            <div className="relative">
              <User
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                disabled={!isEmailVerified}
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder={isEn ? 'New username' : 'Username baru'}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:border-[#B5536E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              {isEn
                ? 'New Password (optional)'
                : 'Kata Sandi Baru (opsional)'}
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type={showPass ? 'text' : 'password'}
                disabled={!isEmailVerified}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={
                  isEn
                    ? 'Leave blank to keep current'
                    : 'Kosongkan jika tidak diganti'
                }
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:border-[#B5536E]"
              />
              <button
                type="button"
                disabled={!isEmailVerified}
                onClick={() => setShowPass((prev) => !prev)}
                aria-label={showPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C767F] hover:text-[#2D2226] disabled:opacity-50 cursor-pointer"
              >
                {showPass ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              {isEn ? 'Confirm New Password' : 'Konfirmasi Kata Sandi Baru'}
            </label>
            <div className="relative">
              <KeyRound
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type={showPass ? 'text' : 'password'}
                disabled={!isEmailVerified}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={
                  isEn ? 'Repeat new password' : 'Ulangi kata sandi baru'
                }
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:border-[#B5536E]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#6E5A62]">
            {isEmailVerified
              ? isEn
                ? 'Verification active. Save your new username or password below.'
                : 'Verifikasi aktif. Klik simpan untuk memperbarui kredensial akun Anda.'
              : isEn
                ? 'Complete Step 1 email verification to unlock editing.'
                : 'Selesaikan verifikasi email di atas untuk membuka kolom ubah username & kata sandi.'}
          </p>
          <button
            type="submit"
            disabled={!isEmailVerified || busy}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>
              {busy
                ? isEn
                  ? 'Saving...'
                  : 'Menyimpan...'
                : isEn
                  ? 'Save Account Changes'
                  : 'Simpan Perubahan Akun'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
