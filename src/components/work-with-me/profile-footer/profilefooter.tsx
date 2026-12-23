import Link from "next/link";
import React from "react";
import styles from "./profilefooter.module.scss";
function Profilefooter() {
  return (
    <section className={styles.container}>
      <div className={`wrap ${styles.inner}`}>
        <h2 className="display">I&apos;d love to hear from you</h2>
        <Link href="/contact" className={styles.button}>
          Get in touch
        </Link>
      </div>
    </section>
  );
}

export default Profilefooter;
