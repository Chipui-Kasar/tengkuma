import { createHash, createHmac, timingSafeEqual } from "crypto";
import type { IncomingMessage } from "http";
import type { NextApiHandler, NextApiRequest, NextApiResponse } from "next";
import { hygraphMessage } from "./hygraph";

const COOKIE = "tk_admin";
const SESSION_DAYS = 7;
export const MIN_PASSWORD_LENGTH = 12;

const password = () => process.env.ADMIN_PASSWORD ?? "";
export const adminToken = () => process.env.HYGRAPH_TOKEN ?? "";

/** What is still missing before the admin page can be used. */
export const missingSettings = () => {
  const missing: string[] = [];
  if (password().length < MIN_PASSWORD_LENGTH) missing.push("ADMIN_PASSWORD");
  if (!adminToken()) missing.push("HYGRAPH_TOKEN");
  return missing;
};

const sha256 = (text: string) => createHash("sha256").update(text).digest();
// Hashing first gives both sides the same length, which timingSafeEqual needs.
const isSame = (a: string, b: string) => timingSafeEqual(sha256(a), sha256(b));

// The key mixes in the password, so changing it signs every browser out.
const sign = (expires: string) =>
  createHmac("sha256", adminToken())
    .update(`admin-session:${sha256(password()).toString("hex")}:${expires}`)
    .digest("hex");

const cookie = (value: string, maxAge: number) =>
  [
    `${COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${maxAge}`,
    ...(process.env.NODE_ENV === "production" ? ["Secure"] : []),
  ].join("; ");

export const sessionCookie = () => {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const expires = String(Date.now() + maxAge * 1000);
  return cookie(`${expires}.${sign(expires)}`, maxAge);
};
export const expiredCookie = () => cookie("", 0);

export const isPasswordCorrect = (attempt: unknown) =>
  typeof attempt === "string" && isSame(attempt, password());

export const isSignedIn = (
  req: IncomingMessage & { cookies: Partial<Record<string, string>> }
) => {
  if (missingSettings().length > 0) return false;
  const [expires, signature] = (req.cookies[COOKIE] ?? "").split(".");
  if (!expires || !signature || !isSame(signature, sign(expires))) return false;
  return Number(expires) > Date.now();
};

/** Blocks changes sent from any other website. */
export const isSameOrigin = (req: NextApiRequest) => {
  try {
    return new URL(req.headers.origin ?? "").host === req.headers.host;
  } catch {
    return false;
  }
};

/** An error whose message is written for the person using the admin page. */
export class AdminError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
    // Needed because the code is compiled to ES5, where Error loses the class.
    Object.setPrototypeOf(this, AdminError.prototype);
  }
}

const explain = (error: any): { status: number; message: string } => {
  if (error instanceof AdminError)
    return { status: error.status, message: error.message };
  const reason = hygraphMessage(error);
  if (/not unique/i.test(reason))
    return {
      status: 409,
      message: "That web address is already used by another post.",
    };
  if (/token verification failed/i.test(reason))
    return {
      status: 502,
      message:
        "HYGRAPH_TOKEN is not a valid token. In Hygraph, open Project settings > Access > Permanent Auth Tokens and copy the token itself, a long text that starts with eyJ.",
    };
  if (/not allowed|permission|unauthori[sz]ed|token/i.test(reason))
    return {
      status: 502,
      message: `Hygraph refused this. Check what the HYGRAPH_TOKEN is allowed to do. (${reason})`,
    };
  if (/is not defined/i.test(reason))
    return {
      status: 502,
      message: "Hygraph is missing a field. Run scripts/setup-admin.mjs once.",
    };
  if (reason)
    return { status: 502, message: `Hygraph could not do this: ${reason}` };
  if (error?.response)
    return { status: 502, message: "Hygraph is not answering. Try again." };
  return { status: 500, message: "Something went wrong. Please try again." };
};

/** Wraps an API route so that only a signed-in admin can use it. */
export const withAdmin =
  (handler: NextApiHandler): NextApiHandler =>
  async (req: NextApiRequest, res: NextApiResponse) => {
    res.setHeader("Cache-Control", "no-store");
    if (!isSignedIn(req))
      return res.status(401).json({
        error:
          "You are signed out. Sign in again in a new tab, then come back and save.",
      });
    if (req.method !== "GET" && !isSameOrigin(req))
      return res.status(403).json({ error: "Request blocked." });
    try {
      await handler(req, res);
    } catch (error: any) {
      const { status, message } = explain(error);
      // A Hygraph error's own message repeats the whole request, so it is
      // never logged.
      console.error(
        `Admin ${req.method} ${req.url?.split("?")[0]}:`,
        hygraphMessage(error) ||
          (error?.response
            ? `Hygraph answered ${error.response.status}`
            : error?.message)
      );
      if (!res.headersSent) res.status(status).json({ error: message });
    }
  };

/** Rebuilds pages now. Returns the ones that could not be rebuilt. */
export const refreshPages = async (res: NextApiResponse, paths: string[]) => {
  const failed: string[] = [];
  // One at a time, because each page asks Hygraph for its content.
  for (const path of paths) {
    try {
      await res.revalidate(path);
    } catch (error: any) {
      console.error(`Could not refresh ${path}:`, error?.message);
      failed.push(path);
    }
  }
  return failed;
};
