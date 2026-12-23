import { gql } from "graphql-request";
import { AdminError, adminToken, refreshPages, withAdmin } from "@/server/auth";
import { hygraph } from "@/server/hygraph";
import { cleanAst } from "@/content/ast";

export const config = {
  maxDuration: 30,
  api: { bodyParser: { sizeLimit: "4mb" } },
};

const LIST = gql`
  query List($skip: Int!) {
    posts(stage: DRAFT, orderBy: date_DESC, first: 100, skip: $skip) {
      id
      title
      slug
      date
      updatedAt
      coverImage {
        url
      }
      documentInStages(stages: [PUBLISHED]) {
        updatedAt
      }
    }
    authors(stage: DRAFT, first: 20) {
      id
      name
    }
  }
`;
const ONE = gql`
  query One($id: ID!) {
    post(where: { id: $id }, stage: DRAFT) {
      id
      title
      slug
      date
      excerpt
      tags
      updatedAt
      content {
        raw
      }
      coverImage {
        id
        url
      }
      author {
        id
      }
      seo {
        id
        title
        description
        keywords
      }
      documentInStages(stages: [PUBLISHED]) {
        updatedAt
        slug
      }
    }
  }
`;
const SAVED = gql`
  fragment Saved on Post {
    id
    slug
    updatedAt
    seo {
      id
    }
    coverImage {
      id
    }
  }
`;
const CREATE = gql`
  ${SAVED}
  mutation Create($data: PostCreateInput!) {
    post: createPost(data: $data) {
      ...Saved
    }
  }
`;
const UPDATE = gql`
  ${SAVED}
  mutation Update($id: ID!, $data: PostUpdateInput!) {
    post: updatePost(where: { id: $id }, data: $data) {
      ...Saved
    }
  }
`;
// The search details and the cover are separate entries in Hygraph. The live
// site only sees them once they are published too.
const PUBLISH = gql`
  mutation Publish(
    $id: ID!
    $seo: ID!
    $cover: ID!
    $hasSeo: Boolean!
    $hasCover: Boolean!
  ) {
    publishSeo(where: { id: $seo }, to: [PUBLISHED]) @include(if: $hasSeo) {
      id
    }
    publishAsset(where: { id: $cover }, to: [PUBLISHED])
      @include(if: $hasCover) {
      id
    }
    publishPost(where: { id: $id }, to: [PUBLISHED]) {
      id
    }
  }
`;
const HIDE = gql`
  mutation Hide($id: ID!) {
    unpublishPost(where: { id: $id }, from: [PUBLISHED]) {
      id
    }
  }
`;
const DELETE = gql`
  mutation Delete($id: ID!) {
    deletePost(where: { id: $id }) {
      id
    }
  }
`;

const text = (value: unknown, max: number) =>
  String(value ?? "")
    .trim()
    .slice(0, max);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

type Published = { updatedAt: string; slug: string };
const statusOf = (updatedAt: string, [live]: Published[]) => {
  if (!live) return "draft";
  return new Date(updatedAt) > new Date(live.updatedAt) ? "changed" : "live";
};

const readForm = (body: any, isNew: boolean) => {
  const title = text(body?.title, 300);
  const slug = text(body?.slug, 200);
  const date = text(body?.date, 10);
  if (!title) throw new AdminError("Give the post a title.");
  // Existing addresses are left alone, whatever they look like.
  if (!SLUG.test(slug) && (isNew || slug !== body?.savedSlug))
    throw new AdminError(
      "The web address can only have letters, numbers and single dashes."
    );
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)))
    throw new AdminError("Choose a date.");

  const seo = {
    title: text(body?.seo?.title, 300) || null,
    description: text(body?.seo?.description, 1000) || null,
    keywords: (Array.isArray(body?.seo?.keywords) ? body.seo.keywords : [])
      .map((k: unknown) => text(k, 100))
      .filter(Boolean)
      .slice(0, 50),
  };
  const hasSeo = !!(seo.title || seo.description || seo.keywords.length);
  const seoId = text(body?.seo?.id, 60);
  const coverId = text(body?.coverId, 60);
  const authorId = text(body?.authorId, 60);

  return {
    title,
    slug,
    date,
    excerpt: text(body?.excerpt, 2000) || null,
    tags: (Array.isArray(body?.tags) ? body.tags : [])
      .map((t: unknown) => text(t, 200))
      .filter(Boolean)
      .slice(0, 50),
    ...(authorId && { author: { connect: { id: authorId } } }),
    ...(coverId
      ? { coverImage: { connect: { id: coverId } } }
      : !isNew && { coverImage: { disconnect: true } }),
    ...(!isNew && seoId
      ? { seo: { update: { where: { id: seoId }, data: seo } } }
      : hasSeo && { seo: { create: seo } }),
  };
};

