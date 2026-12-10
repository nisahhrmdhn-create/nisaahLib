import {
  AlertCircle,
  ArrowRight,
  BookCopy,
  CalendarClock,
  CheckCircle2,
  Plus,
  Receipt,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AdminNavTab,
  AppLanguage,
  Book,
  FineRecord,
  LoanRecord,
  MemberRecord,
} from '../types/library';
import { formatDateId, formatDateTimeId, formatRupiah } from '../utils/formatters';
import { getCategoryLabel } from '../utils/i18n';

interface AdminDashboardViewProps {
  language?: AppLanguage;
  books: Book[];
  loans: LoanRecord[];
  fines: FineRecord[];
  membersCount: number;
  pendingMembers?: MemberRecord[];
  onNavigateTab: (tab: AdminNavTab) => void;
  onQuickAddBook: () => void;
  onApproveLoan: (loanId: string) => void;
  onReturnLoan: (loanId: string) => void;
  onActivateMember?: (memberId: string) => void;
}

export function AdminDashboardView({
  language = 'id',
  books,
  loans,
  fines,
  membersCount,
  pendingMembers = [],
  onNavigateTab,
  onQuickAddBook,
  onApproveLoan,
  onReturnLoan,
  onActivateMember,
}: AdminDashboardViewProps) {
  const isEn = language === 'en';
  const totalCopies = books.reduce((s, b) => s + b.stock, 0);
  const availableCopies = books.reduce((s, b) => s + b.availableStock, 0);
  const activeLoans = loans.filter(
    (l) => l.status === 'dipinjam' || l.status === 'terlambat'
  );
  const pendingLoans = loans.filter((l) => l.status === 'menunggu');
  const overdueLoans = loans.filter((l) => l.status === 'terlambat');
  const unpaidFines = fines.filter((f) => f.status === 'belum_lunas');
  const unpaidFineTotal = unpaidFines.reduce((s, f) => s + f.amount, 0);
  const collectedFineTotal = fines
    .filter((f) => f.status === 'lunas')
    .reduce((s, f) => s + f.amount, 0);

  const getBookTitle = (bookId: string) =>
    books.find((b) => b.id === bookId)?.title ?? bookId;

  const categoryCounts = books.reduce<Record<string, { titles: number; stock: number }>>(
    (acc, b) => {
      if (!acc[b.category]) {
        acc[b.category] = { titles: 0, stock: 0 };
      }
      acc[b.category].titles += 1;
      acc[b.category].stock += b.stock;
      return acc;
    },
    {}
  );

  const maxCategoryStock = Math.max(
    1,
    ...Object.values(categoryCounts).map((c) => c.stock)
  );

  return (
    <div className="space-y-8">
      {/* Quick Admin Operational Banner */}
      <section className="bg-gradient-to-r from-[#F9E4EB] via-[#FDF5F7] to-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-[#7D3148] mb-1">
            {isEn ? 'Librarian Dashboard' : 'Dasbor Pustakawan'}
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2D2226]">
            {isEn
              ? 'Collection & Circulation Control Center'
              : 'Pusat Kendali Koleksi & Sirkulasi'}
          </h2>
          <p className="text-sm text-[#6E5A62] mt-1">
            {isEn
              ? 'Manage new book cataloging, loan approvals, returns, fines, and member records in one place.'
              : 'Kelola penambahan buku baru, persetujuan peminjaman, pengembalian, denda, dan keanggotaan dalam satu tempat.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onQuickAddBook}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Add Book' : 'Tambah Buku'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('buku')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#2D2226] bg-[#FFFFFF] hover:bg-[#FAF2F4] border border-[#EEDCE2] rounded-xl cursor-pointer whitespace-nowrap"
          >
            <BookCopy className="w-4 h-4 text-[#B5536E]" />
            <span>{isEn ? 'Collection Data' : 'Data Koleksi'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('peminjaman')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#2D2226] bg-[#FFFFFF] hover:bg-[#FAF2F4] border border-[#EEDCE2] rounded-xl cursor-pointer whitespace-nowrap"
          >
            <CalendarClock className="w-4 h-4 text-[#B5536E]" />
            <span>{isEn ? 'Manage Circulation' : 'Kelola Sirkulasi'}</span>
          </button>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#8C767F]">
              {isEn ? 'Book Collection' : 'Koleksi Buku'}
            </span>
            <BookCopy className="w-4 h-4 text-[#B5536E]" />
          </div>
          <p className="font-serif text-3xl font-semibold text-[#2D2226] tabular-nums">
            {books.length} {isEn ? 'Titles' : 'Judul'}
          </p>
          <p className="text-xs text-[#6E5A62] mt-1 tabular-nums">
            {isEn
              ? `${availableCopies} of ${totalCopies} copies available`
              : `${availableCopies} dari ${totalCopies} eksemplar tersedia`}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#8C767F]">
              {isEn ? 'Active Loans' : 'Peminjaman Aktif'}
            </span>
            <CalendarClock className="w-4 h-4 text-[#B5536E]" />
          </div>
          <p className="font-serif text-3xl font-semibold text-[#2D2226] tabular-nums">
            {activeLoans.length}{' '}
            {isEn
              ? activeLoans.length === 1
                ? 'Loan'
                : 'Loans'
              : 'Transaksi'}
          </p>
          <p className="text-xs text-[#6E5A62] mt-1 tabular-nums">
            {isEn
              ? `${pendingLoans.length} awaiting approval`
              : `${pendingLoans.length} menunggu persetujuan`}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#8C767F]">
              {isEn ? 'Overdue' : 'Keterlambatan'}
            </span>
            <AlertCircle className="w-4 h-4 text-[#A62639]" />
          </div>
          <p
            className={`font-serif text-3xl font-semibold tabular-nums ${
              overdueLoans.length > 0 ? 'text-[#A62639]' : 'text-[#1E6B45]'
            }`}
          >
            {overdueLoans.length}{' '}
            {isEn ? (overdueLoans.length === 1 ? 'Loan' : 'Loans') : 'Pinjaman'}
          </p>
          <p className="text-xs text-[#6E5A62] mt-1 tabular-nums">
            {isEn
              ? `${membersCount} registered members`
              : `${membersCount} anggota terdaftar`}
            {pendingMembers.length > 0 && (
              <span className="text-[#9A5513] font-medium">
                {' · '}
                {pendingMembers.length}{' '}
                {isEn ? 'pending approval' : 'menunggu konfirmasi'}
              </span>
            )}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#8C767F]">
              {isEn ? 'Unpaid Fines' : 'Denda Belum Lunas'}
            </span>
            <Receipt className="w-4 h-4 text-[#B5536E]" />
          </div>
          <p className="font-serif text-3xl font-semibold text-[#2D2226] tabular-nums">
            {formatRupiah(unpaidFineTotal)}
          </p>
          <p className="text-xs text-[#6E5A62] mt-1 tabular-nums">
            {isEn ? 'Collected:' : 'Terkumpul:'} {formatRupiah(collectedFineTotal)}
          </p>
        </div>
      </div>

      {/* Pending New Member Confirmations */}
      {pendingMembers.length > 0 && (
        <section className="bg-[#FFFDFB] border border-[#F0D6B8] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F2E3D0] bg-[#FDF6ED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-5 h-5 text-[#9A5513] shrink-0" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#2D2226]">
                  {isEn
                    ? 'New Member Confirmation Requests'
                    : 'Konfirmasi Anggota Baru'}
                </h2>
                <p className="text-xs text-[#6E5A62]">
                  {isEn
                    ? `${pendingMembers.length} newly registered ${pendingMembers.length === 1 ? 'account awaits' : 'accounts await'} activation before borrowing books.`
                    : `${pendingMembers.length} pendaftar baru menunggu aktivasi akun agar dapat meminjam buku.`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('anggota')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7D3148] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{isEn ? 'Open Member Records' : 'Buka Data Anggota'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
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
                          : `${isEn ? 'Registered' : 'Daftar'} ${formatDateId(member.joinedAt, language)}`}
                      </span>
                      {(member.verificationResendCount ?? 0) > 0 && (
                        <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-[#FDE8EA] text-[#9E435C] tabular-nums">
                          {isEn
                            ? `Resent ${member.verificationResendCount}x`
                            : `Minta Ulang ${member.verificationResendCount}x`}
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-sm text-[#2D2226] truncate">
                      {member.name}{' '}
                      <span className="text-xs font-normal text-[#6E5A62]">
                        ({member.email})
                      </span>
                    </p>
                  </div>

                  {onActivateMember && (
                    <button
                      type="button"
                      onClick={() => onActivateMember(member.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Activate Account' : 'Aktifkan Akun'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Distribution + Action Queues */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Loans Queue */}
        <section className="xl:col-span-7 bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EEDCE2] flex items-center justify-between gap-4">
            <h2 className="font-serif text-xl font-semibold text-[#2D2226]">
              {isEn
                ? 'Queue & Recent Loans'
                : 'Antrean & Peminjaman Terbaru'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('peminjaman')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B5536E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{isEn ? 'Manage All' : 'Kelola Semua'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#F4E6EB]">
            {loans.slice(0, 5).map((loan) => (
              <div
                key={loan.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8C767F] mb-0.5">
                    <span className="font-mono tabular-nums">{loan.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{loan.memberName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {isEn ? 'Due' : 'Jatuh tempo'}{' '}
                      {formatDateId(loan.dueDate, language)}
                    </span>
                  </div>
                  <p className="font-medium text-sm text-[#2D2226] truncate">
                    {getBookTitle(loan.bookId)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {loan.status === 'menunggu' && (
                    <button
                      type="button"
                      onClick={() => onApproveLoan(loan.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {isEn ? 'Approve' : 'Setujui'}
                    </button>
                  )}
                  {(loan.status === 'dipinjam' || loan.status === 'terlambat') && (
                    <button
                      type="button"
                      onClick={() => onReturnLoan(loan.id)}
                      className="px-3 py-1.5 text-xs font-medium text-[#2D2226] bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {isEn ? 'Mark Returned' : 'Tandai Kembali'}
                    </button>
                  )}
                  {loan.status === 'dikembalikan' && (
                    <span className="text-xs text-[#6E5A62] px-2.5 py-1 bg-[#FAF2F4] rounded-md whitespace-nowrap">
                      {isEn ? 'Completed' : 'Selesai'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Column: Category Stock + Unpaid Fines */}
        <div className="xl:col-span-5 space-y-6">
          <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-semibold text-[#2D2226]">
                {isEn
                  ? 'Stock Distribution by Category'
                  : 'Sebaran Stok per Kategori'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('buku')}
                className="text-xs font-semibold text-[#B5536E] hover:underline cursor-pointer shrink-0"
              >
                {isEn ? 'Inventory' : 'Inventaris'}
              </button>
            </div>

            <div className="space-y-3.5">
              {Object.entries(categoryCounts).map(([cat, stats]) => (
                <div key={cat}>
                  <div className="flex items-center justify-between text-xs mb-1 gap-2">
                    <span className="font-medium text-[#2D2226] truncate">
                      {getCategoryLabel(cat, language)}
                    </span>
                    <span className="text-[#6E5A62] tabular-nums whitespace-nowrap shrink-0">
                      {stats.titles} {isEn ? 'titles' : 'judul'} · {stats.stock}{' '}
                      {isEn ? 'copies' : 'eks'}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#F6E9ED] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#B5536E] rounded-full"
                      style={{
                        width: `${Math.round((stats.stock / maxCategoryStock) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EEDCE2] flex items-center justify-between gap-4">
              <h2 className="font-serif text-xl font-semibold text-[#2D2226]">
                {isEn ? 'Active Fine Bills' : 'Tagihan Denda Aktif'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('denda')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B5536E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{isEn ? 'Manage Fines' : 'Kelola Denda'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {unpaidFines.length === 0 ? (
              <div className="p-6 text-sm text-[#6E5A62]">
                {isEn
                  ? 'All member fine bills have been settled.'
                  : 'Seluruh tagihan denda anggota sudah lunas.'}
              </div>
            ) : (
              <div className="divide-y divide-[#F4E6EB]">
                {unpaidFines.map((fine) => (
                  <div
                    key={fine.id}
                    className="px-6 py-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2D2226] truncate">
                        {fine.memberName}
                      </p>
                      <p className="text-xs text-[#6E5A62] truncate tabular-nums">
                        {getBookTitle(fine.bookId)} · {fine.daysLate}{' '}
                        {isEn
                          ? fine.daysLate === 1
                            ? 'day overdue'
                            : 'days overdue'
                          : 'hari terlambat'}
                      </p>
                    </div>
                    <p className="font-mono text-sm font-semibold text-[#A62639] tabular-nums shrink-0">
                      {formatRupiah(fine.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <button
            type="button"
            onClick={() => onNavigateTab('anggota')}
            className="w-full flex items-center justify-between p-4 bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-2xl transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#2D2226]">
              <Users className="w-4 h-4 text-[#7D3148]" />
              <span>
                {isEn
                  ? `View Full Member Directory (${membersCount})`
                  : `Lihat Daftar Lengkap Anggota (${membersCount})`}
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#7D3148]" />
          </button>
        </div>
      </div>
    </div>
  );
}
