"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

type Tone = "success" | "error" | "info";
type Toast = { id: number; message: string; tone: Tone };

const ToastContext = createContext<(message: string, tone?: Tone) => void>(
  () => {},
);

export function useToast() {
  return useContext(ToastContext);
}

/** Toasts announced politely to screen readers; each lasts 4.5 seconds. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string, tone: Tone = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  return (
    <ToastContext value={push}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-[60] flex flex-col items-end gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto rounded-full border px-5 py-3 text-sm font-medium shadow-lg",
              t.tone === "success" && "border-ok/30 bg-okb text-ok",
              t.tone === "error" && "border-er/30 bg-erb text-er",
              t.tone === "info" && "border-bd bg-tx text-bg",
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
