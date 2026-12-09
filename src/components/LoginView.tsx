import { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { HERO_LIBRARY_IMAGE } from '../data/books';
import { AppRole } from '../types/library';

interface LoginViewProps {
  onLoginSuccess: (role: AppRole, username: string) => void;
}

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [selectedPortal, setSelectedPortal] = useState<AppRole>('user');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePortalSwitch = (role: AppRole) => {
    setSelectedPortal(role);
    setErrorMsg(null);
  };

  const handleQuickFill = (role: AppRole) => {
    setSelectedPortal(role);
    setErrorMsg(null);
    if (role === 'admin') {
      setUsername('pustakawan');
      setPassword('pustakawan');
    } else {
      setUsername('pemustaka');
      setPassword('pemustaka');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanUser || !cleanPass) {
      setErrorMsg('Harap masukkan username dan kata sandi terlebih dahulu.');
      return;
    }

    if (selectedPortal === 'admin') {
      if (cleanUser === 'pustakawan' && cleanPass === 'pustakawan') {
        onLoginSuccess('admin', 'pustakawan');
        return;
      }
      if (cleanUser === 'pemustaka' && cleanPass === 'pemustaka') {
        setErrorMsg(
          'Akun ini terdaftar sebagai Pemustaka. Silakan pilih tab Portal Pengguna di atas.'
        );
        return;
      }
      setErrorMsg(
        'Username atau kata sandi Admin tidak sesuai. Gunakan username dan kata sandi pustakawan.'
      );
      return;
    }

    if (cleanUser === 'pemustaka' && cleanPass === 'pemustaka') {
      onLoginSuccess('user', 'pemustaka');
      return;
    }
    if (cleanUser === 'pustakawan' && cleanPass === 'pustakawan') {
      setErrorMsg(
        'Akun ini terdaftar sebagai Pustakawan. Silakan pilih tab Portal Admin di atas.'
      );
      return;
    }
    setErrorMsg(
      'Username atau kata sandi Pengguna tidak sesuai. Gunakan username dan kata sandi pemustaka.'
    );
  };

  return (
    <div className="min-h-screen bg-[#FDF9FA] text-[#2D2226] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl bg-[#FFFFFF] border border-[#EEDCE2] rounded-3xl shadow-[0_20px_50px_-20px_rgba(140,68,92,0.18)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Editorial Visual Panel */}
        <div className="lg:col-span-6 bg-[#FAF2F4] p-7 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#EEDCE2]">
          <div>
            <p className="font-serif text-3xl font-semibold tracking-tight text-[#2D2226]">
              Pustaka Nirmala
            </p>
            <p className="text-xs font-medium tracking-widest uppercase text-[#9A5268] mt-1.5">
              Sistem Perpustakaan Digital Terpadu
            </p>
          </div>

          <div className="my-7 overflow-hidden rounded-2xl border border-[#EEDCE2] bg-[#F5E4EA] aspect-[16/10] relative">
            <img
              src={HERO_LIBRARY_IMAGE}
              alt="Ruang baca perpustakaan digital Pustaka Nirmala"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#5C293A]/25 via-transparent to-transparent"
            />
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#2D2226] leading-snug editorial-balance">
              {selectedPortal === 'user'
                ? 'Ruang Baca Koleksi, Pinjaman, dan Riwayat Literasi.'
                : 'Panel Pengelolaan Sirkulasi, Koleksi, dan Layanan Anggota.'}
            </h1>
            <p className="text-sm text-[#6E5A62] leading-relaxed">
              {selectedPortal === 'user'
                ? 'Masuk sebagai pemustaka untuk membaca buku daring, menyimpan rak favorit, meminjam buku, dan memantau riwayat bacaan.'
                : 'Masuk sebagai pustakawan untuk mengelola inventaris buku, menyetujui peminjaman, mencatat pengembalian, serta mengelola denda anggota.'}
            </p>
          </div>
        </div>

        {/* Right Login Form Panel */}
        <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="mb-7">
            <p className="text-xs font-medium tracking-widest uppercase text-[#8C767F] mb-2">
              Pilih Portal Akses
            </p>
            <div
              role="tablist"
              aria-label="Pilih portal masuk"
              className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#F6E9ED] rounded-2xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedPortal === 'user'}
                onClick={() => handlePortalSwitch('user')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                  selectedPortal === 'user'
                    ? 'bg-[#FFFFFF] text-[#2D2226] shadow-xs'
                    : 'text-[#6E5A62] hover:text-[#2D2226]'
                }`}
              >
                <User className="w-4 h-4 text-[#B5536E]" />
                <span>Pengguna</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={selectedPortal === 'admin'}
                onClick={() => handlePortalSwitch('admin')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                  selectedPortal === 'admin'
                    ? 'bg-[#FFFFFF] text-[#2D2226] shadow-xs'
                    : 'text-[#6E5A62] hover:text-[#2D2226]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-[#7D3148]" />
                <span>Admin</span>
              </button>
            </div>
          </div>

          <div className="mb-6">
            <h2 className="font-serif text-3xl font-semibold text-[#2D2226]">
              {selectedPortal === 'user' ? 'Masuk Pemustaka' : 'Masuk Pustakawan'}
            </h2>
            <p className="text-sm text-[#6E5A62] mt-1">
              {selectedPortal === 'user'
                ? 'Gunakan akun pemustaka untuk mengakses layanan membaca dan peminjaman.'
                : 'Gunakan akun pustakawan untuk membuka dasbor kendali perpustakaan.'}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 px-4 py-3 text-sm text-[#A62639] bg-[#FDE8EA] border border-[#F5C6CC] rounded-xl"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-semibold tracking-wider uppercase text-[#6E5A62] mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User
                  aria-hidden="true"
                  className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={
                    selectedPortal === 'admin'
                      ? 'Masukkan username pustakawan'
                      : 'Masukkan username pemustaka'
                  }
                  className="w-full pl-10 pr-4 py-3 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:border-[#B5536E] focus:ring-1 focus:ring-[#B5536E]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold tracking-wider uppercase text-[#6E5A62] mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-10 pr-11 py-3 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] placeholder:text-[#9A848D] focus:outline-none focus:border-[#B5536E] focus:ring-1 focus:ring-[#B5536E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#8C767F] hover:text-[#2D2226] rounded-lg cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-5 text-sm font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl transition-colors cursor-pointer"
            >
              {selectedPortal === 'admin'
                ? 'Masuk ke Panel Admin'
                : 'Masuk ke Portal Pengguna'}
            </button>
          </form>

          {/* Demo Credentials Helper */}
          <div className="mt-7 pt-6 border-t border-[#F2E3E8]">
            <p className="text-xs font-medium text-[#8C767F] mb-3">
              Akses Cepat Akun Demo:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickFill('user')}
                className="text-left p-3 rounded-xl bg-[#FAF2F4] hover:bg-[#F4E2E8] border border-[#EEDCE2] transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#2D2226]">
                  Portal Pengguna
                </p>
                <p className="font-mono text-[11px] text-[#6E5A62] mt-0.5">
                  pemustaka / pemustaka
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('admin')}
                className="text-left p-3 rounded-xl bg-[#FAF2F4] hover:bg-[#F4E2E8] border border-[#EEDCE2] transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#2D2226]">
                  Portal Admin
                </p>
                <p className="font-mono text-[11px] text-[#6E5A62] mt-0.5">
                  pustakawan / pustakawan
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
