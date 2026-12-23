import React, { useEffect, useMemo, useState } from "react";
import { gql } from "graphql-request";
import Link from "next/link";
import styles from "./slug.module.scss";
import { formatDate, getReadingTime } from "@/functions/common-function";
import BlogCard from "@/components/blog/blog-cards/BlogCard";
import { ArrowLeft, ShareIcon } from "@/components/icons/icons";
import { prepareArticle } from "@/functions/article";
import { getTopic } from "@/functions/topics";
import { RWebShare } from "react-web-share";
import Head from "next/head";
import Image from "next/image";
import { hygraph } from "@/server/hygraph";
import { getSiteContent } from "@/service/service";

const QUERY = gql`
  query Post($slug: String!) {
    post(where: { slug: $slug }) {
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
      content {
        html
      }
    }
    recentPosts: posts(
      orderBy: date_DESC
      first: 3
      where: { slug_not: $slug }
    ) {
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
      tags
    }
  }
`;

export async function getStaticPaths() {
  // Only pre-render the most recent posts at build time to avoid rate limits
  // Other pages will be generated on-demand with fallback: 'blocking'
  return {
    paths: [], // Pre-render no pages at build time
    fallback: "blocking",
  };
}

export async function getStaticProps({ params }: any) {
  const slug = params.slug;
  const { post, recentPosts } = await hygraph(QUERY, { slug });
  if (!post) {
    return { notFound: true, revalidate: 3000 };
  }
  const site = await getSiteContent();
  return {
    props: {
      site,
      post,
      recentPosts,
    },
    revalidate: 3000,
  };
}

const handleCopy = async (e: React.MouseEvent) => {
  const button = (e.target as HTMLElement).closest(".code-copy");
  const code = button?.nextElementSibling as HTMLElement | null;
  if (!button || !code) return;
  try {
    await navigator.clipboard.writeText(code.innerText);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Copy failed";
  }
  setTimeout(() => (button.textContent = "Copy"), 2000);
};

export const Articles = ({ post, recentPosts }: any) => {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const { content, toc } = useMemo(
    () => prepareArticle(post.content?.html ?? ""),
    [post.content?.html]
  );
  // React re-applies innerHTML when this object changes, which would undo the
  // "Copied" label, so keep it stable.
  const articleHtml = useMemo(() => ({ __html: content }), [content]);

  const topic = getTopic(post);
  // Some posts use whole questions as tags; those are for search engines.
  const tags: string[] = (post.tags ?? [])
    .filter((tag: string) => tag.trim() && tag.length <= 24)
    .slice(0, 6);
  const cover = post.coverImage;

  return (
    <>
      <Head>
        <title>{post.seo?.title || post.title}</title>
        <meta name="description" content={post.seo?.description} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />

        {/* Open Graph meta tags */}
        <meta property="og:title" content={post.seo?.title} />
        <meta property="og:description" content={post.seo?.description} />
        {post.seo?.image?.url && (
          <meta property="og:image" content={post.seo.image.url} />
        )}
        {post.seo?.image?.url && (
          <meta property="og:url" content={post.seo.image.url} />
        )}
        <meta
          name="keywords"
          content={
            post.seo !== null ? post.seo?.keywords : "" + "," + post.tags
          }
        />
        <meta property="og:type" content="website" />

        {/* Author information */}
        <meta name="author" content={post.author?.name} />
        <meta name="twitter:creator" content="@chipuikasar" />
      </Head>
      <main>
        <article>
          <div className={styles.progress} aria-hidden="true" />
          <header className={`wrap ${styles.header}`}>
            <div className={styles.heading}>
              <Link href="/blog" className={styles.back}>
                <ArrowLeft /> All posts
              </Link>
              <h1>{post.title}</h1>
              {post.excerpt && <p className={styles.lede}>{post.excerpt}</p>}
              <div className={styles.meta}>
                <div className={styles.author}>
                  {post.author?.picture?.url && (
                    <Image
                      src={post.author.picture.url}
                      alt=""
                      className={styles.author_image}
                      width={44}
                      height={44}
                    />
                  )}
                  <div>
                    <div className={styles.author_name}>
                      {post.author?.name}
                    </div>
                    <div className={styles.details}>
                      <time dateTime={post.date} suppressHydrationWarning>
                        {formatDate(new Date(post.date))}
                      </time>
                      <span>{getReadingTime(post.content?.html)}</span>
                      <Link href={`/blog?topic=${topic.id}`}>
                        {topic.label}
                      </Link>
                    </div>
                  </div>
                </div>
                <RWebShare
                  data={{
                    text: post.title,
                    url: `${origin}/blog/posts/${post.slug}`,
                    title: "Share this content",
                  }}
                  sites={[
                    "facebook",
                    "twitter",
                    "reddit",
                    "whatsapp",
                    "telegram",
                    "linkedin",
                    "mail",
                  ]}
                >
                  <button
                    type="button"
                    className={`btn btn-ghost ${styles.share}`}
                  >
                    <ShareIcon /> Share
                  </button>
                </RWebShare>
              </div>
            </div>
            {cover?.url && (
              <Image
                src={cover.url}
                alt=""
                className={styles.banner_image}
                width={cover.width || 1200}
                height={cover.height || 675}
                sizes="(max-width: 900px) 92vw, 520px"
                priority
              />
            )}
          </header>

          <div className={`wrap ${styles.body}`}>
            {toc.length > 2 && (
              <nav className={styles.toc} aria-label="On this page">
                <h2>On this page</h2>
                <ol>
                  {toc.map(({ id, text }) => (
                    <li key={id}>
                      <a href={`#${id}`}>{text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <div className={styles.content}>
              <div
                dangerouslySetInnerHTML={articleHtml}
                className={styles.description}
                id="mainContent"
                onClick={handleCopy}
              ></div>
              {tags.length > 0 && (
                <ul className={styles.tags} aria-label="Tags">
                  {tags.map((tag) => (
                    <li key={tag}>
                      <Link href={`/blog?q=${encodeURIComponent(tag)}`}>
                        {tag}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </article>

        <section className={styles.recent_post}>
          <div className="wrap">
            <div className={styles.recent_heading}>
              <h2 className="display">Recent posts</h2>
              <Link href="/blog">See all posts</Link>
            </div>
            <BlogCard data={recentPosts} />
          </div>
        </section>
      </main>
    </>
  );
};
export default Articles;
