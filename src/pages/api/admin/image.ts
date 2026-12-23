import type { NextApiRequest } from "next";
import { gql } from "graphql-request";
import { AdminError, adminToken, withAdmin } from "@/server/auth";
import { hygraph } from "@/server/hygraph";

export const config = { maxDuration: 60, api: { bodyParser: false } };

// Vercel refuses larger requests. The admin page shrinks pictures first.
const MAX_BYTES = 4.4 * 1024 * 1024;

const CREATE = gql`
  mutation Create($name: String!) {
    createAsset(data: { fileName: $name }) {
      id
      upload {
        requestPostData {
          url
          date
          key
          signature
          algorithm
          policy
          credential
          securityToken
        }
      }
    }
  }
`;
const CHECK = gql`
  query Check($id: ID!) {
    asset(where: { id: $id }, stage: DRAFT) {
      id
      url
      width
      height
      mimeType
      handle
      fileName
      upload {
        status
        error {
          message
        }
      }
    }
  }
`;
const PUBLISH = gql`
  mutation Publish($id: ID!) {
    publishAsset(where: { id: $id }, to: [PUBLISHED]) {
      id
    }
  }
`;

const readBody = async (req: NextApiRequest) => {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    // Reads to the end even when it is too large. Answering halfway through an
    // upload can leave the browser waiting.
    if (size <= MAX_BYTES) chunks.push(chunk as Buffer);
  }
  if (size > MAX_BYTES)
    throw new AdminError("That picture is too large. Try a smaller one.");
  return Buffer.concat(chunks);
};

/** Goes by what the file contains, not by what it is called. */
const typeOf = (file: Buffer) => {
  const start = file.subarray(0, 12).toString("latin1");
  if (start.startsWith("\xff\xd8\xff")) return "jpeg";
  if (start.startsWith("\x89PNG")) return "png";
  if (start.startsWith("GIF8")) return "gif";
  if (start.startsWith("RIFF") && start.endsWith("WEBP")) return "webp";
  return null;
};

export default withAdmin(async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const token = adminToken();
  const file = await readBody(req);
  const type = typeOf(file);
  if (!type) throw new AdminError("Choose a JPG, PNG, WebP or GIF picture.");
  const base =
    String(req.query.name ?? "")
      .replace(/\.[^.]*$/, "")
      .replace(/[^\w\- ]+/g, "")
      .trim()
      .slice(0, 80) || "picture";
  const name = `${base}.${type === "jpeg" ? "jpg" : type}`;

  const { createAsset } = await hygraph(CREATE, { name }, token);
  const post = createAsset.upload?.requestPostData;
  if (!post) throw new Error("Hygraph gave no upload address");
  const form = new FormData();
  form.append("X-Amz-Date", post.date);
  form.append("key", post.key);
  form.append("X-Amz-Signature", post.signature);
  form.append("X-Amz-Algorithm", post.algorithm);
  form.append("policy", post.policy);
  form.append("X-Amz-Credential", post.credential);
  if (post.securityToken)
    form.append("X-Amz-Security-Token", post.securityToken);
  form.append(
    "file",
    new Blob([new Uint8Array(file)], { type: `image/${type}` }),
    name
  );
  const upload = await fetch(post.url, { method: "POST", body: form });
  if (!upload.ok) throw new Error(`Upload answered ${upload.status}`);

  // Hygraph measures the picture after the upload, which takes a moment.
  for (let i = 0; i < 15; i++) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    const { asset } = await hygraph(CHECK, { id: createAsset.id }, token);
    if (asset?.upload?.status === "ASSET_ERROR_UPLOAD")
      throw new AdminError(
        `Hygraph could not read that picture. ${asset.upload.error?.message ?? ""}`
      );
    if (asset?.url && asset.width) {
      await hygraph(PUBLISH, { id: asset.id }, token);
      const { upload: _, ...image } = asset;
      return res.status(200).json({ image });
    }
  }
  throw new AdminError(
    "Hygraph is still working on that picture. Try again in a minute."
  );
});
