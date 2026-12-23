import Link from "next/link";
import React, { useEffect, useState } from "react";
import SocialMedia from "../contact/contact-showcase/socialmedia";
import { useSite } from "@/content/site-context";
import { useNavLinks } from "../navigation/navigation";
import styles from "./footer.module.scss";

function Footer() {
  const site = useSite();
  const navLinks = useNavLinks();
  const [year, setYear] = useState(new Date().getFullYear());
  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  const [before, heart, after] = site["footer.text"].split(/(❤)/);

  return (
    <footer className={styles.footer}>
      <div className={`wrap ${styles.inner}`}>
        <Link href="/" className={`display ${styles.name}`}>
          {site["site.name"]}
        </Link>
        <nav aria-label="Footer">
          <ul>
            {navLinks.map(({ href, label }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <SocialMedia />
        <p className={styles.legal} suppressHydrationWarning>
          © {year} {before}
          {heart && (
            <span role="img" aria-label="love">
              {heart}
            </span>
          )}
          {after}
        </p>
      </div>
    </footer>
  );
}

export default Footer;
