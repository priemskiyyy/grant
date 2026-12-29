import type { z } from "zod";

/** One request to the server. When that did not work, it throws a sentence for the person who pressed the button. */
export const send = async (method: string, path: string, body?: unknown) => {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  }).catch(() => {
    throw new Error("The server did not answer.");
  });

  // Rare, because the button knew it before. Somebody was faster, or the screen pretends.
  if (!response.ok) {
    throw new Error("The server said no.");
  }
};

export const load = async <Body>(
  path: string,
  schema: z.ZodType<Body>,
): Promise<Body> => {
  const response = await fetch(`/api${path}`);

  if (!response.ok) {
    throw new Error(`The server answered with ${response.status}.`);
  }

  return schema.parse(await response.json());
};
