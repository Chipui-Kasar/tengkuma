import Image from "next/image";
import React from "react";
import { useSite } from "@/content/site-context";
import styles from "./profilesection.module.scss";

function Profilesection() {
  const site = useSite();
  return (
    <section className={`wrap ${styles.container}`}>
      <h1 className={styles.profile_title}>
        <span className="display">{site["work.title"]}</span>
        {site["work.offer"] && (
          <span className={styles.offer}>{site["work.offer"]}</span>
        )}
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