export default withAdmin(async (req, res) => {
  const token = adminToken();
  const id = text(req.body?.id ?? req.query.id, 60);

  if (req.method === "GET" && id) {
    const { post } = await hygraph(ONE, { id }, token);
    if (!post) throw new AdminError("That post no longer exists.", 404);
    const { documentInStages, content, ...rest } = post;
    return res.status(200).json({
      post: {
        ...rest,
        content: content?.raw?.children ?? [],
        liveSlug: documentInStages[0]?.slug ?? null,
        status: statusOf(post.updatedAt, documentInStages),
      },
    });
  }

  if (req.method === "GET") {
    const posts: any[] = [];
    let authors: any[] = [];
    for (;;) {
      const page = await hygraph(LIST, { skip: posts.length }, token);
      posts.push(...page.posts);
      authors = page.authors;
      if (page.posts.length < 100) break;
    }
    return res.status(200).json({
      authors,
      posts: posts.map(({ documentInStages, coverImage, ...p }) => ({
        ...p,
        cover: coverImage?.url ?? null,
        status: statusOf(p.updatedAt, documentInStages),
      })),
    });
  }

  // Everything that shows this post, at its old address and its new one.
  const pagesFor = (...slugs: unknown[]) => [
    "/",
    "/home",
    "/blog",
    ...slugs
      .filter((s, i): s is string => !!s && slugs.indexOf(s) === i)
      .map((s) => `/blog/posts/${encodeURIComponent(s)}`),
  ];
  const liveSlug = async () => {
    const { post } = await hygraph(
      gql`
        query Live($id: ID!) {
          post(where: { id: $id }) {
            slug
          }
        }
      `,
      { id }
    );
    return post?.slug;
  };

  if (req.method === "POST") {
    const isNew = !id;
    const publish = req.body?.publish === true;
    const data: Record<string, unknown> = readForm(req.body, isNew);
    // The text is only sent when it was edited, so saving a new title or
    // cover can never touch what the post says.
    if (isNew || req.body?.content !== undefined) {
      const content = cleanAst(req.body?.content);
      if (!content.length)
        throw new AdminError("Write something in the post first.");
      data.content = { children: content };
    }
    const oldSlug = isNew ? null : await liveSlug();
    const { post } = isNew
      ? await hygraph(CREATE, { data }, token)
      : await hygraph(UPDATE, { id, data }, token);
    const result = {
      id: post.id,
      slug: post.slug,
      seoId: post.seo?.id ?? null,
      liveSlug: oldSlug ?? null,
      status: oldSlug ? "changed" : "draft",
    };
    if (!publish) return res.status(200).json(result);
    try {
      await hygraph(
        PUBLISH,
        {
          id: post.id,
          seo: post.seo?.id ?? "",
          cover: post.coverImage?.id ?? "",
          hasSeo: !!post.seo,
          hasCover: !!post.coverImage,
        },
        token
      );
    } catch (error) {
      if (!isNew) throw error;
      return res.status(200).json({
        ...result,
        warning: "Saved as a draft, but Hygraph didn't publish it. Try again.",
      });
    }
    return res.status(200).json({
      ...result,
      liveSlug: post.slug,
      status: "live",
      stale: await refreshPages(res, pagesFor(post.slug, oldSlug)),
    });
  }

  if (!id) throw new AdminError("Choose a post first.");
  if (req.method !== "PUT" && req.method !== "DELETE")
    return res.status(405).end();
  const slug = await liveSlug();
  await hygraph(req.method === "PUT" ? HIDE : DELETE, { id }, token);
  return res
    .status(200)
    .json({ id, stale: slug ? await refreshPages(res, pagesFor(slug)) : [] });
});
