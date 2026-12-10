"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { saveAdSlots } from "@/lib/actions/adsense";
import {
  FORBIDDEN,
  NEVER,
  SLOT_NOTE,
  WIREFRAMES,
  type SlotPageType,
  type WireBlock,
} from "@/lib/adsense/placements";
import { cn } from "@/lib/cn";
import type { FieldErrors } from "@/lib/validation/admin";
import { controlClasses } from "./control-classes";

export type SlotRow = {
  id: string;
  positionKey: string;
  label: string;
  reservedSize: string;
  enabled: boolean;
  adUnitId: string | null;
};

type Draft = { id: string; enabled: boolean; adUnitId: string };

export function AdSlotsEditor({
  pageType,
  slots,
}: {
  pageType: SlotPageType;
  slots: SlotRow[];
}) {
  const toast = useToast();
  const [draft, setDraft] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      slots.map((s) => [
        s.positionKey,
        { id: s.id, enabled: s.enabled, adUnitId: s.adUnitId ?? "" },
      ]),
    ),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, start] = useTransition();

  const dirty = slots.some((s) => {
    const d = draft[s.positionKey];
    return d.enabled !== s.enabled || d.adUnitId !== (s.adUnitId ?? "");
  });

  const set = (key: string, patch: Partial<Draft>) =>
    setDraft((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  const save = () =>
    start(async () => {
      const res = await saveAdSlots({ pageType, slots: Object.values(draft) });
      if (res.ok) {
        setErrors({});
        toast("Ad slots saved. Live pages update on their next request.");
      } else {
        setErrors(res.errors);
        toast(res.errors._form ?? "Check the highlighted fields.", "error");
      }
    });

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div>
        <ul className="divide-y divide-bd rounded-card border border-bd">
          {slots.map((s) => {
            const d = draft[s.positionKey];
            const err = errors[`${s.id}.adUnitId`];
            const inputId = `unit-${s.id}`;
            const note = SLOT_NOTE[`${pageType}:${s.positionKey}`];
            return (
              <li
                key={s.id}
                className="grid gap-4 p-5 sm:grid-cols-[1fr_220px]"
              >
                <div>
                  <Switch
                    checked={d.enabled}
                    onChange={(enabled) => set(s.positionKey, { enabled })}
                    label={s.label}
                    description={note}
                  />
                  <p className="mt-1 font-mono text-xs text-mu">
                    Reserved size: {s.reservedSize} · {s.positionKey}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor={inputId}
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Ad unit ID
                  </label>
                  <input
                    id={inputId}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="e.g. 1234567890"
                    value={d.adUnitId}
                    onChange={(e) =>
                      set(s.positionKey, {
                        adUnitId: e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 20),
                      })
                    }
                    aria-invalid={Boolean(err) || undefined}
                    aria-describedby={err ? `${inputId}-err` : undefined}
                    className={controlClasses(Boolean(err), "font-mono")}
                  />
                  {err && (
                    <p
                      id={`${inputId}-err`}
                      className="mt-1.5 text-sm font-medium text-er"
                    >
                      {err}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={save} disabled={pending || !dirty}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
          <p className="text-sm text-mu">
            Applies without a deploy. A slot only shows a real ad once AdSense
            is approved and it has an ad unit ID.
          </p>
        </div>

        <section
          aria-labelledby="locked-rules"
          className="mt-8 rounded-card border border-er/40 bg-erb p-5 text-er"
        >
          <h2 id="locked-rules" className="font-semibold">
            Locked rules: ads can never go here
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {FORBIDDEN[pageType].map((r) => (
              <li key={r}>{r}</li>
            ))}
            <li>{NEVER}</li>
          </ul>
          <p className="mt-2 text-sm">
            These positions don&apos;t exist in the code, so no setting can
            create them.
          </p>
        </section>
      </div>

      <Wireframe
        pageType={pageType}
        draft={draft}
        labels={Object.fromEntries(slots.map((s) => [s.positionKey, s]))}
      />
    </div>
  );
}

function Wireframe({
  pageType,
  draft,
  labels,
}: {
  pageType: SlotPageType;
  draft: Record<string, Draft>;
  labels: Record<string, SlotRow>;
}) {
  const wf = WIREFRAMES[pageType];
  const block = (b: WireBlock, i: number) => {
    if ("content" in b)
      return (
        <div
          key={i}
          className={cn(
            "rounded-md border border-bd bg-bg px-2 py-1.5 text-[11px] text-mu",
            b.tall && "py-4",
          )}
        >
          {b.content}
        </div>
      );
    if ("forbidden" in b)
      return (
        <div
          key={i}
          className="rounded-md border border-er/40 bg-erb px-2 py-1.5 text-[11px] font-medium text-er"
        >
          ⊘ {b.forbidden}
        </div>
      );
    const on = draft[b.slot]?.enabled;
    const row = labels[b.slot];
    return (
      <div
        key={i}
        data-slot={b.slot}
        data-on={on ? "true" : "false"}
        className={cn(
          "rounded-md px-2 py-2 text-center font-mono text-[11px] font-medium",
          on ? "bg-lime text-ink" : "border border-dashed border-mu/60 text-mu",
        )}
      >
        {row?.label ?? b.slot} · {on ? "on" : "off"}
      </div>
    );
  };
  return (
    <aside
      aria-label="Live preview"
      className="lg:sticky lg:top-8 lg:self-start"
    >
      <p className="mono-label text-mu">Live preview</p>
      <div className="mt-2 rounded-card border border-bd bg-sf p-3">
        <div className="mb-2 flex gap-1" aria-hidden="true">
          <span className="size-2 rounded-full bg-bd" />
          <span className="size-2 rounded-full bg-bd" />
          <span className="size-2 rounded-full bg-bd" />
        </div>
        <div className={cn("grid gap-2", wf.side && "grid-cols-[1fr_88px]")}>
          <div className="space-y-1.5">{wf.main.map(block)}</div>
          {wf.side && <div className="space-y-1.5">{wf.side.map(block)}</div>}
        </div>
      </div>
      <p className="mt-2 flex flex-wrap gap-3 text-xs text-mu">
        <span>
          <span className="mr-1 inline-block size-2.5 rounded-sm bg-lime align-middle" />
          On
        </span>
        <span>
          <span className="mr-1 inline-block size-2.5 rounded-sm border border-dashed border-mu align-middle" />
          Off
        </span>
        <span>
          <span className="mr-1 inline-block size-2.5 rounded-sm bg-erb align-middle ring-1 ring-er/40" />
          Never
        </span>
      </p>
    </aside>
  );
}
