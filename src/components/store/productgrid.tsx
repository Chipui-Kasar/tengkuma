import Image from "next/image";
import React from "react";
import { ExternalIcon } from "../icons/icons";
import styles from "./productgrid.module.scss";
import { ProductTypes } from "./ProductTypes";

const formatPrice = (price: number) =>
  "₹" + price.toLocaleString("en-IN", { maximumFractionDigits: 0 });

const isFlipkart = (link: string) => /flipkart\.com|fkrt\./i.test(link);

const ProductGrid = ({ data }: { data: ProductTypes[] }) => (
  <ul className={styles.grid}>
    {data.map((product) => {
      const photo = product.image?.url || product.imageUrl;
      return (
        <li key={product.id}>
          <a
            href={product.affiliateLink}
            target="_blank"
            rel="sponsored noopener"
            className={styles.card}
          >
            {photo && (
              <div className={styles.photo}>
                <Image
                  src={photo}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 92vw, (max-width: 1000px) 46vw, 300px"
                  // Pasted image addresses can be on any site, so they skip
                  // the image optimizer and its list of allowed hosts.
                  unoptimized={!product.image?.url}
                />
              </div>
            )}
            <h2>{product.title}</h2>
            {product.description && <p>{product.description}</p>}
            <div className={styles.buy}>
              {product.price != null && (
                <span className={styles.price}>
                  {formatPrice(product.price)}
                </span>
              )}
              <span className={styles.action}>
                {isFlipkart(product.affiliateLink)
                  ? "Buy on Flipkart"
                  : "View product"}
                <ExternalIcon />
              </span>
            </div>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </li>
      );
    })}
  </ul>
);

export default ProductGrid;
