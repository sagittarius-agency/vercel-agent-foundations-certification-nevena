"use client";

import type { CategoriesToolInvocation } from "@/lib/agent";

interface AgentCategoriesProps {
  invocation: CategoriesToolInvocation;
  onSelectCategory: (category: { slug: string; name: string }) => void;
}

export function AgentCategories({
  invocation,
  onSelectCategory,
}: AgentCategoriesProps) {
  if (
    invocation.state === "input-streaming" ||
    invocation.state === "input-available"
  ) {
    return (
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Loading categories…
        </p>
        <div className="flex flex-wrap gap-2" aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              className="h-7 w-20 animate-pulse rounded-full bg-secondary"
            />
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

  if (!output.categories?.length) {
    return (
      <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        No categories available.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Browse by category
      </p>
      <div className="flex flex-wrap gap-2">
        {output.categories.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => onSelectCategory({ slug: c.slug, name: c.name })}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{c.name}</span>
            <span className="text-muted-foreground group-hover:text-background">
              {c.productCount}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
