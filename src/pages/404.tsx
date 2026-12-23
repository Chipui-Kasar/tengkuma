import Head from "next/head";
import Link from "next/link";
import React from "react";
import { getSiteContent } from "@/service/service";

export const getStaticProps = async () => ({
  props: { site: await getSiteContent() },
  revalidate: 3000,
});

function NotFound() {
  return (
    <>
      <Head>
        <title>Page not found</title>
      </Head>
      <main className="wrap" style={{ paddingBlock: "var(--section)" }}>
        <h1
          className="display"
          style={{ fontSize: "clamp(2.5rem, 7vw, 5rem)" }}
        >
          Page not found
        </h1>
        <p style={{ margin: "1rem 0 2rem", color: "var(--muted)" }}>
          The link may be old, or the page may have moved.
        </p>
        <Link href="/blog" className="btn">
          See all posts
        </Link>
      </main>
    </>
  );
}

export default NotFound;
