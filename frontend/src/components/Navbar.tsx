import { LogOut } from 'lucide-react';
import type { User } from '../types/api';
import { getInitials } from '../utils/format';

interface NavbarProps {
  user: User;
  activeGroupName?: string | null;
  onGoHome: () => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  activeGroupName,
  onGoHome,
  onLogout,
}: NavbarProps) {
  return (
    <header className="glass-nav sticky top-0 z-30 w-full">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F2C14E] cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rotate-45 bg-[#F2C14E]"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-[#B49FCC]">
            Bill<span className="text-[#F2C14E]">Buddy</span>
          </span>
        </button>

        {/* Zone 2: Contextual Navigation Trail */}
        <nav
          aria-label="Workspace navigation"
          className="hidden min-w-0 items-center gap-2 text-sm sm:flex"
        >
          <button
            type="button"
            onClick={onGoHome}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeGroupName
                ? 'text-[#8874A1] hover:text-[#B49FCC]'
                : 'font-medium text-[#B49FCC]'
            }`}
          >
            Groups
          </button>
          {activeGroupName && (
            <>
              <span aria-hidden="true" className="text-[#6B5B7B]">
                /
              </span>
              <span className="max-w-[240px] truncate font-medium text-[#B49FCC]">
                {activeGroupName}
              </span>
            </>
          )}
        </nav>

        {/* Zone 3: User Identity & Logout Action */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#8A76A3]/30 bg-[#6B5B7B]/35 font-display text-xs font-semibold text-[#C4B2DC]"
            >
              {getInitials(user.name)}
            </span>
            <span className="hidden max-w-[140px] truncate text-sm font-medium text-[#B49FCC] md:inline">
              {user.name}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A76A3]/24 bg-[#161618]/75 px-3 py-1.5 text-xs font-medium text-[#A28EBB] transition-colors hover:border-[#B49FCC]/50 hover:text-[#C4B2DC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
