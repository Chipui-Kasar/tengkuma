// CMS tags are free text (often whole questions), so posts are grouped into a
// small set of topics from their title and tags. First matching rule wins.
const RULES: { id: string; label: string; match: RegExp }[] = [
  { id: "power-bi", label: "Power BI", match: /\bpowe?r? ?bi\b/ },
  {
    id: "sharepoint",
    label: "SharePoint & SPFx",
    match: /sharepoint|spfx|pnp|microsoft ?graph|application customizer/,
  },
  { id: "health", label: "Health", match: /\bhealth\b|blood pressure/ },
  { id: "earning", label: "Earning online", match: /\bearn\b|\bmoney\b/ },
  {
    id: "tech",
    label: "Tech & AI",
    match:
      /\bai\b|hosting|metaverse|phishing|whats ?app|youtube|trusted platform/,
  },
];
const FALLBACK = { id: "life", label: "Life & places" };

export const TOPICS = [
  ...RULES.map(({ id, label }) => ({ id, label })),
  FALLBACK,
];

export const getTopic = (post: { title: string; tags?: string[] | null }) => {
  const text = [post.title, ...(post.tags ?? [])].join(" ").toLowerCase();
  const rule = RULES.find((r) => r.match.test(text)) ?? FALLBACK;
  return { id: rule.id, label: rule.label };
};

export const countTopics = (posts: { title: string; tags?: string[] | null }[]) =>
  TOPICS.map((topic) => ({
    ...topic,
    count: posts.filter((post) => getTopic(post).id === topic.id).length,
  }))
    .filter((topic) => topic.count > 0)
    .sort((a, b) => b.count - a.count);
