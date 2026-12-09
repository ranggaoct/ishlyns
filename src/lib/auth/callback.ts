import { z } from "zod";

/** Only same-site admin paths are allowed as a post-login destination. */
export const callbackSchema = z
  .string()
  .regex(/^\/admin(\/[\w\-/?=&%.]*)?$/)
  .catch("/admin");

export function safeCallback(value: unknown): string {
  return callbackSchema.parse(value);
}
