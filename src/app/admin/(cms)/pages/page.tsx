import { connection } from "next/server";
import Link from "next/link";
import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import {
  formatAdminDate,
  LangBadges,
  StatusBadge,
} from "@/components/admin/status-badge";
import { buttonClasses } from "@/components/ui/button";
import { adminListPages } from "@/lib/db/queries/admin";
import { PAGE_KEYS, PAGE_LABELS } from "@/lib/pages";

export const metadata = { title: "Pages" };

// Admin pages always render per request with fresh rows.
export const instant = false;

export default async function PagesPage() {
  await connection();
  const rows = await adminListPages();
  const byKey = new Map(rows.map((r) => [r.key, r]));

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Brand and legal"
        title="Pages"
        description="AdSense review expects About, Contact, Privacy, Terms and Disclaimer published in both languages."
      />
      <div className="relative mt-8 overflow-x-auto rounded-card border border-bd">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Pages</caption>
          <thead className="bg-sf text-mu">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Page
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Languages
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Updated
              </th>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bd">
            {PAGE_KEYS.map((key) => {
              const p = byKey.get(key);
              return (
                <tr key={key} className="hover:bg-sf/50">
                  <td className="px-4 py-3">
                    <p className="font-medium">{PAGE_LABELS[key]}</p>
                    <p className="font-mono text-xs text-mu">/{key}</p>
                  </td>
                  <td className="px-4 py-3">
                    <LangBadges
                      id={Boolean(p?.bodyHtmlId)}
                      en={Boolean(p?.bodyHtmlEn && p.titleEn)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    {p ? (
                      <StatusBadge
                        status={p.status}
                        publishedAt={p.updatedAt}
                      />
                    ) : (
                      "Not created"
                    )}
                  </td>
                  <td className="px-4 py-3 text-mu">
                    {formatAdminDate(p?.updatedAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/pages/${key}`}
                      className={buttonClasses({
                        variant: "outline",
                        size: "sm",
                      })}
                      aria-label={`Edit ${PAGE_LABELS[key]}`}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminPage>
  );
}
