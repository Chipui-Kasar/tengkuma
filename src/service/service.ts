import { gql, GraphQLClient } from "graphql-request";
import { ProductTypes } from "@/components/store/ProductTypes";
const graphcms = new GraphQLClient(
  "https://api-ap-south-1.hygraph.com/v2/clefu7dgi02r601up2w9175vf/master"
);
const ALL_QUERY = gql`
  {
    posts(orderBy: date_DESC) {
      id
      title
      slug
      excerpt
      date
      coverImage {
        url
        width
        height
      }
      seo {
        image {
          url
        }
        keywords
        title
        description
      }
      tags
      author {
        id
        name
        picture {
          url
        }
      }
    }
  }
`;
export const getAllPosts = async () => {
  const { posts } = await graphcms.request(ALL_QUERY);
  return posts;
};

const PRODUCTS_QUERY = gql`
  {
    products(orderBy: createdAt_DESC, first: 100) {
      id
      title
      affiliateLink
      description
      price
      image {
        url
      }
      imageUrl
    }
  }
`;
export const getProducts = async (): Promise<ProductTypes[]> => {
  try {
    const { products } = await graphcms.request<{ products: ProductTypes[] }>(
      PRODUCTS_QUERY
    );
    // Only real web addresses may become links.
    return products.filter((p) => /^https?:\/\//i.test(p.affiliateLink));
  } catch (error: any) {
    // The shop is simply empty until the Product model exists in Hygraph
    // (see scripts/create-product-model.mjs). Any other failure is a real one.
    const isModelMissing = error?.response?.errors?.some((e: any) =>
      e.message?.includes("field 'products' is not defined")
    );
    if (isModelMissing) return [];
    throw error;
  }
};
