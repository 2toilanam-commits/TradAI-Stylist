/**
 * Feedback Store - Lưu giữ dữ liệu đánh giá thật đã lưu trong localStorage
 * Đã gỡ cơ chế tự tạo bình luận mẫu và điểm sao hằng ngày.
 */

import { create } from 'zustand';
import { FeedbackItem } from '../types/feedback';

const REAL_STORAGE_KEY = 'vietphuc_remix_feedback_real_v1';
const LEGACY_STORAGE_KEY = 'vietphuc_remix_feedback_v1';

function isLegacySeedId(id: unknown): boolean {
  return typeof id === 'string' && id.startsWith('fb_seed_');
}

function loadSavedRealFeedbacks(): FeedbackItem[] {
  try {
    const rawReal = localStorage.getItem(REAL_STORAGE_KEY);
    if (rawReal) {
      const parsed = JSON.parse(rawReal);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item) => item && !item.isDemo && !isLegacySeedId(item.id)
        );
      }
    }

    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy);
      if (Array.isArray(parsedLegacy)) {
        return parsedLegacy
          .filter((item) => item && !item.isDemo && !isLegacySeedId(item.id))
          .map((item) => ({ ...item, isDemo: false }));
      }
    }

    return [];
  } catch (e) {
    console.warn('Lỗi đọc dữ liệu đánh giá thật từ localStorage:', e);
    return [];
  }
}

interface FeedbackStoreState {
  /** Dữ liệu đánh giá thật đã lưu */
  feedbacks: FeedbackItem[];
}

export const useFeedbackStore = create<FeedbackStoreState>(() => ({
  feedbacks: loadSavedRealFeedbacks(),
}));
