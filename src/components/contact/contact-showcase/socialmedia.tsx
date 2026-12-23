import React from "react";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  XIcon,
} from "@/components/icons/icons";
import styles from "./socialmedia.module.scss";

const socialMediaData = [
  {
    name: "Facebook",
    url: "https://www.facebook.com/chipui.kasar.3",
    icon: <FacebookIcon />,
  },
  {
    name: "X (Twitter)",
    url: "https://www.twitter.com/ChipuiKasar",
    icon: <XIcon />,
  },
  {
    name: "Instagram",
    url: "https://www.instagram.com/chipui_ks",
    icon: <InstagramIcon />,
  },
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/in/chipui-kasar-78058b104/",
    icon: <LinkedInIcon />,
  },
  // Add more social media platforms as needed
];

const SocialMedia = ({ showNames = false }: { showNames?: boolean }) => (
  <ul className={`${styles.social} ${showNames ? styles.named : ""}`}>
    {socialMediaData.map(({ name, url, icon }) => (
      <li key={name}>
        <a
          href={url}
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

export default SocialMedia;
