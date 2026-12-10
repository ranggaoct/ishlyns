import type { ReactNode } from "react";

export function SectionHeader({
  title,
  sub,
  action,
  id,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-3xl font-semibold sm:text-4xl">
          {title}
        </h2>
        {sub && <p className="mt-2 text-[17px] text-mu">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
