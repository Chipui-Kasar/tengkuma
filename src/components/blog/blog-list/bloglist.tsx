import { formatDate } from "@/functions/common-function";
import { getTopic } from "@/functions/topics";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { BlogCardTypes } from "../blog-cards/BlogCardTypes";
import styles from "./bloglist.module.scss";

// Compact index of posts: one ruled row each.
const BlogList = ({ data }: { data: BlogCardTypes[] }) => (
  <ul className={styles.list}>
    {data.map((item) => (
      <li key={item.slug}>
        <Link href={"/blog/posts/" + item.slug} className={styles.row}>
          <time dateTime={item.date} suppressHydrationWarning>
            {formatDate(new Date(item.date))}
          </time>
          <h3>{item.title}</h3>
          <span className={styles.topic}>{getTopic(item).label}</span>
          <span className={styles.thumb}>
            {item.coverImage?.url && (
              <Image src={item.coverImage.url} alt="" fill sizes="128px" />
            )}
          </span>
        </Link>
      </li>
    ))}
  </ul>
);

export default BlogList;
