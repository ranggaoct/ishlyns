import Link from "next/link";
import { connection } from "next/server";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import {
  AdsenseAccountForm,
  RunChecksButton,
} from "@/components/admin/readiness-client";
import { ScoreRing } from "@/components/admin/score-ring";
import { formatAdminDate } from "@/components/admin/status-badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/mono-label";
import { ADSENSE_STATUS_LABEL } from "@/lib/adsense/placements";
import { adminGetSettings } from "@/lib/db/queries/admin";
import type { ReadinessCheck } from "@/lib/db/schema";
import { listReadiness } from "@/lib/readiness/run";
import { blockingPassed, scoreOf, type CheckKey } from "@/lib/readiness/rules";

export const metadata = { title: "AdSense readiness" };

export const instant = false;

const LABELS: Record<CheckKey, string> = {
  required_pages: "Required pages",
  content_volume: "Content volume",
  thin_pages: "No thin pages",
  under_construction: "Nothing under construction",
  navigation: "Navigation",
  publisher_verification: "Publisher verification",
  ads_txt: "ads.txt",
  consent: "Consent (CMP)",
  sitemap_robots: "Sitemap and robots.txt",
  speed_layout: "Speed and layout",
  copied_content: "Copied content",
};
const ORDER = Object.keys(LABELS) as CheckKey[];

const STATUS_TONE = { pass: "ok", warning: "warn", fail: "error" } as const;
const STATUS_TEXT = { pass: "Pass", warning: "Warning", fail: "Fail" } as const;

function Chip({ label, check }: { label: string; check?: ReadinessCheck }) {
  const s = check?.status;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-bd px-3 py-1.5 text-sm">
      <span
        aria-hidden="true"
        className={
          s === "pass"
            ? "size-2 rounded-full bg-ok"
            : s === "fail"
              ? "size-2 rounded-full bg-er"
              : "size-2 rounded-full bg-wa"
        }
      />
      {label}:{" "}
      <span className="font-medium">{s ? STATUS_TEXT[s] : "Not checked"}</span>
    </span>
  );
}

