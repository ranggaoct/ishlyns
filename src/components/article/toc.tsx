import type { TocItem } from "@/lib/content/doc";
import { cn } from "@/lib/cn";

export function Toc({
  items,
  title,
  className,
}: {
  items: TocItem[];
  title: string;
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <nav aria-label={title} className={className}>
      <p className="mono-label text-mu">{title}</p>
      <ol className="mt-3 space-y-0.5 border-l border-bd">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={cn(
                "-ml-px block border-l border-transparent py-1.5 text-sm leading-snug text-mu hover:border-prt hover:text-tx",
                item.level === 3 ? "pl-7" : "pl-4",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
