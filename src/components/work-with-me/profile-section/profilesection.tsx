import Image from "next/image";
import React from "react";
import styles from "./profilesection.module.scss";

function Profilesection() {
  return (
    <section className={`wrap ${styles.container}`}>
      <h1 className={styles.profile_title}>
        <span className="display">
          Shop from your favourite site and order with my account!
        </span>
        <span className={styles.offer}>
          Get unlimited cashback / Get the product at a lower price
        </span>
      </h1>
      <div className={styles.profile_image}>
        <Image
          src={"/author.png"}
          alt=""
          width={420}
          height={420}
          sizes="(max-width: 860px) 60vw, 420px"
          priority
        />
      </div>
    </section>
  );
}

export default Profilesection;
