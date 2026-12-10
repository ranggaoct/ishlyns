import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export function Logo({
  name = "Rangkai",
  logoUrl,
  className,
}: {
  name?: string;
  /** Uploaded logo (WebP). Falls back to the brand-coloured mark. */
  logoUrl?: string | null;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full pr-2 text-[17px] font-semibold tracking-tight",
        className,
      )}
    >
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- tiny logo; next/image adds no value at 28px
        <img
          src={logoUrl}
          alt=""
          width={28}
          height={28}
          className="size-7 rounded-[9px] object-contain"
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid size-7 place-items-center rounded-[9px] bg-pr text-white"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M2 3.5h6.5a2.5 2.5 0 0 1 0 5H5l4.5 3.5M2 3.5v8.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
      {name}
    </Link>
  );
}
