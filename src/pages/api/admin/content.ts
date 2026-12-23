import { gql } from "graphql-request";
import { AdminError, adminToken, refreshPages, withAdmin } from "@/server/auth";
import { hygraph } from "@/server/hygraph";
import { mergeContent, toChanges } from "@/content/site-content";

export const config = { maxDuration: 60 };

const READ = gql`
  {
    siteContent(where: { key: "site" }, stage: DRAFT) {
      data
    }
  }
`;
const SAVE = gql`
  mutation Save($data: Json!) {
    upsertSiteContent(
      where: { key: "site" }
      upsert: { create: { key: "site", data: $data }, update: { data: $data } }
    ) {
      id
    }
    publishSiteContent(where: { key: "site" }, to: [PUBLISHED]) {
      id
    }
  }
`;

const PAGES = ["/", "/home", "/store", "/blog", "/contact", "/tengkuma"];

export default withAdmin(async (req, res) => {
  const token = adminToken();
  if (req.method === "GET") {
    const { siteContent } = await hygraph(READ, {}, token);
    return res.status(200).json({ content: mergeContent(siteContent?.data) });
  }
  if (req.method !== "POST") return res.status(405).end();
  const { changes, problem } = toChanges(req.body?.content);
  if (problem) throw new AdminError(problem);
  await hygraph(SAVE, { data: changes }, token);
  return res.status(200).json({
    content: mergeContent(changes),
    stale: await refreshPages(res, PAGES),
  });
});
