"use client";

import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/mono-label";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { emptyProductInput } from "@/lib/admin/product-input";
import { formatPrice } from "@/lib/format";
import type { ProductInput } from "@/lib/validation/admin";
import { ProductDrawer } from "./product-drawer";
import { LangBadges, StatusBadge, type PublishStatus } from "./status-badge";

export type ProductRow = {
  id: string;
  clicks: number;
  input: ProductInput;
  status: PublishStatus;
  publishedAt: string | null;
};

export const TYPE_LABEL: Record<string, string> = {
  template: "Template",
  app: "App",
  ebook: "Ebook",
  saas: "SaaS",
};
export const PLATFORM_LABEL: Record<string, string> = {
  lynk: "Lynk.id",
  gumroad: "Gumroad",
  whop: "Whop",
  affiliate: "Affiliate link",
  other: "Other",
};

export function ProductsManager({
  rows,
  header,
  filters,
  filtered,
}: {
  rows: ProductRow[];
  header: ReactNode;
  filters: ReactNode;
  filtered: boolean;
}) {
  const toast = useToast();
  // null = closed; otherwise the product being edited (no id = new).
  const [editing, setEditing] = useState<ProductInput | null>(null);
  const [drawerKey, setDrawerKey] = useState(0);
  const [highlight, setHighlight] = useState<string | null>(null);

  const open = (input: ProductInput) => {
    setEditing(input);
    setDrawerKey((k) => k + 1);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {header}
        <Button onClick={() => open(emptyProductInput())}>+ New product</Button>
      </div>
      <div className="mt-8">{filters}</div>

      {rows.length === 0 ? (
        <EmptyState
          className="mt-6"
          title={
            filtered ? "No products match these filters" : "No products yet"
          }
        >
          <button
            type="button"
            onClick={() => open(emptyProductInput())}
            className="min-h-11 font-medium text-prt underline underline-offset-4"
          >
            Add a new product
          </button>
        </EmptyState>
      ) : (
        <div className="relative mt-6 overflow-x-auto rounded-card border border-bd">
          <table className="w-full min-w-[900px] text-left text-sm">
            <caption className="sr-only">Products</caption>
            <thead className="bg-sf text-mu">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  <span className="sr-only">Image</span>
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Name
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Languages
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Type
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Price
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Checkout
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Buy clicks
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bd">
              {rows.map((r) => {
                const p = r.input;
                return (
                  <tr
                    key={r.id}
                    className={
                      highlight === r.id ? "bg-soft/60" : "hover:bg-sf/50"
                    }
                  >
                    <td className="px-4 py-3">
                      {p.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail
                        <img
                          src={p.images[0].url}
                          alt=""
                          className="size-11 rounded-lg object-cover"
                        />
                      ) : (
                        <span className="block size-11 rounded-lg bg-soft dot-grid" />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{p.name.id}</p>
                      <p className="font-mono text-xs text-mu">/{p.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <LangBadges
                        id={p.languages.includes("id")}
                        en={p.languages.includes("en")}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="brand">{TYPE_LABEL[p.type]}</Badge>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {p.price
                        ? formatPrice(
                            Number(p.price),
                            p.currency ?? "IDR",
                            "en",
                          )
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {PLATFORM_LABEL[p.platform ?? "other"]}
                      {p.isAffiliate && (
                        <span className="ml-1 text-mu">(affiliate)</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={r.status}
                        publishedAt={
                          r.publishedAt ? new Date(r.publishedAt) : null
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {r.clicks.toLocaleString("en")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => open(p)}
                        aria-label={`Edit ${p.name.id}`}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ProductDrawer
        key={drawerKey}
        initial={editing}
        onClose={() => setEditing(null)}
        onSaved={(id, status, isNew) => {
          setEditing(null);
          setHighlight(id);
          toast(
            isNew
              ? status === "draft"
                ? "Product saved as a draft"
                : "Product published"
              : "Product updated",
          );
        }}
      />
    </div>
  );
}
