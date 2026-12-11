import type {
  AdminProfile,
  AdminTier,
  AppPreferences,
  AppRole,
  Book,
  FineRecord,
  LibraryPolicySettings,
  LoanRecord,
  MemberRecord,
  MemberStatus,
  PublicAccount,
  ReaderSettings,
  ReadingHistoryLog,
  ReadingProgress,
  UserNotificationSettings,
  UserProfile,
} from '../types/library';

export interface ServerStateSnapshot {
  version: number;
  role: AppRole;
  currentAccount: PublicAccount;
  accounts: PublicAccount[];
  books: Book[];
  loans: LoanRecord[];
  fines: FineRecord[];
  members?: MemberRecord[];
  adminProfile?: AdminProfile;
  adminInviteCode?: string;
  userProfile?: UserProfile;
  userNotifications?: UserNotificationSettings;
  bookmarks?: string[];
  progressMap?: Record<string, ReadingProgress>;
  readingHistory?: ReadingHistoryLog[];
  readerSettings?: ReaderSettings;
  libraryPolicy: LibraryPolicySettings;
  appPreferences: AppPreferences;
}

export interface AuthSuccessResponse extends ServerStateSnapshot {
  token: string;
  isNewRegistration?: boolean;
}

export interface SessionRestoreResponse extends Partial<ServerStateSnapshot> {
  authenticated: boolean;
  token?: string;
  code?: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  if (!res.ok) {
    const msg =
      typeof parsed.message === 'string'
        ? parsed.message
        : res.status === 404
          ? 'Layanan API server tidak ditemukan (404). Pastikan pembaruan terbaru sudah ter-deploy.'
          : `Permintaan gagal (${res.status}).`;
    const code = typeof parsed.code === 'string' ? parsed.code : undefined;
    throw new ApiError(msg, res.status, code);
  }

  return parsed as unknown as T;
}

export async function apiRestoreSession(): Promise<SessionRestoreResponse> {
  return apiRequest<SessionRestoreResponse>('/api/auth/session');
}

export async function apiLogin(
  identifier: string,
  password: string
): Promise<AuthSuccessResponse> {
  const res = await apiRequest<AuthSuccessResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function apiSignup(payload: {
  name: string;
  username: string;
  email: string;
  password: string;
}): Promise<AuthSuccessResponse> {
  const res = await apiRequest<AuthSuccessResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  return res;
}

export async function apiFetchAdminCaptcha(): Promise<{
  question: string;
  captchaToken: string;
}> {
  return apiRequest<{ question: string; captchaToken: string }>(
    '/api/auth/admin-captcha'
  );
}

export async function apiSendAdminSignupOtp(email: string): Promise<{
  ok: boolean;
  otpToken: string;
  previewCode: string;
  email: string;
}> {
  return apiRequest<{
    ok: boolean;
    otpToken: string;
    previewCode: string;
    email: string;
  }>('/api/auth/admin-otp/send', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function apiVerifyAdminSignupOtp(payload: {
  email: string;
  otp: string;
  otpToken: string;
}): Promise<{
  ok: boolean;
  verifiedEmailToken: string;
  email: string;
}> {
  return apiRequest<{
    ok: boolean;
    verifiedEmailToken: string;
    email: string;
  }>('/api/auth/admin-otp/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminSignup(payload: {
  name: string;
  email: string;
  username: string;
  password: string;
  adminTier: AdminTier;
  inviteCode: string;
  captchaToken: string;
  captchaAnswer: string;
  verifiedEmailToken: string;
}): Promise<AuthSuccessResponse> {
  const res = await apiRequest<AuthSuccessResponse>('/api/auth/admin-signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  return res;
}

export async function apiLogout(): Promise<void> {
  try {
    await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function apiForgotVerify(
  identifier: string
): Promise<{ username: string; resetToken: string }> {
  return apiRequest<{ username: string; resetToken: string }>(
    '/api/auth/forgot/verify',
    {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }
  );
}

export async function apiForgotReset(
  resetToken: string,
  newPassword: string
): Promise<{ ok: boolean; username: string }> {
  return apiRequest<{ ok: boolean; username: string }>(
    '/api/auth/forgot/reset',
    {
      method: 'POST',
      body: JSON.stringify({ resetToken, newPassword }),
    }
  );
}

export async function apiFetchSyncVersion(): Promise<{ version: number }> {
  return apiRequest<{ version: number }>('/api/sync-version');
}

export async function apiFetchState(): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/state');
}

export async function apiSendAccountOtp(
  email: string
): Promise<{ ok: boolean; previewCode: string; email: string }> {
  return apiRequest<{ ok: boolean; previewCode: string; email: string }>(
    '/api/account/otp/send',
    {
      method: 'POST',
      body: JSON.stringify({ email }),
    }
  );
}

export async function apiVerifyAccountOtp(
  otp: string
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>('/api/account/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ otp }),
  });
}

export async function apiUpdateAccountCredentials(payload: {
  newUsername: string;
  newPassword?: string;
}): Promise<AuthSuccessResponse> {
  const res = await apiRequest<AuthSuccessResponse>('/api/account/credentials', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  return res;
}

export async function apiDeleteMyAccount(password: string): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/account/me', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  });
  setAuthToken(null);
}

export async function apiSaveUserProfile(
  profile: UserProfile
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/user/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
}

export async function apiResendVerification(): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/user/resend-verification', {
    method: 'POST',
  });
}

export async function apiSaveUserPreferences(payload: {
  appPreferences: AppPreferences;
  readerSettings: ReaderSettings;
  notifications: UserNotificationSettings;
}): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/user/preferences', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function apiSaveReadingState(payload: {
  bookmarks?: string[];
  progressMap?: Record<string, ReadingProgress>;
  readingHistory?: ReadingHistoryLog[];
  readerSettings?: ReaderSettings;
}): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/user/reading', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function apiBorrowBook(payload: {
  bookId: string;
  durationDays: number;
  notes: string;
}): Promise<{ loan: LoanRecord; state: ServerStateSnapshot }> {
  return apiRequest<{ loan: LoanRecord; state: ServerStateSnapshot }>(
    '/api/user/loans',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function apiExtendLoan(
  loanId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/user/loans/${loanId}/extend`, {
    method: 'POST',
  });
}

export async function apiReturnLoan(
  loanId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/user/loans/${loanId}/return`, {
    method: 'POST',
  });
}

export async function apiPayFine(
  fineId: string,
  paymentMethod: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/user/fines/${fineId}/pay`, {
    method: 'POST',
    body: JSON.stringify({ paymentMethod }),
  });
}

export async function apiAdminAddBook(
  book: Book
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/admin/books', {
    method: 'POST',
    body: JSON.stringify(book),
  });
}

export async function apiAdminUpdateBook(
  book: Book
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/admin/books/${book.id}`, {
    method: 'PUT',
    body: JSON.stringify(book),
  });
}

