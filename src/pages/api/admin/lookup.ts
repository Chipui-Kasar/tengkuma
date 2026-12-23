import { withAdmin } from "@/server/auth";
import { lookUpProduct } from "@/server/product-lookup";

export const config = { maxDuration: 30 };

export default withAdmin(async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const link = String(req.body?.link ?? "").trim();
  return res.status(200).json(await lookUpProduct(link));
});
