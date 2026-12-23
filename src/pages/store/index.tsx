import ProductGrid from "@/components/store/productgrid";
import { ProductTypes } from "@/components/store/ProductTypes";
import { getProducts } from "@/service/service";
import Head from "next/head";
import Link from "next/link";
import React from "react";
import styles from "./store.module.scss";

export const getStaticProps = async () => ({
  props: { products: await getProducts() },
  revalidate: 3000,
});

function Store({ products }: { products: ProductTypes[] }) {
  return (
    <>
      <Head>
        <title>Shop | Iwui Tengkuma</title>
        <meta
          name="description"
          content="Products picked by Iwui Tengkuma, with links to buy them on Flipkart."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>
      <main className={`wrap ${styles.store}`}>
        <h1 className="display">Shop</h1>
        {products.length > 0 ? (
          <>
            <p className={styles.note}>
              These are affiliate links: I may earn a commission if you buy
              through them, at no extra cost to you. Prices can change, so check
              the current one in the store.
            </p>
            <ProductGrid data={products} />
          </>
        ) : (
          <div className={styles.empty}>
            <p>No products here yet. New picks are on the way.</p>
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
