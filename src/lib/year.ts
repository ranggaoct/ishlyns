import { cacheLife } from "next/cache";

/** Current year for the copyright line; cached so pages stay static. */
export async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
