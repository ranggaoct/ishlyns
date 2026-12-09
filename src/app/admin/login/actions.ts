"use server";

import { z } from "zod";
import { providerList, signIn } from "@/lib/auth";
import { callbackSchema } from "@/lib/auth/callback";

const input = z.object({
  provider: z.enum(providerList.map((p) => p.id) as [string, ...string[]]),
  callbackUrl: callbackSchema,
});

export async function signInWith(formData: FormData) {
  const parsed = input.safeParse({
    provider: formData.get("provider"),
    callbackUrl: formData.get("callbackUrl") ?? "/admin",
  });
  if (!parsed.success) throw new Error("Unknown sign-in provider");
  await signIn(parsed.data.provider, { redirectTo: parsed.data.callbackUrl });
}
