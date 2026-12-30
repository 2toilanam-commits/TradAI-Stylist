/**
 * CitationText Component
 * Parses inline numbered citation markers like [1], [2] and renders clean editorial
 * superscript buttons that smoothly jump to the matching verified source entry.
 */

import React from 'react';
import { VerifiedReference } from '../../types';

interface CitationTextProps {
  text: string;
  sources: VerifiedReference[];
  onJumpToSource?: (sourceNumber: number) => void;
  className?: string;
}

export const CitationText: React.FC<CitationTextProps> = ({
  text,
  sources,
  onJumpToSource,
  className,
}) => {
  if (!text) return null;

  const parts = text.split(/(\[\d+\])/g);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        const match = part.match(/^\[(\d+)\]$/);
        if (!match) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }

        const num = Number(match[1]);
        const ref = sources[num - 1];
        if (!ref) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }

        const tooltip = `${ref.title} — ${ref.authorOrOrg}${ref.year ? ` (${ref.year})` : ''}`;

        return (
          <sup key={idx} className="ml-0.5 align-super text-[10px] leading-none">
            <button
              type="button"
              onClick={() => onJumpToSource?.(num)}
              title={tooltip}
              aria-label={`Xem nguồn tham khảo số ${num}: ${ref.title}`}
              className="font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline focus:outline-none focus:underline cursor-pointer px-0.5"
            >
              [{num}]
            </button>
          </sup>
        );
      })}
    </span>
  );
};
