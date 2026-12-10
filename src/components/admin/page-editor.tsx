"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { savePage } from "@/lib/actions/admin";
import type { TiptapDoc } from "@/lib/db/schema";
import {
  validatePage,
  type FieldErrors,
  type Intent,
  type PageInput,
} from "@/lib/validation/admin";
import { Field, FormError, FormSection, LocaleTabs, TextField } from "./fields";
import { RichTextEditor } from "./rich-text-editor";
import { StatusBadge, type PublishStatus } from "./status-badge";

export function PageEditor({
  label,
  initial,
  status: initialStatus,
}: {
  label: string;
  initial: PageInput;
  status: PublishStatus | null;
}) {
  const toast = useToast();
  const [form, setForm] = useState(initial);
  const [loc, setLoc] = useState<"id" | "en">("id");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState(initialStatus);
  const [pending, start] = useTransition();
  const bodyKey = loc === "id" ? "bodyId" : "bodyEn";

  function submit(intent: Intent) {
    const payload = { ...form, intent };
    const local = validatePage(payload);
    const done = (errs: FieldErrors) => {
      setErrors(errs);
      const keys = Object.keys(errs);
      if (keys.some((k) => k === "title.id" || k === "bodyId")) setLoc("id");
      else if (keys.length) setLoc("en");
    };
    if (!local.ok) return done(local.errors);
    start(async () => {
      const res = await savePage(payload);
      if (!res.ok) return done(res.errors);
      setErrors({});
      setStatus(res.status);
      toast(res.status === "draft" ? "Draft saved" : "Page published");
    });
  }

  return (
    <div>
      <Link href="/admin/pages" className="text-sm text-mu hover:text-tx">
        ← Pages
      </Link>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {label}
        </h1>
        <div className="flex items-center gap-2">
          {status && <StatusBadge status={status} publishedAt={new Date(0)} />}
          {status === "published" && (
            <a
              href={`/id/${form.key}`}
              target="_blank"
              rel="noopener"
              className="text-sm font-medium text-prt hover:underline"
            >
              View ↗
            </a>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-6">
        <FormError message={errors._form} />
        <LocaleTabs
          value={loc}
          onChange={setLoc}
          errors={{
            id: Boolean(errors["title.id"] || errors.bodyId),
            en: Boolean(errors["title.en"] || errors.bodyEn),
          }}
        />
        <FormSection title={loc === "id" ? "Bahasa Indonesia" : "English"}>
          <TextField
            label="Title"
            required={loc === "id"}
            value={form.title[loc]}
            onChange={(e) => {
              setForm({
                ...form,
                title: { ...form.title, [loc]: e.target.value },
              });
              setErrors(({ [`title.${loc}`]: _, ...rest }) => rest);
            }}
            error={errors[`title.${loc}`]}
          />
          <Field
            label="Content"
            required={loc === "id"}
            error={errors[bodyKey]}
          >
            {({ describedBy, invalid }) => (
              <RichTextEditor
                key={loc}
                label={`${label} content`}
                value={(form[bodyKey] as TiptapDoc | null) ?? null}
                onChange={(doc) => {
                  setForm((f) => ({ ...f, [bodyKey]: doc }));
                  setErrors(({ [bodyKey]: _, ...rest }) => rest);
                }}
                invalid={invalid}
                describedBy={describedBy}
              />
            )}
          </Field>
        </FormSection>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => submit("publish")} disabled={pending}>
            {pending ? "Saving…" : "Publish"}
          </Button>
          <Button
            variant="outline"
            onClick={() => submit("draft")}
            disabled={pending}
          >
            {status === "published" ? "Unpublish to draft" : "Save draft"}
          </Button>
        </div>
      </div>
    </div>
  );
}
