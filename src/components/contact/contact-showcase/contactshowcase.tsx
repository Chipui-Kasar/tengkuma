import React from "react";
import { useSite } from "@/content/site-context";
import styles from "./contactshowcase.module.scss";
import SocialMedia from "./socialmedia";
function Contactshowcase() {
  const site = useSite();
  return (
    <aside className={styles.container}>
      <h2>{site["contact.socialTitle"]}</h2>
      <SocialMedia showNames />
      {site["contact.socialNote"] && <p>{site["contact.socialNote"]}</p>}
    </aside>
  );
}

export default Contactshowcase;
