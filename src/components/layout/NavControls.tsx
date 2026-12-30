/**
 * NavControls Component - Bộ 3 Nút Điều Hướng [Back], [Forward], [Reload]
 * Tactile ivory paper & ink-brown design matching the atelier header.
 */

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { useAppNavigation } from '../../hooks/useAppNavigation';

interface NavControlsProps {
  className?: string;
  onRefreshNotice?: (message: string) => void;
}

export const NavControls: React.FC<NavControlsProps> = ({
  className = '',
  onRefreshNotice,
}) => {
  const {
    canGoBack,
    canGoForward,
    isRefreshing,
    previousSnapshot,
    nextSnapshot,
    currentSnapshot,
    goBack,
    goForward,
    refreshCurrentView,
  } = useAppNavigation();

  const [spinTrigger, setSpinTrigger] = useState(false);

  const handleRefreshClick = () => {
    setSpinTrigger(true);
    refreshCurrentView();
    if (onRefreshNotice) {
      const modeLabel = currentSnapshot?.title || 'màn hình hiện tại';
      onRefreshNotice(`Đã làm mới ${modeLabel}`);
    }
    setTimeout(() => {
      setSpinTrigger(false);
    }, 450);
  };

  const isSpinning = isRefreshing || spinTrigger;

  const backTooltip = canGoBack
    ? `Quay lại: ${previousSnapshot?.title || 'bước trước'} (Alt + ←)`
    : 'Đang ở trang đầu tiên';

  const forwardTooltip = canGoForward
    ? `Đi tới: ${nextSnapshot?.title || 'bước tiếp'} (Alt + →)`
    : 'Không còn trang tiếp theo';

  const reloadTooltip = `Làm mới ${currentSnapshot?.title || 'màn hình hiện tại'}`;

  return (
    <div
      className={`inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] select-none transition-colors ${className}`}
      role="navigation"
      aria-label="Điều hướng lịch sử nội bộ"
    >
      <button
        type="button"
        onClick={goBack}
        disabled={!canGoBack}
        aria-label={backTooltip}
        title={backTooltip}
        className={`flex items-center justify-center w-7 h-7 rounded-lg transition-all duration-150 ${
          canGoBack
            ? 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#FAF5EA] dark:hover:bg-[#2A221C] active:scale-90 cursor-pointer'
            : 'opacity-30 pointer-events-none cursor-not-allowed text-[#7A6352]'
        }`}
      >
        <ChevronLeft className="w-4 h-4 stroke-[2.2]" />
      </button>

      <button
        type="button"
        onClick={goForward}
        disabled={!canGoForward}
        aria-label={forwardTooltip}
        title={forwardTooltip}
        className={`flex items-center justify-center w-7 h-7 rounded-lg transition-all duration-150 ${
          canGoForward
            ? 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#FAF5EA] dark:hover:bg-[#2A221C] active:scale-90 cursor-pointer'
            : 'opacity-30 pointer-events-none cursor-not-allowed text-[#7A6352]'
        }`}
      >
        <ChevronRight className="w-4 h-4 stroke-[2.2]" />
      </button>

      <div className="w-[1px] h-4 bg-[#D9CCB6] dark:bg-[#3B2F27] mx-0.5" />

      <button
        type="button"
        onClick={handleRefreshClick}
        aria-label={reloadTooltip}
        title={reloadTooltip}
        className="flex items-center justify-center w-7 h-7 rounded-lg text-[#594233] dark:text-[#D8C9B4] hover:text-[#9E2A2B] dark:hover:text-[#E5736D] hover:bg-[#FAF5EA] dark:hover:bg-[#2A221C] active:scale-90 transition-all duration-150 cursor-pointer"
      >
        <RotateCw
          className={`w-3.5 h-3.5 stroke-[2.2] transition-transform duration-300 ${
            isSpinning ? 'animate-spin text-[#9E2A2B] dark:text-[#E5736D]' : ''
          }`}
        />
      </button>
    </div>
  );
};

export default NavControls;
