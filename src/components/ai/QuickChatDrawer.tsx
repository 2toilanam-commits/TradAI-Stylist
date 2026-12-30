/**
 * QuickChatDrawer Component - Trợ Lý TradAI (Hybrid NLU + Gemini AI Stylist)
 * Floating popup drawer with full structured Studio context, per-session conversation memory,
 * verified 1-click try-on gating, and honest response source indicator.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Minus,
  Palette,
  Send,
  Shirt,
  Sparkles,
} from 'lucide-react';
import {
  askStylistQuickQuestion,
  computeInstantHeuristic,
  getContextualOfflineAnswer,
  QuickStylistAnswer,
} from '../../services/geminiService';
import { getStudioLayerEntry } from '../../data/studioLayerRegistry';
import { evaluateVerifiedCulturalRules, isItemGenderCompatible } from '../../shared/stylingRuleEngine';
import { getVietnameseColorName } from '../../shared/vietnameseNlu';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useOutfitStore } from '../../store/useOutfitStore';
import {
  AiResponseSource,
  ChatMemoryState,
  FashionItem,
  OutfitSlotKey,
  StructuredOutfitContext,
} from '../../types';

interface QuickChatDrawerProps {
  isOpen?: boolean;
  onToggle?: () => void;
  focusedItem?: FashionItem | null;
  initialPrompt?: string;
  onShowToast?: (msg: string, type?: 'success' | 'info') => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'gemini';
  text: string;
  suggestedItemId?: string | null;
  suggestedItemName?: string | null;
  suggestedColorHex?: string | null;
  suggestedColorName?: string | null;
  shouldShowTryOn?: boolean;
  changeOnlySlot?: OutfitSlotKey | 'color' | null;
  source?: AiResponseSource;
  timestamp: string;
}

const QUICK_PROMPTS = [
  'Áo này phối với nón lá hay khăn vấn hợp hơn?',
  'Nam mặc áo ngũ thân nên để tóc kiểu gì?',
  'Tôi đang mặc những món nào?',
  'Hãy giải thích nguồn gốc áo Nhật Bình.',
];

const INITIAL_MEMORY: ChatMemoryState = {
  recentTurns: [],
  likedItemIds: [],
  rejectedItemIds: [],
  rejectedGarmentTypes: [],
  rejectedCategories: [],
  rejectedColors: [],
  preferredColors: [],
  lastSuggestedItems: [],
  comparedItems: [],
};

function getSourceBadgeLabel(source?: AiResponseSource): string | null {
  switch (source) {
    case 'gemini_api':
      return 'Gemini AI';
    case 'knowledge_base':
      return 'Cẩm nang Việt phục';
    case 'local_context':
    case 'rule_engine':
    case 'curated_fallback':
    case 'cached_response':
      return 'Tư vấn nội bộ';
    default:
      return null;
  }
}

export const QuickChatDrawer: React.FC<QuickChatDrawerProps> = ({
  isOpen: controlledIsOpen,
  onToggle,
  initialPrompt,
  onShowToast,
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState<boolean>(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

  const toggleOpen = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalIsOpen((prev) => !prev);
    }
  };

  const {
    currentOutfit,
    mannequinGender,
    customizedSlots,
    validationResult,
    setGarment,
    updateColor,
    setBottom,
    setFootwear,
    setHeadwear,
    toggleAccessory,
  } = useOutfitStore();
  const { allItems, culturalRules } = useCatalogStore();

  const [inputMessage, setInputMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastSource, setLastSource] = useState<AiResponseSource | undefined>(undefined);
  const [sessionMemory, setSessionMemory] = useState<ChatMemoryState>(INITIAL_MEMORY);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'gemini',
      text: 'Chào bạn! Mình là Trợ lý TradAI. Bạn có thể hỏi về bản phối đang mặc, so sánh phụ kiện, đổi màu áo hay tra cứu nguồn gốc Việt phục nhé!',
      timestamp: 'Vừa xong',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inFlightRef = useRef<boolean>(false);
  const lastInitialPromptRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (initialPrompt && isOpen && initialPrompt !== lastInitialPromptRef.current) {
      lastInitialPromptRef.current = initialPrompt;
      handleSendMessage(initialPrompt);
    }
  }, [initialPrompt, isOpen]);

  /**
   * Builds live, structured Studio outfit context on every turn (Part 3).
   * Always reads the latest Zustand store state — never stale cached outfit data.
   */
  const buildLiveOutfitContext = (): StructuredOutfitContext => {
    const latestState = useOutfitStore.getState();
    const outfit = latestState.currentOutfit;
    const activeGender: 'nam' | 'nu' =
      outfit.gender === 'nam' || latestState.mannequinGender === 'nam' ? 'nam' : 'nu';
    const slots = latestState.customizedSlots || {};
    const isCustomized = Object.values(slots).some(Boolean);
    const layerEntry = outfit.garment?.id
      ? getStudioLayerEntry(outfit.garment.id, activeGender)
      : undefined;
    const activeColorHex = outfit.colorHex || layerEntry?.defaultColorHex || outfit.garment?.colorHex;
    const activeColorName = getVietnameseColorName(activeColorHex);

    const equippedItems: StructuredOutfitContext['equippedItems'] = [];
    if (outfit.garment) {
      equippedItems.push({
        slot: 'garment',
        slotLabel: 'Áo chính',
        id: outfit.garment.id,
        name: outfit.garment.name,
        isDefault: !slots.garment && !isCustomized,
      });
    }
    if (outfit.bottom) {
      equippedItems.push({
        slot: 'bottom',
        slotLabel: 'Quần/Váy',
        id: outfit.bottom.id,
        name: outfit.bottom.name,
        isDefault: !slots.bottom && !isCustomized,
      });
    }
    if (outfit.footwear) {
      equippedItems.push({
        slot: 'footwear',
        slotLabel: 'Giày/Dép',
        id: outfit.footwear.id,
        name: outfit.footwear.name,
        isDefault: !slots.footwear && !isCustomized,
      });
    }
    if (outfit.headwear) {
      equippedItems.push({
        slot: 'headwear',
        slotLabel: 'Mũ/Khăn',
        id: outfit.headwear.id,
        name: outfit.headwear.name,
      });
    }
    for (const acc of outfit.accessories || []) {
      equippedItems.push({
        slot: 'accessories',
        slotLabel: 'Phụ kiện',
        id: acc.id,
        name: acc.name,
      });
    }

    const heuristic = computeInstantHeuristic(outfit);
    const warnings = [
      ...(latestState.validationResult?.violations || []).map((v) => v.reason),
      ...(latestState.validationResult?.warnings || []).map((w) => w.reason),
    ];

    return {
      gender: activeGender,
      occasion: outfit.occasion,
      style: outfit.style,
      garment: outfit.garment
        ? {
            id: outfit.garment.id,
            name: outfit.garment.name,
            category: outfit.garment.category,
            garmentType: outfit.garment.garmentType,
            colorHex: activeColorHex,
            isDefault: !slots.garment && !isCustomized,
          }
        : null,
      colorHex: activeColorHex,
      colorName: activeColorName,
      bottom: outfit.bottom
        ? {
            id: outfit.bottom.id,
            name: outfit.bottom.name,
            category: outfit.bottom.category,
            isDefault: !slots.bottom && !isCustomized,
          }
        : null,
      footwear: outfit.footwear
        ? {
            id: outfit.footwear.id,
            name: outfit.footwear.name,
            category: outfit.footwear.category,
            isDefault: !slots.footwear && !isCustomized,
          }
        : null,
      headwear: outfit.headwear
        ? {
            id: outfit.headwear.id,
            name: outfit.headwear.name,
            category: outfit.headwear.category,
          }
        : null,
      accessories: (outfit.accessories || []).map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
      })),
      equippedItems,
      missingParts: heuristic.missingParts || [],
      isUserCustomized: isCustomized,
      evaluationScore: heuristic.matchScore,
      culturalWarnings: warnings,
      recentUserRequests: sessionMemory.recentTurns
        .filter((t) => t.role === 'user')
        .slice(-3)
        .map((t) => t.text),
    };
  };

  const mergeMemoryAfterTurn = (
    prev: ChatMemoryState,
    userQuery: string,
    result: QuickStylistAnswer
  ): ChatMemoryState => {
    const patch = result.updatedMemory || {};
    const nextTurns = [
      ...prev.recentTurns,
      { role: 'user' as const, text: userQuery, intent: result.intent },
      {
        role: 'assistant' as const,
        text: result.answer,
        intent: result.intent,
        suggestedItemIds: result.suggestedItemId ? [result.suggestedItemId] : [],
      },
    ].slice(-6);

    const mergeUniq = <T,>(a: T[], b?: T[]): T[] => {
      if (!b || b.length === 0) return a;
      const out = [...a];
      for (const item of b) {
        if (!out.includes(item)) out.push(item);
      }
      return out;
    };

    return {
      recentTurns: nextTurns,
      likedItemIds: mergeUniq(prev.likedItemIds, patch.likedItemIds),
      rejectedItemIds: mergeUniq(prev.rejectedItemIds, patch.rejectedItemIds),
      rejectedGarmentTypes: mergeUniq(prev.rejectedGarmentTypes, patch.rejectedGarmentTypes),
      rejectedCategories: mergeUniq(prev.rejectedCategories, patch.rejectedCategories),
      rejectedColors: mergeUniq(prev.rejectedColors, patch.rejectedColors),
      preferredColors: patch.preferredColors?.length ? patch.preferredColors : prev.preferredColors,
      preferredOccasion: patch.preferredOccasion || prev.preferredOccasion,
      preferredStyle: patch.preferredStyle || prev.preferredStyle,
      lastSuggestedItems:
        patch.lastSuggestedItems !== undefined ? patch.lastSuggestedItems : prev.lastSuggestedItems,
      comparedItems:
        patch.comparedItems !== undefined ? patch.comparedItems : prev.comparedItems,
      lastTopic: result.intent || prev.lastTopic,
    };
  };

  /**
   * Validates whether a message is genuinely eligible to display the 1-click Try-On button (Part 5).
   */
  const canRenderTryOnButton = (msg: ChatMessage): boolean => {
    if (!msg.shouldShowTryOn) return false;
    // Color-only change on active garment
    if (msg.changeOnlySlot === 'color' && msg.suggestedColorHex && currentOutfit.garment) {
      return true;
    }
    if (!msg.suggestedItemId) return false;
    const realItem = allItems.find((it) => it.id === msg.suggestedItemId);
    if (!realItem) return false;
    const activeGender: 'nam' | 'nu' =
      currentOutfit.gender === 'nam' || mannequinGender === 'nam' ? 'nam' : 'nu';
    if (!isItemGenderCompatible(realItem, activeGender)) return false;
    if (sessionMemory.rejectedItemIds.includes(realItem.id)) return false;
    return true;
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || isLoading || inFlightRef.current) return;

    inFlightRef.current = true;
    setInputMessage('');

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    const outfitContext = buildLiveOutfitContext();
    const outfitSummary = [
      outfitContext.garment ? `${outfitContext.garment.name} (${outfitContext.colorName})` : 'Chưa chọn áo',
      outfitContext.bottom ? outfitContext.bottom.name : 'chưa chọn quần/váy',
      outfitContext.footwear ? outfitContext.footwear.name : 'chưa chọn giày',
      outfitContext.headwear ? outfitContext.headwear.name : null,
      outfitContext.accessories.length > 0
        ? outfitContext.accessories.map((a) => a.name).join(', ')
        : null,
    ]
      .filter(Boolean)
      .join(' • ');

    const quickContext = {
      occasion: outfitContext.occasion,
      gender: outfitContext.gender,
      garmentId: outfitContext.garment?.id,
      garmentType: outfitContext.garment?.garmentType,
      outfitContext,
      memory: sessionMemory,
    };

    try {
      const result: QuickStylistAnswer = await askStylistQuickQuestion(
        query,
        outfitSummary,
        quickContext
      );

      // Hydrate exact catalog name from current catalog (never display invented names)
      const verifiedCatalogItem = result.suggestedItemId
        ? allItems.find((it) => it.id === result.suggestedItemId)
        : undefined;

      const isColorChange =
        result.changeOnlySlot === 'color' && Boolean(result.suggestedColorHex && outfitContext.garment);

      const safeItemId = verifiedCatalogItem ? verifiedCatalogItem.id : null;
      const safeItemName = isColorChange
        ? `${outfitContext.garment?.name || 'Áo hiện tại'} — màu ${result.suggestedColorName || getVietnameseColorName(result.suggestedColorHex || undefined)}`
        : verifiedCatalogItem
        ? verifiedCatalogItem.name
        : null;

      const safeShowTryOn = Boolean(result.shouldShowTryOn && (safeItemId || isColorChange));

      const geminiMsg: ChatMessage = {
        id: `ai_${Date.now()}`,
        sender: 'gemini',
        text: result.answer,
        suggestedItemId: safeItemId,
        suggestedItemName: safeItemName,
        suggestedColorHex: result.suggestedColorHex || null,
        suggestedColorName: result.suggestedColorName || null,
        shouldShowTryOn: safeShowTryOn,
        changeOnlySlot: result.changeOnlySlot || null,
        source: result.source,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };

      setLastSource(result.source);
      setSessionMemory((prev) => mergeMemoryAfterTurn(prev, query, result));
      setMessages((prev) => [...prev, geminiMsg]);
    } catch {
      const fallback = getContextualOfflineAnswer(query, outfitSummary, quickContext);
      const verifiedFallbackItem = fallback.suggestedItemId
        ? allItems.find((it) => it.id === fallback.suggestedItemId)
        : undefined;
      const isColorChange =
        fallback.changeOnlySlot === 'color' && Boolean(fallback.suggestedColorHex && outfitContext.garment);

      const fallbackMsg: ChatMessage = {
        id: `ai_${Date.now()}`,
        sender: 'gemini',
        text: fallback.answer,
        suggestedItemId: verifiedFallbackItem ? verifiedFallbackItem.id : null,
        suggestedItemName: isColorChange
          ? `${outfitContext.garment?.name || 'Áo hiện tại'} — màu ${fallback.suggestedColorName || ''}`
          : verifiedFallbackItem
          ? verifiedFallbackItem.name
          : null,
        suggestedColorHex: fallback.suggestedColorHex || null,
        suggestedColorName: fallback.suggestedColorName || null,
        shouldShowTryOn: Boolean(fallback.shouldShowTryOn && (verifiedFallbackItem || isColorChange)),
        changeOnlySlot: fallback.changeOnlySlot || null,
        source: fallback.source,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };
      setLastSource(fallback.source);
      setSessionMemory((prev) => mergeMemoryAfterTurn(prev, query, fallback));
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  // Verified 1-Click Try-On (NEVER guesses fake fallback items like acc_quatxep_01!)
  const handleTryOnItem = (msg: ChatMessage) => {
    // 1. Color-only recolor on current garment
    if (msg.changeOnlySlot === 'color' && msg.suggestedColorHex) {
      updateColor(msg.suggestedColorHex);
      onShowToast?.(
        `Đã đổi màu áo sang ${msg.suggestedColorName || getVietnameseColorName(msg.suggestedColorHex)}!`,
        'success'
      );
      return;
    }

    if (!msg.suggestedItemId) return;
    const foundItem = allItems.find((item) => item.id === msg.suggestedItemId);
    if (!foundItem) {
      onShowToast?.('Món đồ này không có trong tủ đồ hiện hành.', 'info');
      return;
    }

    const activeGender: 'nam' | 'nu' =
      currentOutfit.gender === 'nam' || mannequinGender === 'nam' ? 'nam' : 'nu';
    if (!isItemGenderCompatible(foundItem, activeGender)) {
      onShowToast?.(`Món "${foundItem.name}" chưa phù hợp với giới tính người mẫu hiện tại.`, 'info');
      return;
    }

    const nextCandidate = {
      ...currentOutfit,
      garment: foundItem.category === 'garment' ? foundItem : currentOutfit.garment,
      bottom: foundItem.category === 'bottom' ? foundItem : currentOutfit.bottom,
      footwear: foundItem.category === 'footwear' ? foundItem : currentOutfit.footwear,
      headwear: foundItem.category === 'headwear' ? foundItem : currentOutfit.headwear,
      accessories:
        foundItem.category === 'accessory'
          ? [...(currentOutfit.accessories || []), foundItem]
          : currentOutfit.accessories,
    };
    const check = evaluateVerifiedCulturalRules(nextCandidate, culturalRules);
    if (check.violations.length > 0) {
      onShowToast?.(check.violations[0].reason, 'info');
      return;
    }

    if (foundItem.category === 'garment') {
      setGarment(foundItem);
    } else if (foundItem.category === 'bottom') {
      setBottom(foundItem);
    } else if (foundItem.category === 'footwear') {
      setFootwear(foundItem);
    } else if (foundItem.category === 'headwear') {
      setHeadwear(foundItem);
    } else {
      toggleAccessory(foundItem);
    }

    setSessionMemory((prev) => ({
      ...prev,
      likedItemIds: prev.likedItemIds.includes(foundItem.id)
        ? prev.likedItemIds
        : [...prev.likedItemIds, foundItem.id],
    }));

    onShowToast?.(`Đã mặc thử "${foundItem.name}" lên Studio!`, 'success');
  };

  const activeBadge = getSourceBadgeLabel(lastSource);

  return (
    <>
      {/* Floating Trigger Circular FAB (When collapsed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={toggleOpen}
          aria-label="Hỏi nhanh Trợ lý TradAI"
          className="fixed bottom-20 lg:bottom-5 right-5 z-40 group w-12 h-12 rounded-full bg-gradient-to-tr from-[#9E2A2B] via-[#E05A47] to-[#FFD166] dark:from-[#FF3366] dark:via-[#9E2A2B] dark:to-[#FFD166] text-white flex items-center justify-center shadow-[0_8px_25px_rgba(224,90,71,0.45)] hover:shadow-[0_10px_30px_rgba(255,51,102,0.6)] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer ring-2 ring-white/30 dark:ring-white/20"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 fill-white transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110 drop-shadow-sm"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
          </svg>

          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#06D6A0] border-2 border-white dark:border-[#0D0B14] shadow-xs flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
          </span>

          <div className="absolute right-full top-1/2 -translate-y-1/2 mr-3 px-3 py-1.5 rounded-xl bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] text-xs font-semibold whitespace-nowrap shadow-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-200 translate-x-1 group-hover:translate-x-0 flex items-center gap-1.5 z-50">
            <span className="text-[#FFD166] dark:text-[#E05A47]">✦</span>
            <span>Hỏi nhanh Trợ lý TradAI</span>
            <span className="absolute left-full top-1/2 -translate-y-1/2 -ml-1 border-4 border-transparent border-l-[#18181B] dark:border-l-white" />
          </div>
        </button>
      )}

      {/* Expanded Quick Chat Drawer Popup */}
      {isOpen && (
        <div
          className="fixed bottom-20 sm:bottom-6 right-3 sm:right-6 z-50 w-[calc(100vw-24px)] sm:w-96 rounded-3xl bg-[#0F0C18]/95 dark:bg-[#0D0B14]/95 border border-[#FF3366]/40 shadow-[0_12px_50px_rgba(0,0,0,0.6)] backdrop-blur-xl flex flex-col text-white ring-1 ring-white/10 animate-in fade-in slide-in-from-bottom-3 duration-200 overflow-hidden"
          style={{ maxHeight: '520px' }}
        >
          {/* Header (Part 13: TRỢ LÝ TRADAI + truthful source badge) */}
          <div className="p-3.5 sm:p-4 bg-white/5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FF3366] to-[#B5179E] flex items-center justify-center text-white shadow-xs">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF3366]">
                    ✦ TRỢ LÝ TRADAI
                  </span>
                  {activeBadge && (
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-white/10 text-slate-200 border border-white/15">
                      {activeBadge}
                    </span>
                  )}
                </div>
                <h4 className="font-editorial text-sm font-bold text-white">
                  Cố Vấn Phong Cách Việt Phục
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={toggleOpen}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Thu nhỏ"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-3 min-h-[220px] max-h-[300px]">
            {messages.map((msg) => {
              const showTryOn = canRenderTryOnButton(msg);
              const isColorAction = msg.changeOnlySlot === 'color' && Boolean(msg.suggestedColorHex);
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-[#FF3366] to-[#E63946] text-white rounded-br-xs shadow-xs'
                        : 'bg-white/10 text-slate-100 rounded-bl-xs border border-white/10'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {/* Verified 1-Click Try-On / Recolor Action Button (Part 5 strict gate) */}
                    {showTryOn && msg.suggestedItemName && (
                      <div className="mt-2.5 pt-2 border-t border-white/15 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-[#FFD166] font-semibold truncate">
                          {isColorAction ? 'Đổi màu:' : 'Gợi ý:'} {msg.suggestedItemName}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleTryOnItem(msg)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-[#06D6A0] hover:bg-[#05B386] text-black shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
                        >
                          {isColorAction ? (
                            <>
                              <Palette className="w-3 h-3" />
                              <span>Đổi màu này</span>
                            </>
                          ) : (
                            <>
                              <Shirt className="w-3 h-3" />
                              <span>Mặc thử món này</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 px-1">
                    <span className="text-[9px] text-slate-500">{msg.timestamp}</span>
                    {msg.sender === 'gemini' && msg.source && getSourceBadgeLabel(msg.source) && (
                      <span className="text-[9px] text-slate-400">
                        • {getSourceBadgeLabel(msg.source)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 w-fit animate-pulse">
                <Sparkles className="w-3.5 h-3.5 text-[#FFD166] animate-spin" />
                <span>Trợ lý TradAI đang xem xét bản phối...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Chips */}
          <div className="p-2.5 bg-white/5 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                disabled={isLoading}
                className="text-[10px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white border border-white/10 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
              >
                ✦ {prompt}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-[#0A0812] border-t border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Hỏi về bộ đồ đang mặc, phối màu, lịch sử..."
              className="flex-1 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#FF3366] transition-colors"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || isLoading}
              className="p-2 rounded-xl bg-gradient-to-r from-[#FF3366] to-[#B5179E] text-white hover:brightness-110 disabled:opacity-40 transition-all cursor-pointer"
              title="Gửi câu hỏi"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
