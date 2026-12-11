import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { BOOKS_CATALOG } from '../src/data/books.ts';
import {
  INITIAL_ACCOUNTS,
  INITIAL_ADMIN_PROFILE,
  INITIAL_APP_PREFERENCES,
  INITIAL_FINES,
  INITIAL_LIBRARY_POLICY,
  INITIAL_LOANS,
  INITIAL_MEMBERS,
  INITIAL_PROGRESS_MAP,
  INITIAL_READING_HISTORY,
  INITIAL_USER_NOTIFICATIONS,
  INITIAL_USER_PROFILE,
} from '../src/data/seedState.ts';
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
} from '../src/types/library.ts';

interface StoredAccount {
  id: string;
  role: AppRole;
  adminTier?: AdminTier;
  username: string;
  email: string;
  name: string;
  passwordHash: string;
}

interface LibraryStore {
  version: number;
  accounts: StoredAccount[];
  books: Book[];
  loans: LoanRecord[];
  fines: FineRecord[];
  members: MemberRecord[];
  userProfiles: Record<string, UserProfile>;
  adminProfile: AdminProfile;
  adminProfiles?: Record<string, AdminProfile>;
  adminInviteCode?: string;
  appPreferencesMap: Record<string, AppPreferences>;
  userNotificationsByUser: Record<string, UserNotificationSettings>;
  libraryPolicy: LibraryPolicySettings;
  bookmarksByUser: Record<string, string[]>;
  progressByUser: Record<string, Record<string, ReadingProgress>>;
  historyByUser: Record<string, ReadingHistoryLog[]>;
  readerSettingsByUser: Record<string, ReaderSettings>;
  deletedAccountIds?: string[];
  pendingOtps?: Record<string, PendingOtpEntry>;
}

interface AccountVaultPayload {
  v: 1;
  account: StoredAccount;
  member: {
    memberCode: string;
    joinedAt: string;
    registeredAt?: string;
    verificationRequestedAt?: string;
    verificationResendCount?: number;
    status: MemberStatus;
  };
  profile?: {
    phone?: string;
    address?: string;
    bio?: string;
  };
  appPreferences?: AppPreferences;
  iat: number;
}

interface SessionPayload {
  typ: 'session';
  accountId: string;
  role: AppRole;
  username: string;
  iat: number;
  exp: number;
}

interface ResetPayload {
  typ: 'reset';
  accountId: string;
  username: string;
  iat: number;
  exp: number;
}

interface CaptchaPayload {
  typ: 'captcha';
  ans: number;
  iat: number;
  exp: number;
}

interface AdminOtpPayload {
  typ: 'admin_otp';
  email: string;
  codeHash: string;
  iat: number;
  exp: number;
}

interface VerifiedAdminEmailPayload {
  typ: 'admin_email_verified';
  email: string;
  iat: number;
  exp: number;
}

type SignedTokenPayload =
  | SessionPayload
  | ResetPayload
  | CaptchaPayload
  | AdminOtpPayload
  | VerifiedAdminEmailPayload;

interface PendingOtpEntry {
  codeHash: string;
  email: string;
  expiresAt: number;
  verified: boolean;
}

interface AuthenticatedRequest extends Request {
  session?: SessionPayload;
  authViaCookie?: boolean;
}

const DEFAULT_READER_SETTINGS: ReaderSettings = {
  theme: 'hangat',
  fontSize: 'sedang',
  fontFamily: 'serif',
};

const SESSION_COOKIE_NAME = 'pn_session';
const VAULT_COOKIE_NAME = 'pn_vault';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const VAULT_TTL_SECONDS = 30 * 24 * 60 * 60;
const RESET_TTL_SECONDS = 10 * 60;
const VERIFICATION_COOLDOWN_MS = 30 * 60 * 1000;
const KV_STORE_KEY = 'pustaka_nirmala:library_store_v1';

const IS_VERCEL = process.env.VERCEL === '1';
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'pustaka-nirmala-data')
  : path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'library-store.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');

function resolveSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;

  if (process.env.VERCEL) {
    const projectSeed =
      process.env.VERCEL_PROJECT_ID ||
      process.env.VERCEL_GIT_REPO_ID ||
      'pustaka-nirmala-vercel-project';
    return crypto
      .createHash('sha256')
      .update(`pn-vercel-secret:${projectSeed}`)
      .digest('hex');
  }

  try {
    if (fs.existsSync(SECRET_FILE)) {
      const saved = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (saved.length >= 32) return saved;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = resolveSessionSecret();
const VAULT_AES_KEY = crypto
  .createHash('sha256')
  .update(`pn-vault-key:${SESSION_SECRET}`)
  .digest();

const KV_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const HAS_REMOTE_KV = Boolean(KV_URL && KV_TOKEN);

const pendingOtps = new Map<string, PendingOtpEntry>();
const sseClients = new Set<{ res: Response; accountId: string; role: AppRole }>();

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return getTodayIso();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDaysDifference(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00`).getTime();
  const to = new Date(`${toIso}T00:00:00`).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    const originalBuf = Buffer.from(originalHex, 'hex');
    if (derivedBuf.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, originalBuf);
  } catch {
    return false;
  }
}

function hashShortToken(val: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(val)
    .digest('hex');
}

function constantTimeCompare(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function generateInviteCode(): string {
  const hex = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `PN-ADM-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

function mapAdminTierRoleTitle(tier: AdminTier | undefined): string {
  switch (tier) {
    case 'admin_konten':
      return 'Admin Kurasi & Konten';
    case 'admin_keuangan':
      return 'Admin Keuangan & Denda';
    case 'super_admin':
    default:
      return 'Super Admin Perpustakaan';
  }
}

function mapAdminTierDepartment(tier: AdminTier | undefined): string {
  switch (tier) {
    case 'admin_konten':
      return 'Divisi Katalog & Naskah Digital';
    case 'admin_keuangan':
      return 'Divisi Sirkulasi & Administrasi Denda';
    case 'super_admin':
    default:
      return 'Divisi Tata Kelola & Layanan Inti';
  }
}

function signPayload(payload: SignedTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedToken<T extends SignedTokenPayload>(
  token: string,
  expectedType: T['typ']
): T | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as T;
    if (parsed.typ !== expectedType) return null;
    if (
      typeof parsed.exp !== 'number' ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function createSessionToken(account: StoredAccount): string {
  const nowSec = Math.floor(Date.now() / 1000);
  return signPayload({
    typ: 'session',
    accountId: account.id,
    role: account.role,
    username: account.username,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  });
}

function createResetToken(account: StoredAccount): string {
  const nowSec = Math.floor(Date.now() / 1000);
  return signPayload({
    typ: 'reset',
    accountId: account.id,
    username: account.username,
    iat: nowSec,
    exp: nowSec + RESET_TTL_SECONDS,
  });
}

function isRequestHttps(req: Request): boolean {
  if (req.secure) return true;
  const forwarded = req.headers['x-forwarded-proto'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0]?.trim().toLowerCase() === 'https';
  }
  return false;
}

function appendCookieHeader(
  req: Request,
  res: Response,
  name: string,
  value: string,
  maxAgeSeconds: number
): void {
  const https = isRequestHttps(req);
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
    https ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (https) {
    attrs.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', attrs.join('; '));
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  appendCookieHeader(req, res, SESSION_COOKIE_NAME, token, SESSION_TTL_SECONDS);
}

function clearSessionCookie(req: Request, res: Response): void {
  appendCookieHeader(req, res, SESSION_COOKIE_NAME, '', 0);
}

function sealAccountVault(payload: AccountVaultPayload): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', VAULT_AES_KEY, iv);
  const plain = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

function unsealAccountVault(token: string): AccountVaultPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const ciphertext = Buffer.from(parts[2], 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
      return null;
    }
    const decipher = crypto.createDecipheriv('aes-256-gcm', VAULT_AES_KEY, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    const parsed = JSON.parse(decrypted.toString('utf8')) as AccountVaultPayload;
    if (
      !parsed ||
      parsed.v !== 1 ||
      !parsed.account ||
      parsed.account.role !== 'user' ||
      !parsed.account.id ||
      !parsed.account.username ||
      !parsed.account.passwordHash
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function setAccountVaultCookie(
  req: Request,
  res: Response,
  account: StoredAccount
): void {
  if (account.role !== 'user') return;
  const member = store.members.find((m) => m.id === account.id);
  const profile = store.userProfiles[account.id];
  const payload: AccountVaultPayload = {
    v: 1,
    account: {
      id: account.id,
      role: 'user',
      username: account.username,
      email: account.email,
      name: account.name,
      passwordHash: account.passwordHash,
    },
    member: {
      memberCode: member?.memberCode ?? profile?.memberCode ?? 'PN-MBR-NEW',
      joinedAt: member?.joinedAt ?? profile?.joinedAt ?? getTodayIso(),
      registeredAt: member?.registeredAt ?? profile?.registeredAt,
      verificationRequestedAt:
        member?.verificationRequestedAt ?? profile?.verificationRequestedAt,
      verificationResendCount:
        member?.verificationResendCount ?? profile?.verificationResendCount ?? 0,
      status: member?.status ?? profile?.status ?? 'menunggu_konfirmasi',
    },
    profile: profile
      ? {
          phone: profile.phone,
          address: profile.address,
          bio: profile.bio,
        }
      : undefined,
    appPreferences: store.appPreferencesMap[account.id],
    iat: Math.floor(Date.now() / 1000),
  };
  const sealed = sealAccountVault(payload);
  if (sealed.length <= 3600) {
    appendCookieHeader(req, res, VAULT_COOKIE_NAME, sealed, VAULT_TTL_SECONDS);
  }
}

function clearAccountVaultCookie(req: Request, res: Response): void {
  appendCookieHeader(req, res, VAULT_COOKIE_NAME, '', 0);
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function buildInitialStore(): LibraryStore {
  const adminOverride = process.env.ADMIN_PASSCODE?.trim();
  const seededAccounts: StoredAccount[] = INITIAL_ACCOUNTS.map((acc) => {
    const rawPass =
      acc.role === 'admin' && adminOverride
        ? adminOverride
        : (acc.password ?? '');
    return {
      id: acc.id,
      role: acc.role,
      ...(acc.role === 'admin'
        ? { adminTier: acc.adminTier ?? 'super_admin' }
        : {}),
      username: acc.username,
      email: acc.email,
      name: acc.name,
      passwordHash: hashPassword(rawPass),
    };
  });

  const userProfiles: Record<string, UserProfile> = {
    [INITIAL_USER_PROFILE.id]: structuredClone(INITIAL_USER_PROFILE),
  };

  const primaryAdminProfile: AdminProfile = {
    ...structuredClone(INITIAL_ADMIN_PROFILE),
    adminTier: 'super_admin',
  };

  const members: MemberRecord[] = structuredClone(INITIAL_MEMBERS).map((m) => {
    const matchedAcc = seededAccounts.find((a) => a.id === m.id);
    return matchedAcc && !m.username
      ? { ...m, username: matchedAcc.username }
      : m;
  });

  return {
    version: 1,
    accounts: seededAccounts,
    books: structuredClone(BOOKS_CATALOG),
    loans: structuredClone(INITIAL_LOANS),
    fines: structuredClone(INITIAL_FINES),
    members,
    userProfiles,
    adminProfile: primaryAdminProfile,
    adminProfiles: {
      'adm-rani-01': structuredClone(primaryAdminProfile),
    },
    adminInviteCode: process.env.ADMIN_INVITE_CODE?.trim() || generateInviteCode(),
    appPreferencesMap: {},
    userNotificationsByUser: {
      [INITIAL_USER_PROFILE.id]: structuredClone(INITIAL_USER_NOTIFICATIONS),
    },
    libraryPolicy: structuredClone(INITIAL_LIBRARY_POLICY),
    bookmarksByUser: {
      [INITIAL_USER_PROFILE.id]: ['catatan-kebun-sunyi', 'surat-musim-hujan'],
    },
    progressByUser: {
      [INITIAL_USER_PROFILE.id]: structuredClone(INITIAL_PROGRESS_MAP),
    },
    historyByUser: {
      [INITIAL_USER_PROFILE.id]: structuredClone(INITIAL_READING_HISTORY),
    },
    readerSettingsByUser: {
      [INITIAL_USER_PROFILE.id]: structuredClone(DEFAULT_READER_SETTINGS),
    },
    deletedAccountIds: [],
    pendingOtps: {},
  };
}

function normalizeLoadedStore(parsed: LibraryStore): LibraryStore {
  if (!Array.isArray(parsed.deletedAccountIds)) {
    parsed.deletedAccountIds = [];
  }
  if (!parsed.pendingOtps || typeof parsed.pendingOtps !== 'object') {
    parsed.pendingOtps = {};
  }
  if (!parsed.adminProfiles || typeof parsed.adminProfiles !== 'object') {
    parsed.adminProfiles = {
      'adm-rani-01': {
        ...parsed.adminProfile,
        adminTier: parsed.adminProfile?.adminTier ?? 'super_admin',
      },
    };
  }
  if (!parsed.adminInviteCode || typeof parsed.adminInviteCode !== 'string') {
    parsed.adminInviteCode =
      process.env.ADMIN_INVITE_CODE?.trim() || generateInviteCode();
  }
  for (const acc of parsed.accounts) {
    if (acc.role === 'admin' && !acc.adminTier) {
      acc.adminTier = 'super_admin';
    }
  }
  return parsed;
}

function loadStoreFromDisk(): LibraryStore {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      const initial = buildInitialStore();
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as LibraryStore;
    if (
      !parsed ||
      !Array.isArray(parsed.accounts) ||
      !Array.isArray(parsed.members)
    ) {
      throw new Error('Malformed store file');
    }
    return normalizeLoadedStore(parsed);
  } catch (err) {
    console.error('Failed to read store, initializing defaults:', err);
    const initial = buildInitialStore();
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    } catch {
      // Ignore write error on read-only fallback
    }
    return initial;
  }
}

let store: LibraryStore = loadStoreFromDisk();
let writeChain: Promise<void> = Promise.resolve();

type RemoteKvFetchResult =
  | { status: 'ok'; store: LibraryStore }
  | { status: 'empty' }
  | { status: 'error' };

async function fetchRemoteKvStore(): Promise<RemoteKvFetchResult> {
  if (!HAS_REMOTE_KV) return { status: 'error' };
  try {
    const res = await fetch(
      `${KV_URL.replace(/\/$/, '')}/get/${encodeURIComponent(KV_STORE_KEY)}`,
      {
        headers: { Authorization: `Bearer ${KV_TOKEN}` },
      }
    );
    if (!res.ok) return { status: 'error' };
    const body = (await res.json()) as { result?: string | null };
    if (body?.result === null || body?.result === undefined) {
      return { status: 'empty' };
    }
    if (typeof body.result !== 'string') return { status: 'error' };
    const parsed = JSON.parse(body.result) as LibraryStore;
    if (
      parsed &&
      Array.isArray(parsed.accounts) &&
      Array.isArray(parsed.members)
    ) {
      return { status: 'ok', store: normalizeLoadedStore(parsed) };
    }
    return { status: 'error' };
  } catch {
    return { status: 'error' };
  }
}

async function saveRemoteKvStore(snapshot: string): Promise<void> {
  if (!HAS_REMOTE_KV) return;
  try {
    await fetch(`${KV_URL.replace(/\/$/, '')}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${KV_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', KV_STORE_KEY, snapshot]),
    });
  } catch (err) {
    console.error('Remote KV persistence error:', err);
  }
}

async function syncFromRemoteKv(): Promise<void> {
  if (!HAS_REMOTE_KV) return;
  const remote = await fetchRemoteKvStore();
  if (remote.status === 'ok') {
    store = remote.store;
  } else if (remote.status === 'empty') {
    await saveRemoteKvStore(JSON.stringify(store));
  }
}

function broadcastSync(version: number): void {
  const payload = `event: sync\ndata: ${JSON.stringify({ version })}\n\n`;
  for (const client of sseClients) {
    try {
      client.res.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

async function persistStore(notify = true): Promise<void> {
  if (notify) {
    store.version += 1;
    broadcastSync(store.version);
  }
  const snapshot = JSON.stringify(store);
  writeChain = writeChain
    .then(async () => {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
      const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(tmpFile, snapshot, 'utf8');
      await fs.promises.rename(tmpFile, STORE_FILE);
      if (HAS_REMOTE_KV) {
        await saveRemoteKvStore(snapshot);
      }
    })
    .catch((err) => {
      console.error('Store persistence error:', err);
    });
  if (IS_VERCEL || HAS_REMOTE_KV) {
    await writeChain;
  }
}

function getEffectiveInviteCode(): string {
  if (!store.adminInviteCode) {
    store.adminInviteCode =
      process.env.ADMIN_INVITE_CODE?.trim() || generateInviteCode();
  }
  return store.adminInviteCode;
}

function resolveAdminProfileForAccount(account: StoredAccount): AdminProfile {
  const fromMap = store.adminProfiles?.[account.id];
  if (fromMap) {
    return {
      ...fromMap,
      adminTier: fromMap.adminTier ?? account.adminTier ?? 'super_admin',
    };
  }
  if (account.id === 'adm-rani-01') {
    return {
      ...store.adminProfile,
      adminTier: store.adminProfile.adminTier ?? account.adminTier ?? 'super_admin',
    };
  }
  const tier = account.adminTier ?? 'super_admin';
  return {
    staffCode: 'PN-STF-002',
    username: account.username,
    name: account.name,
    email: account.email,
    phone: '',
    roleTitle: mapAdminTierRoleTitle(tier),
    adminTier: tier,
    department: mapAdminTierDepartment(tier),
    shiftSchedule: 'Senin–Sabtu, 08:00–16:00 WIB',
    joinedAt: getTodayIso(),
    bio: 'Administrator pengelola layanan perpustakaan digital Pustaka Nirmala.',
  };
}

function toPublicAccount(acc: StoredAccount): PublicAccount {
  return {
    id: acc.id,
    role: acc.role,
    ...(acc.role === 'admin'
      ? { adminTier: acc.adminTier ?? 'super_admin' }
      : {}),
    username: acc.username,
    email: acc.email,
    name: acc.name,
  };
}

function buildStateForAccount(account: StoredAccount) {
  const appPreferences =
    store.appPreferencesMap[account.id] ?? INITIAL_APP_PREFERENCES;

  if (account.role === 'admin') {
    const adminProfile = resolveAdminProfileForAccount(account);
    const effectiveTier =
      adminProfile.adminTier ?? account.adminTier ?? 'super_admin';
    return {
      version: store.version,
      role: 'admin' as const,
      currentAccount: toPublicAccount(account),
      accounts: store.accounts.map(toPublicAccount),
      books: store.books,
      loans: store.loans,
      fines: store.fines,
      members: store.members,
      adminProfile,
      ...(effectiveTier === 'super_admin'
        ? { adminInviteCode: getEffectiveInviteCode() }
        : {}),
      libraryPolicy: store.libraryPolicy,
      appPreferences,
    };
  }

  const matchedMember = store.members.find((m) => m.id === account.id);
  const existingProfile = store.userProfiles[account.id];
  const userProfile: UserProfile = existingProfile
    ? {
        ...existingProfile,
        status: matchedMember?.status ?? existingProfile.status,
        verificationRequestedAt:
          matchedMember?.verificationRequestedAt ??
          existingProfile.verificationRequestedAt,
        verificationResendCount:
          matchedMember?.verificationResendCount ??
          existingProfile.verificationResendCount,
      }
    : {
        id: account.id,
        memberCode:
          matchedMember?.memberCode ?? `PN-MBR-${170 + store.members.length}`,
        username: account.username,
        name: account.name,
        email: account.email,
        phone: '',
        address: '',
        joinedAt: matchedMember?.joinedAt ?? getTodayIso(),
        registeredAt: matchedMember?.registeredAt,
        verificationRequestedAt: matchedMember?.verificationRequestedAt,
        verificationResendCount: matchedMember?.verificationResendCount ?? 0,
        bio: 'Anggota perpustakaan digital Pustaka Nirmala.',
        status: matchedMember?.status ?? 'menunggu_konfirmasi',
      };

  return {
    version: store.version,
    role: 'user' as const,
    currentAccount: toPublicAccount(account),
    accounts: [toPublicAccount(account)],
    books: store.books,
    loans: store.loans.filter((l) => l.memberId === account.id),
    fines: store.fines.filter((f) => f.memberId === account.id),
    userProfile,
    userNotifications:
      store.userNotificationsByUser[account.id] ?? INITIAL_USER_NOTIFICATIONS,
    bookmarks: store.bookmarksByUser[account.id] ?? [],
    progressMap: store.progressByUser[account.id] ?? {},
    readingHistory: store.historyByUser[account.id] ?? [],
    readerSettings:
      store.readerSettingsByUser[account.id] ?? DEFAULT_READER_SETTINGS,
    libraryPolicy: store.libraryPolicy,
    appPreferences,
  };
}

function extractSessionFromRequest(req: Request): {
  session: SessionPayload | null;
  viaCookie: boolean;
} {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    const verified = verifySignedToken<SessionPayload>(bearerToken, 'session');
    if (verified) return { session: verified, viaCookie: false };
  }
  const cookies = parseCookies(req);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const verified = verifySignedToken<SessionPayload>(cookieToken, 'session');
    if (verified) return { session: verified, viaCookie: true };
  }
  return { session: null, viaCookie: false };
}

function verifyCsrfIfCookieAuth(req: AuthenticatedRequest): boolean {
  if (!req.authViaCookie) return true;
  if (
    req.method === 'GET' ||
    req.method === 'HEAD' ||
    req.method === 'OPTIONS'
  ) {
    return true;
  }
  if (req.get('X-Requested-With') === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.get('origin');
  const host = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    ?.trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

async function tryRestoreAccountFromVault(
  req: Request,
  matcher?: { accountId?: string; identifier?: string }
): Promise<StoredAccount | null> {
  const cookies = parseCookies(req);
  const rawVault = cookies[VAULT_COOKIE_NAME];
  if (!rawVault) return null;

  const vault = unsealAccountVault(rawVault);
  if (!vault) return null;

  const acc = vault.account;
  if (store.deletedAccountIds?.includes(acc.id)) {
    return null;
  }

  if (matcher?.accountId && acc.id !== matcher.accountId) {
    return null;
  }
  if (matcher?.identifier) {
    const idLower = matcher.identifier.trim().toLowerCase();
    if (
      acc.username.toLowerCase() !== idLower &&
      acc.email.toLowerCase() !== idLower
    ) {
      return null;
    }
  }

  const existing = store.accounts.find((a) => a.id === acc.id);
  if (existing) return existing;

  // Guard against username/email collision with another active account
  const conflict = store.accounts.some(
    (a) =>
      a.username.toLowerCase() === acc.username.toLowerCase() ||
      a.email.toLowerCase() === acc.email.toLowerCase()
  );
  if (conflict) return null;

  const restoredAccount: StoredAccount = {
    id: acc.id,
    role: 'user',
    username: acc.username,
    email: acc.email,
    name: acc.name,
    passwordHash: acc.passwordHash,
  };
  store.accounts.push(restoredAccount);

  if (!store.members.some((m) => m.id === acc.id)) {
    store.members.unshift({
      id: acc.id,
      memberCode: vault.member.memberCode,
      username: acc.username,
      name: acc.name,
      email: acc.email,
      joinedAt: vault.member.joinedAt,
      registeredAt: vault.member.registeredAt,
      verificationRequestedAt: vault.member.verificationRequestedAt,
      verificationResendCount: vault.member.verificationResendCount ?? 0,
      status: vault.member.status,
      activeLoansCount: 0,
    });
  }

  if (!store.userProfiles[acc.id]) {
    store.userProfiles[acc.id] = {
      id: acc.id,
      memberCode: vault.member.memberCode,
      username: acc.username,
      name: acc.name,
      email: acc.email,
      phone: vault.profile?.phone ?? '',
      address: vault.profile?.address ?? '',
      joinedAt: vault.member.joinedAt,
      registeredAt: vault.member.registeredAt,
      verificationRequestedAt: vault.member.verificationRequestedAt,
      verificationResendCount: vault.member.verificationResendCount ?? 0,
      bio:
        vault.profile?.bio ?? 'Anggota perpustakaan digital Pustaka Nirmala.',
      status: vault.member.status,
    };
  }

  if (vault.appPreferences && !store.appPreferencesMap[acc.id]) {
    store.appPreferencesMap[acc.id] = vault.appPreferences;
  }
  if (!store.userNotificationsByUser[acc.id]) {
    store.userNotificationsByUser[acc.id] = structuredClone(
      INITIAL_USER_NOTIFICATIONS
    );
  }
  if (!store.bookmarksByUser[acc.id]) {
    store.bookmarksByUser[acc.id] = [];
  }
  if (!store.progressByUser[acc.id]) {
    store.progressByUser[acc.id] = {};
  }
  if (!store.historyByUser[acc.id]) {
    store.historyByUser[acc.id] = [];
  }
  if (!store.readerSettingsByUser[acc.id]) {
    store.readerSettingsByUser[acc.id] = structuredClone(DEFAULT_READER_SETTINGS);
  }

  await persistStore(false);
  return restoredAccount;
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const { session, viaCookie } = extractSessionFromRequest(req);
  if (!session) {
    res.status(401).json({
      code: 'UNAUTHENTICATED',
      message: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
    });
    return;
  }

  req.session = session;
  req.authViaCookie = viaCookie;

  if (!verifyCsrfIfCookieAuth(req)) {
    res.status(403).json({
      code: 'CSRF_FAILED',
      message: 'Permintaan tidak valid. Muat ulang halaman dan coba lagi.',
    });
    return;
  }

  let account = store.accounts.find((a) => a.id === session.accountId);
  if (!account && !store.deletedAccountIds?.includes(session.accountId)) {
    const restored = await tryRestoreAccountFromVault(req, {
      accountId: session.accountId,
    });
    if (restored) {
      account = restored;
    }
  }
  if (!account) {
    clearSessionCookie(req, res);
    clearAccountVaultCookie(req, res);
    res.status(401).json({
      code: 'ACCOUNT_DELETED',
      message: 'Akun Anda tidak lagi terdaftar atau telah dihapus.',
    });
    return;
  }

  next();
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  void requireAuth(req, res, () => {
    if (req.session?.role !== 'admin') {
      res.status(403).json({
        code: 'FORBIDDEN',
        message: 'Akses ini hanya tersedia untuk pustakawan (admin).',
      });
      return;
    }
    next();
  });
}

function removeMemberAndCascade(memberId: string): {
  removed: boolean;
  memberName?: string;
} {
  const targetMember = store.members.find((m) => m.id === memberId);
  const targetAccount = store.accounts.find((a) => a.id === memberId);
  if (targetAccount?.role === 'admin') {
    return { removed: false };
  }
  if (!targetMember && !targetAccount) {
    return { removed: false };
  }

  const memberLoans = store.loans.filter((l) => l.memberId === memberId);
  for (const loan of memberLoans) {
    if (loan.status !== 'dikembalikan') {
      const book = store.books.find((b) => b.id === loan.bookId);
      if (book) {
        book.availableStock = Math.min(book.stock, book.availableStock + 1);
      }
    }
  }

  store.loans = store.loans.filter((l) => l.memberId !== memberId);
  store.fines = store.fines.filter((f) => f.memberId !== memberId);
  store.members = store.members.filter((m) => m.id !== memberId);
  store.accounts = store.accounts.filter((a) => a.id !== memberId);
  delete store.userProfiles[memberId];
  delete store.appPreferencesMap[memberId];
  delete store.userNotificationsByUser[memberId];
  delete store.bookmarksByUser[memberId];
  delete store.progressByUser[memberId];
  delete store.historyByUser[memberId];
  delete store.readerSettingsByUser[memberId];
  pendingOtps.delete(memberId);
  if (store.pendingOtps) {
    delete store.pendingOtps[memberId];
  }
  store.deletedAccountIds = Array.from(
    new Set([...(store.deletedAccountIds ?? []), memberId])
  ).slice(-500);

  return {
    removed: true,
    memberName: targetMember?.name ?? targetAccount?.name,
  };
}

function sanitizeImageDataOrUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/webp;base64,') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed.slice(0, 6_000_000);
  }
  return undefined;
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '12mb' }));

  // Keep in-memory store synced with remote KV when configured (e.g., on Vercel)
  app.use('/api', async (_req, _res, next) => {
    if (HAS_REMOTE_KV) {
      await syncFromRemoteKv();
    }
    next();
  });

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      version: store.version,
      persistentCloudKv: HAS_REMOTE_KV,
    });
  });

  // Restore current session if cookie or bearer is valid
  app.get('/api/auth/session', async (req, res) => {
    const { session } = extractSessionFromRequest(req);
    if (!session) {
      res.json({ authenticated: false });
      return;
    }
    let account = store.accounts.find((a) => a.id === session.accountId);
    if (!account && !store.deletedAccountIds?.includes(session.accountId)) {
      const restored = await tryRestoreAccountFromVault(req, {
        accountId: session.accountId,
      });
      if (restored) {
        account = restored;
      }
    }
    if (!account) {
      clearSessionCookie(req, res);
      clearAccountVaultCookie(req, res);
      res.json({ authenticated: false, code: 'ACCOUNT_DELETED' });
      return;
    }
    const freshToken = createSessionToken(account);
    setSessionCookie(req, res, freshToken);
    setAccountVaultCookie(req, res, account);
    res.json({
      authenticated: true,
      token: freshToken,
      ...buildStateForAccount(account),
    });
  });

  // Login
  app.post('/api/auth/login', async (req, res) => {
    const identifier =
      typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password.trim() : '';

    if (!identifier || !password) {
      res.status(400).json({
        message: 'Harap isi username atau email serta kata sandi Anda.',
      });
      return;
    }

    let matched = store.accounts.find(
      (acc) =>
        acc.username.toLowerCase() === identifier ||
        acc.email.toLowerCase() === identifier
    );
    if (!matched) {
      const restored = await tryRestoreAccountFromVault(req, { identifier });
      if (restored) {
        matched = restored;
      }
    }

    const adminPasscodeEnv = process.env.ADMIN_PASSCODE?.trim();
    const validPass = matched
      ? verifyPassword(password, matched.passwordHash) ||
        (matched.role === 'admin' &&
          Boolean(adminPasscodeEnv) &&
          password === adminPasscodeEnv)
      : false;

    if (!matched || !validPass) {
      res.status(401).json({
        message: 'Username, email, atau kata sandi tidak sesuai.',
      });
      return;
    }

    const token = createSessionToken(matched);
    setSessionCookie(req, res, token);
    setAccountVaultCookie(req, res, matched);
    res.json({
      token,
      ...buildStateForAccount(matched),
    });
  });

  // Sign up
  app.post('/api/auth/signup', async (req, res) => {
    const cleanName =
      typeof req.body?.name === 'string'
        ? req.body.name.trim().slice(0, 100)
        : '';
    const cleanUsername =
      typeof req.body?.username === 'string'
        ? req.body.username
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '')
            .slice(0, 50)
        : '';
    const cleanEmail =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase().slice(0, 120)
        : '';
    const rawPassword =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!cleanName || !cleanUsername || !cleanEmail || !rawPassword) {
      res.status(400).json({ message: 'Semua kolom pendaftaran wajib diisi.' });
      return;
    }
    if (cleanUsername.length < 4) {
      res
        .status(400)
        .json({ message: 'Username minimal terdiri dari 4 karakter.' });
      return;
    }
    if (rawPassword.length < 6) {
      res.status(400).json({ message: 'Kata sandi minimal 6 karakter.' });
      return;
    }

    const exists = store.accounts.some(
      (acc) =>
        acc.username.toLowerCase() === cleanUsername ||
        acc.email.toLowerCase() === cleanEmail
    );
    if (exists) {
      res
        .status(409)
        .json({ message: 'Username atau email tersebut sudah terdaftar.' });
      return;
    }

    const accountId = `usr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const newAccount: StoredAccount = {
      id: accountId,
      role: 'user',
      username: cleanUsername,
      email: cleanEmail,
      name: cleanName,
      passwordHash: hashPassword(rawPassword),
    };

    const nextNumber = 170 + store.members.length;
    const memberCode = `PN-MBR-${nextNumber}`;
    const today = getTodayIso();
    const nowIso = new Date().toISOString();

    const newMember: MemberRecord = {
      id: accountId,
      memberCode,
      username: cleanUsername,
      name: cleanName,
      email: cleanEmail,
      joinedAt: today,
      registeredAt: nowIso,
      verificationRequestedAt: nowIso,
      verificationResendCount: 0,
      status: 'menunggu_konfirmasi',
      activeLoansCount: 0,
    };

    const newProfile: UserProfile = {
      id: accountId,
      memberCode,
      username: cleanUsername,
      name: cleanName,
      email: cleanEmail,
      phone: '',
      address: '',
      joinedAt: today,
      registeredAt: nowIso,
      verificationRequestedAt: nowIso,
      verificationResendCount: 0,
      bio: 'Anggota perpustakaan digital Pustaka Nirmala.',
      status: 'menunggu_konfirmasi',
    };

    store.accounts.push(newAccount);
    store.members.unshift(newMember);
    store.userProfiles[accountId] = newProfile;
    store.userNotificationsByUser[accountId] = structuredClone(
      INITIAL_USER_NOTIFICATIONS
    );
    store.bookmarksByUser[accountId] = [];
    store.progressByUser[accountId] = {};
    store.historyByUser[accountId] = [];
    store.readerSettingsByUser[accountId] = structuredClone(
      DEFAULT_READER_SETTINGS
    );

    await persistStore(true);

    const token = createSessionToken(newAccount);
    setSessionCookie(req, res, token);
    setAccountVaultCookie(req, res, newAccount);
    res.status(201).json({
      token,
      isNewRegistration: true,
      ...buildStateForAccount(newAccount),
    });
  });

  // Admin Registration: CAPTCHA challenge
  app.get('/api/auth/admin-captcha', (_req, res) => {
    const useSub = Math.random() < 0.35;
    const a = Math.floor(4 + Math.random() * 15);
    const b = useSub
      ? Math.floor(1 + Math.random() * (a - 2))
      : Math.floor(2 + Math.random() * 14);
    const ans = useSub ? a - b : a + b;
    const question = useSub ? `${a} - ${b} = ?` : `${a} + ${b} = ?`;
    const nowSec = Math.floor(Date.now() / 1000);
    const captchaToken = signPayload({
      typ: 'captcha',
      ans,
      iat: nowSec,
      exp: nowSec + 10 * 60,
    });
    res.json({ question, captchaToken });
  });

  // Admin Registration: Send Email OTP verification
  app.post('/api/auth/admin-otp/send', (req, res) => {
    const cleanEmail =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase().slice(0, 120)
        : '';
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res
        .status(400)
        .json({ message: 'Masukkan alamat email kerja yang valid.' });
      return;
    }

    const emailExists = store.accounts.some(
      (acc) => acc.email.toLowerCase() === cleanEmail
    );
    if (emailExists) {
      res.status(409).json({
        message: 'Email tersebut sudah terdaftar pada akun Pustaka Nirmala.',
      });
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const nowSec = Math.floor(Date.now() / 1000);
    const otpToken = signPayload({
      typ: 'admin_otp',
      email: cleanEmail,
      codeHash: hashShortToken(code),
      iat: nowSec,
      exp: nowSec + 10 * 60,
    });

    res.json({
      ok: true,
      otpToken,
      previewCode: code,
      email: cleanEmail,
    });
  });

  // Admin Registration: Verify Email OTP
  app.post('/api/auth/admin-otp/verify', (req, res) => {
    const cleanEmail =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase().slice(0, 120)
        : '';
    const otpInput =
      typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const otpToken =
      typeof req.body?.otpToken === 'string' ? req.body.otpToken : '';

    const payload = verifySignedToken<AdminOtpPayload>(otpToken, 'admin_otp');
    if (!payload || payload.email !== cleanEmail) {
      res.status(400).json({
        message: 'Sesi OTP kedaluwarsa atau email berubah. Kirim ulang OTP.',
      });
      return;
    }

    if (
      !otpInput ||
      !constantTimeCompare(hashShortToken(otpInput), payload.codeHash)
    ) {
      res
        .status(400)
        .json({ message: 'Kode OTP email admin 6 digit tidak sesuai.' });
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const verifiedEmailToken = signPayload({
      typ: 'admin_email_verified',
      email: cleanEmail,
      iat: nowSec,
      exp: nowSec + 30 * 60,
    });

    res.json({
      ok: true,
      verifiedEmailToken,
      email: cleanEmail,
    });
  });

  // Admin Sign Up (with Invite Token, CAPTCHA, Email OTP & Role Tier)
  app.post('/api/auth/admin-signup', async (req, res) => {
    const cleanName =
      typeof req.body?.name === 'string'
        ? req.body.name.trim().slice(0, 100)
        : '';
    const cleanEmail =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase().slice(0, 120)
        : '';
    const cleanUsername =
      typeof req.body?.username === 'string'
        ? req.body.username
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '')
            .slice(0, 50)
        : '';
    const rawPassword =
      typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedTier = req.body?.adminTier;
    const inviteCodeInput =
      typeof req.body?.inviteCode === 'string'
        ? req.body.inviteCode.trim()
        : '';
    const captchaToken =
      typeof req.body?.captchaToken === 'string' ? req.body.captchaToken : '';
    const captchaAnswerRaw =
      typeof req.body?.captchaAnswer === 'string' ||
      typeof req.body?.captchaAnswer === 'number'
        ? String(req.body.captchaAnswer).trim()
        : '';
    const verifiedEmailToken =
      typeof req.body?.verifiedEmailToken === 'string'
        ? req.body.verifiedEmailToken
        : '';

    if (
      !cleanName ||
      !cleanEmail ||
      !cleanUsername ||
      !rawPassword ||
      !inviteCodeInput
    ) {
      res.status(400).json({
        message: 'Harap lengkapi seluruh kolom identitas, kata sandi, dan token akses admin.',
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res
        .status(400)
        .json({ message: 'Format email kerja admin tidak valid.' });
      return;
    }

    if (cleanUsername.length < 4 || !/^[a-z0-9._-]+$/.test(cleanUsername)) {
      res.status(400).json({
        message:
          'Username admin minimal 4 karakter (hanya huruf, angka, titik, garis bawah, atau tanda hubung).',
      });
      return;
    }

    const hasLetter = /[A-Za-z]/.test(rawPassword);
    const hasNumOrSym = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(
      rawPassword
    );
    if (rawPassword.length < 8 || !hasLetter || !hasNumOrSym) {
      res.status(400).json({
        message:
          'Kata sandi admin minimal 8 karakter dengan kombinasi huruf dan angka/simbol.',
      });
      return;
    }

    const validTier: AdminTier =
      requestedTier === 'admin_konten' ||
      requestedTier === 'admin_keuangan' ||
      requestedTier === 'super_admin'
        ? requestedTier
        : 'admin_konten';

    const storeInvite = getEffectiveInviteCode();
    const envInvite = process.env.ADMIN_INVITE_CODE?.trim();
    const validInvite =
      constantTimeCompare(inviteCodeInput, storeInvite) ||
      (Boolean(envInvite) && constantTimeCompare(inviteCodeInput, envInvite!));

    if (!validInvite) {
      res.status(403).json({
        message:
          'Kode undangan / token akses admin tidak valid. Hubungi Super Admin untuk mendapatkan token aktif.',
      });
      return;
    }

    const captchaPayload = verifySignedToken<CaptchaPayload>(
      captchaToken,
      'captcha'
    );
    const parsedCaptchaAns = Number(captchaAnswerRaw);
    if (
      !captchaPayload ||
      !captchaAnswerRaw ||
      !Number.isFinite(parsedCaptchaAns) ||
      parsedCaptchaAns !== captchaPayload.ans
    ) {
      res.status(400).json({
        message:
          'Jawaban CAPTCHA tidak tepat atau kedaluwarsa. Muat ulang tantangan dan coba lagi.',
      });
      return;
    }

    const verifiedEmailPayload =
      verifySignedToken<VerifiedAdminEmailPayload>(
        verifiedEmailToken,
        'admin_email_verified'
      );
    if (!verifiedEmailPayload || verifiedEmailPayload.email !== cleanEmail) {
      res.status(403).json({
        message:
          'Email kerja belum diverifikasi dengan kode OTP. Klik Kirim OTP dan verifikasi email terlebih dahulu.',
      });
      return;
    }

    const duplicate = store.accounts.some(
      (acc) =>
        acc.username.toLowerCase() === cleanUsername ||
        acc.email.toLowerCase() === cleanEmail
    );
    if (duplicate) {
      res.status(409).json({
        message: 'Username atau email kerja tersebut sudah terdaftar.',
      });
      return;
    }

    const existingAdminCount = store.accounts.filter(
      (a) => a.role === 'admin'
    ).length;
    const accountId = `adm-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const staffCode = `PN-STF-${String(existingAdminCount + 1).padStart(3, '0')}`;

    const newAdminAccount: StoredAccount = {
      id: accountId,
      role: 'admin',
      adminTier: validTier,
      username: cleanUsername,
      email: cleanEmail,
      name: cleanName,
      passwordHash: hashPassword(rawPassword),
    };

    const newAdminProfile: AdminProfile = {
      staffCode,
      username: cleanUsername,
      name: cleanName,
      email: cleanEmail,
      phone: '',
      roleTitle: mapAdminTierRoleTitle(validTier),
      adminTier: validTier,
      department: mapAdminTierDepartment(validTier),
      shiftSchedule: 'Senin–Sabtu, 08:00–16:00 WIB',
      joinedAt: getTodayIso(),
      bio: `Administrator terdaftar (${mapAdminTierRoleTitle(validTier)}) pada portal Pustaka Nirmala.`,
    };

    store.accounts.push(newAdminAccount);
    store.adminProfiles = store.adminProfiles ?? {};
    store.adminProfiles[accountId] = newAdminProfile;
    await persistStore(true);

    const token = createSessionToken(newAdminAccount);
    setSessionCookie(req, res, token);
    res.status(201).json({
      token,
      isNewRegistration: true,
      ...buildStateForAccount(newAdminAccount),
    });
  });

  // Logout
  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Forgot Password - Verify identifier
  app.post('/api/auth/forgot/verify', async (req, res) => {
    const target =
      typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim().toLowerCase()
        : '';
    if (!target) {
      res
        .status(400)
        .json({ message: 'Masukkan username atau email yang terdaftar.' });
      return;
    }

    let found = store.accounts.find(
      (acc) =>
        acc.username.toLowerCase() === target ||
        acc.email.toLowerCase() === target
    );
    if (!found) {
      const restored = await tryRestoreAccountFromVault(req, {
        identifier: target,
      });
      if (restored) {
        found = restored;
      }
    }
    if (!found) {
      res.status(404).json({
        message: 'Akun dengan username atau email tersebut tidak ditemukan.',
      });
      return;
    }

    res.json({
      username: found.username,
      resetToken: createResetToken(found),
    });
  });

  // Forgot Password - Confirm reset
  app.post('/api/auth/forgot/reset', async (req, res) => {
    const resetToken =
      typeof req.body?.resetToken === 'string' ? req.body.resetToken : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    const payload = verifySignedToken<ResetPayload>(resetToken, 'reset');
    if (!payload) {
      res.status(400).json({
        message:
          'Sesi atur ulang kata sandi sudah kedaluwarsa. Ulangi langkah verifikasi.',
      });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ message: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }

    let account = store.accounts.find((a) => a.id === payload.accountId);
    if (!account && !store.deletedAccountIds?.includes(payload.accountId)) {
      const restored = await tryRestoreAccountFromVault(req, {
        accountId: payload.accountId,
      });
      if (restored) {
        account = restored;
      }
    }
    if (!account) {
      res.status(404).json({ message: 'Akun tidak ditemukan.' });
      return;
    }

    account.passwordHash = hashPassword(newPassword);
    await persistStore(true);
    setAccountVaultCookie(req, res, account);
    res.json({ ok: true, username: account.username });
  });

  // Sync version check
  app.get('/api/sync-version', requireAuth, (_req, res) => {
    res.json({ version: store.version });
  });

  // Full scoped state snapshot
  app.get('/api/state', requireAuth, (req: AuthenticatedRequest, res) => {
    const account = store.accounts.find((a) => a.id === req.session!.accountId);
    if (!account) {
      res.status(401).json({ code: 'ACCOUNT_DELETED' });
      return;
    }
    setAccountVaultCookie(req, res, account);
    res.json(buildStateForAccount(account));
  });

  // Server-Sent Events stream (primarily used on long-lived Node servers)
  app.get('/api/events', requireAuth, (req: AuthenticatedRequest, res) => {
    if (IS_VERCEL) {
      res.status(204).end();
      return;
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const client = {
      res,
      accountId: req.session!.accountId,
      role: req.session!.role,
    };
    sseClients.add(client);

    res.write(
      `event: sync\ndata: ${JSON.stringify({ version: store.version })}\n\n`
    );

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(client);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(client);
    });
  });

  // Email OTP for changing username/password
  app.post(
    '/api/account/otp/send',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account) {
        res.status(404).json({ message: 'Akun tidak ditemukan.' });
        return;
      }
      const emailInput =
        typeof req.body?.email === 'string'
          ? req.body.email.trim().toLowerCase()
          : '';

      const currentEmail =
        account.role === 'admin'
          ? resolveAdminProfileForAccount(account).email.trim().toLowerCase()
          : (store.userProfiles[account.id]?.email ?? account.email)
              .trim()
              .toLowerCase();

      if (!emailInput || emailInput !== currentEmail) {
        res.status(400).json({
          message:
            'Email tidak cocok dengan email terdaftar pada akun ini. Simpan email baru di profil terlebih dahulu jika ingin menggantinya.',
        });
        return;
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      const otpEntry: PendingOtpEntry = {
        codeHash: hashShortToken(code),
        email: currentEmail,
        expiresAt: Date.now() + 10 * 60 * 1000,
        verified: false,
      };
      pendingOtps.set(account.id, otpEntry);
      store.pendingOtps = store.pendingOtps ?? {};
      store.pendingOtps[account.id] = otpEntry;
      if (HAS_REMOTE_KV) {
        await persistStore(false);
      }

      res.json({ ok: true, previewCode: code, email: currentEmail });
    }
  );

  app.post(
    '/api/account/otp/verify',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const accountId = req.session!.accountId;
      const otpInput =
        typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
      const entry = pendingOtps.get(accountId) ?? store.pendingOtps?.[accountId];

      if (!entry || entry.expiresAt < Date.now()) {
        res
          .status(400)
          .json({ message: 'Kirim kode verifikasi terlebih dahulu.' });
        return;
      }
      if (!otpInput || hashShortToken(otpInput) !== entry.codeHash) {
        res
          .status(400)
          .json({ message: 'Kode verifikasi 6 digit tidak sesuai.' });
        return;
      }

      entry.verified = true;
      pendingOtps.set(accountId, entry);
      store.pendingOtps = store.pendingOtps ?? {};
      store.pendingOtps[accountId] = entry;
      if (HAS_REMOTE_KV) {
        await persistStore(false);
      }
      res.json({ ok: true });
    }
  );

  // Update username / password (requires verified OTP)
  app.put(
    '/api/account/credentials',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account) {
        res.status(404).json({ message: 'Akun tidak ditemukan.' });
        return;
      }

      const entry =
        pendingOtps.get(account.id) ?? store.pendingOtps?.[account.id];
      if (!entry || !entry.verified || entry.expiresAt < Date.now()) {
        res.status(403).json({
          message:
            'Harap verifikasi email terlebih dahulu sebelum menyimpan perubahan akun.',
        });
        return;
      }

      const cleanUsername =
        typeof req.body?.newUsername === 'string'
          ? req.body.newUsername
              .trim()
              .toLowerCase()
              .replace(/\s+/g, '')
              .slice(0, 50)
          : '';
      const newPassword =
        typeof req.body?.newPassword === 'string'
          ? req.body.newPassword.trim()
          : '';

      if (cleanUsername.length < 4) {
        res.status(400).json({
          message: 'Username minimal terdiri dari 4 karakter tanpa spasi.',
        });
        return;
      }

      const duplicate = store.accounts.some(
        (a) =>
          a.id !== account.id && a.username.toLowerCase() === cleanUsername
      );
      if (duplicate) {
        res.status(409).json({
          message: 'Username tersebut sudah digunakan oleh akun lain.',
        });
        return;
      }

      if (newPassword && newPassword.length < 6) {
        res
          .status(400)
          .json({ message: 'Kata sandi baru minimal 6 karakter.' });
        return;
      }

      account.username = cleanUsername;
      if (newPassword) {
        account.passwordHash = hashPassword(newPassword);
      }

      if (account.role === 'user') {
        const profile = store.userProfiles[account.id];
        if (profile) {
          profile.username = cleanUsername;
        }
        const member = store.members.find((m) => m.id === account.id);
        if (member) {
          member.username = cleanUsername;
        }
      } else {
        store.adminProfiles = store.adminProfiles ?? {};
        const adminProfile = resolveAdminProfileForAccount(account);
        adminProfile.username = cleanUsername;
        store.adminProfiles[account.id] = adminProfile;
        if (account.id === 'adm-rani-01') {
          store.adminProfile.username = cleanUsername;
        }
      }

      pendingOtps.delete(account.id);
      if (store.pendingOtps) {
        delete store.pendingOtps[account.id];
      }
      await persistStore(true);

      const freshToken = createSessionToken(account);
      setSessionCookie(req, res, freshToken);
      setAccountVaultCookie(req, res, account);
      res.json({
        token: freshToken,
        ...buildStateForAccount(account),
      });
    }
  );

  // Member deletes own account
  app.delete(
    '/api/account/me',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account) {
        res.status(404).json({ message: 'Akun tidak ditemukan.' });
        return;
      }
      if (account.role === 'admin') {
        res.status(403).json({
          message: 'Akun admin utama tidak dapat dihapus dari portal pengguna.',
        });
        return;
      }

      const password =
        typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (!password || !verifyPassword(password, account.passwordHash)) {
        res.status(403).json({
          message:
            'Kata sandi konfirmasi tidak sesuai. Penghapusan akun dibatalkan.',
        });
        return;
      }

      removeMemberAndCascade(account.id);
      await persistStore(true);
      clearSessionCookie(req, res);
      clearAccountVaultCookie(req, res);
      res.json({ ok: true });
    }
  );

  // User profile update
  app.put(
    '/api/user/profile',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account || account.role !== 'user') {
        res.status(403).json({ message: 'Akses ditolak.' });
        return;
      }

      const current = store.userProfiles[account.id] ?? {
        ...INITIAL_USER_PROFILE,
        id: account.id,
        username: account.username,
        name: account.name,
        email: account.email,
      };

      const nextName =
        typeof req.body?.name === 'string' && req.body.name.trim()
          ? req.body.name.trim().slice(0, 100)
          : current.name;
      const nextEmail =
        typeof req.body?.email === 'string' && req.body.email.trim()
          ? req.body.email.trim().toLowerCase().slice(0, 120)
          : current.email;
      const nextPhone =
        typeof req.body?.phone === 'string'
          ? req.body.phone.trim().slice(0, 40)
          : current.phone;
      const nextAddress =
        typeof req.body?.address === 'string'
          ? req.body.address.trim().slice(0, 250)
          : current.address;
      const nextBio =
        typeof req.body?.bio === 'string'
          ? req.body.bio.trim().slice(0, 400)
          : current.bio;
      const hasAvatarKey =
        req.body && Object.prototype.hasOwnProperty.call(req.body, 'avatarUrl');
      const nextAvatarUrl = hasAvatarKey
        ? sanitizeImageDataOrUrl(req.body.avatarUrl)
        : current.avatarUrl;

      const updated: UserProfile = {
        ...current,
        name: nextName,
        email: nextEmail,
        phone: nextPhone,
        address: nextAddress,
        bio: nextBio,
        avatarUrl: nextAvatarUrl,
      };

      store.userProfiles[account.id] = updated;
      account.name = nextName;
      account.email = nextEmail;

      const member = store.members.find((m) => m.id === account.id);
      if (member) {
        member.name = nextName;
        member.email = nextEmail;
      }

      for (const loan of store.loans) {
        if (loan.memberId === account.id) loan.memberName = nextName;
      }
      for (const fine of store.fines) {
        if (fine.memberId === account.id) fine.memberName = nextName;
      }

      await persistStore(true);
      setAccountVaultCookie(req, res, account);
      res.json(buildStateForAccount(account));
    }
  );

  // Member resend verification request (30-min cooldown)
  app.post(
    '/api/user/resend-verification',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account || account.role !== 'user') {
        res.status(403).json({ message: 'Akses ditolak.' });
        return;
      }

      const member = store.members.find((m) => m.id === account.id);
      const profile = store.userProfiles[account.id];
      const status = member?.status ?? profile?.status ?? 'menunggu_konfirmasi';
      if (status !== 'menunggu_konfirmasi') {
        res
          .status(400)
          .json({ message: 'Akun Anda sudah tidak menunggu konfirmasi.' });
        return;
      }

      const lastReq =
        member?.verificationRequestedAt ??
        profile?.verificationRequestedAt ??
        member?.registeredAt ??
        profile?.registeredAt;
      if (lastReq) {
        const lastMs = new Date(lastReq).getTime();
        if (
          !Number.isNaN(lastMs) &&
          Date.now() - lastMs < VERIFICATION_COOLDOWN_MS
        ) {
          res.status(429).json({
            message: 'Pengajuan ulang verifikasi tersedia setiap 30 menit.',
          });
          return;
        }
      }

      const nowIso = new Date().toISOString();
      const nextCount =
        (member?.verificationResendCount ??
          profile?.verificationResendCount ??
          0) + 1;

      if (member) {
        member.verificationRequestedAt = nowIso;
        member.verificationResendCount = nextCount;
      }
      if (profile) {
        profile.verificationRequestedAt = nowIso;
        profile.verificationResendCount = nextCount;
      }

      await persistStore(true);
      setAccountVaultCookie(req, res, account);
      res.json(buildStateForAccount(account));
    }
  );

  // User preferences & notifications
  app.put(
    '/api/user/preferences',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account) {
        res.status(404).json({ message: 'Akun tidak ditemukan.' });
        return;
      }

      if (req.body?.appPreferences) {
        store.appPreferencesMap[account.id] = {
          language: req.body.appPreferences.language === 'en' ? 'en' : 'id',
          theme:
            req.body.appPreferences.theme === 'krem' ||
            req.body.appPreferences.theme === 'malam'
              ? req.body.appPreferences.theme
              : 'pink',
          fontSize:
            req.body.appPreferences.fontSize === 'kecil' ||
            req.body.appPreferences.fontSize === 'besar'
              ? req.body.appPreferences.fontSize
              : 'sedang',
        };
      }

      if (req.body?.readerSettings && account.role === 'user') {
        store.readerSettingsByUser[account.id] = {
          theme:
            req.body.readerSettings.theme === 'terang' ||
            req.body.readerSettings.theme === 'malam'
              ? req.body.readerSettings.theme
              : 'hangat',
          fontSize:
            req.body.readerSettings.fontSize === 'kecil' ||
            req.body.readerSettings.fontSize === 'besar'
              ? req.body.readerSettings.fontSize
              : 'sedang',
          fontFamily:
            req.body.readerSettings.fontFamily === 'sans' ? 'sans' : 'serif',
        };
      }

      if (req.body?.notifications && account.role === 'user') {
        store.userNotificationsByUser[account.id] = {
          dueReminderH3: Boolean(req.body.notifications.dueReminderH3),
          dueReminderH1: Boolean(req.body.notifications.dueReminderH1),
          weeklyDigest: Boolean(req.body.notifications.weeklyDigest),
          autoSaveProgress: Boolean(req.body.notifications.autoSaveProgress),
        };
      }

      await persistStore(true);
      setAccountVaultCookie(req, res, account);
      res.json(buildStateForAccount(account));
    }
  );

  // User reading state
  app.put(
    '/api/user/reading',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account || account.role !== 'user') {
        res.status(403).json({ message: 'Akses ditolak.' });
        return;
      }

      if (Array.isArray(req.body?.bookmarks)) {
        store.bookmarksByUser[account.id] = req.body.bookmarks
          .filter((x: unknown): x is string => typeof x === 'string')
          .slice(0, 500);
      }
      if (req.body?.progressMap && typeof req.body.progressMap === 'object') {
        store.progressByUser[account.id] = req.body.progressMap;
      }
      if (Array.isArray(req.body?.readingHistory)) {
        store.historyByUser[account.id] = req.body.readingHistory.slice(0, 30);
      }
      if (
        req.body?.readerSettings &&
        typeof req.body.readerSettings === 'object'
      ) {
        store.readerSettingsByUser[account.id] = req.body.readerSettings;
      }

      await persistStore(true);
      res.json(buildStateForAccount(account));
    }
  );

  // User borrows a book
  app.post(
    '/api/user/loans',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account || account.role !== 'user') {
        res.status(403).json({ message: 'Akses ditolak.' });
        return;
      }

      const member = store.members.find((m) => m.id === account.id);
      const profile = store.userProfiles[account.id];
      const status = member?.status ?? profile?.status ?? 'menunggu_konfirmasi';

      if (status === 'menunggu_konfirmasi') {
        res.status(403).json({
          message:
            'Akun Anda menunggu konfirmasi admin sebelum dapat meminjam buku.',
        });
        return;
      }
      if (status === 'ditangguhkan') {
        res.status(403).json({
          message:
            'Keanggotaan sedang ditangguhkan. Hubungi admin perpustakaan.',
        });
        return;
      }

      const activeCount = store.loans.filter(
        (l) => l.memberId === account.id && l.status !== 'dikembalikan'
      ).length;
      if (activeCount >= store.libraryPolicy.maxActiveLoansPerUser) {
        res.status(400).json({
          message: `Batas maksimal peminjaman (${store.libraryPolicy.maxActiveLoansPerUser} buku) telah tercapai.`,
        });
        return;
      }

      const bookId =
        typeof req.body?.bookId === 'string' ? req.body.bookId : '';
      const durationDays = Math.min(
        store.libraryPolicy.maxLoanDays,
        Math.max(1, Number(req.body?.durationDays) || 7)
      );
      const notes =
        typeof req.body?.notes === 'string'
          ? req.body.notes.trim().slice(0, 300)
          : '';

      const book = store.books.find((b) => b.id === bookId);
      if (!book || book.availableStock <= 0) {
        res.status(400).json({ message: 'Stok buku tidak tersedia.' });
        return;
      }

      const today = getTodayIso();
      const dueDate = addDaysIso(today, durationDays);
      const newLoan: LoanRecord = {
        id: `LN-2026-${Math.floor(200 + Math.random() * 799)}`,
        bookId: book.id,
        memberId: account.id,
        memberName: profile?.name ?? account.name,
        borrowDate: today,
        dueDate,
        durationDays,
        status: store.libraryPolicy.autoApproveLoans ? 'dipinjam' : 'menunggu',
        notes: notes || undefined,
      };

      store.loans.unshift(newLoan);
      book.availableStock = Math.max(0, book.availableStock - 1);
      if (member) {
        member.activeLoansCount += 1;
      }

      await persistStore(true);
      res.status(201).json({ loan: newLoan, state: buildStateForAccount(account) });
    }
  );

  // User extends own loan
  app.post(
    '/api/user/loans/:loanId/extend',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account) {
        res.status(404).json({ message: 'Akun tidak ditemukan.' });
        return;
      }
      const loan = store.loans.find(
        (l) => l.id === req.params.loanId && l.memberId === account.id
      );
      if (!loan) {
        res.status(404).json({ message: 'Data pinjaman tidak ditemukan.' });
        return;
      }
      loan.dueDate = addDaysIso(loan.dueDate, 7);
      loan.durationDays += 7;
      await persistStore(true);
      res.json(buildStateForAccount(account));
    }
  );

  // User returns own loan
  app.post(
    '/api/user/loans/:loanId/return',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account) {
        res.status(404).json({ message: 'Akun tidak ditemukan.' });
        return;
      }
      const loan = store.loans.find(
        (l) => l.id === req.params.loanId && l.memberId === account.id
      );
      if (!loan || loan.status === 'dikembalikan') {
        res.status(400).json({ message: 'Pinjaman tidak dapat dikembalikan.' });
        return;
      }

      loan.status = 'dikembalikan';
      loan.returnDate = getTodayIso();
      const book = store.books.find((b) => b.id === loan.bookId);
      if (book) {
        book.availableStock = Math.min(book.stock, book.availableStock + 1);
      }
      const member = store.members.find((m) => m.id === loan.memberId);
      if (member) {
        member.activeLoansCount = Math.max(0, member.activeLoansCount - 1);
      }

      await persistStore(true);
      res.json(buildStateForAccount(account));
    }
  );

  // User pays own fine
  app.post(
    '/api/user/fines/:fineId/pay',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const account = store.accounts.find(
        (a) => a.id === req.session!.accountId
      );
      if (!account) {
        res.status(404).json({ message: 'Akun tidak ditemukan.' });
        return;
      }
      const fine = store.fines.find(
        (f) => f.id === req.params.fineId && f.memberId === account.id
      );
      if (!fine) {
        res.status(404).json({ message: 'Tagihan denda tidak ditemukan.' });
        return;
      }
      const paymentMethod =
        typeof req.body?.paymentMethod === 'string'
          ? req.body.paymentMethod.trim().slice(0, 60)
          : 'QRIS Pustaka';
      fine.status = 'lunas';
      fine.paidAt = getTodayIso();
      fine.paymentMethod = paymentMethod;

      await persistStore(true);
      res.json(buildStateForAccount(account));
    }
  );

  // ---------------- ADMIN ROUTES ----------------

  app.post(
    '/api/admin/books',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const newBook = req.body as Book;
      if (
        !newBook ||
        typeof newBook.id !== 'string' ||
        typeof newBook.title !== 'string'
      ) {
        res.status(400).json({ message: 'Data buku tidak valid.' });
        return;
      }
      const sanitized: Book = {
        ...newBook,
        coverImage: sanitizeImageDataOrUrl(newBook.coverImage),
      };
      store.books.unshift(sanitized);
      await persistStore(true);
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.status(201).json(buildStateForAccount(adminAcc));
    }
  );

  app.put(
    '/api/admin/books/:bookId',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const idx = store.books.findIndex((b) => b.id === req.params.bookId);
      if (idx === -1) {
        res.status(404).json({ message: 'Buku tidak ditemukan.' });
        return;
      }
      const updated = req.body as Book;
      store.books[idx] = {
        ...updated,
        id: store.books[idx].id,
        coverImage: sanitizeImageDataOrUrl(updated.coverImage),
      };
      await persistStore(true);
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  app.delete(
    '/api/admin/books/:bookId',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const bookId = req.params.bookId;
      store.books = store.books.filter((b) => b.id !== bookId);
      for (const uid of Object.keys(store.bookmarksByUser)) {
        store.bookmarksByUser[uid] = store.bookmarksByUser[uid].filter(
          (id) => id !== bookId
        );
      }
      await persistStore(true);
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  app.post(
    '/api/admin/loans',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const memberId =
        typeof req.body?.memberId === 'string' ? req.body.memberId : '';
      const bookId =
        typeof req.body?.bookId === 'string' ? req.body.bookId : '';
      const durationDays = Math.min(
        store.libraryPolicy.maxLoanDays,
        Math.max(1, Number(req.body?.durationDays) || 7)
      );
      const notes =
        typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

      const member = store.members.find((m) => m.id === memberId);
      const book = store.books.find((b) => b.id === bookId);
      if (!member || !book || book.availableStock <= 0) {
        res
          .status(400)
          .json({ message: 'Anggota atau stok buku tidak tersedia.' });
        return;
      }

      const today = getTodayIso();
      const newLoan: LoanRecord = {
        id: `LN-2026-${Math.floor(200 + Math.random() * 799)}`,
        bookId: book.id,
        memberId: member.id,
        memberName: member.name,
        borrowDate: today,
        dueDate: addDaysIso(today, durationDays),
        durationDays,
        status: 'dipinjam',
        notes: notes || undefined,
      };

      store.loans.unshift(newLoan);
      book.availableStock = Math.max(0, book.availableStock - 1);
      member.activeLoansCount += 1;
      await persistStore(true);

      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.status(201).json(buildStateForAccount(adminAcc));
    }
  );

  app.post(
    '/api/admin/loans/:loanId/approve',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const loan = store.loans.find((l) => l.id === req.params.loanId);
      if (loan) {
        loan.status = 'dipinjam';
        await persistStore(true);
      }
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  app.post(
    '/api/admin/loans/:loanId/extend',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const loan = store.loans.find((l) => l.id === req.params.loanId);
      if (loan) {
        loan.dueDate = addDaysIso(loan.dueDate, 7);
        loan.durationDays += 7;
        await persistStore(true);
      }
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  app.post(
    '/api/admin/loans/:loanId/return',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const loan = store.loans.find((l) => l.id === req.params.loanId);
      if (loan && loan.status !== 'dikembalikan') {
        loan.status = 'dikembalikan';
        loan.returnDate = getTodayIso();
        const book = store.books.find((b) => b.id === loan.bookId);
        if (book) {
          book.availableStock = Math.min(book.stock, book.availableStock + 1);
        }
        const member = store.members.find((m) => m.id === loan.memberId);
        if (member) {
          member.activeLoansCount = Math.max(0, member.activeLoansCount - 1);
        }
        await persistStore(true);
      }
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  app.post(
    '/api/admin/loans/:loanId/overdue',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const loan = store.loans.find((l) => l.id === req.params.loanId);
      if (loan) {
        const today = getTodayIso();
        const pastDue = addDaysIso(today, -3);
        const daysLate = Math.max(1, getDaysDifference(pastDue, today));
        const amount = daysLate * store.libraryPolicy.dailyFineRate;

        loan.status = 'terlambat';
        loan.dueDate = pastDue;

        const alreadyHasFine = store.fines.some(
          (f) => f.loanId === loan.id && f.status === 'belum_lunas'
        );
        if (!alreadyHasFine) {
          store.fines.unshift({
            id: `FN-2026-${Math.floor(100 + Math.random() * 899)}`,
            loanId: loan.id,
            bookId: loan.bookId,
            memberId: loan.memberId,
            memberName: loan.memberName,
            daysLate,
            dailyRate: store.libraryPolicy.dailyFineRate,
            amount,
            status: 'belum_lunas',
            createdAt: today,
          });
        }
        await persistStore(true);
      }
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  app.post(
    '/api/admin/fines/:fineId/paid',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const fine = store.fines.find((f) => f.id === req.params.fineId);
      if (fine) {
        fine.status = 'lunas';
        fine.paidAt = getTodayIso();
        const lang =
          store.appPreferencesMap[req.session!.accountId]?.language ?? 'id';
        fine.paymentMethod = lang === 'en' ? 'Admin Counter' : 'Loket Admin';
        await persistStore(true);
      }
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  app.post(
    '/api/admin/fines/:fineId/waive',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const fine = store.fines.find((f) => f.id === req.params.fineId);
      if (fine) {
        fine.status = 'dibebaskan';
        const lang =
          store.appPreferencesMap[req.session!.accountId]?.language ?? 'id';
        fine.paymentMethod =
          lang === 'en' ? 'Waived by Admin' : 'Dibebaskan Admin';
        await persistStore(true);
      }
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  // Admin creates member manually
  app.post(
    '/api/admin/members',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const name =
        typeof req.body?.name === 'string'
          ? req.body.name.trim().slice(0, 100)
          : '';
      const email =
        typeof req.body?.email === 'string'
          ? req.body.email.trim().toLowerCase().slice(0, 120)
          : '';
      if (!name || !email) {
        res.status(400).json({ message: 'Nama dan email anggota wajib diisi.' });
        return;
      }

      const memberId = `usr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const nextNumber = 170 + store.members.length;
      const newMember: MemberRecord = {
        id: memberId,
        memberCode: `PN-MBR-${nextNumber}`,
        name,
        email,
        joinedAt: getTodayIso(),
        registeredAt: new Date().toISOString(),
        status: 'aktif',
        activeLoansCount: 0,
      };

      store.members.unshift(newMember);
      await persistStore(true);
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.status(201).json(buildStateForAccount(adminAcc));
    }
  );

  // Admin activates or suspends member
  app.patch(
    '/api/admin/members/:memberId/status',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const nextStatus = req.body?.status as MemberStatus;
      if (
        nextStatus !== 'aktif' &&
        nextStatus !== 'ditangguhkan' &&
        nextStatus !== 'menunggu_konfirmasi'
      ) {
        res.status(400).json({ message: 'Status anggota tidak valid.' });
        return;
      }

      const memberId = req.params.memberId;
      const member = store.members.find((m) => m.id === memberId);
      if (!member) {
        res.status(404).json({ message: 'Anggota tidak ditemukan.' });
        return;
      }

      member.status = nextStatus;
      if (store.userProfiles[memberId]) {
        store.userProfiles[memberId].status = nextStatus;
      }

      await persistStore(true);
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  // Admin deletes member
  app.delete(
    '/api/admin/members/:memberId',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const memberId = req.params.memberId;
      const result = removeMemberAndCascade(memberId);
      if (!result.removed) {
        res.status(404).json({
          message: 'Anggota tidak ditemukan atau tidak dapat dihapus.',
        });
        return;
      }

      await persistStore(true);
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      res.json({
        removedName: result.memberName,
        state: buildStateForAccount(adminAcc),
      });
    }
  );

  // Admin profile update
  app.put(
    '/api/admin/profile',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      const incoming = req.body as AdminProfile;
      const hasAvatarKey =
        req.body && Object.prototype.hasOwnProperty.call(req.body, 'avatarUrl');
      const currentAdminProfile = resolveAdminProfileForAccount(adminAcc);

      const updatedProfile: AdminProfile = {
        ...currentAdminProfile,
        name:
          typeof incoming.name === 'string' && incoming.name.trim()
            ? incoming.name.trim().slice(0, 100)
            : currentAdminProfile.name,
        email:
          typeof incoming.email === 'string' && incoming.email.trim()
            ? incoming.email.trim().toLowerCase().slice(0, 120)
            : currentAdminProfile.email,
        phone:
          typeof incoming.phone === 'string'
            ? incoming.phone.trim().slice(0, 40)
            : currentAdminProfile.phone,
        roleTitle:
          typeof incoming.roleTitle === 'string'
            ? incoming.roleTitle.trim().slice(0, 80)
            : currentAdminProfile.roleTitle,
        department:
          typeof incoming.department === 'string'
            ? incoming.department.trim().slice(0, 100)
            : currentAdminProfile.department,
        shiftSchedule:
          typeof incoming.shiftSchedule === 'string'
            ? incoming.shiftSchedule.trim().slice(0, 80)
            : currentAdminProfile.shiftSchedule,
        bio:
          typeof incoming.bio === 'string'
            ? incoming.bio.trim().slice(0, 400)
            : currentAdminProfile.bio,
        avatarUrl: hasAvatarKey
          ? sanitizeImageDataOrUrl(incoming.avatarUrl)
          : currentAdminProfile.avatarUrl,
      };

      store.adminProfiles = store.adminProfiles ?? {};
      store.adminProfiles[adminAcc.id] = updatedProfile;
      if (adminAcc.id === 'adm-rani-01') {
        store.adminProfile = updatedProfile;
      }

      adminAcc.name = updatedProfile.name;
      adminAcc.email = updatedProfile.email;

      await persistStore(true);
      res.json(buildStateForAccount(adminAcc));
    }
  );

  // Super Admin rotates admin registration invite token
  app.post(
    '/api/admin/invite-code/rotate',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      const tier = adminAcc.adminTier ?? 'super_admin';
      if (tier !== 'super_admin') {
        res.status(403).json({
          message: 'Hanya Super Admin yang dapat memperbarui token undangan admin.',
        });
        return;
      }
      store.adminInviteCode = generateInviteCode();
      await persistStore(true);
      res.json(buildStateForAccount(adminAcc));
    }
  );

  // Admin system settings
  app.put(
    '/api/admin/settings',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const adminAcc = store.accounts.find(
        (a) => a.id === req.session!.accountId
      )!;
      if (req.body?.policy) {
        const p = req.body.policy as LibraryPolicySettings;
        store.libraryPolicy = {
          dailyFineRate: Math.max(0, Number(p.dailyFineRate) || 2000),
          maxLoanDays: Math.max(1, Number(p.maxLoanDays) || 14),
          maxActiveLoansPerUser: Math.max(
            1,
            Number(p.maxActiveLoansPerUser) || 4
          ),
          autoApproveLoans: Boolean(p.autoApproveLoans),
          libraryName:
            typeof p.libraryName === 'string' && p.libraryName.trim()
              ? p.libraryName.trim().slice(0, 80)
              : store.libraryPolicy.libraryName,
          supportEmail:
            typeof p.supportEmail === 'string' && p.supportEmail.trim()
              ? p.supportEmail.trim().slice(0, 120)
              : store.libraryPolicy.supportEmail,
        };
      }

      if (req.body?.appPreferences) {
        store.appPreferencesMap[adminAcc.id] = {
          language: req.body.appPreferences.language === 'en' ? 'en' : 'id',
          theme:
            req.body.appPreferences.theme === 'krem' ||
            req.body.appPreferences.theme === 'malam'
              ? req.body.appPreferences.theme
              : 'pink',
          fontSize:
            req.body.appPreferences.fontSize === 'kecil' ||
            req.body.appPreferences.fontSize === 'besar'
              ? req.body.appPreferences.fontSize
              : 'sedang',
        };
      }

      await persistStore(true);
      res.json(buildStateForAccount(adminAcc));
    }
  );

  // Admin reset library store back to clean defaults
  app.post(
    '/api/admin/reset',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const currentAdminId = req.session!.accountId;
      const prevVersion = store.version;
      store = buildInitialStore();
      store.version = prevVersion + 1;
      await persistStore(false);
      broadcastSync(store.version);

      const adminAcc =
        store.accounts.find((a) => a.id === currentAdminId) ??
        store.accounts.find((a) => a.role === 'admin')!;
      res.json(buildStateForAccount(adminAcc));
    }
  );

  return app;
}
