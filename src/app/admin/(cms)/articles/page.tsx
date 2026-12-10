import { connection } from "next/server";
import Link from "next/link";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import {
  formatAdminDate,
  LangBadges,
  StatusBadge,
} from "@/components/admin/status-badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { adminListArticles } from "@/lib/db/queries/admin";

export const metadata = { title: "Articles" };

// Admin pages always render per request with fresh rows.
export const instant = false;

const STATUSES = ["published", "scheduled", "draft"] as const;

export default async function ArticlesPage({
  searchParams,
}: PageProps<"/admin/articles">) {
  await connection();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const status = STATUSES.find((s) => s === sp.status);
  const rows = await adminListArticles({ q, status });

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Content"
        title="Articles"
        description="Guides and reviews in Bahasa Indonesia and English. English is optional per article."
        actions={
          <Link href="/admin/articles/new" className={buttonClasses()}>
            + New article
          </Link>
        }
      />
      <div className="mt-8">
        <FilterBar
          basePath="/admin/articles"
          param="status"
          current={status ?? ""}
          q={q}
          searchLabel="Search articles"
          options={[
            { value: "", label: "All" },
            { value: "published", label: "Published" },
            { value: "scheduled", label: "Scheduled" },
            { value: "draft", label: "Drafts" },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          className="mt-6"
          title={q || status ? "No articles match" : "No articles yet"}
        >
          <Link
            href="/admin/articles/new"
            className={buttonClasses({ variant: "outline" })}
          >
            Write a new article
          </Link>
        </EmptyState>
      ) : (
        <div className="relative mt-6 overflow-x-auto rounded-card border border-bd">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Articles</caption>
            <thead className="bg-sf text-mu">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Title
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Languages
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Words (ID)
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Publish date
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bd">
              {rows.map((a) => (
                <tr key={a.id} className="align-top hover:bg-sf/50">
                  <td className="px-4 py-3">
                    <p className="font-medium">{a.titleId}</p>
                    {a.titleEn && <p className="mt-0.5 text-mu">{a.titleEn}</p>}
                    <p className="mt-1 font-mono text-xs text-mu">
                      {a.categoryName ?? a.categoryNameId ?? "Uncategorised"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <LangBadges id en={a.hasEn} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      status={a.status}
                      publishedAt={a.publishedAt}
                    />
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {a.wordCountId.toLocaleString("en")}
                    {a.wordCountId < 300 && (
                      <span className="ml-2 text-wa">thin</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-mu">
                    {formatAdminDate(a.publishedAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/articles/${a.id}`}
                      className={buttonClasses({
                        variant: "outline",
                        size: "sm",
                      })}
                      aria-label={`Edit ${a.titleId}`}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminPage>
  );
}
