"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Badge } from "@/components/ui/mono-label";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { saveProduct } from "@/lib/actions/admin";
import { slugify } from "@/lib/content/doc";
import { formatPrice } from "@/lib/format";
import {
  PLATFORMS,
  PRODUCT_TYPES,
  validateProduct,
  type FieldErrors,
  type I18nInput,
  type Intent,
  type ProductInput,
  type TierInput,
} from "@/lib/validation/admin";
import { Dropzone } from "./dropzone";
import {
  FormError,
  FormSection,
  LocaleTabs,
  SelectField,
  TextAreaField,
  TextField,
} from "./fields";
import { PLATFORM_LABEL, TYPE_LABEL } from "./products-manager";

type Loc = "id" | "en";
type Status = "draft" | "published" | "scheduled";

const emptyI18n = (): I18nInput => ({ id: "", en: "" });

export function ProductDrawer({
  initial,
  onClose,
  onSaved,
}: {
  initial: ProductInput | null;
  onClose: () => void;
  onSaved: (id: string, status: Status, isNew: boolean) => void;
}) {
  const [form, setForm] = useState<ProductInput>(
    () => initial ?? ({} as ProductInput),
  );
  const [loc, setLoc] = useState<Loc>("id");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [preview, setPreview] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [pending, start] = useTransition();
  const isNew = !initial?.id;

  if (!initial)
    return (
      <Drawer open={false} onClose={onClose} title="">
        {null}
      </Drawer>
    );

  const err = (path: string) => errors[path];
  const clear = (...paths: string[]) =>
    setErrors((e) => {
      if (!paths.some((p) => p in e)) return e;
      const next = { ...e };
      for (const p of paths) delete next[p];
      return next;
    });
  const set = <K extends keyof ProductInput>(
    key: K,
    value: ProductInput[K],
    ...errPaths: string[]
  ) => {
    setForm((f) => ({ ...f, [key]: value }));
    clear(String(key), ...errPaths, "_form");
  };
  const setI18n = (key: "name" | "desc", value: string) => {
    setForm((f) => {
      const next = { ...f, [key]: { ...f[key], [loc]: value } };
      if (key === "name" && loc === "id" && !slugTouched)
        next.slug = slugify(value);
      return next;
    });
    clear(`${key}.${loc}`, key === "name" ? "slug" : "", "_form");
  };

  function submit(intent: Intent) {
    const payload = { ...form, intent };
    const local = validateProduct(payload);
    if (!local.ok) {
      setErrors(local.errors);
      focusTab(local.errors);
      return;
    }
    start(async () => {
      const res = await saveProduct(payload);
      if (!res.ok) {
        setErrors(res.errors);
        focusTab(res.errors);
        return;
      }
      onSaved(res.id, res.status, isNew);
    });
  }

  function focusTab(errs: FieldErrors) {
    const keys = Object.keys(errs);
    if (keys.some((k) => k.endsWith(".id"))) setLoc("id");
    else if (keys.some((k) => k.endsWith(".en"))) setLoc("en");
  }

  const tabErrors = {
    id: Object.keys(errors).some((k) => k.endsWith(".id")),
    en: Object.keys(errors).some((k) => k.endsWith(".en")),
  };
  const errorCount = Object.keys(errors).length;

  return (
    <Drawer
      open
      onClose={onClose}
      title={isNew ? "New product" : `Edit ${initial.name.id || "product"}`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            onClick={() => setPreview((p) => !p)}
            aria-pressed={preview}
          >
            {preview ? "Hide preview" : "Preview"}
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => submit("draft")}
              disabled={pending}
            >
              Save draft
            </Button>
            <Button onClick={() => submit("publish")} disabled={pending}>
              {pending ? "Saving…" : "Publish"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {errorCount > 0 && (
          <FormError
            message={
              err("_form") ??
              `Fix ${errorCount} field${errorCount > 1 ? "s" : ""} marked in red.`
            }
          />
        )}

        {preview && (
          <div className="rounded-card bg-sf p-5">
            <p className="mb-3 mono-label text-mu">
              Preview · public product card
            </p>
            <div className="max-w-xs">
              <CardPreview form={form} loc={loc} />
            </div>
          </div>
        )}

        <SelectField
          label="Type"
          value={form.type}
          onChange={(e) => set("type", e.target.value as ProductInput["type"])}
        >
          {PRODUCT_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </SelectField>

        <div>
          <LocaleTabs value={loc} onChange={setLoc} errors={tabErrors} />
          <div className="mt-4 space-y-5">
            <TextField
              label={
                loc === "id" ? "Name (Bahasa Indonesia)" : "Name (English)"
              }
              required={loc === "id"}
              value={form.name[loc]}
              onChange={(e) => setI18n("name", e.target.value)}
              error={err(`name.${loc}`)}
              maxLength={120}
            />
            <TextAreaField
              label={
                loc === "id"
                  ? "Short description"
                  : "Short description (English)"
              }
              value={form.desc[loc]}
              onChange={(e) => setI18n("desc", e.target.value)}
              error={err(`desc.${loc}`)}
              hint="One line shown on the product card."
              rows={2}
              maxLength={240}
            />
          </div>
        </div>

        <TextField
          label="URL slug"
          value={form.slug}
          onChange={(e) => {
            setSlugTouched(true);
            set("slug", e.target.value.toLowerCase());
          }}
          error={err("slug")}
          hint={
            <>
              /products/<b>{form.slug || "…"}</b>
            </>
          }
          maxLength={90}
        />

        <div className="grid gap-5 sm:grid-cols-[1fr_140px]">
          <TextField
            label="Price"
            required
            inputMode="decimal"
            value={form.price}
            onChange={(e) =>
              set("price", e.target.value.replace(/[^\d.]/g, ""))
            }
            error={err("price")}
            hint={
              form.type === "saas"
                ? "Starting price; tiers are below."
                : "Numbers only. 0 means free."
            }
            placeholder="79000"
          />
          <SelectField
            label="Currency"
            value={form.currency}
            onChange={(e) => set("currency", e.target.value as "IDR" | "USD")}
          >
            <option value="IDR">IDR</option>
            <option value="USD">USD</option>
          </SelectField>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Checkout platform"
            value={form.platform}
            onChange={(e) => {
              const platform = e.target.value as ProductInput["platform"];
              setForm((f) => ({
                ...f,
                platform,
                isAffiliate: platform === "affiliate" ? true : f.isAffiliate,
              }));
            }}
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {PLATFORM_LABEL[p]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Checkout URL"
            required
            type="url"
            inputMode="url"
            value={form.checkoutUrl}
            onChange={(e) => set("checkoutUrl", e.target.value.trim())}
            error={err("checkoutUrl")}
            placeholder="https://lynk.id/…"
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-[var(--pr)]"
            checked={Boolean(form.isAffiliate)}
            disabled={form.platform === "affiliate"}
            onChange={(e) => set("isAffiliate", e.target.checked)}
          />
          <span>
            <span className="font-medium">Affiliate link</span>
            <span className="block text-mu">
              Adds rel=&quot;sponsored&quot; and the affiliate disclosure to the
              page.
            </span>
          </span>
        </label>

        <FormSection
          title="Images"
          description="The first image is the cover. Each needs alt text to publish."
        >
          {form.images.length > 0 && (
            <ul className="space-y-4">
              {form.images.map((img, i) => (
                <li key={img.url} className="flex gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
                  <img
                    src={img.url}
                    alt=""
                    className="size-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="flex-1 space-y-2">
                    <TextField
                      label={`Alt text${loc === "en" ? " (English)" : ""}`}
                      required={loc === "id"}
                      value={img.alt[loc]}
                      onChange={(e) => {
                        const images = form.images.map((x, j) =>
                          j === i
                            ? { ...x, alt: { ...x.alt, [loc]: e.target.value } }
                            : x,
                        );
                        set("images", images, `images.${i}.alt.${loc}`);
                      }}
                      error={err(`images.${i}.alt.${loc}`)}
                    />
                    <div className="flex gap-1">
                      {i > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const images = [...form.images];
                            [images[i - 1], images[i]] = [
                              images[i],
                              images[i - 1],
                            ];
                            set("images", images);
                          }}
                        >
                          Move up
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          set(
                            "images",
                            form.images.filter((_, j) => j !== i),
                          )
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {form.images.length < 8 && (
            <Dropzone
              kind="products"
              multiple
              label="Drop product images here, or choose files"
              onUploaded={(img) =>
                setForm((f) => ({
                  ...f,
                  images: [...f.images, { url: img.url, alt: emptyI18n() }],
                }))
              }
            />
          )}
        </FormSection>

        <ListEditor
          title="What's included"
          items={form.included}
          onChange={(included) => set("included", included)}
          make={emptyI18n}
          addLabel="Add item"
          render={(item, update, i) => (
            <TextField
              label={`Item ${i + 1}${loc === "en" ? " (English)" : ""}`}
              value={item[loc]}
              onChange={(e) => update({ ...item, [loc]: e.target.value })}
              error={err(`included.${i}.${loc}`)}
            />
          )}
        />

        <ListEditor
          title="Who it's for (features)"
          items={form.features}
          onChange={(features) => set("features", features)}
          make={() => ({ title: emptyI18n(), body: emptyI18n() })}
          addLabel="Add feature"
          render={(item, update, i) => (
            <div className="space-y-3">
              <TextField
                label={`Feature ${i + 1} title${loc === "en" ? " (English)" : ""}`}
                value={item.title[loc]}
                onChange={(e) =>
                  update({
                    ...item,
                    title: { ...item.title, [loc]: e.target.value },
                  })
                }
              />
              <TextAreaField
                label="Description"
                rows={2}
                value={item.body[loc]}
                onChange={(e) =>
                  update({
                    ...item,
                    body: { ...item.body, [loc]: e.target.value },
                  })
                }
              />
            </div>
          )}
        />

        <ListEditor
          title="FAQ"
          items={form.faq}
          onChange={(faq) => set("faq", faq)}
          make={() => ({ q: emptyI18n(), a: emptyI18n() })}
          addLabel="Add question"
          render={(item, update, i) => (
            <div className="space-y-3">
              <TextField
                label={`Question ${i + 1}${loc === "en" ? " (English)" : ""}`}
                value={item.q[loc]}
                onChange={(e) =>
                  update({ ...item, q: { ...item.q, [loc]: e.target.value } })
                }
              />
              <TextAreaField
                label="Answer"
                rows={3}
                value={item.a[loc]}
                onChange={(e) =>
                  update({ ...item, a: { ...item.a, [loc]: e.target.value } })
                }
              />
            </div>
          )}
        />

        <ListEditor
          title="Testimonials"
          items={form.testimonials}
          onChange={(testimonials) => set("testimonials", testimonials)}
          make={() => ({ quote: emptyI18n(), author: "", role: "" })}
          addLabel="Add testimonial"
          render={(item, update, i) => (
            <div className="space-y-3">
              <TextAreaField
                label={`Quote ${i + 1}${loc === "en" ? " (English)" : ""}`}
                rows={2}
                value={item.quote[loc]}
                onChange={(e) =>
                  update({
                    ...item,
                    quote: { ...item.quote, [loc]: e.target.value },
                  })
                }
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label="Name"
                  value={item.author}
                  onChange={(e) => update({ ...item, author: e.target.value })}
                />
                <TextField
                  label="Role"
                  value={item.role}
                  onChange={(e) => update({ ...item, role: e.target.value })}
                />
              </div>
            </div>
          )}
        />

        {form.type === "saas" && (
          <ListEditor
            title="Pricing tiers"
            description={err("tiers")}
            items={form.tiers}
            onChange={(tiers) => set("tiers", tiers, "tiers")}
            make={(): TierInput => ({
              name: emptyI18n(),
              price: "",
              period: { id: "bulan", en: "month" },
              featuresId: "",
              featuresEn: "",
              recommended: false,
              checkoutUrl: "",
            })}
            max={4}
            addLabel="Add tier"
            render={(tier, update, i) => (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-[1fr_120px_120px]">
                  <TextField
                    label={`Tier ${i + 1} name${loc === "en" ? " (English)" : ""}`}
                    value={tier.name[loc]}
                    onChange={(e) =>
                      update({
                        ...tier,
                        name: { ...tier.name, [loc]: e.target.value },
                      })
                    }
                    error={err(`tiers.${i}.name.${loc}`)}
                  />
                  <TextField
                    label="Price"
                    inputMode="decimal"
                    value={tier.price}
                    onChange={(e) =>
                      update({
                        ...tier,
                        price: e.target.value.replace(/[^\d.]/g, ""),
                      })
                    }
                    error={err(`tiers.${i}.price`)}
                  />
                  <TextField
                    label="Per"
                    value={tier.period[loc]}
                    onChange={(e) =>
                      update({
                        ...tier,
                        period: { ...tier.period, [loc]: e.target.value },
                      })
                    }
                  />
                </div>
                <TextAreaField
                  label={`Features, one per line${loc === "en" ? " (English)" : ""}`}
                  rows={3}
                  value={loc === "id" ? tier.featuresId : tier.featuresEn}
                  onChange={(e) =>
                    update(
                      loc === "id"
                        ? { ...tier, featuresId: e.target.value }
                        : { ...tier, featuresEn: e.target.value },
                    )
                  }
                />
                <TextField
                  label="Tier checkout URL (optional)"
                  type="url"
                  value={tier.checkoutUrl}
                  onChange={(e) =>
                    update({ ...tier, checkoutUrl: e.target.value.trim() })
                  }
                  error={err(`tiers.${i}.checkoutUrl`)}
                  hint="Falls back to the product checkout URL."
                />
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="radio"
                    name="recommended-tier"
                    className="size-4 accent-[var(--pr)]"
                    checked={tier.recommended}
                    onChange={() =>
                      set(
                        "tiers",
                        form.tiers.map((t, j) => ({
                          ...t,
                          recommended: j === i,
                        })),
                      )
                    }
                  />
                  Recommended tier (highlighted)
                </label>
              </div>
            )}
          />
        )}

        <FormSection title="More">
          {form.type === "saas" && (
            <TextField
              label="Demo video URL"
              type="url"
              value={form.demoUrl}
              onChange={(e) => set("demoUrl", e.target.value.trim())}
              error={err("demoUrl")}
              hint='Shown as "Watch the demo".'
            />
          )}
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">
              Product languages
            </legend>
            <div className="flex gap-4">
              {(["id", "en"] as const).map((l) => (
                <label
                  key={l}
                  className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--pr)]"
                    checked={form.languages.includes(l)}
                    onChange={(e) =>
                      set(
                        "languages",
                        e.target.checked
                          ? [...form.languages, l]
                          : form.languages.filter((x) => x !== l),
                      )
                    }
                  />
                  {l === "id" ? "Bahasa Indonesia" : "English"}
                </label>
              ))}
            </div>
            {err("languages") && (
              <p className="mt-1 text-sm font-medium text-er">
                {err("languages")}
              </p>
            )}
          </fieldset>
        </FormSection>
      </div>
    </Drawer>
  );
}

function CardPreview({ form, loc }: { form: ProductInput; loc: Loc }) {
  const name = form.name[loc] || form.name.id || "Product name";
  const desc = form.desc[loc] || form.desc.id;
  const price = Number(form.price || 0);
  return (
    <article className="flex flex-col rounded-card border border-bd bg-bg p-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-gradient-to-br from-soft to-sf">
        {form.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element -- preview only
          <img
            src={form.images[0].url}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center dot-grid">
            <span className="rounded-full border border-bd bg-bg/80 px-3 py-1.5 font-mono text-xs text-mu uppercase">
              {TYPE_LABEL[form.type]}
            </span>
          </div>
        )}
      </div>
      <div className="px-2 pt-4 pb-2">
        <Badge tone="brand">{TYPE_LABEL[form.type]}</Badge>
        <h3 className="mt-3 text-lg leading-snug font-semibold">{name}</h3>
        {desc && (
          <p className="mt-1.5 line-clamp-2 text-[15px] text-mu">{desc}</p>
        )}
        <div className="mt-5 flex items-center justify-between">
          <span className="text-lg font-semibold">
            {price === 0
              ? loc === "id"
                ? "Gratis"
                : "Free"
              : formatPrice(price, form.currency ?? "IDR", loc)}
          </span>
          <span className="grid size-11 place-items-center rounded-full bg-tx text-bg">
            <ArrowUpRightIcon />
          </span>
        </div>
      </div>
    </article>
  );
}

/** Repeatable group with add / remove / reorder. */
function ListEditor<T>({
  title,
  description,
  items,
  onChange,
  make,
  render,
  addLabel,
  max = 20,
}: {
  title: string;
  description?: string;
  items: T[];
  onChange: (items: T[]) => void;
  make: () => T;
  render: (item: T, update: (next: T) => void, index: number) => ReactNode;
  addLabel: string;
  max?: number;
}) {
  return (
    <FormSection title={title}>
      {description && (
        <p className="text-sm font-medium text-er">{description}</p>
      )}
      {items.length === 0 && (
        <p className="text-sm text-mu">Nothing added yet.</p>
      )}
      <ol className="space-y-4">
        {items.map((item, i) => (
          <li key={i} className="rounded-xl border border-bd p-4">
            {render(
              item,
              (next) => onChange(items.map((x, j) => (j === i ? next : x))),
              i,
            )}
            <div className="mt-2 flex gap-1">
              {i > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const next = [...items];
                    [next[i - 1], next[i]] = [next[i], next[i - 1]];
                    onChange(next);
                  }}
                >
                  Move up
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                Remove
              </Button>
            </div>
          </li>
        ))}
      </ol>
      {items.length < max && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => onChange([...items, make()])}
        >
          + {addLabel}
        </Button>
      )}
    </FormSection>
  );
}
