import { BookOpen, LogOut, Menu, Plus } from 'lucide-react';
import {
  AdminNavTab,
  AppLanguage,
  AppRole,
  UserNavTab,
} from '../types/library';
import { getAppCopy } from '../utils/i18n';

interface TopHeaderProps {
  language: AppLanguage;
  role: AppRole;
  userTab: UserNavTab;
  adminTab: AdminNavTab;
  hasActiveReading: boolean;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
  onLogout: () => void;
}

export function TopHeader({
  language,
  role,
  userTab,
  adminTab,
  hasActiveReading,
  onOpenMobileMenu,
  onPrimaryAction,
  onLogout,
}: TopHeaderProps) {
  const copy = getAppCopy(language);
  const sectionLabel =
    role === 'user' ? copy.userNav[userTab] : copy.adminNav[adminTab];

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#FDF9FA]/95 backdrop-blur-sm border-b border-[#EEDCE2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu samping"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#2D2226] hover:bg-[#F6E9ED] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#8C767F] hidden sm:inline whitespace-nowrap">
            {role === 'user' ? copy.portalUser : copy.portalAdmin}
          </span>
          <span aria-hidden="true" className="text-[#C9B3BC] hidden sm:inline">
            /
          </span>
          <h1 className="font-semibold text-[#2D2226] truncate">
            {sectionLabel}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {role === 'user' ? (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">
              {hasActiveReading ? copy.readContinue : copy.readStart}
            </span>
            <span className="sm:hidden">{copy.readShort}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#7D3148] hover:bg-[#66263A] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{copy.addBook}</span>
            <span className="sm:hidden">{copy.addShort}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onLogout}
          aria-label={copy.logout}
          title={copy.logout}
          className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#EEDCE2] bg-[#FFFFFF] text-[#6E5A62] hover:text-[#A62639] hover:bg-[#FDE8EA] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
