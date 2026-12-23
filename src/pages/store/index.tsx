import ProductGrid from "@/components/store/productgrid";
import { ProductTypes } from "@/components/store/ProductTypes";
import { useSite } from "@/content/site-context";
import { getProducts, getSiteContent } from "@/service/service";
import Head from "next/head";
import Link from "next/link";
import React from "react";
import styles from "./store.module.scss";

export const getStaticProps = async () => ({
  props: { site: await getSiteContent(), products: await getProducts() },
  revalidate: 3000,
});

function Store({ products }: { products: ProductTypes[] }) {
  const site = useSite();
  return (
    <>
      <Head>
        <title>{site["shop.seoTitle"]}</title>
        <meta name="description" content={site["shop.seoDescription"]} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>
      <main className={`wrap ${styles.store}`}>
        <h1 className="display">{site["shop.title"]}</h1>
        {products.length > 0 ? (
          <>
            <p className={styles.note}>{site["shop.note"]}</p>
            <ProductGrid data={products} />
          </>
        ) : (
          <div className={styles.empty}>
            <p>{site["shop.empty"]}</p>
            <Link href="/blog" className="btn btn-ghost">
              Read the blog
            </Link>
          </div>
        )}
      </main>
    </>
  );
}

export default Store;
