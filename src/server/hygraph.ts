import { GraphQLClient } from "graphql-request";

const ENDPOINT =
  process.env.HYGRAPH_ENDPOINT ||
  "https://api-ap-south-1.hygraph.com/v2/clefu7dgi02r601up2w9175vf/master";

const RETRY_DELAYS = [500, 1000, 2000, 4000];

const errorMessages = (error: any): string[] => {
  let errors = error?.response?.errors;
  // Some refusals arrive as plain text that still has to be parsed.
  if (!errors && typeof error?.response?.body === "string") {
    try {
      errors = JSON.parse(error.response.body).errors;
    } catch {
      // Not JSON, so there is no message to show.
    }
  }
  return (Array.isArray(errors) ? errors : []).map((e: any) =>
    String(e?.message ?? "")
  );
};

/** All of Hygraph's own messages in one string, for matching and logging. */
export const hygraphMessage = (error: any) => errorMessages(error).join("; ");

// Hygraph's plan limits how many requests can run at the same moment. A
// refused request did nothing, so it is safe to send again after a pause.
const isBusy = (error: any) => {
  const refused =
    error?.response?.status === 429 ||
    /too many requests|concurrent operations limit/i.test(
      hygraphMessage(error)
    );
  const data = error?.response?.data;
  const didNothing = !data || Object.keys(data).every((k) => data[k] == null);
  return refused && didNothing;
};

/** Sends one request to Hygraph. Without a token it can only read live content. */
export async function hygraph<T = any>(
  query: string,
  variables: Record<string, unknown> = {},
  token?: string
): Promise<T> {
  const client = new GraphQLClient(ENDPOINT, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  for (let attempt = 0; ; attempt++) {
    try {
      return await client.request<T>(query, variables);
    } catch (error) {
      if (attempt >= RETRY_DELAYS.length || !isBusy(error)) throw error;
      await new Promise((resolve) =>
        setTimeout(resolve, RETRY_DELAYS[attempt] * (1 + Math.random() * 0.3))
      );
    }
  }
}

/** True until scripts/setup-admin.mjs has added this model or field. */
export const isNotSetUp = (error: any, name: string) =>
  errorMessages(error).some((m) =>
    m.includes(`field '${name}' is not defined`)
  );
