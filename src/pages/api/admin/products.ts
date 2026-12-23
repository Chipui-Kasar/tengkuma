import { gql } from "graphql-request";
import { AdminError, adminToken, refreshPages, withAdmin } from "@/server/auth";
import { hygraph } from "@/server/hygraph";

export const config = { maxDuration: 30 };

const PAGES = ["/store"];

const LIST = gql`
  {
    products(stage: DRAFT, orderBy: createdAt_DESC, first: 100) {
      id
      title
      affiliateLink
      description
      details
      price
      imageUrl
      image {
        id
        url
      }
      documentInStages(stages: [PUBLISHED]) {
        id
      }
    }
  }
`;
const CREATE = gql`
  mutation Create($data: ProductCreateInput!) {
    product: createProduct(data: $data) {
      id
    }
  }
`;
const UPDATE = gql`
  mutation Update($id: ID!, $data: ProductUpdateInput!) {
    product: updateProduct(where: { id: $id }, data: $data) {
      id
    }
  }
`;
const PUBLISH = gql`
  mutation Publish($id: ID!) {
    publishProduct(where: { id: $id }, to: [PUBLISHED]) {
      id
    }
  }
`;
const HIDE = gql`
  mutation Hide($id: ID!) {
    unpublishProduct(where: { id: $id }, from: [PUBLISHED]) {
      id
    }
  }
`;
const DELETE = gql`
  mutation Delete($id: ID!) {
    deleteProduct(where: { id: $id }) {
      id
    }
  }
`;

const text = (value: unknown, max: number) =>
  String(value ?? "")
    .trim()
    .slice(0, max);

const readForm = (body: any) => {
  const title = text(body?.title, 300);
  const affiliateLink = text(body?.affiliateLink, 2000);
  const imageUrl = text(body?.imageUrl, 2000);
  const priceText = text(body?.price, 20).replace(/[₹,\s]/g, "");
  const price = priceText ? Number(priceText) : null;
  if (!title) throw new AdminError("Give the product a title.");
  if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(affiliateLink))
    throw new AdminError("The shop link must start with https://");
  if (imageUrl && !/^https:\/\/[^\s]+\.[^\s]+/i.test(imageUrl))
    throw new AdminError("The picture address must start with https://");
  if (price !== null && !(price >= 0 && price < 1e9))
    throw new AdminError("The price must be a number.");
  return {
    title,
    affiliateLink,
    imageUrl: imageUrl || null,
    price,
    description: text(body?.description, 1000) || null,
    details: text(body?.details, 4000) || null,
  };
};

export default withAdmin(async (req, res) => {
  const token = adminToken();
  const id = text(req.body?.id ?? req.query.id, 60);

  if (req.method === "GET") {
    const { products } = await hygraph(LIST, {}, token);
    return res.status(200).json({
      products: products.map(({ documentInStages, image, ...p }: any) => ({
        ...p,
        uploadedImage: image?.url ?? null,
        isLive: documentInStages.length > 0,
      })),
    });
  }

  if (req.method === "POST") {
    const form = readForm(req.body);
    // A picture uploaded in Hygraph would win over the address given here.
    const data =
      id && req.body?.removeUploadedImage
        ? { ...form, image: { disconnect: true } }
        : form;
    const saved = id
      ? await hygraph(UPDATE, { id, data }, token)
      : await hygraph(CREATE, { data }, token);
    // The id goes back even if publishing fails, so that trying again updates
    // this product instead of adding a second one.
    const savedId = saved.product.id;
    try {
      await hygraph(PUBLISH, { id: savedId }, token);
    } catch (error) {
      if (id) throw error;
      return res.status(200).json({
        id: savedId,
        warning: "Saved, but Hygraph didn't publish it. Press save again.",
      });
    }
    return res
      .status(200)
      .json({ id: savedId, stale: await refreshPages(res, PAGES) });
  }

  if (!id) throw new AdminError("Choose a product first.");
  if (req.method === "PUT")
    await hygraph(req.body?.isLive ? PUBLISH : HIDE, { id }, token);
  else if (req.method === "DELETE") await hygraph(DELETE, { id }, token);
  else return res.status(405).end();
  return res.status(200).json({ id, stale: await refreshPages(res, PAGES) });
});
