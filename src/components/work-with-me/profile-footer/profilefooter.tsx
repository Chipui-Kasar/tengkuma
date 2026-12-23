import Link from "next/link";
import React from "react";
import { useSite } from "@/content/site-context";
import styles from "./profilefooter.module.scss";
function Profilefooter() {
  const site = useSite();
  if (!site["band.title"]) return null;
  return (
    <section className={styles.container}>
      <div className={`wrap ${styles.inner}`}>
        <h2 className="display">{site["band.title"]}</h2>
        <Link href="/contact" className={styles.button}>
          {site["band.button"]}
        </Link>
      </div>
    </section>
  );
}

export default Profilefooter;