export async function apiAdminDeleteBook(
  bookId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/admin/books/${bookId}`, {
    method: 'DELETE',
  });
}

export async function apiAdminCreateLoan(payload: {
  memberId: string;
  bookId: string;
  durationDays: number;
  notes: string;
}): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/admin/loans', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminApproveLoan(
  loanId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/admin/loans/${loanId}/approve`, {
    method: 'POST',
  });
}

export async function apiAdminExtendLoan(
  loanId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/admin/loans/${loanId}/extend`, {
    method: 'POST',
  });
}

export async function apiAdminReturnLoan(
  loanId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/admin/loans/${loanId}/return`, {
    method: 'POST',
  });
}

export async function apiAdminOverdueLoan(
  loanId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/admin/loans/${loanId}/overdue`, {
    method: 'POST',
  });
}

export async function apiAdminMarkFinePaid(
  fineId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/admin/fines/${fineId}/paid`, {
    method: 'POST',
  });
}

export async function apiAdminWaiveFine(
  fineId: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(`/api/admin/fines/${fineId}/waive`, {
    method: 'POST',
  });
}

export async function apiAdminAddMember(
  name: string,
  email: string
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/admin/members', {
    method: 'POST',
    body: JSON.stringify({ name, email }),
  });
}

export async function apiAdminSetMemberStatus(
  memberId: string,
  status: MemberStatus
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>(
    `/api/admin/members/${memberId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export async function apiAdminDeleteMember(
  memberId: string
): Promise<{ removedName?: string; state: ServerStateSnapshot }> {
  return apiRequest<{ removedName?: string; state: ServerStateSnapshot }>(
    `/api/admin/members/${memberId}`,
    {
      method: 'DELETE',
    }
  );
}

export async function apiAdminSaveProfile(
  profile: AdminProfile
): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/admin/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
}

export async function apiAdminSaveSettings(payload: {
  policy: LibraryPolicySettings;
  appPreferences: AppPreferences;
}): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminRotateInviteCode(): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/admin/invite-code/rotate', {
    method: 'POST',
  });
}

export async function apiAdminResetData(): Promise<ServerStateSnapshot> {
  return apiRequest<ServerStateSnapshot>('/api/admin/reset', {
    method: 'POST',
  });
}
