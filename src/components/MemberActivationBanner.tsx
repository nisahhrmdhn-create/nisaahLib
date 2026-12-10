import { useEffect, useState } from 'react';
import { AlertCircle, Clock, RefreshCw } from 'lucide-react';
import { AppLanguage, MemberStatus } from '../types/library';
import { formatDateTimeId } from '../utils/formatters';

export const VERIFICATION_RESEND_COOLDOWN_MS = 30 * 60 * 1000;

interface MemberActivationBannerProps {
  language: AppLanguage;
  status: MemberStatus;
  verificationRequestedAt?: string;
  joinedAt?: string;
  verificationResendCount?: number;
  onResendVerification?: () => void;
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function MemberActivationBanner({
  language,
  status,
  verificationRequestedAt,
  joinedAt,
  verificationResendCount = 0,
  onResendVerification,
}: MemberActivationBannerProps) {
  const isEn = language === 'en';
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (status !== 'menunggu_konfirmasi') return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status, verificationRequestedAt]);

  if (status === 'aktif') return null;

  if (status === 'ditangguhkan') {
    return (
      <div
        role="status"
        className="flex items-start gap-3 px-5 py-4 rounded-2xl border bg-[#FDE8EA] border-[#F5C6CC] text-[#A62639] text-sm"
      >
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#A62639]" />
        <div className="space-y-0.5">
          <p className="font-semibold">
            {isEn
              ? 'Membership Currently Suspended'
              : 'Keanggotaan Sedang Ditangguhkan'}
          </p>
          <p className="text-xs leading-relaxed opacity-90">
            {isEn
              ? 'Book borrowing is temporarily disabled. Please contact a librarian to reactivate your account.'
              : 'Fitur peminjaman dinonaktifkan sementara. Hubungi pustakawan untuk mengaktifkan kembali akun Anda.'}
          </p>
        </div>
      </div>
    );
  }

  const parsedRequested = verificationRequestedAt
    ? Date.parse(verificationRequestedAt)
    : Number.NaN;
  const parsedJoined = joinedAt
    ? Date.parse(`${joinedAt}T00:00:00`)
    : Number.NaN;
  const referenceMs = Number.isFinite(parsedRequested)
    ? parsedRequested
    : Number.isFinite(parsedJoined)
      ? parsedJoined
      : nowMs;

  const elapsedMs = Math.max(0, nowMs - referenceMs);
  const remainingMs = Math.max(0, VERIFICATION_RESEND_COOLDOWN_MS - elapsedMs);
  const canResend = remainingMs === 0;

  return (
    <div
      role="status"
      className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-5 py-4 rounded-2xl border bg-[#FDF6ED] border-[#F0D6B8] text-[#7A430F] text-sm"
    >
      <div className="flex items-start gap-3 min-w-0">
        <Clock className="w-5 h-5 shrink-0 mt-0.5 text-[#9A5513]" />
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">
              {isEn
                ? 'Account Pending Admin Activation'
                : 'Akun Menunggu Konfirmasi Admin'}
            </p>
            {verificationResendCount > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-[#F8E7D2] text-[#8B4A10] tabular-nums">
                {isEn
                  ? `Resent ${verificationResendCount}x`
                  : `Diminta ulang ${verificationResendCount}x`}
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed opacity-90">
            {isEn
              ? 'Your registration is in the admin confirmation queue. You can read books online now, and borrowing unlocks once an admin activates your account.'
              : 'Pendaftaran Anda sudah tercatat di daftar konfirmasi admin. Anda sudah dapat membaca buku daring, dan peminjaman terbuka setelah admin mengaktifkan akun Anda.'}
          </p>
          <p className="text-[11px] text-[#8F5B28] tabular-nums">
            {canResend
              ? isEn
                ? 'Waiting over 30 minutes without confirmation? Send a verification reminder to the admin now.'
                : 'Sudah menunggu 30 menit dan belum diverifikasi? Anda dapat mengirim ulang permintaan verifikasi ke admin.'
              : isEn
                ? `Last request: ${formatDateTimeId(new Date(referenceMs).toISOString(), language)} · Resend available after 30 minutes (${formatCountdown(remainingMs)} left).`
                : `Permintaan terakhir: ${formatDateTimeId(new Date(referenceMs).toISOString(), language)} · Dapat meminta ulang setelah 30 menit (${formatCountdown(remainingMs)} lagi).`}
          </p>
        </div>
      </div>

      {onResendVerification && (
        <button
          type="button"
          disabled={!canResend}
          onClick={onResendVerification}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
            canResend
              ? 'bg-[#B5536E] hover:bg-[#9E435C] text-[#FFFFFF] cursor-pointer shadow-xs'
              : 'bg-[#F8EBDC] border border-[#E8CEAE] text-[#8F653C] cursor-not-allowed'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>
            {canResend
              ? isEn
                ? 'Resend Verification'
                : 'Minta Ulang Verifikasi'
              : isEn
                ? `Resend (${formatCountdown(remainingMs)})`
                : `Minta Ulang (${formatCountdown(remainingMs)})`}
          </span>
        </button>
      )}
    </div>
  );
}
