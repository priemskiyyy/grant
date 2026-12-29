import type { Context } from "hono";
import { getCookie } from "hono/cookie";

/** Who is asking. This example believes a cookie, or the header that the phone sends, so that you can be anybody. Yours asks its session. */
export const getPerson = (context: Context) =>
  getCookie(context, "person") ?? context.req.header("x-person") ?? null;
