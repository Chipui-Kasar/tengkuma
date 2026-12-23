import Contactform from "@/components/contact/contact-form/contactform";
import Contactshowcase from "@/components/contact/contact-showcase/contactshowcase";
import Head from "next/head";
import React from "react";
import { useSite } from "@/content/site-context";
import { getSiteContent } from "@/service/service";
import styles from "./contact.module.scss";

export const getStaticProps = async () => ({
  props: { site: await getSiteContent() },
  revalidate: 3000,
});

function Contact() {
  const site = useSite();
  return (
    <>
      <Head>
        <title>{site["contact.seoTitle"]}</title>
        <meta name="description" content={site["contact.seoDescription"]} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="keywords" content={site["contact.seoKeywords"]} />
        {/* Open Graph meta tags */}
        <meta property="og:title" content={site["contact.seoTitle"]} />
        <meta
          property="og:description"
          content={site["contact.seoDescription"]}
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

        {/* Author information */}
        <meta name="author" content="Chipui Kasar" />
        <meta name="twitter:creator" content="@chipuikasar" />
      </Head>
      <main className={`wrap ${styles.container}`}>
        <h1 className="display">{site["contact.title"]}</h1>
        <div className={styles.columns}>
          <Contactform />
          <Contactshowcase />
        </div>
      </main>
    </>
  );
}

export default Contact;
