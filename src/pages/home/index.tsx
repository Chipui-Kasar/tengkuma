import Blogbanner from "@/components/blog/blog-banner/blogbanner";
import { BlogCardTypes } from "@/components/blog/blog-cards/BlogCardTypes";
import BlogList from "@/components/blog/blog-list/bloglist";
import Profilefooter from "@/components/work-with-me/profile-footer/profilefooter";
import { countTopics } from "@/functions/topics";
import { getAllPosts } from "@/service/service";
import Head from "next/head";
import Link from "next/link";
import React from "react";
import styles from "./home.module.scss";

interface HomeProps {
  latest: BlogCardTypes[];
  topics: { id: string; label: string; count: number }[];
}

export const getStaticProps = async () => {
  const posts: BlogCardTypes[] = await getAllPosts();
  return {
    props: {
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
  const [newest, ...recent] = latest;
  return (
    <>
      <Head>
        <title>Iwui Tengkuma | Chipui kasar</title>
        <meta
          name="description"
          content="Welcome to our website blog! Here you'll find articles on a variety of topics, including technology, lifestyle, and more. Iwui Tengkuma"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta
          name="keywords"
          content="Iwui Tengkuma, Chipui Kasar, Chipui, Iwui Tengkuma Chipui, Latest technology, Sharepoint, Artificial Intelligence, SharePoint Online, Reactjs, Nextjs, How to,"
        />
        {/* Open Graph meta tags */}
        <meta property="og:title" content="Iwui Tengkuma | Chipui kasar" />
        <meta
          property="og:description"
          content="Welcome to our website blog! Here you'll find articles on a variety of topics, including technology, lifestyle, and more. Iwui Tengkuma"
        />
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
            Elevate your <span className={styles.primaryGlow}>business</span> to
            new heights
          </h1>
          <div className={styles.lead}>
            <div>
              <p className={styles.title}>
                Get tips to accelerate your business growth
              </p>
              <div className={styles.actions}>
                <a
                  className="btn"
                  href="mailto:chipuikasar@gmail.com?subject=Tell me more about how to boost my business&body=I'm interested in learning how to improve my business and I would appreciate it if you could provide me with more information on ways to boost it. Whether it's strategies for increasing sales, improving marketing tactics, streamlining operations, or other areas of business development, any insights would be greatly appreciated. I'm eager to enhance my business performance and achieve greater success."
                >
                  Tell me
                </a>
                <Link className="btn btn-ghost" href="/blog">
                  Read the blog
                </Link>
              </div>
            </div>
            {newest && <Blogbanner post={newest} />}
          </div>
        </section>

        <section className={`wrap ${styles.section}`}>
          <div className={styles.heading}>
            <h2 className="display">Recent posts</h2>
            <Link href="/blog">See all posts</Link>
          </div>
          <BlogList data={recent} />
        </section>

        <section className={`wrap ${styles.section}`}>
          <div className={styles.heading}>
            <h2 className="display">Browse by topic</h2>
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

        <Profilefooter />
      </main>
    </>
  );
}

export default Home;
