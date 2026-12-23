import Blogbanner from "@/components/blog/blog-banner/blogbanner";
import { BlogCardTypes } from "@/components/blog/blog-cards/BlogCardTypes";
import BlogList from "@/components/blog/blog-list/bloglist";
import Profilefooter from "@/components/work-with-me/profile-footer/profilefooter";
import { countTopics } from "@/functions/topics";
import { useSite } from "@/content/site-context";
import { getAllPosts, getSiteContent } from "@/service/service";
import Head from "next/head";
import Link from "next/link";
import React from "react";
import styles from "./home.module.scss";

interface HomeProps {
  latest: BlogCardTypes[];
  topics: { id: string; label: string; count: number }[];
}

export const getStaticProps = async () => {
  const site = await getSiteContent();
  const posts: BlogCardTypes[] = await getAllPosts();
  return {
    props: {
      site,
      latest: posts
        .slice(0, 6)
        .map(({ id, title, slug, excerpt, date, coverImage, tags }) => ({
          id,
          title,
          slug,
          excerpt,
          date,
          coverImage,
          tags,
        })),
      topics: countTopics(posts),
    },
    revalidate: 3000,
  };
};

function Home({ latest, topics }: HomeProps) {
  const site = useSite();
  const [newest, ...recent] = latest;
  const mailLink = `mailto:${site["home.mailTo"]}?subject=${encodeURIComponent(
    site["home.mailSubject"]
  )}&body=${encodeURIComponent(site["home.mailBody"])}`;
  return (
    <>
      <Head>
        <title>{site["home.seoTitle"]}</title>
        <meta name="description" content={site["home.seoDescription"]} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="keywords" content={site["home.seoKeywords"]} />
        {/* Open Graph meta tags */}
        <meta property="og:title" content={site["home.seoTitle"]} />
        <meta property="og:description" content={site["home.seoDescription"]} />
        <meta
          property="og:image"
          content="https://media.graphassets.com/dkAe2w0R2Ixwgey8AoEQ"
        />
        <meta
          property="og:url"
          content="https://media.graphassets.com/dkAe2w0R2Ixwgey8AoEQ"
        />
        <meta property="og:type" content="website" />
        <meta
          name="google-site-verification"
          content="KrT1sWgLJCi0eyUJuGBI4aZ3Nc1PjP0Pqe1z4Jeq22I"
        />

        {/* Author information */}
        <meta name="author" content="Chipui Kasar" />
        <meta name="twitter:creator" content="@chipuikasar" />
      </Head>
      <main>
        <section className={`wrap ${styles.hero}`}>
          <h1 className={`display ${styles.intro}`}>
            <span className="sr-only">Iwui Tengkuma: </span>
            {site["home.title"].split(/\*([^*]+)\*/).map((part, i) =>
              i % 2 ? (
                <span key={i} className={styles.primaryGlow}>
                  {part}
                </span>
              ) : (
                part
              )
            )}
          </h1>
          <div className={styles.lead}>
            <div>
              {site["home.subtitle"] && (
                <p className={styles.title}>{site["home.subtitle"]}</p>
              )}
              <div className={styles.actions}>
                {site["home.mailButton"] && (
                  <a className="btn" href={mailLink}>
                    {site["home.mailButton"]}
                  </a>
                )}
                {site["home.blogButton"] && (
                  <Link className="btn btn-ghost" href="/blog">
                    {site["home.blogButton"]}
                  </Link>
                )}
              </div>
            </div>
            {newest && <Blogbanner post={newest} />}
          </div>
        </section>

        {site["home.recentTitle"] && (
          <section className={`wrap ${styles.section}`}>
            <div className={styles.heading}>
              <h2 className="display">{site["home.recentTitle"]}</h2>
              {site["home.recentLink"] && (
                <Link href="/blog">{site["home.recentLink"]}</Link>
              )}
            </div>
            <BlogList data={recent} />
          </section>
        )}

        {site["home.topicsTitle"] && (
          <section className={`wrap ${styles.section}`}>
            <div className={styles.heading}>
              <h2 className="display">{site["home.topicsTitle"]}</h2>
            </div>
            <ul className={styles.topics}>
              {topics.map(({ id, label, count }) => (
                <li key={id}>
                  <Link href={`/blog?topic=${id}`}>
                    <span className="display">{label}</span>
                    <span>
                      {count} {count === 1 ? "post" : "posts"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Profilefooter />
      </main>
    </>
  );
}

export default Home;
