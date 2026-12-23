import React, { useEffect, useState } from "react";
import {
  CONTENT_GROUPS,
  ContentKey,
  DEFAULT_CONTENT,
  SiteContent,
} from "@/content/site-content";
import { adminApi, Saved, savedMessage } from "./admin-api";
import styles from "./admin.module.scss";
import { Field, Notice, NoticeLine } from "./fields";
import { useUnsaved } from "./use-unsaved";

const PageText = () => {
  const [saved, setSaved] = useState<SiteContent | null>(null);
  const [content, setContent] = useState<SiteContent | null>(null);
  const [groupId, setGroupId] = useState<string>(CONTENT_GROUPS[0].id);
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const isChanged = (key: ContentKey) =>
    !!content && !!saved && content[key] !== saved[key];
  const isDirty = CONTENT_GROUPS.some((g) =>
    g.fields.some((f) => isChanged(f.key))
  );
  useUnsaved(isDirty);

  useEffect(() => {
    adminApi<{ content: SiteContent }>("GET", "content")
      .then((data) => {
        setSaved(data.content);
        setContent(data.content);
      })
      .catch((e) => setNotice({ text: e.message, isError: true }));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    setNotice(null);
    try {
      const result = await adminApi<Saved & { content: SiteContent }>(
        "POST",
        "content",
        { content }
      );
      setSaved(result.content);
      setContent(result.content);
      setNotice({ text: savedMessage(result, "Saved.") });
    } catch (error: any) {
      setNotice({ text: error.message, isError: true });
    }
    setIsBusy(false);
  };

  const group = CONTENT_GROUPS.find((g) => g.id === groupId)!;
  return (
    <form className={styles.panel} onSubmit={save}>
      <div className={styles.panel_head}>
        <h1>Pages</h1>
        {"path" in group && (
          <a
            className={styles.quiet}
            href={group.path}
            target="_blank"
            rel="noreferrer"
          >
            View this page
          </a>
        )}
      </div>
      <div className={styles.page_text}>
        <nav aria-label="Choose a page" className={styles.page_list}>
          {CONTENT_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-current={g.id === groupId ? "true" : undefined}
              onClick={() => setGroupId(g.id)}
            >
              {g.label}
              {g.fields.some((f) => isChanged(f.key)) && (
                <span className={styles.dot}>
                  <span className="sr-only">(not saved)</span>
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className={styles.stack}>
          <h2>{group.label}</h2>
          {!content && !notice?.isError && (
            <p className={styles.hint}>Loading the text…</p>
          )}
          {content &&
            group.fields.map((field) => {
              const key: ContentKey = field.key;
              return (
                <div key={key} className={styles.text_field}>
                  <Field
                    label={field.label}
                    long={"long" in field}
                    rows={4}
                    hint={"hint" in field ? field.hint : undefined}
                    value={content[key]}
                    onChange={(value) => {
                      setContent({ ...content, [key]: value });
                      setNotice(null);
                    }}
                  />
                  {content[key] !== DEFAULT_CONTENT[key] && (
                    <button
                      type="button"
                      className={styles.quiet}
                      onClick={() => {
                        setContent({ ...content, [key]: DEFAULT_CONTENT[key] });
                        setNotice(null);
                      }}
                    >
                      Use the original text
                      <span className="sr-only"> for {field.label}</span>
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      </div>
      <div className={styles.actions}>
        <button type="submit" className="btn" disabled={isBusy || !isDirty}>
          {isBusy ? "Saving…" : "Save changes"}
        </button>
        <NoticeLine notice={notice} />
      </div>
    </form>
  );
};

export default PageText;
