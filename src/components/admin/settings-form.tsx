"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/mono-label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useToast } from "@/components/ui/toast";
import { saveSettings } from "@/lib/actions/admin";
import {
  AA,
  brandTokens,
  DARK,
  HEADING_FONTS,
  HEX_RE,
  LIGHT,
  type HeadingFont,
} from "@/lib/brand/color";
import { cn } from "@/lib/cn";
import {
  SOCIALS,
  validateSettings,
  type FieldErrors,
  type SettingsInput,
} from "@/lib/validation/admin";
import { Dropzone } from "./dropzone";
import {
  Field,
  FormError,
  FormSection,
  SelectField,
  TextField,
  controlClasses,
} from "./fields";

const SWATCHES = [
  "#5B4BFF",
  "#4338CA",
  "#2563EB",
  "#0F766E",
  "#15803D",
  "#BE123C",
  "#C2410C",
  "#18181B",
];

const SOCIAL_LABEL: Record<(typeof SOCIALS)[number], string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X (Twitter)",
  linkedin: "LinkedIn",
  facebook: "Facebook",
  github: "GitHub",
};

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const toast = useToast();
  const [form, setForm] = useState(initial);
  const [hexDraft, setHexDraft] = useState(initial.brandHex);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("light");
  const [pending, start] = useTransition();

  const set = <K extends keyof SettingsInput>(
    key: K,
    value: SettingsInput[K],
  ) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors(({ [key]: _, _form: __, ...rest }) => rest);
  };

  const validHex = HEX_RE.test(form.brandHex);
  const tokens = brandTokens(validHex ? form.brandHex : "#5B4BFF");

  function submit() {
    const local = validateSettings(form);
    if (!local.ok) return setErrors(local.errors);
    start(async () => {
      const res = await saveSettings(form);
      if (!res.ok) return setErrors(res.errors);
      setErrors({});
      toast("Settings saved. The site updates on the next page load.");
    });
  }

  return (
    <form
      className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
    >
      <div className="space-y-6">
        <FormError
          message={
            errors._form ??
            (Object.keys(errors).length
              ? "Fix the fields marked in red."
              : undefined)
          }
        />
        <FormSection title="Identity">
          <TextField
            label="Site name"
            required
            value={form.siteName}
            onChange={(e) => set("siteName", e.target.value)}
            error={errors.siteName}
            maxLength={60}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              label="Tagline (Bahasa Indonesia)"
              value={form.tagline.id}
              onChange={(e) =>
                set("tagline", { ...form.tagline, id: e.target.value })
              }
              error={errors["tagline.id"]}
            />
            <TextField
              label="Tagline (English)"
              value={form.tagline.en}
              onChange={(e) =>
                set("tagline", { ...form.tagline, en: e.target.value })
              }
              error={errors["tagline.en"]}
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">Logo</p>
            {form.logoUrl ? (
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
                <img
                  src={form.logoUrl}
                  alt="Current logo"
                  className="size-16 rounded-xl border border-bd object-contain"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => set("logoUrl", "")}
                >
                  Remove logo
                </Button>
              </div>
            ) : (
              <Dropzone
                kind="brand"
                onUploaded={(img) => set("logoUrl", img.url)}
                label="Drop your logo here, or choose a file"
              />
            )}
            {errors.logoUrl && (
              <p className="mt-1.5 text-sm font-medium text-er">
                {errors.logoUrl}
              </p>
            )}
          </div>
        </FormSection>

        <FormSection
          title="Brand colour"
          description="Used for primary buttons, links and highlights across the site."
        >
          <fieldset>
            <legend className="sr-only">Colour presets</legend>
            <div className="flex flex-wrap gap-2">
              {SWATCHES.map((hex) => (
                <label
                  key={hex}
                  className="relative grid size-11 cursor-pointer place-items-center rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-prt"
                >
                  <input
                    type="radio"
                    name="swatch"
                    className="sr-only"
                    checked={form.brandHex.toUpperCase() === hex}
                    onChange={() => {
                      set("brandHex", hex);
                      setHexDraft(hex);
                    }}
                    aria-label={hex}
                  />
                  <span
                    className={cn(
                      "size-9 rounded-full ring-offset-2 ring-offset-bg",
                      form.brandHex.toUpperCase() === hex && "ring-2 ring-tx",
                    )}
                    style={{ background: hex }}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Custom hex" error={errors.brandHex} className="w-48">
              {({ id, describedBy, invalid }) => (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Pick a colour"
                    value={validHex ? form.brandHex : "#5B4BFF"}
                    onChange={(e) => {
                      set("brandHex", e.target.value.toUpperCase());
                      setHexDraft(e.target.value.toUpperCase());
                    }}
                    className="size-11 shrink-0 cursor-pointer rounded-lg border border-bd bg-bg p-1"
                  />
                  <input
                    id={id}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    value={hexDraft}
                    onChange={(e) => {
                      let v = e.target.value.trim();
                      if (v && !v.startsWith("#")) v = `#${v}`;
                      setHexDraft(v);
                      if (HEX_RE.test(v)) set("brandHex", v.toUpperCase());
                    }}
                    className={controlClasses(
                      invalid || (hexDraft !== "" && !HEX_RE.test(hexDraft)),
                      "font-mono uppercase",
                    )}
                    maxLength={7}
                  />
                </div>
              )}
            </Field>
            <ContrastCheck ratio={tokens.buttonContrast} />
          </div>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <Pair label="Link text, light" fg={tokens.prtLight} bg={LIGHT.bg} />
            <Pair label="Link text, dark" fg={tokens.prtDark} bg={DARK.bg} />
          </dl>
          <p className="text-xs text-mu">
            Link colours are adjusted automatically to keep 4.5:1 contrast in
            both themes.
          </p>
        </FormSection>

        <FormSection title="Look and language">
          <SelectField
            label="Heading font"
            value={form.headingFont}
            onChange={(e) => set("headingFont", e.target.value as HeadingFont)}
            hint="No extra font downloads: these use fonts already on the page or on the device."
          >
            {Object.entries(HEADING_FONTS).map(([key, f]) => (
              <option key={key} value={key}>
                {f.label}
              </option>
            ))}
          </SelectField>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label="Default site language"
              value={form.defaultLocale}
              onChange={(e) =>
                set(
                  "defaultLocale",
                  e.target.value as SettingsInput["defaultLocale"],
                )
              }
              hint="For visitors on the home URL who have not chosen yet."
            >
              <option value="detect">Detect from the browser</option>
              <option value="id">Bahasa Indonesia</option>
              <option value="en">English</option>
            </SelectField>
            <SelectField
              label="Default theme for new visitors"
              value={form.defaultTheme}
              onChange={(e) =>
                set(
                  "defaultTheme",
                  e.target.value as SettingsInput["defaultTheme"],
                )
              }
            >
              <option value="system">Match the device (System)</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </SelectField>
          </div>
        </FormSection>

        <FormSection title="Social and integrations">
          <div className="grid gap-5 sm:grid-cols-2">
            {SOCIALS.map((key) => (
              <TextField
                key={key}
                label={SOCIAL_LABEL[key]}
                type="url"
                inputMode="url"
                placeholder="https://"
                value={form.socials[key]}
                onChange={(e) =>
                  set("socials", {
                    ...form.socials,
                    [key]: e.target.value.trim(),
                  })
                }
                error={errors[`socials.${key}`]}
              />
            ))}
          </div>
          <TextField
            label="Contact email"
            type="email"
            value={form.contactEmail}
            onChange={(e) => set("contactEmail", e.target.value.trim())}
            error={errors.contactEmail}
            hint="Shown on the Contact page."
          />
          <TextField
            label="GA4 measurement ID"
            value={form.ga4Id}
            onChange={(e) => set("ga4Id", e.target.value.trim().toUpperCase())}
            error={errors.ga4Id}
            placeholder="G-XXXXXXXXXX"
          />
          <TextField
            label="Search Console verification"
            value={form.searchConsoleTag}
            onChange={(e) => set("searchConsoleTag", e.target.value)}
            error={errors.searchConsoleTag}
            hint="Paste the HTML tag Google gives you, or just its content value."
          />
          <p className="text-sm text-mu">
            The AdSense publisher ID is set on the AdSense readiness page.
          </p>
        </FormSection>

        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <section className="rounded-card border border-bd p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Live preview</h2>
            <SegmentedControl
              label="Preview theme"
              size="sm"
              value={previewTheme}
              onChange={setPreviewTheme}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </div>
          <PreviewCard form={form} theme={previewTheme} />
        </section>
      </aside>
    </form>
  );
}

function ContrastCheck({ ratio }: { ratio: number }) {
  const pass = ratio >= AA;
  return (
    <div className="pb-1" aria-live="polite">
      <p className="text-sm font-medium">White text on this colour</p>
      <p className="mt-1 flex items-center gap-2">
        <span className="font-mono text-lg font-semibold tabular-nums">
          {ratio.toFixed(2)}:1
        </span>
        <Badge tone={pass ? "ok" : "error"}>
          {pass ? "Pass AA" : "Fail AA"}
        </Badge>
      </p>
    </div>
  );
}

function Pair({ label, fg, bg }: { label: string; fg: string; bg: string }) {
  return (
    <div className="grid grid-cols-[36px_1fr] items-center gap-x-3 rounded-xl border border-bd p-2.5">
      <dt className="col-start-2 text-mu">{label}</dt>
      <dd className="col-start-1 row-span-2 row-start-1">
        <span
          aria-hidden="true"
          className="grid size-9 place-items-center rounded-lg text-sm font-semibold"
          style={{ background: bg, color: fg }}
        >
          Aa
        </span>
      </dd>
      <dd className="col-start-2 font-mono">{fg}</dd>
    </div>
  );
}

function PreviewCard({
  form,
  theme,
}: {
  form: SettingsInput;
  theme: "light" | "dark";
}) {
  const t = brandTokens(HEX_RE.test(form.brandHex) ? form.brandHex : "#5B4BFF");
  const c = theme === "light" ? LIGHT : DARK;
  const mu = theme === "light" ? "#52525B" : "#A1A1AA";
  const bd = theme === "light" ? "#E7E7EA" : "#27272A";
  const font = HEADING_FONTS[form.headingFont as HeadingFont]?.css ?? "inherit";
  return (
    <div
      className="mt-4 overflow-hidden rounded-[20px] border p-5"
      style={{ background: c.bg, color: c.tx, borderColor: bd }}
    >
      <div className="flex items-center gap-2 text-sm font-semibold">
        {form.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- preview
          <img
            src={form.logoUrl}
            alt=""
            className="size-6 rounded-md object-contain"
          />
        ) : (
          <span
            className="grid size-6 place-items-center rounded-md text-xs text-white"
            style={{ background: t.pr }}
          >
            {form.siteName.slice(0, 1).toUpperCase() || "R"}
          </span>
        )}
        {form.siteName || "Site name"}
      </div>
      <span
        className="mt-5 inline-block rounded-full px-2.5 py-1 font-mono text-[11px] tracking-wide uppercase"
        style={{
          background: theme === "light" ? t.softLight : t.softDark,
          color: theme === "light" ? t.prtLight : t.prtDark,
        }}
      >
        Guide
      </span>
      <p
        className="mt-3 text-2xl leading-tight font-semibold tracking-tight"
        style={{ fontFamily: font }}
      >
        Learn the skill. Get the tool.
      </p>
      <p className="mt-2 text-sm" style={{ color: mu }}>
        {form.tagline.en || form.tagline.id || "Your tagline appears here."}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <span
          className="rounded-full px-4 py-2.5 text-sm font-medium text-white"
          style={{ background: t.pr }}
        >
          Start reading
        </span>
        <span
          className="text-sm font-medium underline underline-offset-4"
          style={{ color: theme === "light" ? t.prtLight : t.prtDark }}
        >
          A text link
        </span>
      </div>
    </div>
  );
}
