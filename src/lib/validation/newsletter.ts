import { z } from "zod";

export const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email())
    .pipe(z.string().max(254)),
  consent: z.literal("on", { error: "consentRequired" }),
  locale: z.enum(["id", "en"]).catch("id"),
  // Honeypot: real people never fill this hidden field.
  website: z.string().max(0).optional().or(z.literal("")),
});

export type NewsletterState = {
  status: "idle" | "success" | "already" | "error";
  message?: "invalid" | "consentRequired" | "rateLimited" | "error";
};
