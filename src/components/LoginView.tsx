import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { RegisteredAccount } from '../types/library';

interface LoginViewProps {
  accounts: RegisteredAccount[];
  rememberedIdentifier: string;
  onLoginSuccess: (account: RegisteredAccount, rememberMe: boolean) => void;
  onRegisterAccount: (account: RegisteredAccount) => void;
  onResetPassword: (accountId: string, newPassword: string) => void;
}

type AuthMode = 'login' | 'signup' | 'forgot';

export function LoginView({
  accounts,
  rememberedIdentifier,
  onLoginSuccess,
  onRegisterAccount,
  onResetPassword,
}: LoginViewProps) {
  const [mode, setMode] = useState<AuthMode>('login');

  // Login fields
  const [identifier, setIdentifier] = useState(rememberedIdentifier);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(rememberedIdentifier));
  const [showPassword, setShowPassword] = useState(false);

  // Sign up fields
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot password fields
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [verifiedAccount, setVerifiedAccount] =
    useState<RegisteredAccount | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Feedback
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    if (nextMode === 'forgot') {
      setVerifiedAccount(null);
      setForgotIdentifier('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanId || !cleanPass) {
      setErrorMsg('Harap isi username atau email serta kata sandi Anda.');
      return;
    }

    const matched = accounts.find(
      (acc) =>
        (acc.username.toLowerCase() === cleanId ||
          acc.email.toLowerCase() === cleanId) &&
        acc.password === cleanPass
    );

    if (!matched) {
      setErrorMsg('Username, email, atau kata sandi tidak sesuai.');
      return;
    }

    onLoginSuccess(matched, rememberMe);
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanName = regName.trim();
    const cleanUsername = regUsername.trim().toLowerCase().replace(/\s+/g, '');
    const cleanEmail = regEmail.trim().toLowerCase();

    if (!cleanName || !cleanUsername || !cleanEmail || !regPassword) {
      setErrorMsg('Semua kolom pendaftaran wajib diisi.');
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

    const exists = accounts.some(
      (acc) =>
        acc.username.toLowerCase() === cleanUsername ||
        acc.email.toLowerCase() === cleanEmail
    );

    if (exists) {
      setErrorMsg('Username atau email tersebut sudah terdaftar.');
      return;
    }

    const newAccount: RegisteredAccount = {
      id: `usr-${Date.now()}`,
      role: 'user',
      username: cleanUsername,
      email: cleanEmail,
      password: regPassword,
      name: cleanName,
    };

    onRegisterAccount(newAccount);
    setRegName('');
    setRegUsername('');
    setRegEmail('');
    setRegPassword('');
    setRegConfirmPassword('');
    onLoginSuccess(newAccount, true);
  };

  const handleVerifyAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanTarget = forgotIdentifier.trim().toLowerCase();
    if (!cleanTarget) {
      setErrorMsg('Masukkan username atau email yang terdaftar.');
      return;
    }

    const found = accounts.find(
      (acc) =>
        acc.username.toLowerCase() === cleanTarget ||
        acc.email.toLowerCase() === cleanTarget
    );

    if (!found) {
      setErrorMsg('Akun dengan username atau email tersebut tidak ditemukan.');
      return;
    }

    setVerifiedAccount(found);
  };

  const handleConfirmResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!verifiedAccount) return;

    if (newPassword.length < 6) {
      setErrorMsg('Kata sandi baru minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    onResetPassword(verifiedAccount.id, newPassword);
    setIdentifier(verifiedAccount.username);
    setPassword('');
    setMode('login');
    setVerifiedAccount(null);
    setSuccessMsg(
      'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.'
    );
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#FCF2F5] via-[#F8E5EC] to-[#F3D9E3] text-[#2D2226] flex items-center justify-center p-4 sm:p-6">
      {/* Soft Pastel Ambient Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#FFFFFF]/55 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#E8B7C8]/35 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-[430px] bg-[#FFFFFF]/82 backdrop-blur-md border border-[#FFFFFF]/90 rounded-[28px] shadow-[0_24px_60px_-15px_rgba(140,68,92,0.18)] p-7 sm:p-10">
        {/* Top Minimal Emblem & Brand */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-11 h-11 rounded-2xl bg-[#F9E6EC] border border-[#EED2DC] text-[#9E435C] flex items-center justify-center mb-4">
            <BookOpen className="w-5 h-5" />
          </div>

          <h1 className="font-serif text-3xl sm:text-[2.25rem] font-semibold tracking-tight text-[#2D2226] leading-tight">
            {mode === 'login'
              ? 'Selamat Datang'
              : mode === 'signup'
                ? 'Daftar Akun'
                : 'Lupa Kata Sandi'}
          </h1>
          <p className="text-sm text-[#6E5A62] mt-1.5">
            {mode === 'login'
              ? 'Masuk untuk melanjutkan perjalanan membaca di Pustaka Nirmala'
              : mode === 'signup'
                ? 'Buat akun anggota untuk meminjam dan membaca buku daring'
                : verifiedAccount
                  ? `Atur ulang kata sandi untuk akun @${verifiedAccount.username}`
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
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-full shadow-sm transition-colors cursor-pointer"
            >
              <span>Masuk</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-4 text-center text-xs text-[#6E5A62]">
              Belum memiliki akun?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-semibold text-[#9E435C] hover:underline cursor-pointer"
              >
                Daftar
              </button>
            </div>
          </form>
        )}

        {/* SIGN UP FORM */}
        {mode === 'signup' && (
          <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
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
              Pendaftaran langsung tercatat di daftar konfirmasi admin. Fitur
              peminjaman buku aktif setelah akun diaktifkan oleh pustakawan.
            </p>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 mt-1 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-full shadow-sm transition-colors cursor-pointer"
            >
              <span>Daftar Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-3 text-center text-xs text-[#6E5A62]">
              Sudah punya akun?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-[#9E435C] hover:underline cursor-pointer"
              >
                Masuk
              </button>
            </div>
          </form>
        )}

        {/* FORGOT PASSWORD FORM */}
        {mode === 'forgot' && (
          <div className="space-y-4">
            {!verifiedAccount ? (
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
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-full shadow-sm transition-colors cursor-pointer"
                >
                  <span>Lanjutkan</span>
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
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-full shadow-sm transition-colors cursor-pointer"
                >
                  <span>Simpan Kata Sandi Baru</span>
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
                <span>Kembali ke halaman masuk</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
