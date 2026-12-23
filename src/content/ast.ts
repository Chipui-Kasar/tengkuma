/** The rich text format Hygraph stores posts in. */
export interface AstNode {
  type?: string;
  text?: string;
  children?: AstNode[];
  [key: string]: unknown;
}

export const MARKS = [
  "bold",
  "italic",
  "underline",
  "strikethrough",
  "code",
  "subscript",
  "superscript",
];

/** Colour helpers and spacers are plain names from src/styles/globals.css. */
export const isBoxName = (name: unknown): name is string =>
  typeof name === "string" && /^[a-z]{1,30}$/i.test(name);

const PLAIN_TYPES = [
  "paragraph",
  "heading-one",
  "heading-two",
  "heading-three",
  "heading-four",
  "heading-five",
  "heading-six",
  "block-quote",
  "code-block",
  "bulleted-list",
  "numbered-list",
  "list-item",
  "list-item-child",
  "table",
  "table_head",
  "table_body",
  "table_row",
  "table_header_cell",
  "table_cell",
];

export const isSafeHref = (href: unknown): href is string =>
  typeof href === "string" && /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(href);
const isHttps = (src: unknown): src is string =>
  typeof src === "string" && /^https:\/\//i.test(src);

const strings = (node: AstNode, keys: string[]) => {
  const result: Record<string, string> = {};
  keys.forEach((key) => {
    const value = node[key];
    if (typeof value === "string" && value) result[key] = value;
  });
  return result;
};

/**
 * Rebuilds a post from known parts only, so nothing unexpected reaches the
 * live site even if the request was not made by the editor.
 */
export const cleanAst = (input: unknown, depth = 0): AstNode[] => {
  if (!Array.isArray(input) || depth > 30) return [];
  const result: AstNode[] = [];
  input.forEach((node: AstNode) => {
    if (!node || typeof node !== "object") return;
    if (typeof node.text === "string") {
      const leaf: AstNode = { text: node.text };
      MARKS.forEach((mark) => {
        if (node[mark] === true) leaf[mark] = true;
      });
      result.push(leaf);
      return;
    }
    const children = cleanAst(node.children, depth + 1);
    if (!children.length) children.push({ text: "" });

    if (node.type === "link") {
      if (!isSafeHref(node.href)) {
        result.push(...children);
        return;
      }
      result.push({
        type: "link",
        href: node.href,
        ...strings(node, ["title", "className", "rel", "id"]),
        ...(typeof node.openInNewTab === "boolean" && {
          openInNewTab: node.openInNewTab,
        }),
        children,
      });
    } else if (node.type === "image") {
      if (!isHttps(node.src)) return;
      const size = (value: unknown) =>
        typeof value === "number" && value > 0 ? Math.round(value) : undefined;
      const width = size(node.width);
      const height = size(node.height);
      result.push({
        type: "image",
        src: node.src,
        ...strings(node, ["title", "altText", "handle", "mimeType"]),
        ...(width && { width }),
        ...(height && { height }),
        children: [{ text: "" }],
      });
    } else if (node.type === "class") {
      if (!isBoxName(node.className)) result.push(...children);
      else result.push({ type: "class", className: node.className, children });
    } else if (PLAIN_TYPES.indexOf(String(node.type)) >= 0) {
      result.push({ type: node.type, children });
    } else {
      result.push(...children);
    }
  });
  return result;
};
