/**
 * AppShell Component - Bàn Phối Việt Phục Nhà Thiết Kế (Traditional AI Stylist)
 * Root layout container with ivory paper wall, subtle woven/wood desk horizon, Sticky Header, and MobileBottomNav.
 */

import React from 'react';
import { Header } from './Header';
import { MobileBottomNav } from './MobileBottomNav';

interface AppShellProps {
  children: React.ReactNode;
  onOpenScanner?: () => void;
  onRefreshNotice?: (message: string) => void;
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  onOpenScanner,
  onRefreshNotice,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F3EBD8] dark:bg-[#17120F] text-[#2F2016] dark:text-[#F4ECDD] transition-colors duration-200 antialiased selection:bg-[#9E2A2B] selection:text-[#FAF5EA] relative">
      {/* Upper atelier studio paper wall & lower warm wooden/woven desk plane */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute inset-x-0 top-0 h-[44vh] bg-gradient-to-b from-[#FAF5EA] via-[#F4ECDC] to-[#EFE4CE] dark:from-[#211A15] dark:via-[#1B1511] dark:to-[#17120F] paper-grain" />
        <div className="absolute inset-x-0 top-[44vh] h-[2px] bg-[#CBB99B] dark:bg-[#3A2E25]" />
        <div className="absolute inset-x-0 top-[calc(44vh+2px)] bottom-0 desk-mat-surface opacity-85 dark:opacity-90" />
      </div>

      {/* Sticky Top Header */}
      <Header
        onOpenScanner={onOpenScanner}
        onRefreshNotice={onRefreshNotice}
      />

      {/* Main Viewport Workspace */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 pt-3 sm:pt-4 pb-5 lg:pb-6 flex flex-col">
        {children}
      </main>

      {/* Editorial Studio Footer */}
      <footer className="w-full border-t border-[#D9CCB6] dark:border-[#3B2F27] bg-[#FAF5EA]/90 dark:bg-[#221B17]/90 backdrop-blur-md transition-colors duration-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:py-5 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 text-xs text-[#7A6352] dark:text-[#A5937F] text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-cinzel font-bold text-[#2F2016] dark:text-[#F4ECDD] tracking-wider">
              TradAI Stylist
            </span>
            <span className="text-[#9E2A2B] dark:text-[#D44D46]">✦</span>
            <span>Bàn phối Việt phục đương đại • Tôn vinh phom dáng và chất liệu di sản Việt.</span>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span>Áo Dài • Ngũ Thân • Nhật Bình • Giao Lĩnh • Bà Ba</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Navigation */}
      <MobileBottomNav />
    </div>
  );
};
