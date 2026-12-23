import React from "react";
import { MoonIcon, SunIcon } from "../icons/icons";
import styles from "./themetoggle.module.scss";

const toggleTheme = () => {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
};

// Both icons are rendered and CSS shows the right one, because the active
// theme is only known in the browser.
const ThemeToggle = () => (
  <button
    type="button"
    className={styles.toggle}
    onClick={toggleTheme}
    aria-label="Switch between light and dark theme"
  >
    <span className={styles.moon}>
      <MoonIcon />
    </span>
    <span className={styles.sun}>
      <SunIcon />
    </span>
  </button>
);

export default ThemeToggle;
