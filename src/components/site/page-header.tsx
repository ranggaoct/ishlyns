import type { ReactNode } from "react";

export function PageHeader({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string | null;
  children?: ReactNode;
}) {
  return (
    <header className="mx-auto max-w-6xl px-5 pt-12 pb-8 sm:px-6 sm:pt-16">
      <h1 className="text-[clamp(2.25rem,5vw,3.75rem)] leading-none font-semibold tracking-[-0.04em]">
        {title}
      </h1>
      {sub && <p className="mt-4 max-w-2xl text-lg text-mu">{sub}</p>}
      {children && <div className="mt-8">{children}</div>}
    </header>
  );
}
