import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import ThemeToggle from "../theme-toggle/themetoggle";
import styles from "./navigation.module.scss";

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/store", label: "Shop" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { pathname } = useRouter();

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
          <span className={`display ${styles.name}`}>Tengkuma</span>
        </Link>

        <nav
          id="site-menu"
          aria-label="Main"
          className={`${styles.menu} ${isMenuOpen ? styles.open : ""}`}
        >
          <ul>
            {NAV_LINKS.map(({ href, label }) => (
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
