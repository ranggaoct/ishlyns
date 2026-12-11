import { connection } from "next/server";
import { ApiConnections } from "@/components/admin/api-connections";
import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import { SettingsForm } from "@/components/admin/settings-form";
import { adminGetSettings } from "@/lib/db/queries/admin";
import { SOCIALS } from "@/lib/validation/admin";

export const metadata = { title: "Brand and settings" };

// Admin pages always render per request with fresh rows.
export const instant = false;

export default async function SettingsPage() {
  await connection();
  const s = await adminGetSettings();
  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Brand"
        title="Brand and settings"
        description="Changes apply to the public site on the next page load. No deploy needed."
      />
      <SettingsForm
        initial={{
          siteName: s?.siteName ?? "Rangkai",
          tagline: { id: s?.taglineId ?? "", en: s?.taglineEn ?? "" },
          logoUrl: s?.logoBlobUrl ?? "",
          brandHex: s?.brandHex ?? "#5B4BFF",
          headingFont: (s?.headingFont as "geist") ?? "geist",
          defaultTheme: s?.defaultTheme ?? "system",
          defaultLocale: s?.defaultLocale ?? "detect",
          socials: Object.fromEntries(
            SOCIALS.map((k) => [k, s?.socials?.[k] ?? ""]),
          ) as Record<(typeof SOCIALS)[number], string>,
          contactEmail: s?.contactEmail ?? "",
          ga4Id: s?.ga4Id ?? "",
          searchConsoleTag: s?.searchConsoleTag ?? "",
        }}
      />
      <ApiConnections />
    </AdminPage>
  );
}
