import { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Book, FineRecord, FineStatus, LoanRecord, LoanStatus, MemberRecord } from '../types/library';
import { formatDateId, formatRupiah } from '../utils/formatters';

interface AdminLoansViewProps {
  loans: LoanRecord[];
  books: Book[];
  members: MemberRecord[];
  maxLoanDays: number;
  onCreateManualLoan: (
    memberId: string,
    bookId: string,
    durationDays: number,
    notes: string
  ) => void;
  onApproveLoan: (loanId: string) => void;
  onReturnLoan: (loanId: string) => void;
  onExtendLoan: (loanId: string) => void;
  onSimulateOverdue: (loanId: string) => void;
}

export function AdminLoansView({
  loans,
  books,
  members,
  maxLoanDays,
  onCreateManualLoan,
  onApproveLoan,
  onReturnLoan,
  onExtendLoan,
  onSimulateOverdue,
}: AdminLoansViewProps) {
  const [statusFilter, setStatusFilter] = useState<'semua' | LoanStatus>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [newLoanModalOpen, setNewLoanModalOpen] = useState(false);

  const availableBooks = books.filter((b) => b.availableStock > 0);
  const activeMembers = members.filter((m) => m.status === 'aktif');

  const [selectedMemberId, setSelectedMemberId] = useState(
    activeMembers[0]?.id ?? ''
  );
  const [selectedBookId, setSelectedBookId] = useState(
    availableBooks[0]?.id ?? ''
  );
  const [durationDays, setDurationDays] = useState(Math.min(7, maxLoanDays));
  const [notes, setNotes] = useState('');

  const getBookTitle = (bookId: string) =>
    books.find((b) => b.id === bookId)?.title ?? bookId;

  const filtered = loans.filter((l) => {
    if (statusFilter !== 'semua' && l.status !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      l.id.toLowerCase().includes(q) ||
      l.memberName.toLowerCase().includes(q) ||
      getBookTitle(l.bookId).toLowerCase().includes(q)
    );
  });

  const filterTabs: { id: 'semua' | LoanStatus; label: string }[] = [
    { id: 'semua', label: 'Semua' },
    { id: 'menunggu', label: 'Menunggu' },
    { id: 'dipinjam', label: 'Dipinjam' },
    { id: 'terlambat', label: 'Terlambat' },
    { id: 'dikembalikan', label: 'Dikembalikan' },
  ];

  const handleOpenManualLoan = () => {
    setSelectedMemberId(activeMembers[0]?.id ?? '');
    setSelectedBookId(availableBooks[0]?.id ?? '');
    setDurationDays(Math.min(7, maxLoanDays));
    setNotes('');
    setNewLoanModalOpen(true);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId || !selectedBookId) return;
    onCreateManualLoan(
      selectedMemberId,
      selectedBookId,
      durationDays,
      notes.trim()
    );
    setNewLoanModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F4E4E9] rounded-xl overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#FFFFFF] text-[#2D2226] shadow-xs'
                  : 'text-[#6E5A62] hover:text-[#2D2226]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#8C767F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode, peminjam, buku..."
              className="w-full sm:w-60 pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
          </div>

          <button
            type="button"
            disabled={availableBooks.length === 0 || activeMembers.length === 0}
            onClick={handleOpenManualLoan}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] disabled:opacity-50 rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Peminjaman</span>
          </button>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#EEDCE2] text-xs font-medium text-[#8C767F]">
              <th className="py-3.5 px-5">Kode</th>
              <th className="py-3.5 px-5">Peminjam</th>
              <th className="py-3.5 px-5">Judul Buku</th>
              <th className="py-3.5 px-5">Jatuh Tempo</th>
              <th className="py-3.5 px-5">Status</th>
              <th className="py-3.5 px-5 text-right">Tindakan Admin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4E6EB]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-8 px-5 text-center text-sm text-[#6E5A62]"
                >
                  Tidak ada transaksi peminjaman yang cocok dengan filter ini.
                </td>
              </tr>
            ) : (
              filtered.map((loan) => (
                <tr key={loan.id} className="hover:bg-[#FDF9FA]">
                  <td className="py-3.5 px-5 font-mono text-xs text-[#6E5A62] tabular-nums whitespace-nowrap">
                    {loan.id}
                  </td>
                  <td className="py-3.5 px-5 font-medium text-[#2D2226] whitespace-nowrap">
                    {loan.memberName}
                  </td>
                  <td className="py-3.5 px-5 text-[#2D2226]">
                    {getBookTitle(loan.bookId)}
                  </td>
                  <td className="py-3.5 px-5 text-[#6E5A62] tabular-nums whitespace-nowrap">
                    {formatDateId(loan.dueDate)}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span
                      className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-md ${
                        loan.status === 'dipinjam'
                          ? 'bg-[#E6F4EC] text-[#1E6B45]'
                          : loan.status === 'menunggu'
                            ? 'bg-[#FDF1E2] text-[#9A5513]'
                            : loan.status === 'terlambat'
                              ? 'bg-[#FDE8EA] text-[#A62639]'
                              : 'bg-[#FAF2F4] text-[#6E5A62]'
                      }`}
                    >
                      {loan.status === 'dipinjam'
                        ? 'Dipinjam'
                        : loan.status === 'menunggu'
                          ? 'Menunggu'
                          : loan.status === 'terlambat'
                            ? 'Terlambat'
                            : 'Dikembalikan'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {loan.status === 'menunggu' && (
                        <button
                          type="button"
                          onClick={() => onApproveLoan(loan.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-lg cursor-pointer"
                        >
                          Setujui
                        </button>
                      )}
                      {loan.status === 'dipinjam' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onExtendLoan(loan.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#6E5A62] bg-[#FAF2F4] hover:bg-[#F3E2E8] rounded-lg cursor-pointer"
                          >
                            +7 Hari
                          </button>
                          <button
                            type="button"
                            onClick={() => onSimulateOverdue(loan.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#9A5513] bg-[#FDF1E2] hover:bg-[#FAE4C8] rounded-lg cursor-pointer"
                          >
                            Catat Telat
                          </button>
                        </>
                      )}
                      {(loan.status === 'dipinjam' ||
                        loan.status === 'terlambat') && (
                        <button
                          type="button"
                          onClick={() => onReturnLoan(loan.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#2D2226] border border-[#EEDCE2] hover:bg-[#FAF2F4] rounded-lg cursor-pointer"
                        >
                          Selesai Kembali
                        </button>
                      )}
                      {loan.status === 'dikembalikan' && (
                        <span className="text-xs text-[#8C767F]">Arsip</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Manual Loan Creation Modal */}
      {newLoanModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2226]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setNewLoanModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#EEDCE2] flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
                Catat Peminjaman Baru
              </h2>
              <button
                type="button"
                onClick={() => setNewLoanModalOpen(false)}
                aria-label="Tutup"
                className="p-2 rounded-xl text-[#6E5A62] hover:bg-[#FAF2F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  Pilih Anggota
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                >
                  {activeMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.memberCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  Pilih Buku Tersedia
                </label>
                <select
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                >
                  {availableBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} (Sisa {b.availableStock})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  Durasi Pinjam (Hari)
                </label>
                <input
                  type="number"
                  min={1}
                  max={maxLoanDays}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl tabular-nums focus:outline-none focus:border-[#B5536E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  Catatan Petugas (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Pinjaman layanan meja sirkulasi"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setNewLoanModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#6E5A62] hover:bg-[#FAF2F4] rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl cursor-pointer"
                >
                  Simpan Peminjaman
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface AdminFinesViewProps {
  fines: FineRecord[];
  books: Book[];
  onMarkFinePaid: (fineId: string) => void;
  onWaiveFine: (fineId: string) => void;
}

export function AdminFinesView({
  fines,
  books,
  onMarkFinePaid,
  onWaiveFine,
}: AdminFinesViewProps) {
  const [statusFilter, setStatusFilter] = useState<'semua' | FineStatus>('semua');

  const unpaidTotal = fines
    .filter((f) => f.status === 'belum_lunas')
    .reduce((s, f) => s + f.amount, 0);
  const paidTotal = fines
    .filter((f) => f.status === 'lunas')
    .reduce((s, f) => s + f.amount, 0);

  const filtered = fines.filter((f) =>
    statusFilter === 'semua' ? true : f.status === statusFilter
  );

  const getBookTitle = (bookId: string) =>
    books.find((b) => b.id === bookId)?.title ?? bookId;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <p className="text-xs text-[#8C767F]">Piutang Denda Belum Lunas</p>
          <p className="font-serif text-3xl font-semibold text-[#A62639] tabular-nums mt-1">
            {formatRupiah(unpaidTotal)}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <p className="text-xs text-[#8C767F]">Total Denda Terbayar</p>
          <p className="font-serif text-3xl font-semibold text-[#1E6B45] tabular-nums mt-1">
            {formatRupiah(paidTotal)}
          </p>
        </div>
      </div>

      <div className="inline-flex items-center gap-1 p-1 bg-[#F4E4E9] rounded-xl">
        {(
          [
            { id: 'semua', label: 'Semua' },
            { id: 'belum_lunas', label: 'Belum Lunas' },
            { id: 'lunas', label: 'Lunas' },
            { id: 'dibebaskan', label: 'Dibebaskan' },
          ] as { id: 'semua' | FineStatus; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-[#FFFFFF] text-[#2D2226] shadow-xs'
                : 'text-[#6E5A62] hover:text-[#2D2226]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#EEDCE2] text-xs font-medium text-[#8C767F]">
              <th className="py-3.5 px-5">No. Tagihan</th>
              <th className="py-3.5 px-5">Anggota</th>
              <th className="py-3.5 px-5">Buku</th>
              <th className="py-3.5 px-5 text-right">Terlambat</th>
              <th className="py-3.5 px-5 text-right">Nominal</th>
              <th className="py-3.5 px-5">Status</th>
              <th className="py-3.5 px-5 text-right">Aksi Admin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4E6EB]">
            {filtered.map((fine) => (
              <tr key={fine.id} className="hover:bg-[#FDF9FA]">
                <td className="py-3.5 px-5 font-mono text-xs text-[#6E5A62] tabular-nums whitespace-nowrap">
                  {fine.id}
                </td>
                <td className="py-3.5 px-5 font-medium text-[#2D2226] whitespace-nowrap">
                  {fine.memberName}
                </td>
                <td className="py-3.5 px-5 text-[#2D2226]">
                  {getBookTitle(fine.bookId)}
                </td>
                <td className="py-3.5 px-5 text-right text-[#6E5A62] tabular-nums whitespace-nowrap">
                  {fine.daysLate} hari
                </td>
                <td className="py-3.5 px-5 text-right font-mono font-semibold text-[#2D2226] tabular-nums whitespace-nowrap">
                  {formatRupiah(fine.amount)}
                </td>
                <td className="py-3.5 px-5 whitespace-nowrap">
                  <span
                    className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-md ${
                      fine.status === 'belum_lunas'
                        ? 'bg-[#FDE8EA] text-[#A62639]'
                        : fine.status === 'lunas'
                          ? 'bg-[#E6F4EC] text-[#1E6B45]'
                          : 'bg-[#FAF2F4] text-[#6E5A62]'
                    }`}
                  >
                    {fine.status === 'belum_lunas'
                      ? 'Belum Lunas'
                      : fine.status === 'lunas'
                        ? 'Lunas'
                        : 'Dibebaskan'}
                  </span>
                </td>
                <td className="py-3.5 px-5 text-right whitespace-nowrap">
                  {fine.status === 'belum_lunas' ? (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onMarkFinePaid(fine.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-lg cursor-pointer"
                      >
                        Tandai Lunas
                      </button>
                      <button
                        type="button"
                        onClick={() => onWaiveFine(fine.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#6E5A62] bg-[#FAF2F4] hover:bg-[#F3E2E8] rounded-lg cursor-pointer"
                      >
                        Bebaskan
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-[#8C767F]">Selesai</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface AdminMembersViewProps {
  members: MemberRecord[];
  onToggleMemberStatus: (memberId: string) => void;
  onAddMember: (name: string, email: string) => void;
}

export function AdminMembersView({
  members,
  onToggleMemberStatus,
  onAddMember,
}: AdminMembersViewProps) {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onAddMember(name.trim(), email.trim());
    setName('');
    setEmail('');
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#6E5A62] tabular-nums">
          Total <strong className="text-[#2D2226]">{members.length}</strong> anggota terdaftar
        </p>
        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Anggota</span>
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#EEDCE2] text-xs font-medium text-[#8C767F]">
              <th className="py-3.5 px-5">ID Anggota</th>
              <th className="py-3.5 px-5">Nama Lengkap</th>
              <th className="py-3.5 px-5">Email</th>
              <th className="py-3.5 px-5">Bergabung</th>
              <th className="py-3.5 px-5 text-right">Pinjaman Aktif</th>
              <th className="py-3.5 px-5">Status</th>
              <th className="py-3.5 px-5 text-right">Kelola</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4E6EB]">
            {members.map((member) => (
              <tr key={member.id} className="hover:bg-[#FDF9FA]">
                <td className="py-3.5 px-5 font-mono text-xs text-[#6E5A62] tabular-nums whitespace-nowrap">
                  {member.memberCode}
                </td>
                <td className="py-3.5 px-5 font-medium text-[#2D2226] whitespace-nowrap">
                  {member.name}
                </td>
                <td className="py-3.5 px-5 text-[#6E5A62]">{member.email}</td>
                <td className="py-3.5 px-5 text-[#6E5A62] tabular-nums whitespace-nowrap">
                  {formatDateId(member.joinedAt)}
                </td>
                <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                  {member.activeLoansCount}
                </td>
                <td className="py-3.5 px-5 whitespace-nowrap">
                  <span
                    className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-md ${
                      member.status === 'aktif'
                        ? 'bg-[#E6F4EC] text-[#1E6B45]'
                        : 'bg-[#FDE8EA] text-[#A62639]'
                    }`}
                  >
                    {member.status === 'aktif' ? 'Aktif' : 'Ditangguhkan'}
                  </span>
                </td>
                <td className="py-3.5 px-5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onToggleMemberStatus(member.id)}
                    className="px-3 py-1.5 text-xs font-medium text-[#5A474E] bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-lg cursor-pointer"
                  >
                    {member.status === 'aktif' ? 'Tangguhkan' : 'Aktifkan'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2226]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#EEDCE2] flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
                Daftarkan Anggota Baru
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Tutup"
                className="p-2 rounded-xl text-[#6E5A62] hover:bg-[#FAF2F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Kirana Maharani"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  Alamat Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kirana@example.id"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#6E5A62] hover:bg-[#FAF2F4] rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl cursor-pointer"
                >
                  Simpan Anggota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
