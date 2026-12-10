import {
  BookCopy,
  Bookmark,
  BookOpen,
  CalendarClock,
  History,
  LayoutDashboard,
  LogOut,
  Receipt,
  Settings,
  ShieldCheck,
  User,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import {
  AdminNavTab,
  AdminProfile,
  AppLanguage,
  AppRole,
  UserNavTab,
  UserProfile,
} from '../types/library';
import { getAppCopy } from '../utils/i18n';

interface SidebarProps {
  language: AppLanguage;
  role: AppRole;
  userTab: UserNavTab;
  adminTab: AdminNavTab;
  userProfile: UserProfile;
  adminProfile: AdminProfile;
  activeUserLoansCount: number;
  unpaidUserFinesCount: number;
  savedBooksCount: number;
  historyCount: number;
  pendingAdminLoansCount: number;
  unpaidAdminFinesCount: number;
  pendingAdminMembersCount?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectUserTab: (tab: UserNavTab) => void;
  onSelectAdminTab: (tab: AdminNavTab) => void;
  onLogout: () => void;
}

export function Sidebar({
  language,
  role,
  userTab,
  adminTab,
  userProfile,
  adminProfile,
  activeUserLoansCount,
  unpaidUserFinesCount,
  savedBooksCount,
  historyCount,
  pendingAdminLoansCount,
  unpaidAdminFinesCount,
  pendingAdminMembersCount = 0,
  mobileOpen,
  onCloseMobile,
  onSelectUserTab,
  onSelectAdminTab,
  onLogout,
}: SidebarProps) {
  const copy = getAppCopy(language);
  const userItems: {
    id: UserNavTab;
    label: string;
    icon: typeof BookOpen;
    count?: number;
  }[] = [
    { id: 'katalog', label: copy.userNav.katalog, icon: BookOpen },
    {
      id: 'peminjaman',
      label: copy.userNav.peminjaman,
      icon: CalendarClock,
      count: activeUserLoansCount || undefined,
    },
    {
      id: 'denda',
      label: copy.userNav.denda,
      icon: Receipt,
      count: unpaidUserFinesCount || undefined,
    },
    {
      id: 'rak',
      label: copy.userNav.rak,
      icon: Bookmark,
      count: savedBooksCount || undefined,
    },
    {
      id: 'historis',
      label: copy.userNav.historis,
      icon: History,
      count: historyCount || undefined,
    },
    { id: 'profil', label: copy.userNav.profil, icon: User },
    { id: 'pengaturan', label: copy.userNav.pengaturan, icon: Settings },
  ];

  const adminItems: {
    id: AdminNavTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'ringkasan', label: copy.adminNav.ringkasan, icon: LayoutDashboard },
    { id: 'buku', label: copy.adminNav.buku, icon: BookCopy },
    {
      id: 'peminjaman',
      label: copy.adminNav.peminjaman,
      icon: CalendarClock,
      count: pendingAdminLoansCount || undefined,
    },
    {
      id: 'denda',
      label: copy.adminNav.denda,
      icon: Receipt,
      count: unpaidAdminFinesCount || undefined,
    },
    {
      id: 'anggota',
      label: copy.adminNav.anggota,
      icon: Users,
      count: pendingAdminMembersCount || undefined,
    },
    { id: 'profil', label: copy.adminNav.profil, icon: UserCircle },
    { id: 'pengaturan', label: copy.adminNav.pengaturan, icon: Settings },
  ];

  const content = (
    <div className="flex flex-col h-full bg-[#FAF2F4] border-r border-[#EEDCE2] w-[268px]">
      {/* Brand Wordmark */}
      <div className="h-16 px-5 border-b border-[#EEDCE2] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => {
            if (role === 'user') onSelectUserTab('katalog');
            else onSelectAdminTab('ringkasan');
            onCloseMobile();
          }}
          className="font-serif text-2xl font-semibold tracking-tight text-[#2D2226] whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          Pustaka Nirmala
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup navigasi"
          className="lg:hidden p-2 rounded-lg text-[#6E5A62] hover:bg-[#F3E2E8] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Portal Identity Header (Separated by Login) */}
      <div className="px-4 pt-5 pb-3">
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#F3E2E8] border border-[#E7C9D3]">
          {role === 'admin' ? (
            <ShieldCheck className="w-4 h-4 text-[#7D3148] shrink-0" />
          ) : (
            <User className="w-4 h-4 text-[#B5536E] shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wider uppercase text-[#783447] leading-tight">
              {role === 'admin' ? copy.portalAdmin : copy.portalUser}
            </p>
            <p className="text-[11px] text-[#6E5A62] truncate">
              {role === 'admin'
                ? copy.sessionActiveAdmin
                : copy.sessionActiveUser}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <nav
        aria-label={role === 'user' ? 'Menu Pengguna' : 'Menu Admin'}
        className="flex-1 overflow-y-auto px-3 py-2 space-y-1"
      >
        {role === 'user'
          ? userItems.map((item) => {
              const Icon = item.icon;
              const active = userTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectUserTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B5536E] text-[#FFFFFF]'
                      : 'text-[#5A474E] hover:bg-[#F3E2E8] hover:text-[#2D2226]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-[#FFFFFF]/90' : 'text-[#8C767F]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })
          : adminItems.map((item) => {
              const Icon = item.icon;
              const active = adminTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectAdminTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7D3148] text-[#FFFFFF]'
                      : 'text-[#5A474E] hover:bg-[#F3E2E8] hover:text-[#2D2226]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-[#FFFFFF]/90' : 'text-[#8C767F]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
      </nav>

      {/* Account Footer + Logout */}
      <div className="p-4 border-t border-[#EEDCE2] shrink-0 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            if (role === 'user') {
              onSelectUserTab('profil');
            } else {
              onSelectAdminTab('profil');
            }
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EEDCE2] hover:border-[#DFC2CC] transition-colors text-left cursor-pointer"
        >
          {(role === 'user' ? userProfile.avatarUrl : adminProfile.avatarUrl) ? (
            <img
              src={role === 'user' ? userProfile.avatarUrl : adminProfile.avatarUrl}
              alt={role === 'user' ? userProfile.name : adminProfile.name}
              className="w-9 h-9 rounded-lg object-cover shrink-0 border border-[#EEDCE2]"
            />
          ) : (
            <div
              className={`w-9 h-9 rounded-lg font-serif font-semibold text-base flex items-center justify-center shrink-0 ${
                role === 'admin'
                  ? 'bg-[#7D3148] text-[#FFFFFF]'
                  : 'bg-[#F5DCE4] text-[#7D3148]'
              }`}
            >
              {(role === 'user' ? userProfile.name : adminProfile.name)
                .charAt(0)
                .toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#2D2226] truncate">
              {role === 'user' ? userProfile.name : adminProfile.name}
            </p>
            <p className="text-xs text-[#6E5A62] truncate">
              {role === 'user' ? userProfile.memberCode : adminProfile.roleTitle}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onLogout();
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#783447] bg-[#FFFFFF] hover:bg-[#FDE8EA] border border-[#EEDCE2] rounded-xl transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{copy.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#2D2226]/40 backdrop-blur-xs"
          onClick={onCloseMobile}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            {content}
          </div>
        </div>
      )}
    </>
  );
}
