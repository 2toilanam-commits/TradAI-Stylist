/**
 * MobileBottomNav Component - Thanh Điều Hướng Bàn Phối Trên Di Động (<1024px)
 * Compact ivory paper dock with vermilion active tab and >= 44px touch targets.
 */

import React from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  GraduationCap,
  Wand2,
} from 'lucide-react';
import { useOutfitStore } from '../../store/useOutfitStore';
import { ViewMode } from '../../types';

export const MobileBottomNav: React.FC = () => {
  const { viewMode, setViewMode, savedOutfits } = useOutfitStore();

  const navItems: {
    mode: ViewMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { mode: 'studio', label: 'Studio', icon: Wand2 },
    { mode: 'builder', label: 'Gợi Ý', icon: Compass },
    { mode: 'gallery', label: 'Cảm Hứng', icon: BookOpen },
    { mode: 'quiz', label: 'Quiz Cổ Phục', icon: GraduationCap },
    {
      mode: 'saved',
      label: 'Đã Lưu',
      icon: Bookmark,
      badge: savedOutfits.length > 0 ? savedOutfits.length : undefined,
    },
  ];

  return (
    <aside
      aria-label="Điều hướng chính trên di động"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-2 px-2 sm:px-4 pointer-events-none"
    >
      <nav className="pointer-events-auto max-w-md mx-auto rounded-2xl backdrop-blur-md bg-[#FAF5EA]/95 dark:bg-[#221B17]/95 border border-[#D9CCB6] dark:border-[#3B2F27] p-1 shadow-[0_8px_24px_rgba(47,32,22,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.65)] safe-bottom">
        <div className="grid grid-cols-5 items-center gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = viewMode === item.mode;

            return (
              <button
                key={item.mode}
                type="button"
                onClick={() => setViewMode(item.mode)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-150 active:scale-95 cursor-pointer ${
                  isActive
                    ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] font-bold shadow-xs'
                    : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#EFE6D5]/70 dark:hover:bg-[#2A221C]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-4 h-4" />
                  {typeof item.badge === 'number' && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 px-1 py-0.2 text-[9px] font-bold rounded-full leading-none ${
                        isActive
                          ? 'bg-[#FAF5EA] text-[#9E2A2B]'
                          : 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>

                <span className="text-[9.5px] sm:text-[10px] mt-1 tracking-tight leading-none font-semibold truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </aside>
  );
};
