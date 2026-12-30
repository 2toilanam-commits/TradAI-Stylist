/**
 * ModalPortal Component - Lớp Modal Chung Cấp Gốc (document.body Portal)
 * Renders overlays outside sticky/backdrop-filter stacking contexts so dialog images,
 * content, and Close buttons always sit cleanly above the Wardrobe, Header, and Mobile Nav.
 */

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  backdropClassName?: string;
  children: React.ReactNode;
}

export const ModalPortal: React.FC<ModalPortalProps> = ({
  isOpen,
  onClose,
  ariaLabel,
  backdropClassName = 'bg-black/65 backdrop-blur-sm',
  children,
}) => {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className={`fixed inset-0 z-[100] ${backdropClassName} flex items-center justify-center p-3 sm:p-4 overflow-y-auto`}
    >
      {children}
    </div>,
    document.body
  );
};
