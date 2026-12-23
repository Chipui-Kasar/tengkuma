import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useSite } from "@/content/site-context";
import ThemeToggle from "../theme-toggle/themetoggle";
import styles from "./navigation.module.scss";

export const useNavLinks = () => {
  const site = useSite();
  return [
    { href: "/", label: site["nav.home"] },
    { href: "/store", label: site["nav.shop"] },
    { href: "/blog", label: site["nav.blog"] },
    { href: "/contact", label: site["nav.contact"] },
  ].filter(({ label }) => label);
};

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { pathname } = useRouter();
  const site = useSite();
  const navLinks = useNavLinks();

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isMenuOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className={styles.header}>
      <div className={`wrap ${styles.bar}`}>
        <Link
          href="/"
          className={styles.brand}
          onClick={() => setIsMenuOpen(false)}
        >
          <span className={styles.badge} aria-hidden="true" />
          <span className={`display ${styles.name}`}>{site["site.name"]}</span>
        </Link>

        <nav
          id="site-menu"
          aria-label="Main"
          className={`${styles.menu} ${isMenuOpen ? styles.open : ""}`}
        >
          <ul>
            {navLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <ThemeToggle />
          <button
            type="button"
            className={`${styles.hamburger} ${isMenuOpen ? styles.active : ""}`}
            aria-expanded={isMenuOpen}
            aria-controls="site-menu"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navigation;
