import Profilecontact from "@/components/work-with-me/profile-contact/Profilecontact";
import Profilefooter from "@/components/work-with-me/profile-footer/profilefooter";
import Profilesection from "@/components/work-with-me/profile-section/profilesection";
import Head from "next/head";
import React from "react";
import { useSite } from "@/content/site-context";
import { getSiteContent } from "@/service/service";

export const getStaticProps = async () => ({
  props: { site: await getSiteContent() },
  revalidate: 3000,
});

function Work() {
  const site = useSite();
  return (
    <>
      <Head>
        <title>{site["work.seoTitle"]}</title>
        <meta name="description" content={site["work.seoDescription"]} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="keywords" content={site["work.seoKeywords"]} />
        {/* Open Graph meta tags */}
        <meta property="og:title" content={site["work.seoTitle"]} />
        <meta property="og:description" content={site["work.seoDescription"]} />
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
      <main>
        <Profilesection />
        {/* <Profilecontact /> */}
        <Profilefooter />
      </main>
    </>
  );
}

export default Work;
