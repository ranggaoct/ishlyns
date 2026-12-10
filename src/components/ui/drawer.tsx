"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";
import { cn } from "@/lib/cn";

/**
 * Right-side drawer over a dimmed page, built on the native <dialog>:
 * focus is trapped, Esc closes it and the page behind is inert.
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-2xl bg-bg p-0 text-tx shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-[2px] sm:rounded-l-[24px] sm:border-l sm:border-bd",
        className,
      )}
    >
      {open && (
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-bd px-6 py-4">
            <h2 className="text-xl font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-11 place-items-center rounded-full hover:bg-sf focus-visible:outline-2 focus-visible:outline-prt"
            >
              <CloseIcon />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
          {footer && (
            <footer className="border-t border-bd bg-bg px-6 py-4">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
