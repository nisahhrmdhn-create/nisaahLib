import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Plus, Search, Trash2, UserCheck, X } from 'lucide-react';
import {
  AppLanguage,
  Book,
  FineRecord,
  FineStatus,
  LoanRecord,
  LoanStatus,
  MemberRecord,
  MemberStatus,
} from '../types/library';
import { formatDateId, formatDateTimeId, formatRupiah } from '../utils/formatters';

interface AdminLoansViewProps {
  language?: AppLanguage;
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
  language = 'id',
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
  const isEn = language === 'en';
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
    { id: 'semua', label: isEn ? 'All' : 'Semua' },
    { id: 'menunggu', label: isEn ? 'Pending' : 'Menunggu' },
    { id: 'dipinjam', label: isEn ? 'Borrowed' : 'Dipinjam' },
    { id: 'terlambat', label: isEn ? 'Overdue' : 'Terlambat' },
    { id: 'dikembalikan', label: isEn ? 'Returned' : 'Dikembalikan' },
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
              placeholder={
                isEn
                  ? 'Search code, borrower, book...'
                  : 'Cari kode, peminjam, buku...'
              }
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
            <span>{isEn ? 'Record Loan' : 'Catat Peminjaman'}</span>
          </button>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#EEDCE2] text-xs font-medium text-[#8C767F]">
              <th className="py-3.5 px-5">{isEn ? 'Code' : 'Kode'}</th>
              <th className="py-3.5 px-5">{isEn ? 'Borrower' : 'Peminjam'}</th>
              <th className="py-3.5 px-5">{isEn ? 'Book Title' : 'Judul Buku'}</th>
              <th className="py-3.5 px-5">{isEn ? 'Due Date' : 'Jatuh Tempo'}</th>
              <th className="py-3.5 px-5">Status</th>
              <th className="py-3.5 px-5 text-right">
                {isEn ? 'Admin Actions' : 'Tindakan Admin'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4E6EB]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-8 px-5 text-center text-sm text-[#6E5A62]"
                >
                  {isEn
                    ? 'No loan transactions match this filter.'
                    : 'Tidak ada transaksi peminjaman yang cocok dengan filter ini.'}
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
                    {formatDateId(loan.dueDate, language)}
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
                        ? isEn
                          ? 'Borrowed'
                          : 'Dipinjam'
                        : loan.status === 'menunggu'
                          ? isEn
                            ? 'Pending'
                            : 'Menunggu'
                          : loan.status === 'terlambat'
                            ? isEn
                              ? 'Overdue'
                              : 'Terlambat'
                            : isEn
                              ? 'Returned'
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
                          {isEn ? 'Approve' : 'Setujui'}
                        </button>
                      )}
                      {loan.status === 'dipinjam' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onExtendLoan(loan.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#6E5A62] bg-[#FAF2F4] hover:bg-[#F3E2E8] rounded-lg cursor-pointer"
                          >
                            {isEn ? '+7 Days' : '+7 Hari'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSimulateOverdue(loan.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#9A5513] bg-[#FDF1E2] hover:bg-[#FAE4C8] rounded-lg cursor-pointer"
                          >
                            {isEn ? 'Mark Overdue' : 'Catat Telat'}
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
                          {isEn ? 'Complete Return' : 'Selesai Kembali'}
                        </button>
                      )}
                      {loan.status === 'dikembalikan' && (
                        <span className="text-xs text-[#8C767F]">
                          {isEn ? 'Archived' : 'Arsip'}
                        </span>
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
                {isEn ? 'Record New Loan' : 'Catat Peminjaman Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setNewLoanModalOpen(false)}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="p-2 rounded-xl text-[#6E5A62] hover:bg-[#FAF2F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  {isEn ? 'Select Member' : 'Pilih Anggota'}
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
                  {isEn ? 'Select Available Book' : 'Pilih Buku Tersedia'}
                </label>
                <select
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                >
                  {availableBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({isEn ? 'Left' : 'Sisa'} {b.availableStock})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  {isEn ? 'Loan Duration (Days)' : 'Durasi Pinjam (Hari)'}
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
                  {isEn
                    ? 'Staff Notes (Optional)'
                    : 'Catatan Petugas (Opsional)'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Example: Circulation desk request'
                      : 'Contoh: Pinjaman layanan meja sirkulasi'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setNewLoanModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#6E5A62] hover:bg-[#FAF2F4] rounded-xl cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl cursor-pointer"
                >
                  {isEn ? 'Save Loan' : 'Simpan Peminjaman'}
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
  language?: AppLanguage;
  fines: FineRecord[];
  books: Book[];
  onMarkFinePaid: (fineId: string) => void;
  onWaiveFine: (fineId: string) => void;
}

export function AdminFinesView({
  language = 'id',
  fines,
  books,
  onMarkFinePaid,
  onWaiveFine,
}: AdminFinesViewProps) {
  const isEn = language === 'en';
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
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'Unpaid Fines Receivable' : 'Piutang Denda Belum Lunas'}
          </p>
          <p className="font-serif text-3xl font-semibold text-[#A62639] tabular-nums mt-1">
            {formatRupiah(unpaidTotal)}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'Total Collected Fines' : 'Total Denda Terbayar'}
          </p>
          <p className="font-serif text-3xl font-semibold text-[#1E6B45] tabular-nums mt-1">
            {formatRupiah(paidTotal)}
          </p>
        </div>
      </div>

      <div className="inline-flex items-center gap-1 p-1 bg-[#F4E4E9] rounded-xl overflow-x-auto">
        {(
          [
            { id: 'semua', label: isEn ? 'All' : 'Semua' },
            { id: 'belum_lunas', label: isEn ? 'Unpaid' : 'Belum Lunas' },
            { id: 'lunas', label: isEn ? 'Paid' : 'Lunas' },
            { id: 'dibebaskan', label: isEn ? 'Waived' : 'Dibebaskan' },
          ] as { id: 'semua' | FineStatus; label: string }[]
        ).map((tab) => (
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

      <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#EEDCE2] text-xs font-medium text-[#8C767F]">
              <th className="py-3.5 px-5">
                {isEn ? 'Bill No.' : 'No. Tagihan'}
              </th>
              <th className="py-3.5 px-5">{isEn ? 'Member' : 'Anggota'}</th>
              <th className="py-3.5 px-5">{isEn ? 'Book' : 'Buku'}</th>
              <th className="py-3.5 px-5 text-right">
                {isEn ? 'Overdue' : 'Terlambat'}
              </th>
              <th className="py-3.5 px-5 text-right">
                {isEn ? 'Amount' : 'Nominal'}
              </th>
              <th className="py-3.5 px-5">Status</th>
              <th className="py-3.5 px-5 text-right">
                {isEn ? 'Admin Actions' : 'Aksi Admin'}
              </th>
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
                  {fine.daysLate}{' '}
                  {isEn ? (fine.daysLate === 1 ? 'day' : 'days') : 'hari'}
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
                      ? isEn
                        ? 'Unpaid'
                        : 'Belum Lunas'
                      : fine.status === 'lunas'
                        ? isEn
                          ? 'Paid'
                          : 'Lunas'
                        : isEn
                          ? 'Waived'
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
                        {isEn ? 'Mark Paid' : 'Tandai Lunas'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onWaiveFine(fine.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#6E5A62] bg-[#FAF2F4] hover:bg-[#F3E2E8] rounded-lg cursor-pointer"
                      >
                        {isEn ? 'Waive' : 'Bebaskan'}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-[#8C767F]">
                      {isEn ? 'Settled' : 'Selesai'}
                    </span>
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
  language?: AppLanguage;
  members: MemberRecord[];
  onActivateMember: (memberId: string) => void;
  onSuspendMember: (memberId: string) => void;
  onDeleteMember: (memberId: string) => Promise<void> | void;
  onAddMember: (name: string, email: string) => void;
}

export function AdminMembersView({
  language = 'id',
  members,
  onActivateMember,
  onSuspendMember,
  onDeleteMember,
  onAddMember,
}: AdminMembersViewProps) {
  const isEn = language === 'en';
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MemberRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'semua' | MemberStatus>(
    'semua'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const pendingMembers = members.filter(
    (m) => m.status === 'menunggu_konfirmasi'
  );

  const filteredMembers = members.filter((member) => {
    if (statusFilter !== 'semua' && member.status !== statusFilter) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      member.name.toLowerCase().includes(q) ||
      member.email.toLowerCase().includes(q) ||
      member.memberCode.toLowerCase().includes(q) ||
      (member.username?.toLowerCase().includes(q) ?? false)
    );
  });

  const filterTabs: { id: 'semua' | MemberStatus; label: string }[] = [
    { id: 'semua', label: isEn ? 'All' : 'Semua' },
    {
      id: 'menunggu_konfirmasi',
      label: isEn
        ? `Pending Confirmation (${pendingMembers.length})`
        : `Konfirmasi Baru (${pendingMembers.length})`,
    },
    { id: 'aktif', label: isEn ? 'Active' : 'Aktif' },
    { id: 'ditangguhkan', label: isEn ? 'Suspended' : 'Ditangguhkan' },
  ];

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
      {/* Pending Member Confirmations Banner */}
      {pendingMembers.length > 0 && (
        <section className="bg-[#FFFDFB] border border-[#F0D6B8] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F2E3D0] bg-[#FDF6ED] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-5 h-5 text-[#9A5513] shrink-0" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#2D2226]">
                  {isEn
                    ? 'New Member Confirmations'
                    : 'Konfirmasi Anggota Baru'}
                </h2>
                <p className="text-xs text-[#6E5A62]">
                  {isEn
                    ? 'Activate newly registered accounts so they can borrow library books.'
                    : 'Aktifkan akun pendaftar baru agar dapat meminjam koleksi buku perpustakaan.'}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#FDF1E2] text-[#9A5513] border border-[#F0D6B8] tabular-nums shrink-0">
              {pendingMembers.length}{' '}
              {isEn ? 'Waiting' : 'Menunggu'}
            </span>
          </div>

          <div className="divide-y divide-[#F4E6EB]">
            {pendingMembers.map((member) => {
              const reqTime =
                member.verificationRequestedAt ?? member.registeredAt;
              return (
                <div
                  key={member.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#8C767F] mb-0.5">
                      <span className="font-mono tabular-nums">
                        {member.memberCode}
                      </span>
                      {member.username && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>@{member.username}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {reqTime
                          ? `${isEn ? 'Requested' : 'Diajukan'} ${formatDateTimeId(reqTime, language)}`
                          : `${isEn ? 'Joined' : 'Daftar'} ${formatDateId(member.joinedAt, language)}`}
                      </span>
                      {(member.verificationResendCount ?? 0) > 0 && (
                        <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-[#FDE8EA] text-[#9E435C] tabular-nums">
                          {isEn
                            ? `Resent ${member.verificationResendCount}x`
                            : `Minta Ulang ${member.verificationResendCount}x`}
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-sm text-[#2D2226]">
                      {member.name}
                    </p>
                    <p className="text-xs text-[#6E5A62]">{member.email}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onActivateMember(member.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Activate Account' : 'Aktifkan Akun'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSuspendMember(member.id)}
                      className="px-3 py-2 text-xs font-medium text-[#6E5A62] bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      {isEn ? 'Suspend' : 'Tangguhkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(member)}
                      aria-label={isEn ? `Delete ${member.name}` : `Hapus ${member.name}`}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#A62639] bg-[#FDE8EA] hover:bg-[#FAD6DA] rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Delete' : 'Hapus'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter, Search & Add Member Controls */}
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
              placeholder={
                isEn
                  ? 'Search name, username, email...'
                  : 'Cari nama, username, email...'
              }
              className="w-full sm:w-60 pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
          </div>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Add Member' : 'Tambah Anggota'}</span>
          </button>
        </div>
      </div>

      <p className="text-xs text-[#6E5A62] tabular-nums">
        {isEn ? (
          <>
            Showing <strong className="text-[#2D2226]">{filteredMembers.length}</strong> of{' '}
            <strong className="text-[#2D2226]">{members.length}</strong> registered members
          </>
        ) : (
          <>
            Menampilkan <strong className="text-[#2D2226]">{filteredMembers.length}</strong> dari{' '}
            <strong className="text-[#2D2226]">{members.length}</strong> anggota terdaftar
          </>
        )}
      </p>

      <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#EEDCE2] text-xs font-medium text-[#8C767F]">
              <th className="py-3.5 px-5">
                {isEn ? 'Member ID' : 'ID Anggota'}
              </th>
              <th className="py-3.5 px-5">
                {isEn ? 'Full Name' : 'Nama Lengkap'}
              </th>
              <th className="py-3.5 px-5">Email</th>
              <th className="py-3.5 px-5">{isEn ? 'Joined' : 'Bergabung'}</th>
              <th className="py-3.5 px-5 text-right">
                {isEn ? 'Active Loans' : 'Pinjaman Aktif'}
              </th>
              <th className="py-3.5 px-5">Status</th>
              <th className="py-3.5 px-5 text-right">
                {isEn ? 'Manage' : 'Kelola'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4E6EB]">
            {filteredMembers.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-8 px-5 text-center text-sm text-[#6E5A62]"
                >
                  {isEn
                    ? 'No members match this filter.'
                    : 'Tidak ada data anggota yang sesuai dengan filter ini.'}
                </td>
              </tr>
            ) : (
              filteredMembers.map((member) => (
                <tr key={member.id} className="hover:bg-[#FDF9FA]">
                  <td className="py-3.5 px-5 font-mono text-xs text-[#6E5A62] tabular-nums whitespace-nowrap">
                    {member.memberCode}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <p className="font-medium text-[#2D2226]">{member.name}</p>
                    {member.username && (
                      <p className="text-xs text-[#8C767F]">@{member.username}</p>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-[#6E5A62]">{member.email}</td>
                  <td className="py-3.5 px-5 text-[#6E5A62] tabular-nums whitespace-nowrap">
                    {formatDateId(member.joinedAt, language)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                    {member.activeLoansCount}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-md ${
                        member.status === 'aktif'
                          ? 'bg-[#E6F4EC] text-[#1E6B45]'
                          : member.status === 'menunggu_konfirmasi'
                            ? 'bg-[#FDF1E2] text-[#9A5513]'
                            : 'bg-[#FDE8EA] text-[#A62639]'
                      }`}
                    >
                      {member.status === 'menunggu_konfirmasi' && (
                        <Clock className="w-3 h-3" />
                      )}
                      {member.status === 'aktif'
                        ? isEn
                          ? 'Active'
                          : 'Aktif'
                        : member.status === 'menunggu_konfirmasi'
                          ? isEn
                            ? 'Pending Confirmation'
                            : 'Menunggu Konfirmasi'
                          : isEn
                            ? 'Suspended'
                            : 'Ditangguhkan'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {member.status === 'menunggu_konfirmasi' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onActivateMember(member.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-lg cursor-pointer"
                          >
                            {isEn ? 'Activate' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSuspendMember(member.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#5A474E] bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-lg cursor-pointer"
                          >
                            {isEn ? 'Suspend' : 'Tangguhkan'}
                          </button>
                        </>
                      ) : member.status === 'aktif' ? (
                        <button
                          type="button"
                          onClick={() => onSuspendMember(member.id)}
                          className="px-3 py-1.5 text-xs font-medium text-[#5A474E] bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-lg cursor-pointer"
                        >
                          {isEn ? 'Suspend' : 'Tangguhkan'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onActivateMember(member.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-lg cursor-pointer"
                        >
                          {isEn ? 'Activate' : 'Aktifkan'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(member)}
                        aria-label={isEn ? `Delete ${member.name}` : `Hapus ${member.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#A62639] bg-[#FDE8EA] hover:bg-[#FAD6DA] rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Delete' : 'Hapus'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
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
                {isEn ? 'Register New Member' : 'Daftarkan Anggota Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="p-2 rounded-xl text-[#6E5A62] hover:bg-[#FAF2F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  {isEn ? 'Full Name' : 'Nama Lengkap'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    isEn ? 'Example: Kirana Maharani' : 'Contoh: Kirana Maharani'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  {isEn ? 'Email Address' : 'Alamat Email'}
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
                  {isEn ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl cursor-pointer"
                >
                  {isEn ? 'Save Member' : 'Simpan Anggota'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2226]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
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
                  {isEn ? 'Delete Member?' : 'Hapus Anggota?'}
                </h2>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="p-2 rounded-xl text-[#6E5A62] hover:bg-[#FAF2F4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-[#4A3A40] leading-relaxed">
                {isEn ? (
                  <>
                    Are you sure you want to permanently delete member{' '}
                    <strong className="text-[#2D2226]">{deleteTarget.name}</strong>{' '}
                    ({deleteTarget.memberCode})?
                  </>
                ) : (
                  <>
                    Apakah Anda yakin ingin menghapus anggota{' '}
                    <strong className="text-[#2D2226]">{deleteTarget.name}</strong>{' '}
                    ({deleteTarget.memberCode}) secara permanen?
                  </>
                )}
              </p>

              <div className="px-4 py-3 rounded-xl bg-[#FDF6ED] border border-[#F0D6B8] text-xs text-[#7A430F] space-y-1">
                <p>
                  {isEn
                    ? `Email: ${deleteTarget.email}`
                    : `Email: ${deleteTarget.email}`}
                </p>
                {deleteTarget.activeLoansCount > 0 ? (
                  <p>
                    {isEn
                      ? `This member has ${deleteTarget.activeLoansCount} active loan(s). Deleting them will close those loans and restore book stock automatically.`
                      : `Anggota ini memiliki ${deleteTarget.activeLoansCount} pinjaman aktif. Menghapus anggota akan menutup pinjaman tersebut dan mengembalikan stok buku otomatis.`}
                  </p>
                ) : (
                  <p>
                    {isEn
                      ? 'Their account access, profile, loan records, and fines will be removed across all devices.'
                      : 'Akses akun, profil, catatan pinjaman, dan denda anggota ini akan dihapus di seluruh perangkat.'}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-[#6E5A62] hover:bg-[#FAF2F4] rounded-xl cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async () => {
                    setDeleting(true);
                    try {
                      await onDeleteMember(deleteTarget.id);
                      setDeleteTarget(null);
                    } finally {
                      setDeleting(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-[#FFFFFF] bg-[#A62639] hover:bg-[#8B1E2E] disabled:opacity-60 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {deleting
                      ? isEn
                        ? 'Deleting...'
                        : 'Menghapus...'
                      : isEn
                        ? 'Delete Member'
                        : 'Ya, Hapus Anggota'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
