import { formatDate } from "@/functions/common-function";
import { getTopic } from "@/functions/topics";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { BlogCardTypes } from "../blog-cards/BlogCardTypes";
import styles from "./blogbanner.module.scss";

// The newest post, shown large. Cover images are often text banners, so the
// whole image is shown instead of being cropped to a fixed shape.
function Blogbanner({ post }: { post: BlogCardTypes }) {
  const { url, width, height } = post.coverImage ?? {};

  return (
    <article className={styles.banner}>
      <Link href={"/blog/posts/" + post.slug} className={styles.link}>
        {url && (
          <div className={styles.cover}>
            <Image
              src={url}
              alt=""
              width={width || 1200}
              height={height || 675}
              priority
              sizes="(max-width: 800px) 92vw, 600px"
            />
          </div>
        )}
        <div className={styles.text}>
          <div className={styles.meta}>
            <span>{getTopic(post).label}</span>
            <time dateTime={post.date} suppressHydrationWarning>
              {formatDate(new Date(post.date))}
            </time>
          </div>
          <h2 className={styles.title}>{post.title}</h2>
          <p className={styles.description}>{post.excerpt}</p>
          <span className={styles.more}>Read the latest post</span>
        </div>
      </Link>
    </article>
  );
}

export default Blogbanner;
