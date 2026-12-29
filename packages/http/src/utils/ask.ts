import { HttpError } from "src/errors/HttpError";

type Question = {
  url: string;
  headers: { [name: string]: string };
  signal: AbortSignal;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
};

/** Asks the server once. Grant reads what comes back, and refuses what does not say who holds what. */
export const ask = async ({
  url,
  headers,
  signal,
  fetch,
}: Question): Promise<unknown> => {
  const response = await fetch(url, {
    headers: { accept: "application/json", ...headers },
    // A cache that keeps the rights keeps those that somebody lost.
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new HttpError(
      `The server answered with ${response.status}.`,
      response.status,
    );
  }

  // Not `json()`: a connection that is lost on the way is no wrong page.
  const text = await response.text();

  try {
    const answer: unknown = JSON.parse(text);

    return answer;
  } catch {
    throw new HttpError(
      "The server answered with something that is no JSON. Is it the page where people sign in?",
      response.status,
    );
  }
};
