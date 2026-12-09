import { useState } from 'react';
import { Check, Save, ShieldCheck } from 'lucide-react';
import { AdminProfile } from '../types/library';
import { formatDateId } from '../utils/formatters';

interface AdminProfileViewProps {
  profile: AdminProfile;
  totalBooksCount: number;
  totalLoansHandled: number;
  totalMembersCount: number;
  onSaveProfile: (next: AdminProfile) => void;
}

export function AdminProfileView({
  profile,
  totalBooksCount,
  totalLoansHandled,
  totalMembersCount,
  onSaveProfile,
}: AdminProfileViewProps) {
  const [form, setForm] = useState<AdminProfile>(profile);
  const [savedFlag, setSavedFlag] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(form);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Staff Identity Card */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-gradient-to-br from-[#F6DCE5] via-[#FDF5F7] to-[#EDD0DB] border border-[#E2BAC8] rounded-2xl p-6 text-[#2D2226]">
          <div className="flex items-center justify-between mb-6">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#783447]">
              <ShieldCheck className="w-4 h-4" />
              Kartu Tugas Pustakawan
            </span>
            <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-[#FFFFFF]/85 text-[#783447] tabular-nums">
              {profile.staffCode}
            </span>
          </div>

          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#7D3148] text-[#FFFFFF] font-serif text-2xl font-semibold flex items-center justify-center shrink-0">
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-serif text-2xl font-semibold truncate">
                {profile.name}
              </p>
              <p className="text-xs text-[#6E5A62] truncate">
                {profile.roleTitle}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-[#E2BAC8] text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#7E656E]">Divisi</span>
              <span className="font-medium text-[#2D2226]">
                {profile.department}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7E656E]">Jadwal Tugas</span>
              <span className="font-medium text-[#2D2226]">
                {profile.shiftSchedule}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7E656E]">Mulai Bertugas</span>
              <span className="font-medium text-[#2D2226] tabular-nums">
                {formatDateId(profile.joinedAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5 grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="font-serif text-2xl font-semibold text-[#2D2226] tabular-nums">
              {totalBooksCount}
            </p>
            <p className="text-[11px] text-[#6E5A62] mt-0.5">Judul Dikelola</p>
          </div>
          <div className="border-x border-[#F2E3E8]">
            <p className="font-serif text-2xl font-semibold text-[#2D2226] tabular-nums">
              {totalLoansHandled}
            </p>
            <p className="text-[11px] text-[#6E5A62] mt-0.5">Sirkulasi</p>
          </div>
          <div>
            <p className="font-serif text-2xl font-semibold text-[#2D2226] tabular-nums">
              {totalMembersCount}
            </p>
            <p className="text-[11px] text-[#6E5A62] mt-0.5">Anggota</p>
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
              Profil Pustakawan
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              Kelola informasi identitas dan jadwal layanan pengelola perpustakaan.
            </p>
          </div>
          {savedFlag && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E6B45]">
              <Check className="w-4 h-4" />
              Tersimpan
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              Nama Lengkap Pustakawan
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
              Kode Staf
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
              Jabatan
            </label>
            <input
              type="text"
              required
              value={form.roleTitle}
              onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              Divisi Layanan
            </label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              Email Dinas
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
              Nomor Telepon / Ekstensi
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
            Jadwal Tugas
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
            Deskripsi Tugas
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
            <span>Simpan Profil Admin</span>
          </button>
        </div>
      </form>
    </div>
  );
}
