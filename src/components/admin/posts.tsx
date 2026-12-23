import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import type { AstNode } from "@/content/ast";
import { formatDate } from "@/functions/common-function";
import { adminApi, Saved, savedMessage, uploadImage } from "./admin-api";
import styles from "./admin.module.scss";
import { Field, Notice, NoticeLine, Status } from "./fields";
import type { RichTextHandle } from "./rich-text";
import { canLeave, useUnsaved } from "./use-unsaved";

type RichTextProps = React.ComponentProps<typeof import("./rich-text").default>;
// The editor is large and only runs in a browser, so it loads when needed.
const RichText = dynamic(
  () =>
    import("./rich-text").then(({ default: Editor }) => {
      const Loaded = ({
        handle,
        ...props
      }: Omit<RichTextProps, "ref"> & {
        handle: React.Ref<RichTextHandle>;
      }) => <Editor ref={handle} {...props} />;
      return Loaded;
    }),
  { ssr: false, loading: () => <p>Loading the editor…</p> }
);

interface PostRow {
  id: string;
  title: string;
  slug: string;
  date: string;
  cover: string | null;
  status: string;
}
interface Author {
  id: string;
  name: string;
}
interface Form {
  /** Changes when another post is opened, which reloads the editor. */
  key: number;
  id?: string;
  title: string;
  slug: string;
  savedSlug: string;
  liveSlug: string | null;
  date: string;
  excerpt: string;
  tags: string;
  authorId: string;
  cover: { id: string; url: string } | null;
  seo: { id?: string; title: string; description: string; keywords: string };
  content: AstNode[];
  status: string;
}

