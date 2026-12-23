import type { NextApiRequest, NextApiResponse } from "next";
import {
  expiredCookie,
  isPasswordCorrect,
  isSameOrigin,
  missingSettings,
  sessionCookie,
} from "@/server/auth";

const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60 * 1000;
// Kept per server instance, so this slows guessing down rather than stopping
// it. The long password is what makes guessing hopeless. Counted per visitor,
// so nobody can lock the owner out.
const failures: Record<string, number[]> = {};

const recentFailures = (visitor: string) => {
  Object.keys(failures).forEach((key) => {
    failures[key] = failures[key].filter((t) => t > Date.now() - WINDOW_MS);
    if (!failures[key].length) delete failures[key];
  });
  return failures[visitor]?.length ?? 0;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  res.setHeader("Cache-Control", "no-store");
  if (!isSameOrigin(req))
    return res.status(403).json({ error: "Request blocked." });

  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", expiredCookie());
    return res.status(200).json({ ok: true });
  }
  if (req.method !== "POST") return res.status(405).end();
  if (missingSettings().length)
    return res.status(503).json({ error: "The admin page is not set up yet." });

  // Vercel sets this header itself, so visitors can't fake it there.
  const visitor = String(
    req.headers["x-real-ip"] ?? req.socket.remoteAddress ?? "unknown"
  );
  if (recentFailures(visitor) >= MAX_FAILURES)
    return res.status(429).json({
      error: "Too many wrong passwords. Wait 15 minutes and try again.",
    });

  if (!isPasswordCorrect(req.body?.password)) {
    failures[visitor] = [...(failures[visitor] ?? []), Date.now()];
    await new Promise((resolve) => setTimeout(resolve, 700));
    return res.status(401).json({ error: "That password is not right." });
  }
  delete failures[visitor];
  res.setHeader("Set-Cookie", sessionCookie());
  return res.status(200).json({ ok: true });
}
