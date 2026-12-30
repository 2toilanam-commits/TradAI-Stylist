/**
 * CanvasControls Component - Thanh Công Cụ Bàn Phối Trên Sân Khấu Canvas
 * Reset, Zoom/Detail Inspect, Quick Snapshot, and Compare Slider Toggle.
 */

import React from 'react';
import {
  Camera,
  MoveHorizontal,
  RotateCcw,
  ZoomIn,
} from 'lucide-react';

interface CanvasControlsProps {
  onReset: () => void;
  onToggleCompare: () => void;
  isCompareOpen: boolean;
  onToggleZoom: () => void;
  isZoomed: boolean;
  onSnapshot: () => void;
}

export const CanvasControls: React.FC<CanvasControlsProps> = ({
  onReset,
  onToggleCompare,
  isCompareOpen,
  onToggleZoom,
  isZoomed,
  onSnapshot,
}) => {
  return (
    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5EA]/95 dark:bg-[#221B17]/95 backdrop-blur-md border border-[#D9CCB6] dark:border-[#3B2F27] shadow-sm transition-colors">
      <button
        type="button"
        onClick={onToggleCompare}
        title={isCompareOpen ? 'Tắt đối chiếu' : 'Bật chế độ đối chiếu Nguyên bản vs Remix'}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
          isCompareOpen
            ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] shadow-xs'
            : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#EFE6D5] dark:hover:bg-[#2D231D]'
        }`}
      >
        <MoveHorizontal className="w-3.5 h-3.5 stroke-[2.2]" />
        <span className="hidden sm:inline">Đối Chiếu</span>
      </button>

      <button
        type="button"
        onClick={onToggleZoom}
        title={isZoomed ? 'Thu nhỏ canvas' : 'Phóng to chi tiết phom áo'}
        className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
          isZoomed
            ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] shadow-xs'
            : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#EFE6D5] dark:hover:bg-[#2D231D]'
        }`}
      >
        <ZoomIn className="w-4 h-4 stroke-[2]" />
      </button>

      <button
        type="button"
        onClick={onSnapshot}
        title="Chụp ảnh nhanh bản phối để lưu hoặc chia sẻ"
        className="p-1.5 rounded-lg text-xs font-bold text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#EFE6D5] dark:hover:bg-[#2D231D] transition-all cursor-pointer"
      >
        <Camera className="w-4 h-4 stroke-[2]" />
      </button>

      <button
        type="button"
        onClick={onReset}
        title="Đặt lại bản phối về mặc định"
        className="p-1.5 rounded-lg text-xs font-bold text-[#594233] dark:text-[#D8C9B4] hover:text-[#9E2A2B] dark:hover:text-[#E5736D] hover:bg-[#EFE6D5] dark:hover:bg-[#2D231D] transition-all cursor-pointer"
      >
        <RotateCcw className="w-4 h-4 stroke-[2]" />
      </button>
    </div>
  );
};