const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
const toSlug = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/, "");
const today = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const Posts = () => {
  const [posts, setPosts] = useState<PostRow[] | null>(null);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [hasLoss, setHasLoss] = useState(false);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const editor = useRef<RichTextHandle>(null);
  const cover = useRef<HTMLInputElement>(null);
  useUnsaved(isDirty);

  const load = useCallback(async () => {
    const data = await adminApi<{ posts: PostRow[]; authors: Author[] }>(
      "GET",
      "posts"
    );
    setPosts(data.posts);
    setAuthors(data.authors);
  }, []);
  useEffect(() => {
    load().catch((e) => setNotice({ text: e.message, isError: true }));
  }, [load]);

  const run = async (name: string, action: () => Promise<Notice>) => {
    setBusy(name);
    setNotice(null);
    try {
      setNotice(await action());
    } catch (error: any) {
      setNotice({ text: error.message, isError: true });
    }
    setBusy("");
  };

  const show = (next: Omit<Form, "key">) => {
    setHasLoss(false);
    setIsDirty(false);
    setForm({ ...next, key: Date.now() });
    window.scrollTo(0, 0);
  };
  const close = () => {
    setForm(null);
    setIsDirty(false);
    window.scrollTo(0, 0);
  };

  const open = (id: string) =>
    run(id, async () => {
      const { post } = await adminApi<{ post: any }>("GET", `posts?id=${id}`);
      show({
        id: post.id,
        title: post.title ?? "",
        slug: post.slug ?? "",
        savedSlug: post.slug ?? "",
        liveSlug: post.liveSlug,
        date: post.date ?? "",
        excerpt: post.excerpt ?? "",
        tags: (post.tags ?? []).join("\n"),
        authorId: post.author?.id ?? "",
        cover: post.coverImage,
        seo: {
          id: post.seo?.id,
          title: post.seo?.title ?? "",
          description: post.seo?.description ?? "",
          keywords: (post.seo?.keywords ?? []).join("\n"),
        },
        content: post.content,
        status: post.status,
      });
      return null;
    });

  const create = () => {
    setNotice(null);
    show({
      title: "",
      slug: "",
      savedSlug: "",
      liveSlug: null,
      date: today(),
      excerpt: "",
      tags: "",
      authorId: authors[0]?.id ?? "",
      cover: null,
      seo: { title: "", description: "", keywords: "" },
      content: [],
      status: "draft",
    });
  };

  const change = (part: Partial<Form>) => {
    setForm((f) => f && { ...f, ...part });
    setIsDirty(true);
  };
  const changeSeo = (key: keyof Form["seo"]) => (value: string) => {
    setForm((f) => f && { ...f, seo: { ...f.seo, [key]: value } });
    setIsDirty(true);
  };

  const save = (publish: boolean) => {
    if (!form) return;
    run(publish ? "publish" : "draft", async () => {
      const content = editor.current?.getChanges();
      const saved = await adminApi<
        Saved & {
          id: string;
          slug: string;
          seoId: string | null;
          liveSlug: string | null;
          status: string;
        }
      >("POST", "posts", {
        id: form.id,
        title: form.title,
        slug: form.slug,
        savedSlug: form.savedSlug,
        date: form.date,
        excerpt: form.excerpt,
        tags: toLines(form.tags),
        authorId: form.authorId,
        coverId: form.cover?.id,
        seo: { ...form.seo, keywords: toLines(form.seo.keywords) },
        content: content ?? (form.id ? undefined : []),
        publish,
      });
      editor.current?.markSaved();
      setForm(
        (f) =>
          f && {
            ...f,
            id: saved.id,
            slug: saved.slug,
            savedSlug: saved.slug,
            liveSlug: saved.liveSlug,
            status: saved.status,
            seo: { ...f.seo, id: saved.seoId ?? undefined },
          }
      );
      setIsDirty(false);
      // The post is saved by now, so a failed refresh of the list is no error.
      load().catch(() => {});
      if (!publish)
        return {
          text: saved.liveSlug
            ? "Saved. Visitors still see the old version until you publish."
            : "Saved as a draft. Only you can see it.",
        };
      return {
        text: savedMessage(saved, "Published."),
        isError: !!saved.warning,
      };
    });
  };

  const act = (done: string, request: () => Promise<Saved>) =>
    run("act", async () => {
      const saved = await request();
      const title = form?.title;
      close();
      await load();
      return {
        text: saved.stale?.length
          ? `${done} “${title}”. The site will catch up within an hour.`
          : `${done} “${title}”.`,
      };
    });

  if (form)
    return (
      <form
        className={styles.panel}
        onSubmit={(e) => {
          e.preventDefault();
          save(true);
        }}
      >
        <div className={styles.panel_head}>
          <h1>{form.id ? "Edit post" : "New post"}</h1>
          <Status value={form.status} />
          {form.liveSlug && (
            <a
              className={styles.quiet}
              href={`/blog/posts/${form.liveSlug}`}
              target="_blank"
              rel="noreferrer"
            >
              View post
            </a>
          )}
          <button
            type="button"
            className={styles.quiet}
            onClick={() => {
              if (!canLeave()) return;
              close();
              setNotice(null);
            }}
          >
            Back to all posts
          </button>
        </div>
        {hasLoss && (
          <p className={`${styles.notice} ${styles.error}`}>
            This post has formatting the editor can&apos;t keep. You can safely
            change the title, picture and other details, but if you edit the
            text, check the post after publishing.
          </p>
        )}

        <div className={styles.post_form}>
          <div className={styles.stack}>
            <Field
              label="Title"
              required
              value={form.title}
              onChange={(title) =>
                change(
                  !form.id && form.slug === toSlug(form.title)
                    ? { title, slug: toSlug(title) }
                    : { title }
                )
              }
            />
            <RichText
              key={form.key}
              handle={editor}
              label="Post text"
              content={form.content}
              onEdit={() => setIsDirty(true)}
              onLoss={() => setHasLoss(true)}
              onError={(text) => setNotice({ text, isError: true })}
            />
          </div>

          <div className={styles.stack}>
            <div className={styles.field}>
              <span className={styles.label}>Cover picture</span>
              <div className={styles.cover}>
                {form.cover ? (
                  <Image
                    src={form.cover.url}
                    alt="Cover picture"
                    width={640}
                    height={360}
                  />
                ) : (
                  <span>No picture yet</span>
                )}
              </div>
              <div className={styles.row_actions}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={!!busy}
                  onClick={() => cover.current?.click()}
                >
                  {busy === "cover" ? "Uploading…" : "Choose picture"}
                </button>
                {form.cover && (
                  <button
                    type="button"
                    className={styles.quiet}
                    onClick={() => change({ cover: null })}
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                ref={cover}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                hidden
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  e.target.value = "";
                  if (picked)
                    run("cover", async () => {
                      const { id, url } = await uploadImage(picked);
                      change({ cover: { id, url } });
                      return null;
                    });
                }}
              />
            </div>
            <Field
              label="Summary"
              long
              value={form.excerpt}
              onChange={(excerpt) => change({ excerpt })}
              hint="Shown on the post cards and under the title."
            />
            <Field
              label="Date"
              type="date"
              required
              value={form.date}
              onChange={(date) => change({ date })}
            />
            <Field
              label="Web address"
              required
              value={form.slug}
              onChange={(slug) => change({ slug })}
              hint={
                form.liveSlug
                  ? "Changing this breaks links people already shared."
                  : "The last part of the post's link."
              }
            />
            <Field
              label="Tags"
              long
              rows={4}
              value={form.tags}
              onChange={(tags) => change({ tags })}
              hint="One per line. They also decide the topic."
            />
            {authors.length > 1 && (
              <div className={styles.field}>
                <label htmlFor="post-author">Author</label>
                <select
                  id="post-author"
                  value={form.authorId}
                  onChange={(e) => change({ authorId: e.target.value })}
                >
                  {authors.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <details className={styles.more}>
              <summary>Google and sharing</summary>
              <div className={styles.stack}>
                <Field
                  label="Title in Google"
                  value={form.seo.title}
                  onChange={changeSeo("title")}
                  hint="Leave empty to use the post title."
                />
                <Field
                  label="Description in Google"
                  long
                  value={form.seo.description}
                  onChange={changeSeo("description")}
                />
                <Field
                  label="Search keywords"
                  long
                  value={form.seo.keywords}
                  onChange={changeSeo("keywords")}
                  hint="One per line."
                />
              </div>
            </details>
          </div>
        </div>

        <div className={styles.actions}>
          <button type="submit" className="btn" disabled={!!busy}>
            {busy === "publish"
              ? "Publishing…"
              : form.liveSlug
                ? "Publish changes"
                : "Publish"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!!busy}
            onClick={() => save(false)}
          >
            {busy === "draft" ? "Saving…" : "Save draft"}
          </button>
          <NoticeLine notice={notice} />
          {form.id && (
            <span className={styles.row_actions}>
              {form.liveSlug && (
                <button
                  type="button"
                  className={styles.quiet}
                  disabled={!!busy}
                  onClick={() =>
                    window.confirm(
                      `Take “${form.title}” off the site? You can publish it again later.`
                    ) &&
                    act("Taken off the site:", () =>
                      adminApi("PUT", "posts", { id: form.id })
                    )
                  }
                >
                  Take off the site
                </button>
              )}
              <button
                type="button"
                className={styles.danger}
                disabled={!!busy}
                onClick={() =>
                  window.confirm(
                    `Delete “${form.title}” for good? This can't be undone.`
                  ) &&
                  act("Deleted:", () =>
                    adminApi("DELETE", `posts?id=${form.id}`)
                  )
                }
              >
                Delete
              </button>
            </span>
          )}
        </div>
      </form>
    );

  const matches = posts?.filter((p) =>
    p.title.toLowerCase().includes(filter.trim().toLowerCase())
  );
  return (
    <section className={styles.panel}>
      <div className={styles.panel_head}>
        <h1>Blog</h1>
        <button
          type="button"
          className="btn"
          disabled={!posts}
          onClick={create}
        >
          Write a post
        </button>
      </div>
      <NoticeLine notice={notice} />
      {!posts && !notice?.isError && (
        <p className={styles.hint}>Loading posts…</p>
      )}
      {posts && (
        <Field label="Find a post" value={filter} onChange={setFilter} />
      )}
      {matches?.length === 0 && (
        <p className={styles.empty}>
          {posts?.length ? "No post has that in its title." : "No posts yet."}
        </p>
      )}
      <ul className={styles.rows}>
        {matches?.map((post) => (
          <li key={post.id}>
            <span className={styles.thumb}>
              {post.cover && (
                <Image src={post.cover} alt="" width={64} height={64} />
              )}
            </span>
            <span className={styles.row_text}>
              <strong>{post.title}</strong>
              <span>
                {formatDate(new Date(post.date))}
                <Status value={post.status} />
              </span>
            </span>
            <span className={styles.row_actions}>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!!busy}
                onClick={() => open(post.id)}
              >
                {busy === post.id ? "Opening…" : "Edit"}
                <span className="sr-only"> {post.title}</span>
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Posts;
