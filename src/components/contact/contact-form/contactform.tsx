import React, { useState } from "react";
import { ExternalIcon } from "@/components/icons/icons";
import styles from "./contactform.module.scss";

// WhatsApp needs the full international number: country code first, digits only.
const WHATSAPP_NUMBER = "918264163783";

function Contactform() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = [
      `Name: ${name}`,
      `Number: ${phone}`,
      `Email: ${email}`,
      `Subject: ${subject}`,
      `Message: ${message}`,
    ].join("\n");
    window.open(
      `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(
        text
      )}`,
      "_blank",
      "noopener"
    );
  };

  return (
    <form className={styles.contact_form} onSubmit={handleSubmit}>
      <div className={styles.form_group}>
        <label htmlFor="name">Name</label>
        <input
          type="text"
          id="name"
          name="name"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className={styles.form_group}>
        <label htmlFor="email">
          Email <span>(optional)</span>
        </label>
        <input
          type="email"
          id="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className={styles.form_group}>
        <label htmlFor="number">
          Phone <span>(optional)</span>
        </label>
        <input
          type="tel"
          id="number"
          name="number"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>
      <div className={styles.form_group}>
        <label htmlFor="subject">
          Subject <span>(optional)</span>
        </label>
        <input
          type="text"
          id="subject"
          name="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>
      <div className={`${styles.form_group} ${styles.wide}`}>
        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          name="message"
          rows={6}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        ></textarea>
      </div>
      <div className={`${styles.submit} ${styles.wide}`}>
        <button type="submit" className="btn">
          Send on WhatsApp <ExternalIcon />
        </button>
        <p>Opens WhatsApp with your message ready to send.</p>
      </div>
    </form>
  );
}

export default Contactform;
