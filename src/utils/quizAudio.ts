/**
 * Browser-local Audio & Microphone Utilities for Quiz Cổ Phục ("Nghe và nói theo")
 * - Plays Vietnamese sample speech via Web Speech API (vi-VN) with clean fallback detection
 * - Provides MediaRecorder helpers and strict MediaStream track cleanup
 */

export interface SpeechResult {
  started: boolean;
  hasVietnameseVoice: boolean;
}

export function getVietnameseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices() || [];
  const exactViVn = voices.find((v) => v.lang.toLowerCase() === 'vi-vn');
  if (exactViVn) return exactViVn;
  const anyVi = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
  return anyVi || null;
}

export function hasVietnameseSpeechVoice(): boolean {
  return Boolean(getVietnameseVoice());
}

export function subscribeSpeechVoices(onVoicesUpdate: () => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return () => {};
  }
  const synth = window.speechSynthesis;
  const handler = () => onVoicesUpdate();
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', handler);
    return () => synth.removeEventListener('voiceschanged', handler);
  }
  const prev = synth.onvoiceschanged;
  synth.onvoiceschanged = handler;
  return () => {
    if (synth.onvoiceschanged === handler) {
      synth.onvoiceschanged = prev || null;
    }
  };
}

export function stopVietnameseSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speechSynthesis cancellation errors
  }
}

export function speakVietnameseText(
  text: string,
  options?: {
    slow?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
    onUnavailable?: () => void;
  }
): SpeechResult {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    options?.onUnavailable?.();
    return { started: false, hasVietnameseVoice: false };
  }

  stopVietnameseSpeech();

  const viVoice = getVietnameseVoice();
  if (!viVoice) {
    options?.onUnavailable?.();
    return { started: false, hasVietnameseVoice: false };
  }

  try {
    const utterance = new SpeechSynthesisUtterance(text);
    try {
      utterance.voice = viVoice;
    } catch {
      // Fall back to lang-based vi-VN selection if voice object cannot be assigned directly
    }
    utterance.lang = viVoice.lang || 'vi-VN';
    utterance.rate = options?.slow ? 0.72 : 0.96;
    utterance.pitch = 1;

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => options?.onEnd?.();
    utterance.onerror = () => options?.onEnd?.();

    window.speechSynthesis.speak(utterance);
    return { started: true, hasVietnameseVoice: true };
  } catch {
    options?.onUnavailable?.();
    return { started: false, hasVietnameseVoice: false };
  }
}

export function getSupportedRecordingMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => {
      if (track.readyState !== 'ended') {
        track.stop();
      }
    });
  } catch {
    // Ignore track stop errors
  }
}
