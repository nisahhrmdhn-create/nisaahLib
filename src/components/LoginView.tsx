import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  UserCheck,
} from 'lucide-react';
import {
  apiAdminSignup,
  apiFetchAdminCaptcha,
  apiForgotReset,
  apiForgotVerify,
  apiLogin,
  apiSendAdminSignupOtp,
  apiSignup,
  apiVerifyAdminSignupOtp,
  AuthSuccessResponse,
} from '../services/libraryApi';
import type { AdminTier } from '../types/library';

interface LoginViewProps {
  rememberedIdentifier: string;
  noticeMessage?: string | null;
  onAuthSuccess: (
    res: AuthSuccessResponse,
    rememberMe: boolean,
    identifier: string
  ) => void;
}

type AuthMode = 'login' | 'signup-user' | 'signup-admin' | 'forgot';

interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  barColor: string;
  textColor: string;
  checks: {
    minLength: boolean;
    mixedCase: boolean;
    hasDigit: boolean;
    hasSymbol: boolean;
  };
}

function evaluatePasswordStrength(pw: string): PasswordStrengthResult {
  const checks = {
    minLength: pw.length >= 8,
    mixedCase: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
    hasDigit: /[0-9]/.test(pw),
    hasSymbol: /[^A-Za-z0-9]/.test(pw),
  };

  let points = 0;
  if (pw.length >= 8) points += 1;
  if (pw.length >= 12) points += 1;
  if (checks.mixedCase) points += 1;
  if (checks.hasDigit) points += 1;
  if (checks.hasSymbol) points += 1;

  if (!pw) {
    return {
      score: 0,
      label: 'Belum diisi',
      barColor: 'bg-[#EEDCE2]',
      textColor: 'text-[#8C767F]',
      checks,
    };
  }
  if (points <= 1 || pw.length < 8) {
    return {
      score: 1,
      label: 'Lemah',
      barColor: 'bg-[#C43C4F]',
      textColor: 'text-[#A62639]',
      checks,
    };
  }
  if (points === 2) {
    return {
      score: 2,
      label: 'Cukup',
      barColor: 'bg-[#D97706]',
      textColor: 'text-[#9A5513]',
      checks,
    };
  }
  if (points === 3 || points === 4) {
    return {
      score: 3,
      label: 'Kuat',
      barColor: 'bg-[#2E8555]',
      textColor: 'text-[#1E6B45]',
      checks,
    };
  }
  return {
    score: 4,
    label: 'Sangat Kuat',
    barColor: 'bg-[#1E6B45]',
    textColor: 'text-[#1E6B45]',
    checks,
  };
}

const ADMIN_TIERS: {
  id: AdminTier;
  title: string;
  desc: string;
}[] = [
  {
    id: 'admin_konten',
    title: 'Admin Konten',
    desc: 'Kurasi buku, naskah & katalog',
  },
  {
    id: 'admin_keuangan',
    title: 'Admin Keuangan',
    desc: 'Sirkulasi, denda & pembayaran',
  },
  {
    id: 'super_admin',
    title: 'Super Admin',
    desc: 'Akses penuh & token undangan',
  },
];

