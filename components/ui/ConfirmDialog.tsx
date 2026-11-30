"use client";

import { useEffect, useId, useRef } from "react";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: "danger" | "warning" | "info";
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  type = "info",
}: ConfirmDialogProps) {
  const titleId = useId();
  const messageId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  // Focus the safe choice when opened, and let Escape cancel.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancelRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const buttonColors = {
    danger: "bg-red-600 hover:bg-red-700",
    warning: "bg-yellow-500 text-gray-900 hover:bg-yellow-400",
    info: "bg-brand-950 hover:bg-brand-900",
  };

  return (
    <div
      className="fixed inset-0 bg-brand-950/35 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="w-full max-w-md rounded-[2rem] border border-white/70 bg-[#f7f8f4]/90 p-6 shadow-[0_30px_60px_-20px_rgb(11_42_18/0.45)] backdrop-blur-2xl animate-[slideUp_0.3s_ease-out]"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id={titleId} className="mb-2 text-xl font-semibold tracking-tight text-ink">{title}</h3>
        <p id={messageId} className="mb-6 text-ink-muted">{message}</p>
        <div className="flex gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="h-11 flex-1 rounded-full border border-white/80 bg-white/75 px-4 font-semibold text-ink hover:bg-white"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-11 flex-1 rounded-full px-4 font-semibold transition-colors ${buttonColors[type]} ${
              type !== "warning" ? "text-white" : ""
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
