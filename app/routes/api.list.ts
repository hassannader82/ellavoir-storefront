import { gql } from "@shopify/hydrogen";

import { storefrontClientContext } from "~/lib/storefront";

import type { Route } from "./+types/api.list";

const JOIN_LIST = gql(`
  mutation JoinList($input: CustomerCreateInput!) {
    customerCreate(input: $input) {
      customer {
        id
      }
      customerUserErrors {
        code
        message
      }
    }
  }
`);

/** A long random password: the client never uses it; it only lets Shopify record the subscription. */
function randomPassword() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return `Ev-${Array.from(bytes, (byte) => byte.toString(36).padStart(2, "0")).join("")}`;
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  // When set, the client asked to hear when this piece returns. Shopify shows it on the customer.
  const waitingFor = String(form.get("product") ?? "").trim().slice(0, 80);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false as const, message: "Please enter a valid email address." };
  }
  try {
    const storefrontClient = context.get(storefrontClientContext);
    const { data } = await storefrontClient.graphql(JOIN_LIST, {
      variables: {
        input: {
          email,
          password: randomPassword(),
          acceptsMarketing: true,
          ...(waitingFor ? { lastName: `Waiting for ${waitingFor}` } : {}),
        },
      },
    });
    const errors = data?.customerCreate?.customerUserErrors ?? [];
    // An address already with us is welcome on the list too.
    if (data?.customerCreate?.customer || errors.some((error) => error.code === "TAKEN")) {
      return { ok: true as const };
    }
    console.error("Ellavoir List", errors);
  } catch (error) {
    console.error("Ellavoir List", error);
  }
  return {
    ok: false as const,
    message: "We could not add you just now. Please write to hello@ellavoir.com.",
  };
}

export function loader() {
  throw new Response("Not Found", { status: 404 });
}
