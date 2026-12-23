import React from "react";
import { getSiteContent } from "@/service/service";

export const getStaticProps = async () => ({
  props: { site: await getSiteContent() },
  revalidate: 3000,
});

function SearchResult() {
  return (
    <main className="wrap" style={{ paddingBlock: "4rem" }}>
      Search Result
    </main>
  );
}

export default SearchResult;
