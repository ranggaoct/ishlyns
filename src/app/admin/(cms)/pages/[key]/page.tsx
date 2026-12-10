import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/page-header";
import { PageEditor } from "@/components/admin/page-editor";
import { adminGetPage } from "@/lib/db/queries/admin";
import { isPageKey, PAGE_LABELS } from "@/lib/pages";

export const metadata = { title: "Edit page" };

// Admin pages always render per request with fresh rows.
export const instant = false;

export default async function EditPage({
  params,
}: PageProps<"/admin/pages/[key]">) {
  await connection();
  const { key } = await params;
  if (!isPageKey(key)) notFound();
  const page = await adminGetPage(key);

  return (
    <AdminPage>
      <PageEditor
        label={PAGE_LABELS[key]}
        status={page?.status ?? null}
        initial={{
          key,
          intent: "draft",
          title: { id: page?.titleId ?? "", en: page?.titleEn ?? "" },
          bodyId: page?.bodyJsonId ?? null,
          bodyEn: page?.bodyJsonEn ?? null,
        }}
      />
    </AdminPage>
  );
}
