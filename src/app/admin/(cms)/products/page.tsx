import { connection } from "next/server";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import { ProductsManager } from "@/components/admin/products-manager";
import { productToInput } from "@/lib/admin/product-input";
import { adminListProducts } from "@/lib/db/queries/admin";
import { PRODUCT_TYPES } from "@/lib/validation/admin";

export const metadata = { title: "Products" };

// Admin pages always render per request with fresh rows.
export const instant = false;

export default async function ProductsPage({
  searchParams,
}: PageProps<"/admin/products">) {
  await connection();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const type = PRODUCT_TYPES.find((x) => x === sp.type);
  const rows = await adminListProducts({ q, type });

  return (
    <AdminPage>
      <ProductsManager
        filtered={Boolean(q || type)}
        header={
          <AdminPageHeader
            eyebrow="Catalog"
            title="Products"
            description="Templates, ebooks, apps and SaaS. Checkout happens on the platform you link."
          />
        }
        filters={
          <FilterBar
            basePath="/admin/products"
            param="type"
            current={type ?? ""}
            q={q}
            searchLabel="Search products"
            options={[
              { value: "", label: "All" },
              { value: "template", label: "Templates" },
              { value: "app", label: "Apps" },
              { value: "ebook", label: "Ebooks" },
              { value: "saas", label: "SaaS" },
            ]}
          />
        }
        rows={rows.map(({ product, clicks }) => ({
          id: product.id,
          clicks,
          input: productToInput(product),
          status: product.status,
          publishedAt: product.publishedAt?.toISOString() ?? null,
        }))}
      />
    </AdminPage>
  );
}
