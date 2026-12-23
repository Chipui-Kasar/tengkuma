import type { GetServerSideProps } from "next";
import Head from "next/head";
import React, { useEffect, useState } from "react";
import { adminApi } from "@/components/admin/admin-api";
import styles from "@/components/admin/admin.module.scss";
import Login from "@/components/admin/login";
import PageText from "@/components/admin/page-text";
import Posts from "@/components/admin/posts";
import Products from "@/components/admin/products";
import { canLeave } from "@/components/admin/use-unsaved";
import ThemeToggle from "@/components/theme-toggle/themetoggle";
import {
  isSignedIn,
  MIN_PASSWORD_LENGTH,
  missingSettings,
} from "@/server/auth";

interface AdminProps {
  signedIn: boolean;
  missing: string[];
  minLength: number;
}

export const getServerSideProps: GetServerSideProps<AdminProps> = async ({
  req,
  res,
}) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  // Stops other sites from showing this page inside theirs.
  res.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
  return {
    props: {
      signedIn: isSignedIn(req),
      missing: missingSettings(),
      minLength: MIN_PASSWORD_LENGTH,
    },
  };
};

const SECTIONS = [
  { id: "shop", label: "Shop", Section: Products },
  { id: "blog", label: "Blog", Section: Posts },
  { id: "pages", label: "Pages", Section: PageText },
];

const Dashboard = () => {
  const [id, setId] = useState(SECTIONS[0].id);
  // The section is kept in the address, so a reload stays where you were.
  useEffect(() => {
    const wanted = window.location.hash.slice(1);
    if (SECTIONS.some((s) => s.id === wanted)) setId(wanted);
  }, []);
  const { Section } = SECTIONS.find((s) => s.id === id)!;

  return (
    <>
      <header className={styles.header}>
        <div className="wrap">
          <span className={`display ${styles.brand}`}>Site admin</span>
          <nav aria-label="Admin">
            {SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={section.id === id ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  if (section.id === id || !canLeave()) return;
                  window.history.replaceState(
                    window.history.state,
                    "",
                    `#${section.id}`
                  );
                  setId(section.id);
                }}
              >
                {section.label}
              </a>
            ))}
          </nav>
          <div className={styles.header_actions}>
            <a href="/" target="_blank" rel="noreferrer">
              View site
            </a>
            <button
              type="button"
              onClick={async () => {
                if (!canLeave()) return;
                await adminApi("DELETE", "session").catch(() => {});
                window.location.reload();
              }}
            >
              Sign out
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className={`wrap ${styles.main}`}>
        <Section key={id} />
      </main>
    </>
  );
};

const Admin = ({ signedIn, missing, minLength }: AdminProps) => (
  <>
    <Head>
      <title>Site admin</title>
      <meta name="robots" content="noindex, nofollow" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    </Head>
    {missing.length > 0 ? (
      <main className={styles.login}>
        <div>
          <h1 className="display">Almost ready</h1>
          <p>
            Add these environment variables in Vercel, then redeploy the site:
          </p>
          <ul>
            {missing.map((name) => (
              <li key={name}>
                <code>{name}</code>
                {name === "ADMIN_PASSWORD" &&
                  `: at least ${minLength} characters`}
              </li>
            ))}
          </ul>
        </div>
      </main>
    ) : signedIn ? (
      <Dashboard />
    ) : (
      <Login />
    )}
  </>
);

export default Admin;