export function LoginView({
  rememberedIdentifier,
  noticeMessage,
  onAuthSuccess,
}: LoginViewProps) {
  const [mode, setMode] = useState<AuthMode>('login');

  // Login fields
  const [identifier, setIdentifier] = useState(rememberedIdentifier);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(rememberedIdentifier));
  const [showPassword, setShowPassword] = useState(false);

  // Member Sign Up fields
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Admin Sign Up fields
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminTier, setAdminTier] = useState<AdminTier>('admin_konten');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminInviteCode, setAdminInviteCode] = useState('');
  const [showInviteInput, setShowInviteInput] = useState(false);

  // Admin Verification: OTP + CAPTCHA
  const [otpToken, setOtpToken] = useState('');
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [verifiedEmailToken, setVerifiedEmailToken] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [captchaQuestion, setCaptchaQuestion] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [loadingCaptcha, setLoadingCaptcha] = useState(false);

  // Forgot password fields
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [verifiedReset, setVerifiedReset] = useState<{
    username: string;
    resetToken: string;
  } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(
    noticeMessage ?? null
  );

  const adminPasswordStrength = useMemo(
    () => evaluatePasswordStrength(adminPassword),
    [adminPassword]
  );

  const loadAdminCaptcha = useCallback(async () => {
    setLoadingCaptcha(true);
    try {
      const challenge = await apiFetchAdminCaptcha();
      setCaptchaQuestion(challenge.question);
      setCaptchaToken(challenge.captchaToken);
      setCaptchaAnswer('');
    } catch {
      setCaptchaQuestion('');
      setCaptchaToken('');
    } finally {
      setLoadingCaptcha(false);
    }
  }, []);

  useEffect(() => {
    if (mode === 'signup-admin' && !captchaToken) {
      void loadAdminCaptcha();
    }
  }, [mode, captchaToken, loadAdminCaptcha]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    if (nextMode === 'forgot') {
      setVerifiedReset(null);
      setForgotIdentifier('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
    if (nextMode === 'signup-admin') {
      void loadAdminCaptcha();
    }
  };

  const handleAdminEmailChange = (val: string) => {
    setAdminEmail(val);
    if (otpToken || verifiedEmailToken || otpPreview) {
      setOtpToken('');
      setVerifiedEmailToken('');
      setOtpPreview(null);
      setOtpInput('');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanId || !cleanPass) {
      setErrorMsg('Harap isi username atau email serta kata sandi Anda.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiLogin(cleanId, cleanPass);
      onAuthSuccess(res, rememberMe, res.currentAccount.username);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Username, email, atau kata sandi tidak sesuai.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMemberSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanName = regName.trim();
    const cleanUsername = regUsername.trim().toLowerCase().replace(/\s+/g, '');
    const cleanEmail = regEmail.trim().toLowerCase();

    if (!cleanName || !cleanUsername || !cleanEmail || !regPassword) {
      setErrorMsg('Semua kolom pendaftaran pemustaka wajib diisi.');
      return;
    }

    if (cleanUsername.length < 4) {
      setErrorMsg('Username minimal terdiri dari 4 karakter.');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiSignup({
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        password: regPassword,
      });
      setRegName('');
      setRegUsername('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');
      onAuthSuccess(res, true, res.currentAccount.username);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Pendaftaran gagal. Silakan coba kembali.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendAdminOtp = async () => {
    setErrorMsg(null);
    const cleanEmail = adminEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Masukkan alamat email kerja admin yang valid terlebih dahulu.');
      return;
    }

    setSendingOtp(true);
    try {
      const res = await apiSendAdminSignupOtp(cleanEmail);
      setOtpToken(res.otpToken);
      setOtpPreview(res.previewCode);
      setVerifiedEmailToken('');
      setOtpInput('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengirim OTP verifikasi email.'
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyAdminOtp = async () => {
    setErrorMsg(null);
    const cleanEmail = adminEmail.trim().toLowerCase();
    const cleanOtp = otpInput.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setErrorMsg('Masukkan 6 digit kode OTP email admin.');
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await apiVerifyAdminSignupOtp({
        email: cleanEmail,
        otp: cleanOtp,
        otpToken,
      });
      setVerifiedEmailToken(res.verifiedEmailToken);
      setOtpPreview(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Kode OTP tidak sesuai.'
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleAdminSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanName = adminName.trim();
    const cleanEmail = adminEmail.trim().toLowerCase();
    const cleanUsername = adminUsername.trim().toLowerCase().replace(/\s+/g, '');

    if (!cleanName || !cleanEmail || !cleanUsername || !adminPassword) {
      setErrorMsg('Lengkapi nama lengkap, email kerja, username, dan kata sandi.');
      return;
    }
    if (cleanUsername.length < 4) {
      setErrorMsg('Username admin minimal terdiri dari 4 karakter tanpa spasi.');
      return;
    }
    if (
      adminPassword.length < 8 ||
      !/[A-Za-z]/.test(adminPassword) ||
      !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(adminPassword)
    ) {
      setErrorMsg(
        'Kata sandi admin minimal 8 karakter dengan kombinasi huruf serta angka/simbol.'
      );
      return;
    }
    if (adminPassword !== adminConfirmPassword) {
      setErrorMsg('Konfirmasi kata sandi admin tidak cocok.');
      return;
    }
    if (!adminInviteCode.trim()) {
      setErrorMsg('Masukkan Kode Undangan / Token Akses Admin.');
      return;
    }
    if (!verifiedEmailToken) {
      setErrorMsg('Verifikasi email kerja dengan kode OTP terlebih dahulu.');
      return;
    }
    if (!captchaToken || !captchaAnswer.trim()) {
      setErrorMsg('Selesaikan tantangan CAPTCHA terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiAdminSignup({
        name: cleanName,
        email: cleanEmail,
        username: cleanUsername,
        password: adminPassword,
        adminTier,
        inviteCode: adminInviteCode.trim(),
        captchaToken,
        captchaAnswer: captchaAnswer.trim(),
        verifiedEmailToken,
      });
      setAdminName('');
      setAdminEmail('');
      setAdminUsername('');
      setAdminPassword('');
      setAdminConfirmPassword('');
      setAdminInviteCode('');
      setOtpToken('');
      setVerifiedEmailToken('');
      setOtpPreview(null);
      setCaptchaAnswer('');
      onAuthSuccess(res, true, res.currentAccount.username);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Pendaftaran admin gagal. Periksa token akses atau verifikasi Anda.'
      );
      void loadAdminCaptcha();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanTarget = forgotIdentifier.trim().toLowerCase();
    if (!cleanTarget) {
      setErrorMsg('Masukkan username atau email yang terdaftar.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await apiForgotVerify(cleanTarget);
      setVerifiedReset(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Akun dengan username atau email tersebut tidak ditemukan.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!verifiedReset) return;

    if (newPassword.length < 6) {
      setErrorMsg('Kata sandi baru minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiForgotReset(verifiedReset.resetToken, newPassword);
      setIdentifier(res.username);
      setPassword('');
      setMode('login');
      setVerifiedReset(null);
      setSuccessMsg(
        'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui kata sandi. Silakan coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAdminPortal = mode === 'signup-admin';
  const isSignupPortal = mode === 'signup-user' || mode === 'signup-admin';

  return (
    <div
      className={`min-h-screen relative overflow-hidden text-[#2D2226] flex items-center justify-center px-4 py-8 sm:px-6 sm:py-10 transition-colors ${
        isAdminPortal
          ? 'bg-gradient-to-br from-[#FAF0F3] via-[#F2DDE4] to-[#EBD0D9]'
          : 'bg-gradient-to-br from-[#FCF2F5] via-[#F8E5EC] to-[#F3D9E3]'
      }`}
    >
      {/* Soft Pastel Ambient Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#FFFFFF]/55 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#E8B7C8]/35 blur-3xl"
      />

      <div
        className={`relative z-10 w-full ${
          isAdminPortal ? 'max-w-[560px]' : 'max-w-[440px]'
        } bg-[#FFFFFF]/88 backdrop-blur-md border border-[#FFFFFF]/95 rounded-[28px] shadow-[0_24px_60px_-15px_rgba(140,68,92,0.18)] p-6 sm:p-9 transition-all`}
      >
        {/* 2-Portal Switcher when registering */}
        {isSignupPortal && (
          <div
            role="tablist"
            aria-label="Pilih Portal Pendaftaran"
            className="grid grid-cols-2 gap-2 p-1.5 mb-6 bg-[#FAF2F4] border border-[#EEDCE2] rounded-2xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup-user'}
              onClick={() => switchMode('signup-user')}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                mode === 'signup-user'
                  ? 'bg-[#B5536E] text-[#FFFFFF] shadow-xs'
                  : 'text-[#6E5A62] hover:text-[#2D2226] hover:bg-[#FFFFFF]/70'
              }`}
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Portal Pemustaka</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup-admin'}
              onClick={() => switchMode('signup-admin')}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                mode === 'signup-admin'
                  ? 'bg-[#7D3148] text-[#FFFFFF] shadow-xs'
                  : 'text-[#6E5A62] hover:text-[#2D2226] hover:bg-[#FFFFFF]/70'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Portal Admin</span>
            </button>
          </div>
        )}

        {/* Top Emblem & Brand */}
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-3.5 border ${
              isAdminPortal
                ? 'bg-[#F5E1E8] border-[#DFBCC9] text-[#7D3148]'
                : 'bg-[#F9E6EC] border-[#EED2DC] text-[#9E435C]'
            }`}
          >
            {isAdminPortal ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <BookOpen className="w-5 h-5" />
            )}
          </div>

          <h1 className="font-serif text-3xl sm:text-[2.15rem] font-semibold tracking-tight text-[#2D2226] leading-tight">
            {mode === 'login'
              ? 'Selamat Datang'
              : mode === 'signup-user'
                ? 'Daftar Akun Pemustaka'
                : mode === 'signup-admin'
                  ? 'Registrasi Portal Admin'
                  : 'Lupa Kata Sandi'}
          </h1>
          <p className="text-sm text-[#6E5A62] mt-1.5 max-w-md">
            {mode === 'login'
              ? 'Masuk sebagai Pemustaka atau Pustakawan Admin di Pustaka Nirmala'
              : mode === 'signup-user'
                ? 'Buat akun anggota untuk meminjam dan membaca buku daring'
                : mode === 'signup-admin'
                  ? 'Pendaftaran khusus staf perpustakaan dengan token akses, verifikasi email OTP, dan CAPTCHA'
                  : verifiedReset
                    ? `Atur ulang kata sandi untuk akun @${verifiedReset.username}`
                    : 'Masukkan username atau email yang terdaftar'}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 px-4 py-3 text-xs sm:text-sm text-[#A62639] bg-[#FDE8EA] border border-[#F5C6CC] rounded-xl text-center"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mb-5 px-4 py-3 text-xs sm:text-sm text-[#1E6B45] bg-[#E6F4EC] border border-[#C5E4D2] rounded-xl flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* LOGIN FORM */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                autoComplete="username"
                aria-label="Username atau Email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Username atau Email"
                className="w-full pl-11 pr-4 py-3.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E] focus:ring-1 focus:ring-[#B5536E] transition-colors"
              />
            </div>

            <div className="relative">
              <Lock
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                aria-label="Kata Sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kata Sandi"
                className="w-full pl-11 pr-11 py-3.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E] focus:ring-1 focus:ring-[#B5536E] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#8C767F] hover:text-[#2D2226] rounded-lg cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5 pb-1">
              <label className="inline-flex items-center gap-2 text-[#6E5A62] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-[#B5536E] rounded cursor-pointer"
                />
                <span>Ingat Saya</span>
              </label>

              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="font-medium text-[#9E435C] hover:underline cursor-pointer"
              >
                Lupa Kata Sandi?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] disabled:opacity-60 rounded-full shadow-sm transition-colors cursor-pointer"
            >
              <span>{isSubmitting ? 'Memproses...' : 'Masuk'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-4 border-t border-[#F2E3E8] space-y-2.5">
              <p className="text-center text-xs text-[#6E5A62]">
                Belum memiliki akun? Pilih portal pendaftaran:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => switchMode('signup-user')}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-[#9E435C] bg-[#FAF2F4] hover:bg-[#F5E4EA] border border-[#EEDCE2] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Daftar Pemustaka</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup-admin')}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Daftar Admin</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* MEMBER SIGN UP FORM (PORTAL PEMUSTAKA) */}
        {mode === 'signup-user' && (
          <form onSubmit={handleMemberSignUpSubmit} className="space-y-3.5">
            <div className="relative">
              <User
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                aria-label="Nama Lengkap"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Nama Lengkap"
                className="w-full pl-11 pr-4 py-3 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E]"
              />
            </div>

            <div className="relative">
              <User
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                aria-label="Username"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="Username (tanpa spasi)"
                className="w-full pl-11 pr-4 py-3 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E]"
              />
            </div>

            <div className="relative">
              <Mail
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="email"
                aria-label="Alamat Email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="Alamat Email"
                className="w-full pl-11 pr-4 py-3 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E]"
              />
            </div>

            <div className="relative">
              <Lock
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type={showRegPassword ? 'text' : 'password'}
                aria-label="Kata Sandi"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Kata Sandi (min. 6 karakter)"
                className="w-full pl-11 pr-11 py-3 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E]"
              />
              <button
                type="button"
                onClick={() => setShowRegPassword((prev) => !prev)}
                aria-label={
                  showRegPassword ? 'Sembunyikan sandi' : 'Lihat sandi'
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#8C767F] hover:text-[#2D2226] rounded-lg cursor-pointer"
              >
                {showRegPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="relative">
              <Lock
                aria-hidden="true"
                className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type={showRegPassword ? 'text' : 'password'}
                aria-label="Konfirmasi Kata Sandi"
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                placeholder="Ulangi Kata Sandi"
                className="w-full pl-11 pr-4 py-3 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E]"
              />
            </div>

            <p className="text-[11px] leading-relaxed text-[#6E5A62] bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl px-3.5 py-2.5 text-center">
              Pendaftaran langsung tersinkron di semua perangkat dan masuk ke
              daftar konfirmasi admin. Fitur peminjaman buku aktif setelah akun
              diaktifkan oleh pustakawan.
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 mt-1 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] disabled:opacity-60 rounded-full shadow-sm transition-colors cursor-pointer"
            >
              <span>
                {isSubmitting ? 'Mendaftarkan...' : 'Daftar sebagai Pemustaka'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-3 text-center text-xs text-[#6E5A62]">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 font-semibold text-[#9E435C] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Halaman Login</span>
              </button>
            </div>
          </form>
        )}

        {/* ADMIN SIGN UP FORM (PORTAL ADMIN) */}
        {mode === 'signup-admin' && (
          <form onSubmit={handleAdminSignUpSubmit} className="space-y-4">
            {/* 1. Identitas & Akun */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7D3148]">
                1. Identitas &amp; Akun Admin
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <User
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="text"
                    aria-label="Nama Lengkap Admin"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#7D3148]"
                  />
                </div>

                <div className="relative">
                  <User
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="text"
                    aria-label="Username Admin"
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    placeholder="Username (tanpa spasi)"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#7D3148]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Mail
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="email"
                    aria-label="Email Kerja atau Resmi"
                    value={adminEmail}
                    onChange={(e) => handleAdminEmailChange(e.target.value)}
                    placeholder="Email kerja / resmi (mis. staf@pustaka.id)"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#7D3148]"
                  />
                </div>

                <button
                  type="button"
                  disabled={sendingOtp || Boolean(verifiedEmailToken)}
                  onClick={handleSendAdminOtp}
                  className={`px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    verifiedEmailToken
                      ? 'bg-[#E6F4EC] border-[#C5E4D2] text-[#1E6B45]'
                      : 'bg-[#FAF2F4] hover:bg-[#F3E2E8] border-[#DFBCC9] text-[#7D3148]'
                  }`}
                >
                  {verifiedEmailToken
                    ? 'Email Terverifikasi'
                    : sendingOtp
                      ? 'Mengirim...'
                      : otpToken
                        ? 'Kirim Ulang OTP'
                        : 'Kirim OTP Email'}
                </button>
              </div>

              {otpToken && !verifiedEmailToken && (
                <div className="p-3 bg-[#FAF2F4] border border-[#EEDCE2] rounded-xl space-y-2.5">
                  {otpPreview && (
                    <p className="text-[11px] text-[#6E5A62] leading-relaxed">
                      Kode OTP verifikasi email admin:{' '}
                      <strong className="font-mono text-xs text-[#7D3148]">
                        {otpPreview}
                      </strong>
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) =>
                        setOtpInput(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="Masukkan 6 digit OTP"
                      aria-label="Kode OTP Email Admin"
                      className="flex-1 px-3 py-2 text-sm font-mono tracking-widest bg-[#FFFFFF] border border-[#EEDCE2] rounded-lg focus:outline-none focus:border-[#7D3148]"
                    />
                    <button
                      type="button"
                      disabled={verifyingOtp}
                      onClick={handleVerifyAdminOtp}
                      className="px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {verifyingOtp ? 'Memeriksa...' : 'Verifikasi OTP'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Pilihan Peran / Tingkatan Akses */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7D3148]">
                2. Pilihan Peran / Tingkatan Akses
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ADMIN_TIERS.map((tier) => {
                  const active = adminTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setAdminTier(tier.id)}
                      className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FAF2F4] border-[#7D3148] ring-1 ring-[#7D3148]'
                          : 'bg-[#FFFFFF] border-[#EEDCE2] hover:bg-[#FDF9FA]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#2D2226]">
                        {tier.title}
                      </p>
                      <p className="text-[11px] text-[#6E5A62] mt-0.5 leading-snug">
                        {tier.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Keamanan Kata Sandi + Indikator Kekuatan */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7D3148]">
                3. Keamanan Kata Sandi
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    aria-label="Kata Sandi Admin"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Kata Sandi (min. 8 kar)"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#7D3148]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword((prev) => !prev)}
                    aria-label={
                      showAdminPassword ? 'Sembunyikan sandi' : 'Lihat sandi'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C767F] hover:text-[#2D2226] rounded-lg cursor-pointer"
                  >
                    {showAdminPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    aria-label="Konfirmasi Kata Sandi Admin"
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    placeholder="Konfirmasi Kata Sandi"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#7D3148]"
                  />
                </div>
              </div>

              {/* Password Strength Indicator */}
              <div className="p-3 bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#6E5A62] font-medium">
                    Kekuatan Sandi
                  </span>
                  <span
                    className={`font-semibold ${adminPasswordStrength.textColor}`}
                  >
                    {adminPasswordStrength.label}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="grid grid-cols-4 gap-1.5 h-1.5"
                >
                  {[1, 2, 3, 4].map((seg) => (
                    <div
                      key={seg}
                      className={`rounded-full transition-colors ${
                        adminPasswordStrength.score >= seg
                          ? adminPasswordStrength.barColor
                          : 'bg-[#EEDCE2]'
                      }`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-[#6E5A62]">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      adminPasswordStrength.checks.minLength
                        ? 'text-[#1E6B45] font-medium'
                        : ''
                    }`}
                  >
                    <Check className="w-3 h-3 shrink-0" />
                    <span>Min. 8 karakter</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      adminPasswordStrength.checks.mixedCase
                        ? 'text-[#1E6B45] font-medium'
                        : ''
                    }`}
                  >
                    <Check className="w-3 h-3 shrink-0" />
                    <span>Huruf besar &amp; kecil</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      adminPasswordStrength.checks.hasDigit
                        ? 'text-[#1E6B45] font-medium'
                        : ''
                    }`}
                  >
                    <Check className="w-3 h-3 shrink-0" />
                    <span>Mengandung angka</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      adminPasswordStrength.checks.hasSymbol
                        ? 'text-[#1E6B45] font-medium'
                        : ''
                    }`}
                  >
                    <Check className="w-3 h-3 shrink-0" />
                    <span>Simbol / karakter khusus</span>
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Verifikasi Kode Akses & CAPTCHA */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7D3148]">
                4. Token Undangan &amp; CAPTCHA Keamanan
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-start">
                <div>
                  <div className="relative">
                    <KeyRound
                      aria-hidden="true"
                      className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type={showInviteInput ? 'text' : 'password'}
                      aria-label="Kode Undangan atau Token Admin"
                      value={adminInviteCode}
                      onChange={(e) => setAdminInviteCode(e.target.value)}
                      placeholder="Token Undangan Admin"
                      className="w-full pl-10 pr-10 py-2.5 text-sm font-mono bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:font-sans placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#7D3148]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowInviteInput((prev) => !prev)}
                      aria-label={
                        showInviteInput
                          ? 'Sembunyikan token undangan'
                          : 'Lihat token undangan'
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C767F] hover:text-[#2D2226] rounded-lg cursor-pointer"
                    >
                      {showInviteInput ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-[#6E5A62] mt-1 leading-snug">
                    Minta token aktif dari Super Admin di Pengaturan Admin.
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <div className="px-3 py-2.5 bg-[#F5E7EC] border border-[#DFBCC9] rounded-xl font-mono text-xs font-semibold text-[#7D3148] whitespace-nowrap select-none">
                      {loadingCaptcha
                        ? '...'
                        : captchaQuestion || 'Muat ulang'}
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Jawaban CAPTCHA"
                      value={captchaAnswer}
                      onChange={(e) =>
                        setCaptchaAnswer(e.target.value.replace(/[^0-9-]/g, ''))
                      }
                      placeholder="Hasil"
                      className="w-full min-w-0 px-3 py-2.5 text-sm font-mono bg-[#FAF4F6] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:font-sans placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#7D3148]"
                    />
                    <button
                      type="button"
                      onClick={() => void loadAdminCaptcha()}
                      aria-label="Muat ulang CAPTCHA"
                      className="p-2.5 rounded-xl bg-[#FAF4F6] hover:bg-[#F3E2E8] border border-[#EEDCE2] text-[#6E5A62] cursor-pointer shrink-0"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${loadingCaptcha ? 'animate-spin' : ''}`}
                      />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#6E5A62] mt-1 leading-snug">
                    Verifikasi CAPTCHA anti-otomasi.
                  </p>
                </div>
              </div>
            </div>

            {/* 5. Tombol Aksi & Navigasi */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] disabled:opacity-60 rounded-full shadow-sm transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSubmitting ? 'Memverifikasi...' : 'Daftar sebagai Admin'}
              </span>
            </button>

            <div className="pt-2 text-center text-xs text-[#6E5A62]">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 font-semibold text-[#7D3148] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Halaman Login</span>
              </button>
            </div>
          </form>
        )}

        {/* FORGOT PASSWORD FORM */}
        {mode === 'forgot' && (
          <div className="space-y-4">
            {!verifiedReset ? (
              <form onSubmit={handleVerifyAccount} className="space-y-4">
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="text"
                    aria-label="Username atau Email Terdaftar"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="Masukkan username atau email"
                    className="w-full pl-11 pr-4 py-3.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] disabled:opacity-60 rounded-full shadow-sm transition-colors cursor-pointer"
                >
                  <span>{isSubmitting ? 'Memeriksa...' : 'Lanjutkan'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmResetPassword} className="space-y-3.5">
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="password"
                    aria-label="Kata Sandi Baru"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Kata Sandi Baru (min. 6 karakter)"
                    className="w-full pl-11 pr-4 py-3.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E]"
                  />
                </div>

                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C767F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="password"
                    aria-label="Konfirmasi Kata Sandi Baru"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Konfirmasi Kata Sandi Baru"
                    className="w-full pl-11 pr-4 py-3.5 text-sm bg-[#FAF4F6] border border-[#EEDCE2] rounded-2xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#B5536E]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] disabled:opacity-60 rounded-full shadow-sm transition-colors cursor-pointer"
                >
                  <span>
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
                  </span>
                </button>
              </form>
            )}

            <div className="pt-3 text-center">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E5A62] hover:text-[#2D2226] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Halaman Login</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
