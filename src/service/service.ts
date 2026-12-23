import { gql } from "graphql-request";
import { ProductTypes } from "@/components/store/ProductTypes";
import { mergeContent, SiteContent } from "@/content/site-content";
import { hygraph, isNotSetUp } from "@/server/hygraph";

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
  const { posts } = await hygraph(ALL_QUERY);
  return posts;
};

const productsQuery = (fields: string) => gql`
  {
    products(orderBy: createdAt_DESC, first: 100) {
      id
      title
      affiliateLink
      description
      ${fields}
      price
      image {
        url
      }
      imageUrl
    }
  }
`;
export const getProducts = async (): Promise<ProductTypes[]> => {
  let products: ProductTypes[];
  try {
    ({ products } = await hygraph(productsQuery("details")));
  } catch (error) {
    if (!isNotSetUp(error, "details")) throw error;
    ({ products } = await hygraph(productsQuery("")));
  }
  // Only real web addresses may become links.
  return products.filter((p) => /^https?:\/\//i.test(p.affiliateLink));
};

const SITE_QUERY = gql`
  {
    siteContent(where: { key: "site" }) {
      data
    }
  }
`;
/** Page text: what was changed on the admin page, on top of the defaults. */
export const getSiteContent = async (): Promise<SiteContent> => {
  try {
    const { siteContent } = await hygraph(SITE_QUERY);
    return mergeContent(siteContent?.data);
  } catch (error) {
    if (!isNotSetUp(error, "siteContent")) throw error;
    return mergeContent(null);
  }
};
