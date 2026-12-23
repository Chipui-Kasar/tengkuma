import Link from "next/link";
import React, { useEffect, useState } from "react";
import SocialMedia from "../contact/contact-showcase/socialmedia";
import { NAV_LINKS } from "../navigation/navigation";
import styles from "./footer.module.scss";

function Footer() {
  const [year, setYear] = useState(new Date().getFullYear());
  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className={styles.footer}>
      <div className={`wrap ${styles.inner}`}>
        <Link href="/" className={`display ${styles.name}`}>
          Tengkuma
        </Link>
        <nav aria-label="Footer">
          <ul>
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <SocialMedia />
        <p className={styles.legal} suppressHydrationWarning>
          © {year} All rights reserved. Created with{" "}
          <span role="img" aria-label="love">
            ❤
          </span>{" "}
          by Tengkuma
        </p>
      </div>
    </footer>
  );
}

export default Footer;
