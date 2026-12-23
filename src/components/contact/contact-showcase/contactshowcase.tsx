import React from "react";
import styles from "./contactshowcase.module.scss";
import SocialMedia from "./socialmedia";
function Contactshowcase() {
  return (
    <aside className={styles.container}>
      <h2>Available here too</h2>
      <SocialMedia showNames />
      <p>Looking forward to hearing from you.</p>
    </aside>
  );
}

export default Contactshowcase;
