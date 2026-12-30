/**
 * Header Component - Bàn Phối Việt Phục Nhà Thiết Kế
 * Brand logo, 5 navigation tabs, NavControls, AI Scanner, and Theme Toggle.
 */

import React from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  GraduationCap,
  Moon,
  ScanEye,
  Sun,
  Wand2,
} from 'lucide-react';
import { useOutfitStore } from '../../store/useOutfitStore';
import { ViewMode } from '../../types';
import { NavControls } from './NavControls';

interface HeaderProps {
  onOpenScanner?: () => void;
  onRefreshNotice?: (message: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenScanner,
  onRefreshNotice,
}) => {
  const {
    viewMode,
    setViewMode,
    theme,
    setTheme,
    savedOutfits,
  } = useOutfitStore();

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  };

  const navItems: {
    mode: ViewMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { mode: 'studio', label: 'Studio Phối Đồ', icon: Wand2 },
    { mode: 'builder', label: 'Gợi Ý Nhanh', icon: Compass },
    { mode: 'gallery', label: 'Cảm Hứng Di Sản', icon: BookOpen },
    { mode: 'quiz', label: 'Quiz Cổ Phục', icon: GraduationCap },
    {
      mode: 'saved',
      label: 'Đã Lưu',
      icon: Bookmark,
      badge: savedOutfits.length > 0 ? savedOutfits.length : undefined,
    },
  ];

  return (
    <header className="sticky top-0 z-40 w-full transition-colors duration-200 backdrop-blur-md border-b bg-[#FAF5EA]/95 dark:bg-[#221B17]/95 border-[#D9CCB6] dark:border-[#3B2F27] shadow-xs">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 lg:gap-3">
        {/* Brand Logo & Editorial Title (never wraps vertically) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            className="flex items-center gap-2 cursor-pointer group shrink-0 text-left"
            onClick={() => setViewMode('studio')}
          >
            <div className="relative flex items-center justify-center w-9 h-9 rounded-xl overflow-hidden bg-[#7D1418] shadow-sm border border-[#7D1E1F] dark:border-[#E5736D]/60 transition-transform duration-150 group-hover:scale-105 active:scale-95 shrink-0">
              <img
                src="/tradai-icon.png"
                alt="TradAI Stylist"
                width={36}
                height={36}
                className="w-full h-full object-cover object-center block"
              />
            </div>

            <div className="flex flex-col shrink-0">
              <span className="font-cinzel text-[15px] sm:text-base xl:text-lg font-extrabold tracking-wide text-[#2F2016] dark:text-[#F4ECDD] whitespace-nowrap leading-tight">
                TradAI Stylist
              </span>
              <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] tracking-wider uppercase font-semibold hidden 2xl:block whitespace-nowrap leading-tight">
                Bàn Phối Việt Phục Nhà Thiết Kế
              </span>
            </div>
          </button>

          {/* In-App History Navigation Controls [Back] [Forward] [Reload] */}
          <NavControls
            onRefreshNotice={onRefreshNotice}
            className="hidden sm:inline-flex lg:hidden xl:inline-flex shrink-0"
          />
        </div>

        {/* Desktop Navigation Links (4 unified tabs) */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 p-1 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = viewMode === item.mode;
            return (
              <button
                key={item.mode}
                type="button"
                onClick={() => setViewMode(item.mode)}
                className={`relative flex items-center gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-semibold tracking-wide transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#FAF5EA] dark:bg-[#2A221C] text-[#9E2A2B] dark:text-[#E5736D] border border-[#D9CCB6] dark:border-[#4A3B31] shadow-xs font-bold'
                    : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#FAF5EA]/60 dark:hover:bg-[#2A221C]/60 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#9E2A2B] dark:text-[#E5736D]' : ''}`} />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span className="px-1.5 py-0.2 rounded-md bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] text-[10px] font-bold leading-tight">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Actions: Scanner & Theme Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onOpenScanner && (
            <button
              type="button"
              onClick={onOpenScanner}
              className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold text-[#9E2A2B] dark:text-[#E5736D] bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 hover:bg-[#9E2A2B]/15 border border-[#9E2A2B]/30 dark:border-[#D44D46]/35 transition-all active:scale-95 cursor-pointer shrink-0"
              title="Mở AI Context Scanner - Quét ảnh bối cảnh"
              aria-label="Mở AI Scanner"
            >
              <ScanEye className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">AI Scanner</span>
            </button>
          )}

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className="p-2 rounded-xl text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] transition-all active:scale-95 cursor-pointer shrink-0"
            title={theme === 'dark' ? 'Giao diện Tối (Sơn Mài)' : 'Giao diện Sáng (Giấy Dó)'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#D8A94E]" />
            ) : (
              <Moon className="w-4 h-4 text-[#594233]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
