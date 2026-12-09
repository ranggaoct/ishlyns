import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/button";
import { MonoLabel } from "@/components/ui/mono-label";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-5 py-28 text-center">
      <MonoLabel>404</MonoLabel>
      <h1 className="mt-3 text-4xl font-semibold">
        Page not found · Halaman tidak ditemukan
      </h1>
      <Link href="/" className={buttonClasses({ className: "mt-8" })}>
        Home · Beranda
      </Link>
    </section>
  );
}
