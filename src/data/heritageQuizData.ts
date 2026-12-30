/**
 * Heritage Quiz Data & Persistence - Quiz Cổ Phục Việt Nam (3 Chặng × 3 Bài = 9 Bài)
 *
 * Chặng 1: Nhận diện áo
 *   - Bài 1 (identify_garment, 5 lượt): Nhìn hình đoán áo [tái sử dụng]
 *   - Bài 2 (listen_and_repeat, 4 lượt): Nghe và nói theo [tái sử dụng]
 *   - Bài 3 (identify_mix_match, 5 lượt): Ghép cặp & Nhận diện nhanh (nghe chọn hình, ghép cặp chạm, nhìn hình, nói theo)
 *
 * Chặng 2: Nhìn kỹ chi tiết
 *   - Bài 4 (inspect_details, 5 lượt): Nhìn kỹ chi tiết [tái sử dụng]
 *   - Bài 5 (locate_details, 5 lượt): Tìm vị trí trên áo (đánh dấu cổ, vạt, tay, khuy, túi)
 *   - Bài 6 (detail_compare, 4 lượt): Soi cổ, tay & khuy cài (so sánh phóng gần, tìm vị trí qua âm thanh, nói theo thuật ngữ)
 *
 * Chặng 3: Phối đồ theo dịp
 *   - Bài 7 (style_by_occasion, 5 lượt): Phối đồ theo dịp [tái sử dụng]
 *   - Bài 8 (occasion_accessories, 5 lượt): Chọn phụ kiện & mũ nón đúng bối cảnh
 *   - Bài 9 (heritage_etiquette, 4 lượt): Ứng xử & Sắc màu Việt phục
 *
 * All grading & audio runs locally in-browser; progress persists in localStorage under
 * `tradai_heritage_quiz_progress_v1` (reusing existing saved records seamlessly).
 */

import { CatalogSource, FashionItem, GarmentType, Gender, OccasionType } from '../types';

export type QuizStageId = 'stage_identify' | 'stage_details' | 'stage_occasion';

export type QuizLessonId =
  | 'identify_garment'
  | 'listen_and_repeat'
  | 'identify_mix_match'
  | 'inspect_details'
  | 'locate_details'
  | 'detail_compare'
  | 'style_by_occasion'
  | 'occasion_accessories'
  | 'heritage_etiquette';

export type QuizQuestionKind =
  | 'multiple_choice'
  | 'listen_choose_garment'
  | 'listen_and_repeat'
  | 'match_pairs'
  | 'locate_detail';

export type QuizVisualSpec =
  | {
      kind: 'garment_item';
      garmentId: string;
      fallbackType: GarmentType;
      fallbackColorHex: string;
      caption?: string;
    }
  | {
      kind: 'garment_detail_zoom';
      garmentId: string;
      fallbackType: GarmentType;
      fallbackColorHex: string;
      viewBox: string;
      focusLabel: string;
    }
  | {
      kind: 'occasion_outfit';
      garmentId: string;
      bottomId?: string;
      footwearId?: string;
      headwearId?: string;
      accessoryIds?: string[];
      gender?: Gender;
      occasionLabel: string;
    };

export interface QuizChoice {
  id: string;
  label: string;
  /** Optional visual garment specimen for image-choice listening turns */
  visual?: Extract<QuizVisualSpec, { kind: 'garment_item' }>;
}

export interface QuizMatchPair {
  id: string;
  label: string;
  visual: Extract<QuizVisualSpec, { kind: 'garment_item' }>;
}

export interface QuizLocateHotspot {
  id: string;
  label: string;
  /** Exact SVG coordinates in GarmentSVG's 400x640 space */
  x: number;
  y: number;
}

export interface QuizQuestion {
  id: string;
  lessonId: QuizLessonId;
  kind?: QuizQuestionKind;
  prompt: string;
  visual: QuizVisualSpec;
  choices: QuizChoice[];
  correctChoiceId: string;
  explanation: string;
  /** Concise memorable detail highlighted right after checking an answer */
  keyTakeaway?: string;
  /** Optional static MP3 file path (e.g. /audio/quiz/ao-giao-linh-goi-y.mp3) */
  audioSrc?: string;
  /** Spoken Vietnamese text played by sample audio (vi-VN) when audioSrc is not set */
  audioPhrase?: string;
  /** Highlighted garment or detail term displayed on listen/speak/locate turns */
  displayTerm?: string;
  /** Short cultural/pronunciation cue shown under the garment name */
  speakingHint?: string;
  /** Tap-to-match pairs (for kind === 'match_pairs') */
  matchPairs?: QuizMatchPair[];
  /** Deterministic order of pair IDs shown in the right image column */
  shuffledVisualOrder?: string[];
  /** Clickable anatomical/tailoring markers (for kind === 'locate_detail') */
  locateHotspots?: QuizLocateHotspot[];
  /** SVG viewBox framing the garment for locate_detail (e.g. "115 140 170 410") */
  locateViewBox?: string;
  /** Optional catalog garment ID whose `sources` will be merged automatically */
  sourceGarmentId?: string;
  /** Fallback/contextual source notes directly tied to app cultural data */
  sources?: CatalogSource[];
}

export interface QuizStage {
  id: QuizStageId;
  stageNumber: number;
  title: string;
  subtitle: string;
}

export interface QuizLesson {
  id: QuizLessonId;
  stageId: QuizStageId;
  orderLabel: string;
  title: string;
  subtitle: string;
  /** Short format tag showing turn styles (kept concise, no pill clutter) */
  formatHint: string;
  unitLabel?: string;
  previewVisual: QuizVisualSpec;
  questions: QuizQuestion[];
}

export function isGradedQuestion(question: QuizQuestion): boolean {
  return question.kind !== 'listen_and_repeat';
}

export interface LessonProgressRecord {
  completed: boolean;
  lastScore: number;
  bestScore: number;
  totalQuestions: number;
  wrongQuestionIds: string[];
  reviewedAllMistakes?: boolean;
  updatedAt: string;
}

export type QuizProgressMap = Record<string, LessonProgressRecord>;

export const QUIZ_PROGRESS_STORAGE_KEY = 'tradai_heritage_quiz_progress_v1';

export const HERITAGE_QUIZ_STAGES: QuizStage[] = [
  {
    id: 'stage_identify',
    stageNumber: 1,
    title: 'Nhận diện áo',
    subtitle: 'Nhìn dáng áo, nghe gợi ý chọn hình và chạm ghép cặp tên với hình cổ phục.',
  },
  {
    id: 'stage_details',
    stageNumber: 2,
    title: 'Nhìn kỹ chi tiết',
    subtitle: 'Soi cận cảnh và tìm đúng vị trí cổ áo, vạt đè, ống tay, hàng khuy và túi đắp.',
  },
  {
    id: 'stage_occasion',
    stageNumber: 3,
    title: 'Phối đồ theo dịp',
    subtitle: 'Chọn bộ phối, phụ kiện vùng miền và sắc màu hài hòa với từng bối cảnh văn hóa.',
  },
];