export default async function ReadinessPage({
  searchParams,
}: PageProps<"/admin/readiness">) {
  await connection();
  const sp = await searchParams;
  const filter = ["fail", "warning", "pass"].includes(String(sp.status))
    ? String(sp.status)
    : "";
  const [rows, settings] = await Promise.all([
    listReadiness(),
    adminGetSettings(),
  ]);
  const checks = [...rows].sort(
    (a, b) =>
      ORDER.indexOf(a.checkKey as CheckKey) -
      ORDER.indexOf(b.checkKey as CheckKey),
  );
  const byKey = new Map(checks.map((c) => [c.checkKey, c]));
  const score = scoreOf(checks);
  const ready = blockingPassed(checks);
  const blockingFails = checks.filter(
    (c) => c.kind === "blocking" && c.status !== "pass",
  ).length;
  const warnings = checks.filter(
    (c) => c.kind === "warning" && c.status !== "pass",
  ).length;
  const lastRun = checks.reduce<Date | null>(
    (d, c) => (!d || c.checkedAt > d ? c.checkedAt : d),
    null,
  );
  const shown = filter ? checks.filter((c) => c.status === filter) : checks;
  const count = (s: string) => checks.filter((c) => c.status === s).length;

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="AdSense"
        title="AdSense readiness"
        description="Checks your site against what AdSense review looks for. Word-count thresholds are our own guardrails, not Google rules."
        actions={
          <>
            <RunChecksButton
              label={checks.length ? "Run check again" : "Run checks"}
            />
            {ready ? (
              <a
                href="https://www.google.com/adsense/"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: "primary" })}
              >
                Request AdSense review ↗
              </a>
            ) : (
              <button
                type="button"
                disabled
                aria-describedby="review-why"
                className={buttonClasses({
                  variant: "primary",
                  className: "cursor-not-allowed opacity-50",
                })}
              >
                Request AdSense review
              </button>
            )}
          </>
        }
      />

      {!checks.length ? (
        <EmptyState className="mt-8" title="No checks run yet">
          <p className="text-mu">
            Run the checks to see your score. They also run every day at 02:00
            UTC.
          </p>
        </EmptyState>
      ) : (
        <section className="mt-8 flex flex-col gap-6 rounded-card border border-bd bg-sf p-6 sm:flex-row sm:items-center">
          <ScoreRing score={score} total={checks.length} />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold">
              {ready
                ? "All blocking checks pass. You can request a review."
                : `${blockingFails} blocking check${blockingFails === 1 ? "" : "s"} to fix before you apply.`}
            </p>
            <p id="review-why" className="mt-1 text-mu">
              {warnings} warning{warnings === 1 ? "" : "s"}
              {ready
                ? ""
                : " · Request AdSense review unlocks when every blocking check passes"}{" "}
              · Last checked {formatAdminDate(lastRun)} (WIB)
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip
                label="Head snippet"
                check={byKey.get("publisher_verification")}
              />
              <Chip label="ads.txt" check={byKey.get("ads_txt")} />
              <Badge
                tone={settings.adsenseStatus === "approved" ? "ok" : "warn"}
                className="self-center"
              >
                {ADSENSE_STATUS_LABEL[settings.adsenseStatus]}
              </Badge>
            </div>
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <section aria-labelledby="checks-h" className="min-w-0">
          <h2 id="checks-h" className="sr-only">
            Checks
          </h2>
          <FilterBar
            basePath="/admin/readiness"
            param="status"
            current={filter}
            options={[
              { value: "", label: `All ${checks.length}` },
              { value: "fail", label: `Fail ${count("fail")}` },
              { value: "warning", label: `Warning ${count("warning")}` },
              { value: "pass", label: `Pass ${count("pass")}` },
            ]}
          />
          {/* Focusable so keyboard users can scroll it on narrow screens. */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Readiness checks"
            className="relative mt-4 overflow-x-auto rounded-card border border-bd focus-visible:outline-2 focus-visible:outline-prt"
          >
            <table className="w-full min-w-[620px] text-left text-sm">
              <caption className="sr-only">Readiness checks</caption>
              <thead className="bg-sf text-mu">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Check
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Detail
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Fix</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bd">
                {shown.map((c) => {
                  const fix = c.fixUrl;
                  const external = fix?.startsWith("http");
                  return (
                    <tr key={c.checkKey} className="align-top">
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[c.status]}>
                          {STATUS_TEXT[c.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">
                          {LABELS[c.checkKey as CheckKey] ?? c.checkKey}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-mu uppercase">
                          {c.kind}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-mu">{c.detail}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {fix && c.status !== "pass" ? (
                          external ? (
                            <a
                              href={fix}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonClasses({
                                variant: "outline",
                                size: "sm",
                              })}
                            >
                              Fix ↗
                              <span className="sr-only">
                                : {LABELS[c.checkKey as CheckKey]}
                              </span>
                            </a>
                          ) : (
                            <Link
                              href={fix}
                              className={buttonClasses({
                                variant: "outline",
                                size: "sm",
                              })}
                            >
                              Fix
                              <span className="sr-only">
                                : {LABELS[c.checkKey as CheckKey]}
                              </span>
                            </Link>
                          )
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
                {!shown.length && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-mu">
                      {checks.length
                        ? "No checks with this status."
                        : "Run the checks to fill this table."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section
          id="publisher"
          aria-labelledby="publisher-h"
          className="scroll-mt-8 self-start rounded-card border border-bd p-6"
        >
          <h2 id="publisher-h" className="text-lg font-semibold">
            AdSense account
          </h2>
          <p className="mt-1 mb-5 text-sm text-mu">
            Saving re-runs the checks.{" "}
            <a
              className="text-prt underline"
              href="/ads.txt"
              target="_blank"
              rel="noopener"
            >
              View /ads.txt ↗
            </a>
          </p>
          <AdsenseAccountForm
            initial={{
              publisherId: settings.publisherId ?? "",
              adsenseStatus: settings.adsenseStatus,
              cmpEnabled: settings.cmpEnabled,
            }}
          />
        </section>
      </div>
    </AdminPage>
  );
}
