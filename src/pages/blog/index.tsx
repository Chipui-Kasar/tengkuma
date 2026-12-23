import Head from "next/head";
import { BlogCardTypes } from "@/components/blog/blog-cards/BlogCardTypes";
import BlogExplorer from "@/components/blog/blog-explorer/blogexplorer";
import styles from "./blog.module.scss";
import { useSite } from "@/content/site-context";
import { getAllPosts, getSiteContent } from "@/service/service";

export const getStaticProps = async () => {
  const site = await getSiteContent();
  const posts: BlogCardTypes[] = await getAllPosts();

  return {
    props: {
      site,
      posts,
    },
    revalidate: 3000,
  };
};
export default function Blog({ posts }: { posts: BlogCardTypes[] }) {
  const site = useSite();
  return (
    <>
      <Head>
        <title>{site["blog.seoTitle"]}</title>
        <meta name="description" content={site["blog.seoDescription"]} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="keywords" content={site["blog.seoKeywords"]} />
        {/* Open Graph meta tags */}
        <meta property="og:title" content={site["blog.seoTitle"]} />
        <meta property="og:description" content={site["blog.seoDescription"]} />
        <meta
          property="og:image"
          content="https://media.graphassets.com/dkAe2w0R2Ixwgey8AoEQ"
        />
        <meta
          property="og:url"
          content="https://media.graphassets.com/dkAe2w0R2Ixwgey8AoEQ"
        />
        <meta property="og:type" content="website" />

        {/* Author information */}
        <meta name="author" content="Chipui Kasar" />
        <meta name="twitter:creator" content="@chipuikasar" />
      </Head>

      <main className={`wrap ${styles.blog_container}`}>
        <h1 className="display">{site["blog.title"]}</h1>
        <BlogExplorer posts={posts} />
      </main>
    </>
  );
}