export const HERITAGE_QUIZ_LESSONS: QuizLesson[] = [
  // =========================================================================
  // CHẶNG 1 · BÀI 1: NHÌN HÌNH ĐOÁN ÁO (TÁI SỬ DỤNG)
  // =========================================================================
  {
    id: 'identify_garment',
    stageId: 'stage_identify',
    orderLabel: 'Bài 1',
    title: 'Nhìn hình đoán áo',
    subtitle: 'Nhận diện các dòng cổ phục quen thuộc qua dáng áo trong danh mục.',
    formatHint: 'Nhìn hình chọn tên',
    unitLabel: 'lượt',
    previewVisual: {
      kind: 'garment_item',
      garmentId: 'garment_nhatbinh_01',
      fallbackType: 'nhat_binh',
      fallbackColorHex: '#9E2A2B',
    },
    questions: [
      {
        id: 'id_q1_nguthan',
        lessonId: 'identify_garment',
        prompt: 'Nhìn dáng áo dưới đây, đây là mẫu cổ phục nào?',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nguthan_01',
          fallbackType: 'ngu_than',
          fallbackColorHex: '#2B4162',
        },
        choices: [
          { id: 'a', label: 'Áo Ngũ Thân Tay Chẽn' },
          { id: 'b', label: 'Áo Giao Lĩnh Cổ Chéo' },
          { id: 'c', label: 'Áo Nhật Bình Cung Đình' },
          { id: 'd', label: 'Áo Bà Ba Nam Bộ' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Đây là Áo Ngũ Thân Tay Chẽn với cổ đứng lập lĩnh, thân suông chữ A và vạt đè cài 5 khuy lệch sang phải. Phom áo được định chế thời chúa Nguyễn Phúc Khoát (1744) và hoàn thiện triều Nguyễn.',
        keyTakeaway: 'Cổ đứng lập lĩnh + vạt đè cài 5 khuy lệch sang bên phải.',
        sourceGarmentId: 'garment_nguthan_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Khảo cứu định chế áo ngũ thân thời Nguyễn',
          },
        ],
      },
      {
        id: 'id_q2_giaolinh',
        lessonId: 'identify_garment',
        prompt: 'Dáng áo cổ chéo, tay thụng rộng và thắt đai lưng lụa trong hình là mẫu nào?',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_giaolinh_nu_01',
          fallbackType: 'giao_linh',
          fallbackColorHex: '#3A506B',
        },
        choices: [
          { id: 'a', label: 'Áo Tứ Thân Kinh Bắc' },
          { id: 'b', label: 'Áo Giao Lĩnh Cổ Chéo' },
          { id: 'c', label: 'Áo Dài Truyền Thống' },
          { id: 'd', label: 'Áo Ngũ Thân Tay Chẽn' },
        ],
        correctChoiceId: 'b',
        explanation:
          'Đây là Áo Giao Lĩnh cổ truyền xuất hiện từ thời Lý – Trần và thịnh hành suốt triều Hậu Lê. Đặc trưng nhận diện là hai vạt cổ bắt chéo trước ngực, tay thụng rộng và đai lụa thắt ngang eo.',
        keyTakeaway: 'Cổ chữ V bắt chéo (vạt trái đè vạt phải) + tay thụng rộng + đai lụa ngang eo.',
        sourceGarmentId: 'garment_giaolinh_nu_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Trang phục giao lĩnh thời Lý - Trần - Hậu Lê',
          },
          {
            title: 'Dệt nên triều đại',
            author: 'Vietnam Centre',
            note: 'Tư liệu phục dựng dáng áo giao lĩnh',
          },
        ],
      },
      {
        id: 'id_q3_nhatbinh',
        lessonId: 'identify_garment',
        prompt: 'Mẫu áo có cổ chữ nhật ghép dải ngũ sắc này là trang phục nào?',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nhatbinh_01',
          fallbackType: 'nhat_binh',
          fallbackColorHex: '#9E2A2B',
        },
        choices: [
          { id: 'a', label: 'Áo Nhật Bình Cung Đình' },
          { id: 'b', label: 'Áo Tứ Thân Kinh Bắc' },
          { id: 'c', label: 'Áo Giao Lĩnh Cổ Chéo' },
          { id: 'd', label: 'Áo Dài Truyền Thống' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Đây là Áo Nhật Bình — thường phục cao quý của Hoàng hậu, Phi tần và Công chúa triều Nguyễn (từ năm 1807). Dấu ấn nổi bật là cổ hình chữ nhật đối khâm cùng dải ngũ sắc ở cổ và viền tay.',
        keyTakeaway: 'Cổ hình chữ nhật đối khâm + dải ngũ sắc dọc cổ và viền ống tay thụng.',
        sourceGarmentId: 'garment_nhatbinh_01',
        sources: [
          {
            title: 'Khâm định Đại Nam hội điển sự lệ',
            note: 'Quy chế thường phục hậu phi, công chúa triều Nguyễn (1807)',
          },
          {
            title: 'Dệt nên triều đại',
            author: 'Vietnam Centre',
            note: 'Phục dựng cổ chữ nhật và dải ngũ sắc',
          },
        ],
      },
      {
        id: 'id_q4_tuthan',
        lessonId: 'identify_garment',
        prompt: 'Nhìn dáng áo bốn vạt buộc trước bụng để lộ yếm bên trong, đây là mẫu áo nào?',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_tuthan_01',
          fallbackType: 'tu_than',
          fallbackColorHex: '#B08968',
        },
        choices: [
          { id: 'a', label: 'Áo Bà Ba Nam Bộ' },
          { id: 'b', label: 'Áo Ngũ Thân Tay Chẽn' },
          { id: 'c', label: 'Áo Tứ Thân Kinh Bắc' },
          { id: 'd', label: 'Áo Dài Truyền Thống' },
        ],
        correctChoiceId: 'c',
        explanation:
          'Đây là Áo Tứ Thân Kinh Bắc gồm bốn vạt vải với hai vạt trước buộc gọn trước bụng, mặc lót áo yếm đào bên trong. Đây là trang phục dân gian tiêu biểu gắn với không gian Quan họ Bắc Bộ.',
        keyTakeaway: 'Bốn vạt vải, hai vạt trước buộc ngang eo để lộ áo yếm đào bên trong.',
        sourceGarmentId: 'garment_tuthan_01',
        sources: [
          {
            title: 'Trang phục cổ truyền dân gian Bắc Bộ',
            note: 'Tư liệu áo tứ thân, yếm đào & nón quai thao vùng Kinh Bắc',
          },
        ],
      },
      {
        id: 'id_q5_baba',
        lessonId: 'identify_garment',
        prompt: 'Mẫu áo dáng ngắn ngang hông, có hàng cúc giữa và hai túi đắp phía trước là áo gì?',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_baba_01',
          fallbackType: 'ba_ba',
          fallbackColorHex: '#83C5BE',
        },
        choices: [
          { id: 'a', label: 'Áo Dài Truyền Thống' },
          { id: 'b', label: 'Áo Ngũ Thân Nam' },
          { id: 'c', label: 'Áo Tứ Thân Kinh Bắc' },
          { id: 'd', label: 'Áo Bà Ba Nam Bộ' },
        ],
        correctChoiceId: 'd',
        explanation:
          'Đây là Áo Bà Ba Nam Bộ có thân ngắn ngang hông, xẻ tà nhẹ hai bên, cài hàng cúc chính giữa và hai túi đắp trước bụng. Kiểu áo gắn bó với đời sống vùng đồng bằng sông Cửu Long từ thế kỷ 19.',
        keyTakeaway: 'Thân ngắn ngang hông, hàng cúc giữa ngực và hai túi đắp bo góc.',
        sourceGarmentId: 'garment_baba_01',
        sources: [
          {
            title: 'Văn hóa trang phục Nam Bộ',
            note: 'Tư liệu lịch sử áo bà ba vùng đồng bằng sông Cửu Long',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // CHẶNG 1 · BÀI 2: NGHE RỒI CHỌN ÁO (4 CÂU MP3 GỢI Ý)
  // =========================================================================
  {
    id: 'listen_and_repeat',
    stageId: 'stage_identify',
    orderLabel: 'Bài 2',
    title: 'Nghe rồi chọn áo',
    subtitle: 'Nghe đoạn gợi ý về cổ áo, vạt áo và bối cảnh mặc để chọn đúng 1 trong 3 hình trang phục.',
    formatHint: 'Nghe chọn hình',
    unitLabel: 'câu',
    previewVisual: {
      kind: 'garment_item',
      garmentId: 'garment_nguthan_01',
      fallbackType: 'ngu_than',
      fallbackColorHex: '#2B4162',
    },
    questions: [
      {
        id: 'lr_q1_giaolinh',
        lessonId: 'listen_and_repeat',
        kind: 'listen_choose_garment',
        prompt: 'Nghe đoạn gợi ý rồi chọn đúng 1 trong 3 hình cổ phục tương ứng.',
        audioSrc: '/audio/quiz/ao-giao-linh-goi-y.mp3',
        displayTerm: 'Áo Giao Lĩnh',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_giaolinh_nu_01',
          fallbackType: 'giao_linh',
          fallbackColorHex: '#3A506B',
        },
        choices: [
          {
            id: 'a',
            label: 'Áo Tứ Thân Kinh Bắc',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_tuthan_01',
              fallbackType: 'tu_than',
              fallbackColorHex: '#B08968',
            },
          },
          {
            id: 'b',
            label: 'Áo Giao Lĩnh Cổ Chéo',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_giaolinh_nu_01',
              fallbackType: 'giao_linh',
              fallbackColorHex: '#3A506B',
            },
          },
          {
            id: 'c',
            label: 'Áo Ngũ Thân Tay Chẽn',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nguthan_01',
              fallbackType: 'ngu_than',
              fallbackColorHex: '#2B4162',
            },
          },
        ],
        correctChoiceId: 'b',
        explanation:
          'Áo Giao Lĩnh có hai vạt trước vắt chéo qua ngực tạo thành đường cổ hình chữ Y (vạt trái đè lên vạt phải), đi kèm tay áo thụng rộng và đai lụa thắt ngang eo.',
        keyTakeaway: 'Hai vạt trước vắt chéo qua ngực tạo đường cổ chữ Y đặc trưng.',
        sourceGarmentId: 'garment_giaolinh_nu_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Trang phục giao lĩnh thời Lý - Trần - Hậu Lê',
          },
        ],
      },
      {
        id: 'lr_q2_nhatbinh',
        lessonId: 'listen_and_repeat',
        kind: 'listen_choose_garment',
        prompt: 'Nghe đoạn gợi ý rồi chọn đúng 1 trong 3 hình cổ phục tương ứng.',
        audioSrc: '/audio/quiz/ao-nhat-binh-goi-y.mp3',
        displayTerm: 'Áo Nhật Bình',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nhatbinh_01',
          fallbackType: 'nhat_binh',
          fallbackColorHex: '#9E2A2B',
        },
        choices: [
          {
            id: 'a',
            label: 'Áo Nhật Bình Cung Đình',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nhatbinh_01',
              fallbackType: 'nhat_binh',
              fallbackColorHex: '#9E2A2B',
            },
          },
          {
            id: 'b',
            label: 'Áo Giao Lĩnh Cổ Chéo',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_giaolinh_nu_01',
              fallbackType: 'giao_linh',
              fallbackColorHex: '#3A506B',
            },
          },
          {
            id: 'c',
            label: 'Áo Dài Truyền Thống',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_aodai_01',
              fallbackType: 'ao_dai',
              fallbackColorHex: '#C53030',
            },
          },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Nhật Bình là thường phục của công chúa và phi tần triều Nguyễn; khi khép hai vạt trước, phần cổ bản rộng tạo thành khung hình chữ nhật cân đối cùng dải ngũ sắc.',
        keyTakeaway: 'Cổ bản rộng khép thành khung chữ nhật trước ngực kèm dải ngũ sắc.',
        sourceGarmentId: 'garment_nhatbinh_01',
        sources: [
          {
            title: 'Khâm định Đại Nam hội điển sự lệ',
            note: 'Quy chế thường phục hậu phi, công chúa triều Nguyễn (1807)',
          },
        ],
      },
      {
        id: 'lr_q3_nguthan',
        lessonId: 'listen_and_repeat',
        kind: 'listen_choose_garment',
        prompt: 'Nghe đoạn gợi ý rồi chọn đúng 1 trong 3 hình cổ phục tương ứng.',
        audioSrc: '/audio/quiz/ao-ngu-than-goi-y.mp3',
        displayTerm: 'Áo Ngũ Thân',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nguthan_01',
          fallbackType: 'ngu_than',
          fallbackColorHex: '#2B4162',
        },
        choices: [
          {
            id: 'a',
            label: 'Áo Bà Ba Nam Bộ',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_baba_01',
              fallbackType: 'ba_ba',
              fallbackColorHex: '#83C5BE',
            },
          },
          {
            id: 'b',
            label: 'Áo Nhật Bình Cung Đình',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nhatbinh_01',
              fallbackType: 'nhat_binh',
              fallbackColorHex: '#9E2A2B',
            },
          },
          {
            id: 'c',
            label: 'Áo Ngũ Thân Tay Chẽn',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nguthan_01',
              fallbackType: 'ngu_than',
              fallbackColorHex: '#2B4162',
            },
          },
        ],
        correctChoiceId: 'c',
        explanation:
          'Áo Ngũ Thân có cổ đứng lập lĩnh, hàng 5 khuy cài lệch sang bên phải; ngoài bốn thân chính còn có một thân con (thân thứ năm) giấu kín dưới vạt trước.',
        keyTakeaway: 'Cổ đứng, 5 khuy cài lệch bên phải và thân con giấu dưới vạt trước.',
        sourceGarmentId: 'garment_nguthan_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Khảo cứu định chế áo ngũ thân thời Nguyễn',
          },
        ],
      },
      {
        id: 'lr_q4_tuthan',
        lessonId: 'listen_and_repeat',
        kind: 'listen_choose_garment',
        prompt: 'Nghe đoạn gợi ý rồi chọn đúng 1 trong 3 hình cổ phục tương ứng.',
        audioSrc: '/audio/quiz/ao-tu-than-goi-y.mp3',
        displayTerm: 'Áo Tứ Thân',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_tuthan_01',
          fallbackType: 'tu_than',
          fallbackColorHex: '#B08968',
        },
        choices: [
          {
            id: 'a',
            label: 'Áo Dài Truyền Thống',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_aodai_01',
              fallbackType: 'ao_dai',
              fallbackColorHex: '#C53030',
            },
          },
          {
            id: 'b',
            label: 'Áo Tứ Thân Kinh Bắc',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_tuthan_01',
              fallbackType: 'tu_than',
              fallbackColorHex: '#B08968',
            },
          },
          {
            id: 'c',
            label: 'Áo Ngũ Thân Tay Chẽn',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nguthan_01',
              fallbackType: 'ngu_than',
              fallbackColorHex: '#2B4162',
            },
          },
        ],
        correctChoiceId: 'b',
        explanation:
          'Áo Tứ Thân phổ biến trong hội làng Bắc Bộ, mặc ngoài yếm thắm với hai thân sau nối dọc sống lưng và hai vạt trước có thể buộc nhẹ ngang eo.',
        keyTakeaway: 'Hai thân sau ghép sống lưng, hai vạt trước buộc ngang eo ngoài yếm thắm.',
        sourceGarmentId: 'garment_tuthan_01',
        sources: [
          {
            title: 'Trang phục cổ truyền dân gian Bắc Bộ',
            note: 'Tư liệu áo tứ thân, yếm đào & nón quai thao vùng Kinh Bắc',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // CHẶNG 1 · BÀI 3: GHÉP CẶP CỔ PHỤC (5 LƯỢT GHÉP CẶP CHẠM)
  // =========================================================================
  {
    id: 'identify_mix_match',
    stageId: 'stage_identify',
    orderLabel: 'Bài 3',
    title: 'Ghép cặp cổ phục',
    subtitle: 'Chạm nối đúng tên từng mẫu cổ phục với hình áo tương ứng qua 5 lượt ghép cặp nhanh.',
    formatHint: 'Ghép cặp tên – hình',
    unitLabel: 'lượt',
    previewVisual: {
      kind: 'garment_item',
      garmentId: 'garment_tuthan_01',
      fallbackType: 'tu_than',
      fallbackColorHex: '#B08968',
    },
    questions: [
      {
        id: 'mix_q1_match_set1',
        lessonId: 'identify_mix_match',
        kind: 'match_pairs',
        prompt: 'Lượt 1: Chạm ghép đúng từng tên cổ phục với hình áo tương ứng.',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nguthan_01',
          fallbackType: 'ngu_than',
          fallbackColorHex: '#2B4162',
        },
        choices: [],
        correctChoiceId: 'all_matched',
        matchPairs: [
          {
            id: 'p_nguthan',
            label: 'Áo Ngũ Thân',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nguthan_01',
              fallbackType: 'ngu_than',
              fallbackColorHex: '#2B4162',
            },
          },
          {
            id: 'p_nhatbinh',
            label: 'Áo Nhật Bình',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nhatbinh_01',
              fallbackType: 'nhat_binh',
              fallbackColorHex: '#9E2A2B',
            },
          },
          {
            id: 'p_baba',
            label: 'Áo Bà Ba',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_baba_01',
              fallbackType: 'ba_ba',
              fallbackColorHex: '#83C5BE',
            },
          },
        ],
        shuffledVisualOrder: ['p_baba', 'p_nguthan', 'p_nhatbinh'],
        explanation:
          'Áo Ngũ Thân dáng chữ A cài 5 khuy sườn phải, Áo Nhật Bình có cổ chữ nhật dải ngũ sắc, còn Áo Bà Ba thân ngắn ngang hông có hai túi đắp.',
        keyTakeaway: 'Ngũ Thân: 5 khuy lệch · Nhật Bình: cổ chữ nhật ngũ sắc · Bà Ba: thân ngắn 2 túi.',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Phân loại cấu trúc Việt phục truyền thống',
          },
        ],
      },
      {
        id: 'mix_q2_match_set2',
        lessonId: 'identify_mix_match',
        kind: 'match_pairs',
        prompt: 'Lượt 2: Ghép cặp 3 dáng áo truyền thống Bắc – Trung – Nam.',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_giaolinh_nu_01',
          fallbackType: 'giao_linh',
          fallbackColorHex: '#3A506B',
        },
        choices: [],
        correctChoiceId: 'all_matched',
        matchPairs: [
          {
            id: 'p_giaolinh',
            label: 'Áo Giao Lĩnh',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_giaolinh_nu_01',
              fallbackType: 'giao_linh',
              fallbackColorHex: '#3A506B',
            },
          },
          {
            id: 'p_tuthan',
            label: 'Áo Tứ Thân',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_tuthan_01',
              fallbackType: 'tu_than',
              fallbackColorHex: '#B08968',
            },
          },
          {
            id: 'p_aodai',
            label: 'Áo Dài Truyền Thống',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_aodai_01',
              fallbackType: 'ao_dai',
              fallbackColorHex: '#C53030',
            },
          },
        ],
        shuffledVisualOrder: ['p_tuthan', 'p_aodai', 'p_giaolinh'],
        explanation:
          'Giao Lĩnh có cổ chữ V bắt chéo và đai lụa đỏ, Tứ Thân buộc hai vạt trước lộ yếm đào, còn Áo Dài có cổ đứng và thân ôm thanh thoát.',
        keyTakeaway: 'Giao Lĩnh: cổ chéo + đai eo · Tứ Thân: buộc vạt lộ yếm · Áo Dài: ôm eo xẻ tà.',
        sources: [
          {
            title: 'Dệt nên triều đại',
            author: 'Vietnam Centre',
            note: 'So sánh phom dáng các dòng Việt phục tiêu biểu',
          },
        ],
      },
      {
        id: 'mix_q3_match_set3',
        lessonId: 'identify_mix_match',
        kind: 'match_pairs',
        prompt: 'Lượt 3: Phân biệt nhanh 3 kiểu cổ – vạt cổ phục dễ nhầm nhất.',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nhatbinh_01',
          fallbackType: 'nhat_binh',
          fallbackColorHex: '#9E2A2B',
        },
        choices: [],
        correctChoiceId: 'all_matched',
        matchPairs: [
          {
            id: 'p3_nhatbinh',
            label: 'Áo Nhật Bình Cung Đình',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nhatbinh_01',
              fallbackType: 'nhat_binh',
              fallbackColorHex: '#9E2A2B',
            },
          },
          {
            id: 'p3_giaolinh',
            label: 'Áo Giao Lĩnh Cổ Chéo',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_giaolinh_nu_01',
              fallbackType: 'giao_linh',
              fallbackColorHex: '#3A506B',
            },
          },
          {
            id: 'p3_tuthan',
            label: 'Áo Tứ Thân Kinh Bắc',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_tuthan_01',
              fallbackType: 'tu_than',
              fallbackColorHex: '#B08968',
            },
          },
        ],
        shuffledVisualOrder: ['p3_giaolinh', 'p3_tuthan', 'p3_nhatbinh'],
        explanation:
          'Nhật Bình có cổ chữ nhật đối khâm viền ngũ sắc, Giao Lĩnh vắt chéo hai vạt thành cổ chữ V và Tứ Thân buộc hai vạt trước để lộ yếm đào.',
        keyTakeaway: 'Nhìn vùng cổ trước ngực để tách ngay đối khâm (Nhật Bình), cổ chéo (Giao Lĩnh) và yếm lót (Tứ Thân).',
        sources: [
          {
            title: 'Khâm định Đại Nam hội điển sự lệ',
            note: 'Đối chiếu cấu trúc cổ áo cung đình và dân gian',
          },
        ],
      },
      {
        id: 'mix_q4_match_set4',
        lessonId: 'identify_mix_match',
        kind: 'match_pairs',
        prompt: 'Lượt 4: Ghép đúng tên với 3 phom áo cổ đứng và áo ngắn thường ngày.',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nguthan_nam_01',
          fallbackType: 'ngu_than',
          fallbackColorHex: '#1E293B',
        },
        choices: [],
        correctChoiceId: 'all_matched',
        matchPairs: [
          {
            id: 'p4_nguthan_nam',
            label: 'Áo Ngũ Thân Nam',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nguthan_nam_01',
              fallbackType: 'ngu_than',
              fallbackColorHex: '#1E293B',
            },
          },
          {
            id: 'p4_aodai',
            label: 'Áo Dài Truyền Thống',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_aodai_01',
              fallbackType: 'ao_dai',
              fallbackColorHex: '#C53030',
            },
          },
          {
            id: 'p4_baba',
            label: 'Áo Bà Ba Nam Bộ',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_baba_01',
              fallbackType: 'ba_ba',
              fallbackColorHex: '#83C5BE',
            },
          },
        ],
        shuffledVisualOrder: ['p4_aodai', 'p4_baba', 'p4_nguthan_nam'],
        explanation:
          'Áo Ngũ Thân Nam dáng suông đứng cổ lập cài 5 khuy bên phải, Áo Dài chiết eo mềm xẻ tà cao, còn Áo Bà Ba ngắn ngang hông có hàng cúc giữa ngực.',
        keyTakeaway: 'Ngũ Thân Nam dáng suông cài khuy lệch; Áo Dài chiết eo; Bà Ba ngắn có cúc giữa và 2 túi.',
        sources: [
          {
            title: 'Bảo tàng Áo dài Việt Nam — Tư liệu tiến trình Áo dài thế kỷ XX',
            note: 'Đối chiếu ngũ thân nam, áo dài và áo bà ba',
          },
        ],
      },
      {
        id: 'mix_q5_match_set5',
        lessonId: 'identify_mix_match',
        kind: 'match_pairs',
        prompt: 'Lượt 5: Chốt chặng 1 — ghép cặp Yếm lụa, Áo Ngũ Thân và Áo Giao Lĩnh.',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_corset_satin',
          fallbackType: 'corset',
          fallbackColorHex: '#C5222E',
        },
        choices: [],
        correctChoiceId: 'all_matched',
        matchPairs: [
          {
            id: 'p5_yem',
            label: 'Áo Yếm Lụa Cách Tân',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_corset_satin',
              fallbackType: 'corset',
              fallbackColorHex: '#C5222E',
            },
          },
          {
            id: 'p5_nguthan',
            label: 'Áo Ngũ Thân Tay Chẽn',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_nguthan_01',
              fallbackType: 'ngu_than',
              fallbackColorHex: '#2B4162',
            },
          },
          {
            id: 'p5_giaolinh',
            label: 'Áo Giao Lĩnh Cổ Chéo',
            visual: {
              kind: 'garment_item',
              garmentId: 'garment_giaolinh_nu_01',
              fallbackType: 'giao_linh',
              fallbackColorHex: '#3A506B',
            },
          },
        ],
        shuffledVisualOrder: ['p5_giaolinh', 'p5_yem', 'p5_nguthan'],
        explanation:
          'Áo Yếm Lụa nổi bật với dải quai quàng cổ và vạt cánh sen, Áo Ngũ Thân có tay chẽn cài 5 khuy lệch, còn Áo Giao Lĩnh có tay thụng rộng và cổ chéo thắt đai.',
        keyTakeaway: 'Yếm: quai quàng cổ · Ngũ Thân: tay chẽn 5 khuy lệch · Giao Lĩnh: tay thụng cổ chéo.',
        sources: [
          {
            title: 'Trang phục cổ truyền dân gian Bắc Bộ',
            note: 'Phân biệt áo yếm với các dáng áo dài cổ truyền',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // CHẶNG 2 · BÀI 4: NHÌN KỸ CHI TIẾT (TÁI SỬ DỤNG)
  // =========================================================================
  {
    id: 'inspect_details',
    stageId: 'stage_details',
    orderLabel: 'Bài 4',
    title: 'Nhìn kỹ chi tiết',
    subtitle: 'Phân biệt cổ áo, cách cài khuy, vạt áo và ống tay qua ảnh phóng cận cảnh.',
    formatHint: 'Phóng cận cảnh chọn đặc điểm',
    unitLabel: 'lượt',
    previewVisual: {
      kind: 'garment_detail_zoom',
      garmentId: 'garment_nguthan_01',
      fallbackType: 'ngu_than',
      fallbackColorHex: '#2B4162',
      viewBox: '142 150 116 142',
      focusLabel: 'Cận cảnh cổ lập & hàng 5 khuy',
    },
    questions: [
      {
        id: 'det_q1_nguthan_khuy',
        lessonId: 'inspect_details',
        prompt: 'Quan sát cận cảnh Áo Ngũ Thân, hàng 5 khuy cài theo quy cách nào?',
        visual: {
          kind: 'garment_detail_zoom',
          garmentId: 'garment_nguthan_01',
          fallbackType: 'ngu_than',
          fallbackColorHex: '#2B4162',
          viewBox: '142 150 116 142',
          focusLabel: 'Cổ đứng lập lĩnh & vạt đè',
        },
        choices: [
          { id: 'a', label: 'Cài lệch sang bên phải theo vạt đè từ cổ xuống sườn' },
          { id: 'b', label: 'Cài thẳng một hàng dọc chính giữa ngực' },
          { id: 'c', label: 'Cài lệch sang bên trái, không có cổ đứng' },
          { id: 'd', label: 'Buộc hai vạt trước lại ở ngang eo' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Ngũ Thân có cổ đứng lập lĩnh và vạt đè cài lệch sang bên phải với 5 khuy từ cổ xuống sườn. Năm chiếc khuy biểu trưng cho đạo lý ngũ thường (Nhân, Lễ, Nghĩa, Trí, Tín).',
        keyTakeaway: '5 khuy Áo Ngũ Thân luôn cài lệch sang bên phải, tượng trưng Ngũ thường.',
        sourceGarmentId: 'garment_nguthan_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Khảo cứu định chế áo ngũ thân thời Nguyễn',
          },
        ],
      },
      {
        id: 'det_q2_nhatbinh_co',
        lessonId: 'inspect_details',
        prompt: 'Điểm nhận diện đặc trưng ở phần cổ và viền tay của Áo Nhật Bình là gì?',
        visual: {
          kind: 'garment_detail_zoom',
          garmentId: 'garment_nhatbinh_01',
          fallbackType: 'nhat_binh',
          fallbackColorHex: '#9E2A2B',
          viewBox: '132 148 136 160',
          focusLabel: 'Cổ đối khâm & dải viền ngũ sắc',
        },
        choices: [
          { id: 'a', label: 'Cổ đứng ôm sát và tay chẽn bó gọn cổ tay' },
          { id: 'b', label: 'Cổ chữ nhật đối khâm cùng dải ngũ sắc ở cổ và viền tay' },
          { id: 'c', label: 'Cổ lá sen mềm và hai túi đắp phía trước bụng' },
          { id: 'd', label: 'Cổ chữ V bắt chéo và đai lụa thắt eo' },
        ],
        correctChoiceId: 'b',
        explanation:
          'Áo Nhật Bình xẻ thân đối khâm tạo khung cổ chữ nhật cân đối trước ngực, nổi bật với dải ngũ sắc tượng trưng ngũ hành ở cả phần cổ lẫn viền tay thụng.',
        keyTakeaway: 'Cổ chữ nhật đối khâm ghép dải ngũ sắc đồng bộ với viền cổ tay.',
        sourceGarmentId: 'garment_nhatbinh_01',
        sources: [
          {
            title: 'Khâm định Đại Nam hội điển sự lệ',
            note: 'Quy chế thường phục hậu phi, công chúa triều Nguyễn (1807)',
          },
          {
            title: 'Dệt nên triều đại',
            author: 'Vietnam Centre',
            note: 'Phục dựng cổ chữ nhật và dải ngũ sắc',
          },
        ],
      },
      {
        id: 'det_q3_giaolinh_vat',
        lessonId: 'inspect_details',
        prompt: 'Khi mặc Áo Giao Lĩnh Đại Việt đúng quy cách, hai vạt cổ xếp chồng như thế nào?',
        visual: {
          kind: 'garment_detail_zoom',
          garmentId: 'garment_giaolinh_nu_01',
          fallbackType: 'giao_linh',
          fallbackColorHex: '#3A506B',
          viewBox: '132 148 136 158',
          focusLabel: 'Cổ chéo chữ V & tay thụng rộng',
        },
        choices: [
          { id: 'a', label: 'Vạt bên trái đè lên vạt bên phải tạo cổ chữ V' },
          { id: 'b', label: 'Hai vạt khép song song tạo cổ hình chữ nhật' },
          { id: 'c', label: 'Cài 5 khuy xà cừ chạy dọc bên sườn phải' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Giao Lĩnh có hai vạt cổ bắt chéo với vạt bên trái đè lên vạt bên phải thành cổ chữ V đoan chính, đi kèm tay áo thụng rộng và đai lụa thắt ngang eo.',
        keyTakeaway: 'Quy tắc "hữu nhậm": vạt trái luôn đè lên vạt phải tạo cổ chữ V.',
        sourceGarmentId: 'garment_giaolinh_nu_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Trang phục giao lĩnh thời Lý - Trần - Hậu Lê',
          },
        ],
      },
      {
        id: 'det_q4_tuthan_vat',
        lessonId: 'inspect_details',
        prompt: 'Bốn vạt của Áo Tứ Thân Kinh Bắc được ghép và mặc theo cấu trúc nào?',
        visual: {
          kind: 'garment_detail_zoom',
          garmentId: 'garment_tuthan_01',
          fallbackType: 'tu_than',
          fallbackColorHex: '#B08968',
          viewBox: '136 162 128 178',
          focusLabel: 'Hai vạt trước buộc eo & áo yếm lót',
        },
        choices: [
          { id: 'a', label: 'Hai vạt sau may sống lưng, hai vạt trước buông hoặc buộc trước bụng' },
          { id: 'b', label: 'Bốn vạt may liền thân và xẻ cao hai bên hông như Áo Dài' },
          { id: 'c', label: 'Thân ngắn ngang hông, có hàng cúc thẳng giữa ngực' },
          { id: 'd', label: 'Vạt đè cài 5 khuy từ cổ lập xuống sườn phải' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Tứ Thân gồm 2 vạt sau may sống lưng và 2 vạt trước để buông lơi hoặc buộc gọn trước bụng, phối cùng áo yếm đào mặc lót và thắt lưng lụa bên trong.',
        keyTakeaway: '2 vạt sau may ghép sống lưng + 2 vạt trước buộc trước bụng lộ yếm đào.',
        sourceGarmentId: 'garment_tuthan_01',
        sources: [
          {
            title: 'Trang phục cổ truyền dân gian Bắc Bộ',
            note: 'Tư liệu áo tứ thân, yếm đào & nón quai thao vùng Kinh Bắc',
          },
        ],
      },
      {
        id: 'det_q5_aodai_ta',
        lessonId: 'inspect_details',
        prompt: 'Chi tiết cắt may cốt lõi nào tạo nên độ bay bổng đặc trưng của Áo Dài truyền thống?',
        visual: {
          kind: 'garment_detail_zoom',
          garmentId: 'garment_aodai_01',
          fallbackType: 'ao_dai',
          fallbackColorHex: '#C53030',
          viewBox: '136 160 128 210',
          focusLabel: 'Cổ đứng, eo gọn & đường xẻ tà hông',
        },
        choices: [
          { id: 'a', label: 'Thân ngắn ngang hông có hai túi đắp trước bụng' },
          { id: 'b', label: 'Tà dài qua gối, xẻ tà hai bên hông lộ quần suông bên trong' },
          { id: 'c', label: 'Tay áo thụng rộng và dải ngũ sắc ở viền cổ tay' },
          { id: 'd', label: 'Cổ chữ V vạt chéo thắt đai lưng lụa' },
        ],
        correctChoiceId: 'b',
        explanation:
          'Áo Dài truyền thống giữ cổ đứng gọn gàng, tà dài buông thả qua gối và đường xẻ tà hai bên hông giúp người mặc bước đi uyển chuyển và để lộ quần dài ống suông.',
        keyTakeaway: 'Đường xẻ tà cao hai bên hông tạo độ bay bổng khi bước đi.',
        sourceGarmentId: 'garment_aodai_01',
        sources: [
          {
            title: 'Bảo tàng Áo dài Việt Nam — Tư liệu tiến trình Áo dài thế kỷ XX',
            note: 'Hệ thống tư liệu hình ảnh & cấu trúc tà áo',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // CHẶNG 2 · BÀI 5: TÌM VỊ TRÍ TRÊN ÁO (ĐÁNH DẤU HOTSPOT CỔ, VẠT, TAY, KHUY)
  // =========================================================================
  {
    id: 'locate_details',
    stageId: 'stage_details',
    orderLabel: 'Bài 5',
    title: 'Tìm vị trí trên áo',
    subtitle: 'Nghe hoặc đọc tên chi tiết rồi chạm đúng điểm đánh dấu cổ, vạt, tay, khuy và túi trên hình áo.',
    formatHint: 'Nghe tên chi tiết · Chạm vị trí',
    unitLabel: 'lượt',
    previewVisual: {
      kind: 'garment_detail_zoom',
      garmentId: 'garment_nhatbinh_01',
      fallbackType: 'nhat_binh',
      fallbackColorHex: '#9E2A2B',
      viewBox: '130 148 140 198',
      focusLabel: 'Vị trí cổ đối khâm & viền tay ngũ sắc',
    },
    questions: [
      {
        id: 'loc_q1_nguthan_khuy',
        lessonId: 'locate_details',
        kind: 'locate_detail',
        prompt: 'Tìm đúng vị trí “Hàng 5 khuy lệch sườn phải” trên Áo Ngũ Thân.',
        audioPhrase: 'Hàng năm khuy lệch sườn phải',
        displayTerm: 'Hàng 5 khuy lệch sườn phải',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nguthan_01',
          fallbackType: 'ngu_than',
          fallbackColorHex: '#2B4162',
        },
        locateViewBox: '120 140 160 345',
        locateHotspots: [
          { id: 'h1', label: 'Cổ đứng lập lĩnh', x: 200, y: 158 },
          { id: 'h2', label: 'Hàng 5 khuy lệch sườn phải', x: 232, y: 242 },
          { id: 'h3', label: 'Ống tay chẽn ôm gọn', x: 149, y: 274 },
          { id: 'h4', label: 'Tà chữ A ngang đùi', x: 196, y: 422 },
        ],
        choices: [],
        correctChoiceId: 'h2',
        explanation:
          'Trên Áo Ngũ Thân, hàng 5 khuy chạy men theo đường vạt đè từ cổ đứng vòng xuống dọc bên sườn phải thay vì cài chính giữa ngực.',
        keyTakeaway: 'Hàng 5 khuy nằm dọc đường vạt đè lệch sang bên sườn phải (vị trí số 2).',
        sourceGarmentId: 'garment_nguthan_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Cấu trúc 5 khuy vạt đè áo ngũ thân',
          },
        ],
      },
      {
        id: 'loc_q2_nhatbinh_co',
        lessonId: 'locate_details',
        kind: 'locate_detail',
        prompt: 'Nghe tên chi tiết rồi chạm đúng vị trí “Cổ chữ nhật đối khâm” trên Áo Nhật Bình.',
        audioPhrase: 'Cổ chữ nhật đối khâm',
        displayTerm: 'Cổ chữ nhật đối khâm',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nhatbinh_01',
          fallbackType: 'nhat_binh',
          fallbackColorHex: '#9E2A2B',
        },
        locateViewBox: '115 140 170 410',
        locateHotspots: [
          { id: 'h1', label: 'Cổ chữ nhật đối khâm', x: 200, y: 195 },
          { id: 'h2', label: 'Dải ngũ sắc viền cổ tay', x: 146, y: 332 },
          { id: 'h3', label: 'Tay thụng rộng cung đình', x: 256, y: 252 },
          { id: 'h4', label: 'Đường xẻ giữa đối khâm', x: 200, y: 410 },
        ],
        choices: [],
        correctChoiceId: 'h1',
        explanation:
          'Cổ chữ nhật đối khâm ôm gọn vùng ngực trên với nẹp vàng và dải ngũ sắc đối xứng hai bên, tạo nên tên gọi “Nhật Bình” (hình chữ Nhật cân bằng).',
        keyTakeaway: 'Cổ chữ nhật đối khâm nằm ngay khung cổ trước ngực (vị trí số 1).',
        sourceGarmentId: 'garment_nhatbinh_01',
        sources: [
          {
            title: 'Khâm định Đại Nam hội điển sự lệ',
            note: 'Quy chế cổ chữ nhật áo Nhật Bình triều Nguyễn',
          },
        ],
      },
      {
        id: 'loc_q3_giaolinh_co',
        lessonId: 'locate_details',
        kind: 'locate_detail',
        prompt: 'Tìm đúng vị trí “Vạt cổ bắt chéo chữ V” trên Áo Giao Lĩnh.',
        audioPhrase: 'Vạt cổ bắt chéo chữ V',
        displayTerm: 'Vạt cổ bắt chéo chữ V',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_giaolinh_nu_01',
          fallbackType: 'giao_linh',
          fallbackColorHex: '#3A506B',
        },
        locateViewBox: '115 140 170 410',
        locateHotspots: [
          { id: 'h1', label: 'Vạt cổ bắt chéo chữ V', x: 203, y: 198 },
          { id: 'h2', label: 'Đai lụa thắt ngang eo', x: 200, y: 264 },
          { id: 'h3', label: 'Ống tay thụng rộng', x: 144, y: 276 },
          { id: 'h4', label: 'Tà áo buông dài', x: 200, y: 445 },
        ],
        choices: [],
        correctChoiceId: 'h1',
        explanation:
          'Hai vạt cổ Áo Giao Lĩnh giao nhau ngay trước ngực theo chiều vạt trái đè lên vạt phải, tạo thành đường cổ chữ V sắc nét.',
        keyTakeaway: 'Đường cổ chữ V giao nhau nằm giữa phần ngực trên (vị trí số 1).',
        sourceGarmentId: 'garment_giaolinh_nu_01',
        sources: [
          {
            title: 'Dệt nên triều đại',
            author: 'Vietnam Centre',
            note: 'Đặc trưng vạt cổ chéo áo Giao Lĩnh',
          },
        ],
      },
      {
        id: 'loc_q4_tuthan_buoc',
        lessonId: 'locate_details',
        kind: 'locate_detail',
        prompt: 'Chạm đúng vị trí “Nút buộc hai vạt trước ngang eo” trên Áo Tứ Thân.',
        audioPhrase: 'Nút buộc hai vạt trước ngang eo',
        displayTerm: 'Nút buộc hai vạt trước ngang eo',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_tuthan_01',
          fallbackType: 'tu_than',
          fallbackColorHex: '#B08968',
        },
        locateViewBox: '120 140 160 410',
        locateHotspots: [
          { id: 'h1', label: 'Áo yếm đào lót trong', x: 200, y: 208 },
          { id: 'h2', label: 'Nút buộc hai vạt trước ngang eo', x: 200, y: 270 },
          { id: 'h3', label: 'Ống tay dài ôm gọn', x: 149, y: 270 },
          { id: 'h4', label: 'Tà áo dài buông rủ', x: 200, y: 445 },
        ],
        choices: [],
        correctChoiceId: 'h2',
        explanation:
          'Hai vạt trước của Áo Tứ Thân được buộc thắt gọn ngay ngang bụng cùng dải thắt lưng lụa xanh, vừa gọn gàng vừa tôn lớp áo yếm đào phía trên.',
        keyTakeaway: 'Nút thắt hai vạt trước nằm ngay eo, ngay dưới lớp yếm đào (vị trí số 2).',
        sourceGarmentId: 'garment_tuthan_01',
        sources: [
          {
            title: 'Trang phục cổ truyền dân gian Bắc Bộ',
            note: 'Cách buộc vạt trước của áo tứ thân Kinh Bắc',
          },
        ],
      },
      {
        id: 'loc_q5_baba_tui',
        lessonId: 'locate_details',
        kind: 'locate_detail',
        prompt: 'Tìm đúng vị trí “Túi đắp bo góc trước bụng” trên Áo Bà Ba Nam Bộ.',
        audioPhrase: 'Túi đắp bo góc trước bụng',
        displayTerm: 'Túi đắp bo góc trước bụng',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_baba_01',
          fallbackType: 'ba_ba',
          fallbackColorHex: '#83C5BE',
        },
        locateViewBox: '125 148 150 205',
        locateHotspots: [
          { id: 'h1', label: 'Cổ lá sen mềm', x: 200, y: 172 },
          { id: 'h2', label: 'Hàng cúc xà cừ giữa thân', x: 200, y: 232 },
          { id: 'h3', label: 'Túi đắp bo góc trước bụng', x: 217, y: 294 },
          { id: 'h4', label: 'Ống tay dài gọn gàng', x: 149, y: 262 },
        ],
        choices: [],
        correctChoiceId: 'h3',
        explanation:
          'Áo Bà Ba có hai túi đắp bo góc đặt cân xứng hai bên vạt dưới trước bụng, thuận tiện cho sinh hoạt thường ngày ở miền sông nước Nam Bộ.',
        keyTakeaway: 'Hai túi đắp bo góc đặt thấp ở hai bên vạt trước bụng (vị trí số 3).',
        sourceGarmentId: 'garment_baba_01',
        sources: [
          {
            title: 'Văn hóa trang phục Nam Bộ',
            note: 'Chi tiết túi đắp và hàng cúc áo bà ba',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // CHẶNG 2 · BÀI 6: SOI CỔ, TAY & KHUY CÀI (SO SÁNH + HOTSPOT + NÓI THEO)
  // =========================================================================
  {
    id: 'detail_compare',
    stageId: 'stage_details',
    orderLabel: 'Bài 6',
    title: 'Soi cổ, tay & khuy cài',
    subtitle: 'Phân biệt tay chẽn với tay thụng, tìm dải ngũ sắc ở cổ tay và tập đọc tên kiểu cổ.',
    formatHint: 'So sánh cận cảnh · Tìm vị trí · Nói theo',
    unitLabel: 'lượt',
    previewVisual: {
      kind: 'garment_detail_zoom',
      garmentId: 'garment_giaolinh_nu_01',
      fallbackType: 'giao_linh',
      fallbackColorHex: '#3A506B',
      viewBox: '126 150 148 195',
      focusLabel: 'Soi tay thụng & cổ chéo',
    },
    questions: [
      {
        id: 'cmp_q1_taychen_taythung',
        lessonId: 'detail_compare',
        kind: 'multiple_choice',
        prompt: 'So với tay thụng rộng của Áo Giao Lĩnh và Nhật Bình, ống tay Áo Ngũ Thân Tay Chẽn có điểm gì khác?',
        visual: {
          kind: 'garment_detail_zoom',
          garmentId: 'garment_nguthan_01',
          fallbackType: 'ngu_than',
          fallbackColorHex: '#2B4162',
          viewBox: '130 165 140 185',
          focusLabel: 'Ống tay chẽn ôm gọn cổ tay',
        },
        choices: [
          { id: 'a', label: 'Ống tay thuôn gọn, ôm vừa cổ tay để dễ cử động hàng ngày' },
          { id: 'b', label: 'Ống tay xòe rộng gấp đôi và có dải ngũ sắc ở viền tay' },
          { id: 'c', label: 'Áo hoàn toàn không có ống tay như áo yếm' },
        ],
        correctChoiceId: 'a',
        explanation:
          '“Tay chẽn” nghĩa là ống tay may thuôn nhỏ, ôm gọn cổ tay — khác với ống tay thụng rộng bồng bềnh của Áo Giao Lĩnh hay Áo Nhật Bình cung đình.',
        keyTakeaway: 'Tay chẽn = ôm gọn cổ tay · Tay thụng = ống tay xòe rộng uy nghi.',
        sourceGarmentId: 'garment_nguthan_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ',
            author: 'Trần Quang Đức',
            note: 'Phân biệt áo ngũ thân tay chẽn và tay thụng',
          },
        ],
      },
      {
        id: 'cmp_q2_locate_ngusac_tay',
        lessonId: 'detail_compare',
        kind: 'locate_detail',
        prompt: 'Nghe tên chi tiết rồi chạm đúng vị trí “Dải ngũ sắc viền tay” trên Áo Nhật Bình.',
        audioPhrase: 'Dải ngũ sắc viền tay',
        displayTerm: 'Dải ngũ sắc viền tay',
        visual: {
          kind: 'garment_item',
          garmentId: 'garment_nhatbinh_01',
          fallbackType: 'nhat_binh',
          fallbackColorHex: '#9E2A2B',
        },
        locateViewBox: '115 140 170 410',
        locateHotspots: [
          { id: 'h1', label: 'Cổ chữ nhật đối khâm', x: 200, y: 195 },
          { id: 'h2', label: 'Dải ngũ sắc viền tay', x: 254, y: 332 },
          { id: 'h3', label: 'Khuy ngọc trước ngực', x: 200, y: 226 },
          { id: 'h4', label: 'Chân tà dài đối khâm', x: 200, y: 505 },
        ],
        choices: [],
        correctChoiceId: 'h2',
        explanation:
          'Ngoài phần cổ áo, viền cửa tay rộng của Áo Nhật Bình cũng được ghép dải ngũ sắc 5 màu tượng trưng ngũ hành, giúp nhận ra áo ngay cả khi nhìn nghiêng.',
        keyTakeaway: 'Dải ngũ sắc chạy ngang ngay mép cửa ống tay thụng (vị trí số 2).',
        sourceGarmentId: 'garment_nhatbinh_01',
        sources: [
          {
            title: 'Dệt nên triều đại',
            author: 'Vietnam Centre',
            note: 'Chi tiết dải ngũ sắc ở cửa tay áo Nhật Bình',
          },
        ],
      },
      {
        id: 'cmp_q3_baba_vs_nguthan_cuc',
        lessonId: 'detail_compare',
        kind: 'multiple_choice',
        prompt: 'Nhìn cận cảnh Áo Bà Ba, hàng cúc cài khác gì so với Áo Ngũ Thân?',
        visual: {
          kind: 'garment_detail_zoom',
          garmentId: 'garment_baba_01',
          fallbackType: 'ba_ba',
          fallbackColorHex: '#83C5BE',
          viewBox: '146 160 108 158',
          focusLabel: 'Hàng cúc xà cừ thẳng giữa thân',
        },
        choices: [
          { id: 'a', label: 'Cài thẳng một hàng dọc chính giữa thân áo thay vì lệch sườn phải' },
          { id: 'b', label: 'Cài chéo vạt trái đè vạt phải như cổ chữ V' },
          { id: 'c', label: 'Không có khuy cúc mà buộc dây lụa sau gáy' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Bà Ba xẻ thẳng giữa thân và cài một hàng cúc xà cừ chạy dọc chính giữa từ cổ lá sen xuống gần gấu, khác hẳn đường vạt đè 5 khuy lệch phải của Áo Ngũ Thân.',
        keyTakeaway: 'Áo Bà Ba: cài thẳng giữa thân · Áo Ngũ Thân: vạt đè 5 khuy lệch sườn phải.',
        sourceGarmentId: 'garment_baba_01',
        sources: [
          {
            title: 'Văn hóa trang phục Nam Bộ',
            note: 'Đặc điểm cắt may cổ lá sen & hàng cúc áo bà ba',
          },
        ],
      },
      {
        id: 'cmp_q4_speak_colaplinh',
        lessonId: 'detail_compare',
        kind: 'listen_and_repeat',
        prompt: 'Nghe mẫu rồi đọc thành tiếng tên kiểu cổ đặc trưng của Áo Ngũ Thân và Áo Dài.',
        audioPhrase: 'Cổ lập lĩnh',
        displayTerm: 'Cổ lập lĩnh',
        speakingHint: 'Kiểu cổ đứng ôm gọn vòng cổ, cài khuy đầu tiên ngay chân cổ.',
        visual: {
          kind: 'garment_detail_zoom',
          garmentId: 'garment_nguthan_01',
          fallbackType: 'ngu_than',
          fallbackColorHex: '#2B4162',
          viewBox: '150 146 100 108',
          focusLabel: 'Cổ đứng lập lĩnh',
        },
        choices: [],
        correctChoiceId: '',
        explanation: '“Lập lĩnh” chỉ dáng cổ đứng đoan chính của Áo Ngũ Thân và Áo Dài truyền thống.',
        sourceGarmentId: 'garment_nguthan_01',
      },
    ],
  },

  // =========================================================================
  // CHẶNG 3 · BÀI 7: PHỐI ĐỒ THEO DỊP (TÁI SỬ DỤNG)
  // =========================================================================
  {
    id: 'style_by_occasion',
    stageId: 'stage_occasion',
    orderLabel: 'Bài 7',
    title: 'Phối đồ theo dịp',
    subtitle: 'Chọn bộ phối và phụ kiện hợp bối cảnh dựa trên gợi ý văn hóa trong app.',
    formatHint: 'Tình huống phối đồ thực tế',
    unitLabel: 'lượt',
    previewVisual: {
      kind: 'occasion_outfit',
      garmentId: 'garment_aodai_01',
      bottomId: 'bottom_silk_01',
      footwearId: 'footwear_guoc_01',
      headwearId: 'headwear_khanvan_01',
      gender: 'nu',
      occasionLabel: 'Du xuân & Lễ hội',
    },
    questions: [
      {
        id: 'occ_q1_lechua_trangphuc',
        lessonId: 'style_by_occasion',
        prompt: 'Đi lễ đền chùa đầu năm cầu an, bản phối nào phù hợp và trang nghiêm nhất?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_nguthan_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_guoc_01',
          headwearId: 'headwear_khanvan_01',
          gender: 'nu',
          occasionLabel: 'Lễ Đền Chùa Đầu Năm',
        },
        choices: [
          { id: 'a', label: 'Áo Ngũ Thân cổ lập + quần lụa suông + guốc mộc hoặc giày kín' },
          { id: 'b', label: 'Áo Yếm lụa cách tân lộ vai + chân váy ngắn' },
          { id: 'c', label: 'Áo Baby Tee lửng + quần jean cạp trễ' },
          { id: 'd', label: 'Áo Dài tà mỏng + quần dù parachute siêu rộng' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Chốn tự viện thanh tịnh yêu cầu trang phục kín cổ, kín gối và sắc màu nhã nhặn như Áo Ngũ Thân hoặc Áo Dài cùng quần lụa suông. Tránh áo hở vai hoặc dáng lửng khi đi lễ.',
        keyTakeaway: 'Đi lễ đền chùa luôn ưu tiên cổ kín, tà dài quá gối và màu sắc nhã nhặn.',
        sources: [
          {
            title: 'Gợi ý bối cảnh Lễ Đền Chùa Đầu Năm — TradAI Stylist',
            note: 'Quy tắc trang phục trang nghiêm nơi thờ tự',
          },
        ],
      },
      {
        id: 'occ_q2_lechua_kinhram',
        lessonId: 'style_by_occasion',
        prompt: 'Bạn mặc Áo Dài phối kính râm Y2K dạo phố xuân, khi bước vào nội điện đền chùa dâng hương nên làm gì?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_aodai_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_sneaker_01',
          accessoryIds: ['acc_kinhram_y2k'],
          gender: 'nu',
          occasionLabel: 'Lưu ý phụ kiện nơi thờ tự',
        },
        choices: [
          { id: 'a', label: 'Tháo kính râm cất gọn trước khi vào nội điện dâng hương' },
          { id: 'b', label: 'Đeo nguyên kính râm để giữ đồng bộ phong cách Y2K' },
          { id: 'c', label: 'Đổi sang kính tròng gương ánh bạc nổi bật hơn' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Kính râm rất hợp khi dạo phố chụp ảnh ngoài trời, nhưng khi bước vào nội điện đền chùa dâng hương nên cởi bỏ để giữ nét lịch sự và tôn kính.',
        keyTakeaway: 'Cởi bỏ kính râm trước khi bước vào nội điện hoặc nơi thờ tự.',
        sources: [
          {
            title: 'Rào chắn văn hóa bối cảnh Lễ Chùa — TradAI Stylist',
            note: 'Lưu ý sử dụng phụ kiện hiện đại nơi tôn nghiêm',
          },
        ],
      },
      {
        id: 'occ_q3_baba_vungmien',
        lessonId: 'style_by_occasion',
        prompt: 'Chụp ảnh chợ hoa xuân với Áo Bà Ba Nam Bộ, phụ kiện nào hài hòa đúng phong vị vùng miền?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_baba_01',
          bottomId: 'bottom_silk_02',
          footwearId: 'footwear_guoc_01',
          headwearId: 'headwear_nonla_01',
          accessoryIds: ['acc_tuicoi_01'],
          gender: 'nu',
          occasionLabel: 'Chụp Ảnh Tết · Phong vị Nam Bộ',
        },
        choices: [
          { id: 'a', label: 'Nón Quai Thao tròn rộng vành Kinh Bắc' },
          { id: 'b', label: 'Nón Lá và túi cói đan tay mộc mạc' },
          { id: 'c', label: 'Khăn vấn cung đình và vòng cổ xích punk' },
          { id: 'd', label: 'Kính ma trận bạc và túi kẹp nách ánh kim' },
        ],
        correctChoiceId: 'b',
        explanation:
          'Áo Bà Ba gắn với nét mộc mạc miền sông nước Nam Bộ nên rất ăn ý khi phối cùng Nón Lá và túi cói đan tay. Tránh ghép với Nón Quai Thao vì đó là biểu tượng dân ca Quan họ Kinh Bắc.',
        keyTakeaway: 'Áo Bà Ba Nam Bộ đi cùng Nón Lá & túi cói — không ghép Nón Quai Thao Kinh Bắc.',
        sourceGarmentId: 'garment_baba_01',
        sources: [
          {
            title: 'Văn hóa trang phục Nam Bộ & Quy tắc vùng miền TradAI Stylist',
            note: 'Đồng bộ phụ kiện theo đặc trưng địa phương',
          },
        ],
      },
      {
        id: 'occ_q4_duxuan_daopho',
        lessonId: 'style_by_occasion',
        prompt: 'Du xuân dạo phố đi bộ và cà phê cả ngày cùng bạn bè, cách phối Áo Dài nào vừa giữ phom vừa êm chân?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_aodai_01',
          bottomId: 'bottom_jeans_01',
          footwearId: 'footwear_sneaker_01',
          accessoryIds: ['acc_tote_01'],
          gender: 'nu',
          occasionLabel: 'Du Xuân Dạo Phố',
        },
        choices: [
          { id: 'a', label: 'Áo Dài + quần jeans ống suông + sneaker trắng êm chân' },
          { id: 'b', label: 'Áo Dài + quần dù parachute siêu rộng bo gấu' },
          { id: 'c', label: 'Áo Nhật Bình nhiều lớp + guốc gỗ cao đi bộ đường dài' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Khi du xuân dạo phố, sneaker trắng giúp êm chân và nâng tà áo khỏi chạm đất, còn quần ống suông giữ độ rủ mềm mại hơn quần dù parachute dễ làm gãy nét tà áo.',
        keyTakeaway: 'Quần ống suông + sneaker sáng màu giúp giữ độ rủ tà áo và đi bộ thoải mái.',
        sourceGarmentId: 'garment_aodai_01',
        sources: [
          {
            title: 'Gợi ý bối cảnh Du Xuân Dạo Phố — TradAI Stylist',
            note: 'Cân bằng giữa sự thoải mái và phom dáng tà áo dài',
          },
        ],
      },
      {
        id: 'occ_q5_kinhbac_hoixuan',
        lessonId: 'style_by_occasion',
        prompt: 'Chụp bộ ảnh Tết tái hiện hội xuân Quan họ Kinh Bắc, tổ hợp trang phục nào chuẩn tinh thần nhất?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_tuthan_01',
          bottomId: 'bottom_silk_02',
          footwearId: 'footwear_guoc_01',
          headwearId: 'headwear_nonquaithao_01',
          accessoryIds: ['acc_quatxep_01'],
          gender: 'nu',
          occasionLabel: 'Chụp Ảnh Tết · Hội xuân Kinh Bắc',
        },
        choices: [
          { id: 'a', label: 'Áo Tứ Thân lót yếm đào + quần lụa đen + Nón Quai Thao + guốc mộc' },
          { id: 'b', label: 'Áo Bà Ba ngắn ngang hông + quần kaki nhiều túi + sneaker độn đế' },
          { id: 'c', label: 'Áo Sơ Mi Cuban + quần cargo + kính râm gọng bạc' },
          { id: 'd', label: 'Áo Yếm cách tân + chân váy chữ A cargo khóa kim loại' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Tứ Thân buộc vạt trước lộ yếm đào đi cùng quần lụa đen, guốc mộc và Nón Quai Thao là bộ phối kinh điển của vùng Kinh Bắc, giữ trọn nét duyên dáng ngày hội xuân.',
        keyTakeaway: 'Bộ đôi chuẩn Kinh Bắc: Áo Tứ Thân lót yếm đào + Nón Quai Thao + quần lụa đen.',
        sourceGarmentId: 'garment_tuthan_01',
        sources: [
          {
            title: 'Trang phục dân gian Bắc Bộ & Di sản Quan họ Kinh Bắc',
            note: 'Tư liệu áo tứ thân, yếm đào & nón quai thao',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // CHẶNG 3 · BÀI 8: CHỌN PHỤ KIỆN & MŨ NÓN ĐÚNG BỐI CẢNH
  // =========================================================================
  {
    id: 'occasion_accessories',
    stageId: 'stage_occasion',
    orderLabel: 'Bài 8',
    title: 'Phụ kiện & Mũ nón hợp dịp',
    subtitle: 'Chọn mũ nón, giày dép và phụ kiện ăn ý với phom cổ phục trong từng tình huống.',
    formatHint: 'Chọn phụ kiện theo bối cảnh',
    unitLabel: 'lượt',
    previewVisual: {
      kind: 'occasion_outfit',
      garmentId: 'garment_nhatbinh_01',
      bottomId: 'bottom_silk_01',
      footwearId: 'footwear_guoc_01',
      headwearId: 'headwear_khanvan_01',
      gender: 'nu',
      occasionLabel: 'Lễ nghi & Gia tiên',
    },
    questions: [
      {
        id: 'acc_q1_nhatbinh_giatien',
        lessonId: 'occasion_accessories',
        prompt: 'Mặc Áo Nhật Bình trong lễ ăn hỏi hoặc chụp ảnh gia tiên trang trọng, phụ kiện đội đầu nào chuẩn mực nhất?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_nhatbinh_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_guoc_01',
          headwearId: 'headwear_khanvan_01',
          gender: 'nu',
          occasionLabel: 'Lễ Gia Tiên & Hỷ Sự',
        },
        choices: [
          { id: 'a', label: 'Khăn vấn gọn gàng phối cùng quần lụa trắng và guốc mộc/hài thêu' },
          { id: 'b', label: 'Nón Quai Thao dân gian Kinh Bắc buộc dải dài' },
          { id: 'c', label: 'Tai nghe chụp tai retro và kính râm gọng bạc' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Nhật Bình mang lễ nghi cung đình triều Nguyễn nên rất hài hòa với khăn vấn, quần lụa trắng và hài/guốc truyền thống — tránh ghép mũ nón dân gian khác vùng hoặc đồ công nghệ.',
        keyTakeaway: 'Áo Nhật Bình trang trọng đi cùng khăn vấn và quần lụa sáng màu.',
        sourceGarmentId: 'garment_nhatbinh_01',
        sources: [
          {
            title: 'Khâm định Đại Nam hội điển sự lệ & Gợi ý lễ nghi TradAI Stylist',
            note: 'Phối khăn vấn đồng bộ cùng thường phục Nhật Bình',
          },
        ],
      },
      {
        id: 'acc_q2_tuthan_camtay',
        lessonId: 'occasion_accessories',
        prompt: 'Đi hội xuân với Áo Tứ Thân và Nón Quai Thao, món phụ kiện cầm tay nào tôn trọn nét duyên cổ truyền?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_tuthan_01',
          bottomId: 'bottom_silk_02',
          footwearId: 'footwear_guoc_01',
          headwearId: 'headwear_nonquaithao_01',
          accessoryIds: ['acc_quatxep_01'],
          gender: 'nu',
          occasionLabel: 'Hội Xuân Quan Họ',
        },
        choices: [
          { id: 'a', label: 'Quạt xếp nan tre gọn nhẹ' },
          { id: 'b', label: 'Túi kẹp nách ánh kim bạc phong cách Y2K' },
          { id: 'c', label: 'Vòng cổ choker xích kim loại bản to' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Quạt xếp nan tre đồng chất liệu thủ công mộc mạc với Nón Quai Thao và Áo Tứ Thân, tạo dáng chụp ảnh tự nhiên mà không làm lệch không khí hội xuân.',
        keyTakeaway: 'Ưu tiên phụ kiện thủ công tự nhiên (quạt nan tre, guốc mộc) khi mặc Áo Tứ Thân.',
        sourceGarmentId: 'garment_tuthan_01',
        sources: [
          {
            title: 'Trang phục cổ truyền dân gian Bắc Bộ',
            note: 'Phụ kiện đi kèm Áo Tứ Thân ngày hội xuân',
          },
        ],
      },
      {
        id: 'acc_q3_nguthan_gapbanbe',
        lessonId: 'occasion_accessories',
        prompt: 'Gặp gỡ bạn bè tại quán cà phê di sản với Áo Ngũ Thân Tay Chẽn, chọn túi và giày nào vừa trẻ trung vừa lịch sự?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_nguthan_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_sneaker_01',
          accessoryIds: ['acc_tote_01'],
          gender: 'nu',
          occasionLabel: 'Gặp Gỡ Bạn Bè · Cà phê phố',
        },
        choices: [
          { id: 'a', label: 'Túi tote vải mộc tối giản + sneaker trắng hoặc guốc thấp êm chân' },
          { id: 'b', label: 'Kính ma trận cyberpunk + vòng cổ xích punk + giày hầm hố' },
          { id: 'c', label: 'Nón Quai Thao bản lớn gây vướng khi ngồi quán cà phê' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Ngũ Thân Tay Chẽn vốn gọn gàng và dễ ứng dụng đời sống; ghép cùng túi tote vải canvas và sneaker trắng giữ vẻ trẻ trung, tinh giản mà không phá vỡ phom áo nho nhã.',
        keyTakeaway: 'Gặp bạn bè đời thường: giữ Áo Ngũ Thân thanh lịch với túi vải mộc & giày tối giản.',
        sourceGarmentId: 'garment_nguthan_01',
        sources: [
          {
            title: 'Gợi ý bối cảnh Gặp Gỡ Bạn Bè — TradAI Stylist',
            note: 'Ứng dụng Áo Ngũ Thân trong sinh hoạt đương đại',
          },
        ],
      },
      {
        id: 'acc_q4_giaolinh_lechua',
        lessonId: 'occasion_accessories',
        prompt: 'Diện Áo Giao Lĩnh cổ chéo đi tham quan Văn Miếu hoặc đền đài cổ, lựa chọn giày và phụ kiện nào hợp khung cảnh?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_giaolinh_nu_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_guoc_01',
          accessoryIds: ['acc_quatxep_01'],
          gender: 'nu',
          occasionLabel: 'Tham Quan Di Tích & Đền Đài',
        },
        choices: [
          { id: 'a', label: 'Guốc mộc hoặc giày vải tối màu + quạt xếp nan tre nhã nhặn' },
          { id: 'b', label: 'Tai nghe chụp tai phát sáng + kính râm tròng gương' },
          { id: 'c', label: 'Chân váy mini ngắn trên gối để lộ cổ chân cao' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Khi diện Giao Lĩnh tại di tích cổ, giày vải kín hoặc guốc mộc cùng quạt xếp giữ trọn khí chất nho nhã thời Lý – Trần – Lê và phù hợp không gian văn hóa.',
        keyTakeaway: 'Tại di tích cổ, phối Giao Lĩnh với giày/guốc mộc và phụ kiện nhã nhặn.',
        sourceGarmentId: 'garment_giaolinh_nu_01',
        sources: [
          {
            title: 'Ngàn năm áo mũ & Hướng dẫn bối cảnh TradAI Stylist',
            note: 'Giữ sắc thái đoan chính của Áo Giao Lĩnh nơi di tích',
          },
        ],
      },
      {
        id: 'acc_q5_aodai_ngoctrai',
        lessonId: 'occasion_accessories',
        prompt: 'Chụp ảnh Tết gia đình với Áo Dài lụa đỏ truyền thống, chọn trang sức nào tạo điểm nhấn thanh tao?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_aodai_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_guoc_01',
          accessoryIds: ['acc_daychuyen_ngoctrai'],
          gender: 'nu',
          occasionLabel: 'Chụp Ảnh Tết Gia Đình',
        },
        choices: [
          { id: 'a', label: 'Chuỗi ngọc trai nhỏ thanh lịch hoặc vòng ngọc cẩm thạch' },
          { id: 'b', label: 'Tai nghe chụp tai cỡ lớn đeo ngang cổ áo đứng' },
          { id: 'c', label: 'Vòng choker đinh tán bản to che kín cổ lập lĩnh' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Áo Dài cổ lập lĩnh rất hợp với chuỗi ngọc trai nhỏ hoặc vòng ngọc nhẹ nhàng, làm sáng khuôn mặt ngày Tết mà không che lấp đường nét thanh mảnh của cổ áo.',
        keyTakeaway: 'Cổ đứng Áo Dài hợp trang sức thanh mảnh như chuỗi ngọc trai hoặc vòng ngọc.',
        sourceGarmentId: 'garment_aodai_01',
        sources: [
          {
            title: 'Tư liệu phối phụ kiện Áo Dài truyền thống — TradAI Stylist',
            note: 'Tiết chế phụ kiện vùng cổ để tôn cổ lập lĩnh',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // CHẶNG 3 · BÀI 9: ỨNG XỬ & SẮC MÀU VIỆT PHỤC
  // =========================================================================
  {
    id: 'heritage_etiquette',
    stageId: 'stage_occasion',
    orderLabel: 'Bài 9',
    title: 'Ứng xử & Sắc màu Việt phục',
    subtitle: 'Hiểu ý nghĩa bảng màu truyền thống và nguyên tắc phối hiện đại mà vẫn giữ trọn tinh thần di sản.',
    formatHint: 'Sắc màu truyền thống · Ứng xử văn hóa',
    unitLabel: 'lượt',
    previewVisual: {
      kind: 'occasion_outfit',
      garmentId: 'garment_nguthan_01',
      bottomId: 'bottom_silk_01',
      footwearId: 'footwear_guoc_01',
      gender: 'nu',
      occasionLabel: 'Sắc màu & Tinh thần Việt phục',
    },
    questions: [
      {
        id: 'etq_q1_do_chusa_tet',
        lessonId: 'heritage_etiquette',
        prompt: 'Theo bảng sắc độ truyền thống trong TradAI Stylist, vì sao sắc Đỏ Chu Sa và Vàng Hoàng Yến rất được ưa chuộng dịp Tết và hỷ sự?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_aodai_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_guoc_01',
          headwearId: 'headwear_khanvan_01',
          gender: 'nu',
          occasionLabel: 'Tết Nguyên Đán & Hỷ Sự',
        },
        choices: [
          { id: 'a', label: 'Tượng trưng cho vượng khí, may mắn, sự trù phú và niềm vui sum vầy' },
          { id: 'b', label: 'Vì đây là hai màu duy nhất được phép mặc trong tất cả mọi lễ nghi' },
          { id: 'c', label: 'Vì hai màu này chỉ dùng cho trang phục lao động đồng áng' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Đỏ Chu Sa là sắc son kinh điển của hỷ sự và vượng khí đầu năm, còn Vàng Hoàng Yến gợi sắc ánh kim trù phú — rất rạng rỡ cho ngày chúc Tết và cưới hỏi.',
        keyTakeaway: 'Đỏ Chu Sa (hỷ sự, may mắn) & Vàng Hoàng Yến (trù phú) rất hợp dịp Tết và lễ vui.',
        sources: [
          {
            title: 'Bảng Miếng Vải Mẫu Sắc Độ Việt — TradAI Stylist',
            note: 'Ý nghĩa văn hóa màu Đỏ Chu Sa và Vàng Hoàng Yến',
          },
        ],
      },
      {
        id: 'etq_q2_cham_lanhmya',
        lessonId: 'heritage_etiquette',
        prompt: 'Khi cần diện Việt phục thật trầm tĩnh, nho nhã để dự tọa đàm văn hóa hoặc lễ dâng hương, bảng màu nào hợp nhất?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_nguthan_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_guoc_01',
          gender: 'nu',
          occasionLabel: 'Tọa Đàm Văn Hóa & Lễ Trang Nghiêm',
        },
        choices: [
          { id: 'a', label: 'Xanh Chàm Cổ, Trắng Ngà Tơ Tằm hoặc Đen Tuyền Lãnh Mỹ A' },
          { id: 'b', label: 'Hồng neon rực kết hợp phụ kiện ánh kim phản quang' },
          { id: 'c', label: 'Phối nhiều mảng màu chói tương phản mạnh trên cùng một bộ đồ' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Xanh Chàm Cổ mang khí chất đoan chính của giới trí thức xưa, Trắng Ngà tơ tằm thuần khiết và Đen Tuyền Lãnh Mỹ A sâu lắng — đều rất chuẩn mực cho không gian trang nghiêm.',
        keyTakeaway: 'Xanh Chàm Cổ, Trắng Ngà và Đen Tuyền Lãnh Mỹ A tạo vẻ đoan chính, trang nghiêm.',
        sources: [
          {
            title: 'Bảng Miếng Vải Mẫu Sắc Độ Việt — TradAI Stylist',
            note: 'Ý nghĩa Xanh Chàm Cổ, Trắng Ngà Tơ Tằm & Lãnh Mỹ A',
          },
        ],
      },
      {
        id: 'etq_q3_remix_canbang',
        lessonId: 'heritage_etiquette',
        prompt: 'Khi muốn phối Việt phục theo hướng Remix hiện đại đi dạo phố, nguyên tắc nào giúp bộ đồ vừa cá tính vừa tôn trọng di sản?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_aodai_01',
          bottomId: 'bottom_jeans_01',
          footwearId: 'footwear_sneaker_01',
          accessoryIds: ['acc_tote_01'],
          gender: 'nu',
          occasionLabel: 'Cân Bằng Truyền Thống & Hiện Đại',
        },
        choices: [
          { id: 'a', label: 'Giữ chuẩn phom cổ/tà áo truyền thống, chọn 1–2 điểm nhấn hiện đại gọn gàng và đúng địa điểm' },
          { id: 'b', label: 'Cắt ngắn hết tà áo và gắn càng nhiều phụ kiện kim loại càng nổi bật' },
          { id: 'c', label: 'Mặc đồ cách tân hở vai vào cả đền chùa lẫn buổi lễ gia tiên' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Điểm đẹp nhất của Remix Việt phục là giữ nguyên tinh thần phom cổ và tà áo, kết hợp có chừng mực quần suông hoặc sneaker trắng khi dạo phố — đồng thời đổi về dáng kín đáo khi tới nơi thờ tự.',
        keyTakeaway: 'Giữ chuẩn phom áo + tiết chế 1–2 điểm nhấn hiện đại + tôn trọng không gian mặc.',
        sources: [
          {
            title: 'Nguyên tắc Cân Bằng Văn Hóa — TradAI Stylist',
            note: 'Rào chắn văn hóa khi phối cổ phục đương đại',
          },
        ],
      },
      {
        id: 'etq_q4_chon_bo_gia_dinh',
        lessonId: 'heritage_etiquette',
        prompt: 'Trong ngày mùng 1 chúc Tết ông bà và đi lễ chùa cùng gia đình, cách chọn trang phục nào chu đáo nhất?',
        visual: {
          kind: 'occasion_outfit',
          garmentId: 'garment_nguthan_01',
          bottomId: 'bottom_silk_01',
          footwearId: 'footwear_guoc_01',
          headwearId: 'headwear_khanvan_01',
          gender: 'nu',
          occasionLabel: 'Chúc Tết Gia Đình & Lễ Đầu Năm',
        },
        choices: [
          { id: 'a', label: 'Chọn Áo Dài hoặc Áo Ngũ Thân kín đáo, chất liệu lụa/gấm đứng phom, giày êm dễ tháo khi vào nhà/chùa' },
          { id: 'b', label: 'Mặc Áo Yếm hở lưng kèm chân váy ngắn cho mát mẻ' },
          { id: 'c', label: 'Đeo kính râm đậm màu suốt buổi chúc Tết và lễ bái trong nhà' },
        ],
        correctChoiceId: 'a',
        explanation:
          'Một bộ Áo Dài hoặc Áo Ngũ Thân kín đáo, đứng phom kết hợp giày/guốc dễ tháo giúp bạn vừa trang trọng khi lễ chùa, vừa ấm cúng lịch sự khi chúc Tết người lớn tuổi.',
        keyTakeaway: 'Áo Dài / Ngũ Thân kín đáo + giày dễ tháo luôn phù hợp cả chúc Tết lẫn lễ chùa.',
        sources: [
          {
            title: 'Gợi ý bối cảnh Chụp Ảnh Tết & Lễ Đền Chùa — TradAI Stylist',
            note: 'Tiêu chí chọn Việt phục ngày đầu xuân',
          },
        ],
      },
    ],
  },
];

/**
 * Returns the recommended "Bài tiếp theo" across the 3-stage (9-lesson) learning track:
 *  1. First uncompleted lesson in curriculum order
 *  2. If all 9 are completed, first lesson with remaining unreviewed mistakes
 *  3. Otherwise Lesson 1 for replay
 */
export function getNextRecommendedLesson(progress: QuizProgressMap): QuizLesson {
  const firstIncomplete = HERITAGE_QUIZ_LESSONS.find((l) => !progress[l.id]?.completed);
  if (firstIncomplete) return firstIncomplete;

  const firstWithMistakes = HERITAGE_QUIZ_LESSONS.find(
    (l) => (progress[l.id]?.wrongQuestionIds?.length ?? 0) > 0
  );
  if (firstWithMistakes) return firstWithMistakes;

  return HERITAGE_QUIZ_LESSONS[0];
}

export function getNextLessonAfter(lessonId: QuizLessonId): QuizLesson | null {
  const idx = HERITAGE_QUIZ_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx < 0 || idx >= HERITAGE_QUIZ_LESSONS.length - 1) return null;
  return HERITAGE_QUIZ_LESSONS[idx + 1];
}

export function getStageForLesson(lesson: QuizLesson): QuizStage | undefined {
  return HERITAGE_QUIZ_STAGES.find((s) => s.id === lesson.stageId);
}

/**
 * Merges static question sources with live catalog item sources (deduplicated by title).
 */
export function resolveQuestionSources(
  question: QuizQuestion,
  allItems: FashionItem[]
): CatalogSource[] {
  const merged: CatalogSource[] = [];
  const seen = new Set<string>();

  const pushUnique = (src: CatalogSource) => {
    const key = src.title.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    merged.push(src);
  };

  if (question.sourceGarmentId) {
    const catalogItem = allItems.find((it) => it.id === question.sourceGarmentId);
    catalogItem?.sources?.forEach(pushUnique);
  }
  question.sources?.forEach(pushUnique);

  return merged;
}

export function loadQuizProgress(): QuizProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(QUIZ_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const reconciled: QuizProgressMap = {};
      for (const lesson of HERITAGE_QUIZ_LESSONS) {
        const record = (parsed as QuizProgressMap)[lesson.id];
        if (!record || typeof record !== 'object') continue;

        const validGradedIds = new Set(
          lesson.questions.filter(isGradedQuestion).map((q) => q.id)
        );
        const expectedTotal = validGradedIds.size;

        // If a lesson's graded question count changed (e.g. Bài 2: 2→4, Bài 3: 4→5),
        // discard the stale record so score & "Ôn câu sai" always match the new set.
        if (record.totalQuestions !== expectedTotal) continue;

        const filteredWrongIds = Array.isArray(record.wrongQuestionIds)
          ? record.wrongQuestionIds.filter((id) => validGradedIds.has(id))
          : [];

        reconciled[lesson.id] = {
          ...record,
          lastScore: Math.min(expectedTotal, Math.max(0, Number(record.lastScore) || 0)),
          bestScore: Math.min(expectedTotal, Math.max(0, Number(record.bestScore) || 0)),
          totalQuestions: expectedTotal,
          wrongQuestionIds: filteredWrongIds,
          reviewedAllMistakes: filteredWrongIds.length === 0,
        };
      }
      return reconciled;
    }
  } catch (err) {
    console.error('Failed to read quiz progress from localStorage:', err);
  }
  return {};
}

export function saveQuizProgress(progress: QuizProgressMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUIZ_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch (err) {
    console.error('Failed to persist quiz progress to localStorage:', err);
  }
}

export const OCCASION_LABELS_FALLBACK: Record<OccasionType, string> = {
  chup_anh_tet: 'Chụp Ảnh Tết',
  du_xuan: 'Du Xuân Dạo Phố',
  le_chua: 'Lễ Đền Chùa Đầu Năm',
  gap_ban_be: 'Gặp Gỡ Bạn Bè',
};
