"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useState,
  useSyncExternalStore,
  useTransition,
  type Dispatch,
  type SetStateAction,
} from "react";
import { Badge, MonoLabel } from "@/components/ui/mono-label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { deleteArticle, saveArticle } from "@/lib/actions/admin";
import { countWords, slugify } from "@/lib/content/doc";
import type { TiptapDoc } from "@/lib/db/schema";
import {
  validateArticle,
  type ArticleInput,
  type ArticleLocaleInput,
  type FieldErrors,
  type Intent,
} from "@/lib/validation/admin";
import { Dropzone } from "./dropzone";
import {
  Field,
  FormError,
  FormSection,
  LocaleTabs,
  SelectField,
  TextAreaField,
  TextField,
} from "./fields";
import { RichTextEditor } from "./rich-text-editor";
import {
  formatAdminDate,
  StatusBadge,
  type PublishStatus,
} from "./status-badge";

type Props = {
  initial: ArticleInput;
  status: PublishStatus | null;
  publishedAt: string | null;
  categories: { id: string; name: string }[];
  products: { id: string; nameId: string; type: string; status: string }[];
};

const MID_ARTICLE_WORDS = 1200;

export function ArticleEditor({
  initial,
  status: initialStatus,
  publishedAt: initialPublishedAt,
  categories,
  products,
}: Props) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState(initial);
  const [locale, setLocale] = useState<"id" | "en">("id");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState(initialStatus);
  const [publishedAt, setPublishedAt] = useState(initialPublishedAt);
  const [slugTouched, setSlugTouched] = useState({
    id: Boolean(initial.content.id.slug),
    en: Boolean(initial.content.en.slug),
  });
  const [pending, start] = useTransition();
  const [tagDraft, setTagDraft] = useState(initial.tags.join(", "));

  const loc = form.content[locale];
  const err = (path: string) => errors[path];
  const clear = (...paths: string[]) =>
    setErrors((e) => {
      if (!paths.some((p) => p in e)) return e;
      const next = { ...e };
      for (const p of paths) delete next[p];
      return next;
    });

  function setLoc(patch: Partial<ArticleLocaleInput>) {
    setForm((f) => {
      const current = f.content[locale];
      const next = { ...current, ...patch };
      if (patch.title !== undefined && !slugTouched[locale])
        next.slug = slugify(patch.title);
      return { ...f, content: { ...f.content, [locale]: next } };
    });
    clear(...Object.keys(patch).map((k) => `content.${locale}.${k}`), "_form");
  }

  function submit(intent: Intent) {
    const payload = {
      ...form,
      intent,
      tags: tagDraft
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };
    const local = validateArticle(payload);
    if (!local.ok) {
      setErrors(local.errors);
      jumpToError(local.errors);
      return;
    }
    start(async () => {
      const res = await saveArticle(payload);
      if (!res.ok) {
        setErrors(res.errors);
        jumpToError(res.errors);
        if (res.errors._form) toast(res.errors._form, "error");
        return;
      }
      setErrors({});
      setStatus(res.status);
      if (intent === "publish" && !form.publishAt)
        setPublishedAt(new Date().toISOString());
      toast(
        res.status === "draft"
          ? "Draft saved"
          : res.status === "scheduled"
            ? "Scheduled"
            : "Published. The public page updates on its next visit.",
      );
      if (!form.id) {
        setForm((f) => ({ ...f, id: res.id }));
        router.replace(`/admin/articles/${res.id}`);
      }
    });
  }

  function jumpToError(errs: FieldErrors) {
    const keys = Object.keys(errs);
    if (keys.some((k) => k.startsWith("content.id."))) setLocale("id");
    else if (keys.some((k) => k.startsWith("content.en."))) setLocale("en");
  }

  function remove() {
    if (!form.id) return;
    if (
      !window.confirm(
        "Delete this article in both languages? This cannot be undone.",
      )
    )
      return;
    start(async () => {
      const res = await deleteArticle(form.id!);
      if (res.ok) {
        toast("Article deleted");
        router.push("/admin/articles");
      } else toast("Could not delete. Try again.", "error");
    });
  }

  const words = countWords(loc.body as TiptapDoc | null);
  const tabErrors = {
    id: Object.keys(errors).some((k) => k.startsWith("content.id.")),
    en: Object.keys(errors).some((k) => k.startsWith("content.en.")),
  };
  const liveUrl =
    status && status !== "draft" && form.content.id.slug
      ? `/id/guides/${form.content.id.slug}`
      : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/articles"
            className="text-sm text-mu hover:text-tx"
          >
            ← Articles
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {form.content.id.title ||
              (form.id ? "Untitled article" : "New article")}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {status && (
            <StatusBadge
              status={status}
              publishedAt={publishedAt ? new Date(publishedAt) : null}
            />
          )}
          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener"
              className="text-sm font-medium text-prt underline-offset-4 hover:underline"
            >
              View ↗
            </a>
          )}
        </div>
      </div>

      <FormError message={err("_form")} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <LocaleTabs value={locale} onChange={setLocale} errors={tabErrors} />
          {locale === "en" && (
            <p className="text-sm text-mu">
              Leave English empty to publish in Bahasa Indonesia only. Once you
              start it, title and body are required.
            </p>
          )}

          <FormSection
            title={
              locale === "id"
                ? "Article (Bahasa Indonesia)"
                : "Article (English)"
            }
          >
            <TextField
              label="Title"
              required={locale === "id"}
              value={loc.title}
              onChange={(e) => setLoc({ title: e.target.value })}
              error={err(`content.${locale}.title`)}
              maxLength={180}
            />
            <TextField
              label="URL slug"
              value={loc.slug}
              onChange={(e) => {
                setSlugTouched((s) => ({ ...s, [locale]: true }));
                setLoc({ slug: e.target.value.toLowerCase() });
              }}
              error={err(`content.${locale}.slug`)}
              hint={
                <>
                  /{locale}/guides/<b>{loc.slug || "…"}</b>
                </>
              }
              maxLength={90}
            />
            <TextAreaField
              label="Dek (one-sentence summary under the title)"
              value={loc.dek}
              onChange={(e) => setLoc({ dek: e.target.value })}
              error={err(`content.${locale}.dek`)}
              rows={2}
              maxLength={320}
            />
            <Field
              label="Body"
              required={locale === "id"}
              error={err(`content.${locale}.body`)}
              hint={
                <>
                  {words.toLocaleString("en")} words ·{" "}
                  {words < 300
                    ? "under 300 words: no ads will show (thin content)"
                    : words > MID_ARTICLE_WORDS
                      ? "over 1,200 words: a mid-article ad slot is used"
                      : "the mid-article ad needs 1,200+ words"}
                </>
              }
            >
              {({ describedBy, invalid }) => (
                <RichTextEditor
                  key={`${locale}-${form.id ?? "new"}`}
                  label={`Article body (${locale === "id" ? "Bahasa Indonesia" : "English"})`}
                  value={(loc.body as TiptapDoc | null) ?? null}
                  onChange={(body) => setLoc({ body })}
                  invalid={invalid}
                  describedBy={describedBy}
                />
              )}
            </Field>
          </FormSection>

          <FormSection
            title="Search and sharing"
            description="Optional. Falls back to the title and dek."
          >
            <TextField
              label="SEO title"
              value={loc.seoTitle}
              onChange={(e) => setLoc({ seoTitle: e.target.value })}
              error={err(`content.${locale}.seoTitle`)}
              hint={`${loc.seoTitle.length}/70`}
              maxLength={70}
            />
            <TextAreaField
              label="Meta description"
              value={loc.seoDesc}
              onChange={(e) => setLoc({ seoDesc: e.target.value })}
              error={err(`content.${locale}.seoDesc`)}
              hint={`${loc.seoDesc.length}/160`}
              rows={2}
              maxLength={170}
            />
          </FormSection>
        </div>

        <aside className="space-y-6">
          <FormSection title="Publish">
            <ScheduleField
              form={form}
              setForm={setForm}
              error={err("publishAt")}
              clear={() => clear("publishAt")}
            />
            {publishedAt && (
              <p className="text-sm text-mu">
                Publish date: {formatAdminDate(new Date(publishedAt))} (WIB)
              </p>
            )}
            <div className="flex flex-col gap-2">
              <Button onClick={() => submit("publish")} disabled={pending}>
                {pending
                  ? "Saving…"
                  : isFuture(form.publishAt)
                    ? "Schedule"
                    : status === "published"
                      ? "Update"
                      : "Publish"}
              </Button>
              <Button
                variant="outline"
                onClick={() => submit("draft")}
                disabled={pending}
              >
                {status && status !== "draft"
                  ? "Unpublish to draft"
                  : "Save draft"}
              </Button>
            </div>
            <p className="text-xs text-mu">
              Drafts need only the Indonesian title. Publishing checks the body
              and alt text on every image.
            </p>
          </FormSection>

          <FormSection title="Details">
            <SelectField
              label="Category"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              error={err("categoryId")}
            >
              <option value="">Uncategorised</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Tags"
              value={tagDraft}
              onChange={(e) => {
                setTagDraft(e.target.value);
                clear("tags");
              }}
              error={err("tags") ?? err("tags.0")}
              hint="Comma separated. Related articles are matched by tag."
            />
            <TextField
              label="Author"
              value={form.author}
              onChange={(e) => {
                setForm({ ...form, author: e.target.value });
                clear("author");
              }}
              error={err("author")}
              maxLength={80}
            />
            <Switch
              label="Show ads on this article"
              description="Ads also need AdSense approval and 300+ words."
              checked={form.adsEnabled}
              onChange={(adsEnabled) => setForm({ ...form, adsEnabled })}
            />
          </FormSection>

          <FormSection title="Cover image">
            {form.coverUrl ? (
              <div className="space-y-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an uploaded image */}
                <img
                  src={form.coverUrl}
                  alt=""
                  className="aspect-[16/9] w-full rounded-xl object-cover"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setForm({ ...form, coverUrl: "" })}
                >
                  Remove cover
                </Button>
              </div>
            ) : (
              <Dropzone
                kind="articles"
                onUploaded={(img) => {
                  setForm((f) => ({ ...f, coverUrl: img.url }));
                  clear("coverUrl");
                }}
                invalid={Boolean(err("coverUrl"))}
              />
            )}
            {err("coverUrl") && (
              <p className="text-sm font-medium text-er">{err("coverUrl")}</p>
            )}
            {form.coverUrl && (
              <>
                <TextField
                  label="Alt text (Bahasa Indonesia)"
                  required
                  value={form.content.id.coverAlt}
                  onChange={(e) => {
                    setForm((f) => ({
                      ...f,
                      content: {
                        ...f.content,
                        id: { ...f.content.id, coverAlt: e.target.value },
                      },
                    }));
                    clear("content.id.coverAlt");
                  }}
                  error={err("content.id.coverAlt")}
                />
                <TextField
                  label="Alt text (English)"
                  value={form.content.en.coverAlt}
                  onChange={(e) => {
                    setForm((f) => ({
                      ...f,
                      content: {
                        ...f.content,
                        en: { ...f.content.en, coverAlt: e.target.value },
                      },
                    }));
                    clear("content.en.coverAlt");
                  }}
                  error={err("content.en.coverAlt")}
                  hint="Required when the English version is published."
                />
              </>
            )}
          </FormSection>

          <FormSection
            title="Related products"
            description="Up to 2, shown after the article."
          >
            <fieldset>
              <legend className="sr-only">Related products</legend>
              <ul className="space-y-1">
                {products.map((p) => {
                  const checked = form.relatedProductIds.includes(p.id);
                  const full = form.relatedProductIds.length >= 2 && !checked;
                  return (
                    <li key={p.id}>
                      <label
                        className={`flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm ${full ? "opacity-50" : "cursor-pointer hover:bg-sf"}`}
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-[var(--pr)]"
                          checked={checked}
                          disabled={full}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              relatedProductIds: e.target.checked
                                ? [...f.relatedProductIds, p.id]
                                : f.relatedProductIds.filter((x) => x !== p.id),
                            }))
                          }
                        />
                        <span className="flex-1">{p.nameId}</span>
                        {p.status === "draft" && <Badge>Draft</Badge>}
                      </label>
                    </li>
                  );
                })}
              </ul>
              {products.length === 0 && (
                <p className="text-sm text-mu">No products yet.</p>
              )}
            </fieldset>
          </FormSection>

          {form.id && (
            <section className="rounded-card border border-er/30 p-5">
              <MonoLabel className="text-er">Danger zone</MonoLabel>
              <Button
                variant="outline"
                className="mt-3 w-full border-er/40 text-er"
                onClick={remove}
                disabled={pending}
              >
                Delete article
              </Button>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function isFuture(iso: string) {
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isFinite(t) && t > Date.now();
}

const subscribe = () => () => {};

/** datetime-local in the editor's own time zone; rendered after mount to avoid hydration drift. */
function ScheduleField({
  form,
  setForm,
  error,
  clear,
}: {
  form: ArticleInput;
  setForm: Dispatch<SetStateAction<ArticleInput>>;
  error?: string;
  clear: () => void;
}) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!mounted) return <div className="h-[74px]" />;
  return (
    <TextField
      label="Publish date (optional)"
      type="datetime-local"
      value={toLocalInput(form.publishAt)}
      onChange={(e) => {
        const v = e.target.value;
        setForm((f) => ({
          ...f,
          publishAt: v ? new Date(v).toISOString() : "",
        }));
        clear();
      }}
      error={error}
      hint="A future date schedules the article. Empty means now."
    />
  );
}

function toLocalInput(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
