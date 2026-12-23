import { SearchIcon } from "@/components/icons/icons";
import { countTopics, getTopic, TOPICS } from "@/functions/topics";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Blogbanner from "../blog-banner/blogbanner";
import BlogCard from "../blog-cards/BlogCard";
import { BlogCardTypes } from "../blog-cards/BlogCardTypes";
import styles from "./blogexplorer.module.scss";

const matchesQuery = (post: BlogCardTypes, query: string) => {
  const text = [post.title, post.excerpt, ...(post.tags ?? [])]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};

const BlogExplorer = ({ posts }: { posts: BlogCardTypes[] }) => {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");

  // Links such as /blog?topic=power-bi and /blog?q=spfx open pre-filtered.
  useEffect(() => {
    if (!router.isReady) return;
    const { q, topic: t } = router.query;
    setQuery(typeof q === "string" ? q : "");
    setTopic(typeof t === "string" && TOPICS.some((x) => x.id === t) ? t : "");
  }, [router.isReady, router.query]);

  // On phones the topics scroll sideways; keep the active one in view.
  const topicsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = topicsRef.current;
    const active = list?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (list && active) {
      list.scrollLeft =
        active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
    }
  }, [topic]);

  const update = (nextQuery: string, nextTopic: string) => {
    setQuery(nextQuery);
    setTopic(nextTopic);
    // Keep the address shareable without adding a history entry per keystroke.
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextTopic) params.set("topic", nextTopic);
    const search = params.toString();
    const url = "/blog" + (search && "?" + search);
    // Next.js restores the page from this state on Back, so update it as well.
    window.history.replaceState({ ...window.history.state, url, as: url }, "", url);
  };

  const topics = useMemo(() => countTopics(posts), [posts]);

  const trimmed = query.trim();
  const isFiltering = Boolean(trimmed || topic);
  const results = posts.filter(
    (p) =>
      (!topic || getTopic(p).id === topic) &&
      (!trimmed || matchesQuery(p, trimmed))
  );

  return (
    <>
      <div className={styles.controls}>
        <div className={styles.search} role="search">
          <label htmlFor="blog-search" className="sr-only">
            Search posts
          </label>
          <SearchIcon />
          <input
            id="blog-search"
            type="search"
            value={query}
            placeholder="Search posts"
            autoComplete="off"
            onChange={(e) => update(e.target.value, topic)}
          />
        </div>
        <div
          ref={topicsRef}
          className={styles.topics}
          role="group"
          aria-label="Filter by topic"
        >
          <button
            type="button"
            aria-pressed={!topic}
            onClick={() => update(query, "")}
          >
            All
          </button>
          {topics.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={topic === t.id}
              onClick={() => update(query, topic === t.id ? "" : t.id)}
            >
              {t.label} <span>{t.count}</span>
            </button>
          ))}
        </div>
      </div>

      {!isFiltering && posts[0] && <Blogbanner post={posts[0]} />}

      <div className={styles.heading}>
        <h2 className="display">{isFiltering ? "Results" : "All posts"}</h2>
        <p role="status">
          {isFiltering &&
            `${results.length} ${results.length === 1 ? "post" : "posts"}`}
        </p>
      </div>

      {results.length > 0 ? (
        <BlogCard data={isFiltering ? results : results.slice(1)} />
      ) : (
        <div className={styles.empty}>
          <p>No posts match your search. Try a shorter word or another topic.</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => update("", "")}
          >
            Show all posts
          </button>
        </div>
      )}
    </>
  );
};

export default BlogExplorer;
