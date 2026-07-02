"use client";

import { Bell, HelpCircle, Menu } from 'lucide-react';

export default function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  return (
    <header className="h-14 bg-industrial-bg/80 backdrop-blur-md border-b border-industrial-outline flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={onMenuClick}
          className="lg:hidden -ml-1 p-2 rounded-lg text-industrial-text-muted hover:text-industrial-text hover:bg-industrial-surface-high transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="section-title truncate">MPS Dashboard</h2>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          aria-label="Notifications"
          className="text-industrial-text-muted hover:text-industrial-text transition-colors"
        >
          <Bell className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Help"
          className="hidden sm:inline-flex text-industrial-text-muted hover:text-industrial-text transition-colors"
        >
          <HelpCircle className="w-5 h-5" />
        </button>
        <div className="hidden sm:block w-px h-6 bg-industrial-outline" />
        <div className="w-8 h-8 rounded-lg bg-brand-primary-container flex items-center justify-center text-brand-on-primary-container font-black text-[10px] shrink-0">
          MPS
        </div>
      </div>
    </header>
  );
}
