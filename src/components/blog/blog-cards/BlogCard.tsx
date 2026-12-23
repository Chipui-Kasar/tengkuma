import Link from "next/link";
import React from "react";
import { BlogCardTypes } from "./BlogCardTypes";
import styles from "./blogcards.module.scss";
import { formatDate } from "@/functions/common-function";
import { getTopic } from "@/functions/topics";
import Image from "next/image";

const BlogCard = ({ data }: { data: BlogCardTypes[] }) => {
  return (
    <ul className={styles.container}>
      {data.map((item) => (
        <li key={item.slug}>
          <Link href={"/blog/posts/" + item.slug} className={styles.card}>
            <div className={styles.cover}>
              {item.coverImage?.url && (
                <Image
                  src={item.coverImage.url}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 92vw, (max-width: 1000px) 46vw, 400px"
                />
              )}
            </div>
            <div className={styles.meta}>
              <span>{getTopic(item).label}</span>
              <time dateTime={item.date} suppressHydrationWarning>
                {formatDate(new Date(item.date))}
              </time>
            </div>
            <h3 className={styles.title}>{item.title}</h3>
            <p className={styles.description}>{item.excerpt}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
};

export default BlogCard;
