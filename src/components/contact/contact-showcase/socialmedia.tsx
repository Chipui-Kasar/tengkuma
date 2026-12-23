import React from "react";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  XIcon,
} from "@/components/icons/icons";
import { useSite } from "@/content/site-context";
import styles from "./socialmedia.module.scss";

const NETWORKS = [
  { name: "Facebook", key: "social.facebook", icon: <FacebookIcon /> },
  { name: "X (Twitter)", key: "social.x", icon: <XIcon /> },
  { name: "Instagram", key: "social.instagram", icon: <InstagramIcon /> },
  { name: "LinkedIn", key: "social.linkedin", icon: <LinkedInIcon /> },
] as const;

const SocialMedia = ({ showNames = false }: { showNames?: boolean }) => {
  const site = useSite();
  return (
    <ul className={`${styles.social} ${showNames ? styles.named : ""}`}>
      {NETWORKS.filter(({ key }) => site[key]).map(({ name, key, icon }) => (
        <li key={name}>
          <a
            href={site[key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={showNames ? undefined : name}
          >
            {icon}
            {showNames && <span>{name}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
};

export default SocialMedia;
