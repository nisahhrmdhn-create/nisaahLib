import { useState } from 'react';
import { Check, RotateCcw, Save } from 'lucide-react';
import { LibraryPolicySettings } from '../types/library';

interface AdminSettingsViewProps {
  policy: LibraryPolicySettings;
  onSavePolicy: (next: LibraryPolicySettings) => void;
  onResetAllData: () => void;
}

export function AdminSettingsView({
  policy,
  onSavePolicy,
  onResetAllData,
}: AdminSettingsViewProps) {
  const [policyForm, setPolicyForm] = useState<LibraryPolicySettings>(policy);
  const [savedFlag, setSavedFlag] = useState(false);

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePolicy(policyForm);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2500);
  };

  return (
    <form onSubmit={handleSaveAll} className="max-w-4xl space-y-6">
      <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between border-b border-[#F2E3E8] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
              Kebijakan Peminjaman & Denda
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              Perubahan aturan berlaku langsung pada seluruh transaksi peminjaman anggota.
            </p>
          </div>
          {savedFlag && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E6B45]">
              <Check className="w-4 h-4" />
              Pengaturan Disimpan
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              Tarif Denda per Hari (Rp)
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
              Maksimal Durasi Pinjam (Hari)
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
              Maksimal Buku per Anggota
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
              Persetujuan Otomatis Peminjaman Daring
            </p>
            <p className="text-xs text-[#6E5A62]">
              Jika diaktifkan, permintaan peminjaman dari pengguna langsung aktif tanpa antre persetujuan manual.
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

      <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="border-b border-[#F2E3E8] pb-4">
          <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
            Identitas Layanan Perpustakaan
          </h2>
          <p className="text-xs text-[#6E5A62] mt-0.5">
            Atur nama perpustakaan dan alamat email resmi dukungan anggota.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#6E5A62] mb-1.5">
              Nama Perpustakaan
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
              Email Layanan Anggota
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
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </section>

      <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#2D2226]">
            Reset Seluruh Data Sistem
          </h3>
          <p className="text-xs text-[#6E5A62] mt-0.5">
            Mengembalikan katalog, transaksi peminjaman, denda, dan daftar anggota ke data awal.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAllData}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#A62639] bg-[#FDE8EA] hover:bg-[#FAD6DA] rounded-xl cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Data Sistem</span>
        </button>
      </section>
    </form>
  );
}
