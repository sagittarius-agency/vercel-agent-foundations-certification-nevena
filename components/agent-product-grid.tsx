"use client";

import Image from "next/image";
import { formatPrice } from "@/lib/format";
import type { SearchProductsToolInvocation } from "@/lib/agent";

interface AgentProductGridProps {
  invocation: SearchProductsToolInvocation;
  onSelectProduct: (product: { idOrSlug: string; name: string }) => void;
}

export function AgentProductGrid({
  invocation,
  onSelectProduct,
}: AgentProductGridProps) {
  if (
    invocation.state === "input-streaming" ||
    invocation.state === "input-available"
  ) {
    const query = invocation.input?.query;
    const category = invocation.input?.category;
    const label = query
      ? `Searching for "${query}"${category ? ` in ${category}` : ""}…`
      : category
        ? `Loading ${category}…`
        : "Searching the catalog…";
    return (
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-3"
          aria-hidden
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-md border border-border bg-card"
            >
              <div className="aspect-square animate-pulse bg-secondary" />
              <div className="space-y-2 p-2">
                <div className="h-3 w-3/4 animate-pulse rounded bg-secondary" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-secondary" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (invocation.state !== "output-available") return null;

  const output = invocation.output;
  if (!output) return null;

  if ("error" in output && output.error) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        {output.error}
      </div>
    );
  }

  if (!output.products?.length) {
    return (
      <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        No matching products.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {output.count} result{output.count === 1 ? "" : "s"}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {output.products.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() =>
              onSelectProduct({ idOrSlug: p.slug ?? p.id, name: p.name })
            }
            className="group flex flex-col overflow-hidden rounded-md border border-border bg-card text-left transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="relative aspect-square bg-secondary">
              {p.image && (
                <Image
                  src={p.image}
                  alt={p.name}
                  fill
                  sizes="(min-width: 768px) 200px, 50vw"
                  className="object-cover transition-transform group-hover:scale-105"
                />
              )}
            </div>
            <div className="space-y-0.5 p-2">
              <p className="line-clamp-1 text-sm font-medium text-foreground">
                {p.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatPrice(p.price, p.currency)}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
