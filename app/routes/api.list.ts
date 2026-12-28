import { subscribeBackInStock, subscribeToList } from "~/lib/klaviyo";

import type { Route } from "./+types/api.list";

const FAILED = {
  ok: false as const,
  message: "We could not save this just now. Please write to hello@ellavoir.com.",
};

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false as const, message: "Please enter a valid email address." };
  }
  // A sold-out piece: Klaviyo writes to the client when this variant returns.
  const variant = String(form.get("variant") ?? "");
  try {
    const saved = variant.startsWith("gid://shopify/ProductVariant/")
      ? await subscribeBackInStock(email, variant)
      : await subscribeToList(email, "Ellavoir site");
    return saved ? { ok: true as const } : FAILED;
  } catch (error) {
    console.error("Ellavoir List", error);
    return FAILED;
  }
}

export function loader() {
  throw new Response("Not Found", { status: 404 });
}
