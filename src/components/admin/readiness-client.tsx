"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { runReadinessNow, saveAdsenseAccount } from "@/lib/actions/adsense";
import { PUBLISHER_ID_RE } from "@/lib/adsense/ads-txt";
import { SelectField, TextField } from "./fields";

export function RunChecksButton({
  label = "Run check again",
}: {
  label?: string;
}) {
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await runReadinessNow();
          toast(
            res.ok ? (res.message ?? "Done.") : (res.errors._form ?? "Failed."),
            res.ok ? "success" : "error",
          );
        })
      }
    >
      {pending ? "Checking…" : label}
    </Button>
  );
}

type Account = {
  publisherId: string;
  adsenseStatus: "not_applied" | "pending" | "approved" | "rejected";
  cmpEnabled: boolean;
};

export function AdsenseAccountForm({ initial }: { initial: Account }) {
  const toast = useToast();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const idOk = !v.publisherId || PUBLISHER_ID_RE.test(v.publisherId);

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!idOk) {
          setError(
            "Use ca-pub- followed by 16 digits, e.g. ca-pub-1234567890123456",
          );
          return;
        }
        start(async () => {
          const res = await saveAdsenseAccount(v);
          if (res.ok) {
            setError(undefined);
            const run = await runReadinessNow();
            toast(
              run.ok
                ? "Saved. Checks updated."
                : "Saved, but the checks didn't run.",
              run.ok ? "success" : "error",
            );
          } else {
            setError(res.errors.publisherId);
            toast(
              res.errors._form ?? res.errors.publisherId ?? "Not saved.",
              "error",
            );
          }
        });
      }}
    >
      <TextField
        label="Publisher ID"
        name="publisherId"
        value={v.publisherId}
        placeholder="ca-pub-0000000000000000"
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => {
          setV({ ...v, publisherId: e.target.value.trim() });
          setError(undefined);
        }}
        onBlur={() => !idOk && setError("Use ca-pub- followed by 16 digits")}
        error={error}
        hint="AdSense › Account › Settings › Account information. Used for the head snippet and /ads.txt."
      />
      <SelectField
        label="AdSense status"
        value={v.adsenseStatus}
        onChange={(e) =>
          setV({
            ...v,
            adsenseStatus: e.target.value as Account["adsenseStatus"],
          })
        }
        hint="Ads only render once this is Approved."
      >
        <option value="not_applied">Not applied</option>
        <option value="pending">Pending review</option>
        <option value="approved">Approved</option>
        <option value="rejected">Not approved</option>
      </SelectField>
      <div id="consent" className="scroll-mt-8 rounded-xl border border-bd p-4">
        <Switch
          checked={v.cmpEnabled}
          onChange={(cmpEnabled) => setV({ ...v, cmpEnabled })}
          label="Consent for EEA, UK and Switzerland"
          description="Ads and analytics storage start as denied there until Google's certified CMP records a choice. Publish a GDPR message in AdSense › Privacy & messaging."
        />
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving and checking…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
