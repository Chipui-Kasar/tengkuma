import { AstNode, isSafeHref } from "./ast";

/*
 * Converts posts between Hygraph's format and the HTML the editor works with.
 * A coloured box becomes <div id="box-yellow-3">, because the editor keeps a
 * block with an id intact and drops class names.
 */

const MARK_TAGS: [string, string][] = [
  ["bold", "b"],
  ["italic", "i"],
  ["underline", "u"],
  ["strikethrough", "s"],
  ["code", "code"],
  ["subscript", "sub"],
  ["superscript", "sup"],
];
const TAG_MARKS: Record<string, string> = {
  B: "bold",
  STRONG: "bold",
  I: "italic",
  EM: "italic",
  U: "underline",
  S: "strikethrough",
  STRIKE: "strikethrough",
  DEL: "strikethrough",
  CODE: "code",
  SUB: "subscript",
  SUP: "superscript",
};
const HEADINGS = ["one", "two", "three", "four", "five", "six"];
const BLOCK_TAGS =
  /^(P|DIV|H[1-6]|BLOCKQUOTE|PRE|UL|OL|LI|TABLE|SECTION|ARTICLE|HR|IMG|FIGURE)$/;

const escape = (text: unknown) =>
  String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const attributes = (values: Record<string, unknown>) =>
  Object.keys(values)
    .filter((k) => values[k] !== undefined && values[k] !== "")
    .map((k) => ` ${k}="${escape(values[k])}"`)
    .join("");

/* ---------- Hygraph to editor ---------- */

/** The text of a code block, one line per nested block. */
const codeText = (nodes: AstNode[] = []): string =>
  nodes
    .map((node, i) => {
      if (node.text !== undefined) return node.text;
      const text = codeText(node.children);
      return i > 0 && node.type !== "link" ? `\n${text}` : text;
    })
    .join("");

export const astToHtml = (nodes: AstNode[]): string => {
  let boxCount = 0;

  const inner = (list: AstNode[] = []): string => list.map(toHtml).join("");
  const block = (tag: string, list?: AstNode[]) =>
    `<${tag}>${inner(list) || "<br>"}</${tag}>`;

  const toHtml = (node: AstNode): string => {
    if (node.text !== undefined)
      return MARK_TAGS.reduce(
        (html, [mark, tag]) =>
          node[mark] && html ? `<${tag}>${html}</${tag}>` : html,
        escape(node.text).replace(/\n/g, "<br>")
      );
    const type = node.type ?? "";
    const heading = HEADINGS.indexOf(type.replace("heading-", ""));
    if (heading >= 0) return block(`h${heading + 1}`, node.children);
    switch (type) {
      case "link":
        if (!isSafeHref(node.href)) return inner(node.children);
        return `<a${attributes({
          href: node.href,
          title: node.title,
          target: node.openInNewTab ? "_blank" : undefined,
          "data-tab":
            node.openInNewTab === undefined
              ? undefined
              : String(node.openInNewTab),
          "data-class": node.className,
          "data-rel": node.rel,
        })}>${inner(node.children)}</a>`;
      case "image":
        return `<img${attributes({
          src: node.src,
          alt: node.altText,
          "data-title": node.title,
          "data-width": node.width,
          "data-height": node.height,
          "data-handle": node.handle,
          "data-mime": node.mimeType,
        })}>`;
      case "class":
        return `<div id="box-${node.className}-${++boxCount}">${
          inner(node.children) || "<br>"
        }</div>`;
      case "code-block":
        return `<pre>${escape(codeText(node.children)).replace(
          /\n/g,
          "<br>"
        )}</pre>`;
      case "block-quote":
        return block("blockquote", node.children);
      case "bulleted-list":
        return `<ul>${inner(node.children)}</ul>`;
      case "numbered-list":
        return `<ol>${inner(node.children)}</ol>`;
      case "list-item":
        return block("li", node.children);
      case "list-item-child":
        return block("div", node.children);
      case "table":
        return `<table>${inner(node.children)}</table>`;
      case "table_head":
        return `<thead>${inner(node.children)}</thead>`;
      case "table_body":
        return `<tbody>${inner(node.children)}</tbody>`;
      case "table_row":
        return `<tr>${inner(node.children)}</tr>`;
      case "table_header_cell":
        return block("th", node.children);
      case "table_cell":
        return block("td", node.children);
      default:
        return block("p", node.children);
    }
  };
  return nodes.map(toHtml).join("");
};

/* ---------- Editor to Hygraph ---------- */

type Marks = Record<string, true>;

const isElement = (node: Node): node is HTMLElement => node.nodeType === 1;
const sameMarks = (a: AstNode, b: AstNode) =>
  MARK_TAGS.every(([mark]) => !!a[mark] === !!b[mark]);

/** Joins neighbouring text that looks the same and tidies line breaks. */
const tidyInline = (nodes: AstNode[]) => {
  const result: AstNode[] = [];
  nodes.forEach((node) => {
    const last = result[result.length - 1];
    if (node.text === undefined) result.push(node);
    else if (node.text === "") return;
    else if (last && last.text !== undefined && sameMarks(last, node))
      last.text += node.text;
    else result.push({ ...node });
  });
  // Editors keep a line break at the end of a block only to give it height.
  const last = result[result.length - 1];
  if (last?.text !== undefined) last.text = last.text.replace(/\n$/, "");
  const kept = result.filter((n) => n.text !== "");
  return kept.length ? kept : [{ text: "" }];
};

const isEmpty = (nodes: AstNode[]) =>
  nodes.every((n) => n.text !== undefined && !n.text.trim());

const readCode = (element: Node): string => {
  let text = "";
  Array.from(element.childNodes).forEach((child) => {
    if (child.nodeType === 3) text += child.nodeValue ?? "";
    else if (isElement(child)) {
      if (child.tagName === "BR") text += "\n";
      else if (BLOCK_TAGS.test(child.tagName)) {
        if (text && !/\n$/.test(text)) text += "\n";
        text += readCode(child).replace(/\n$/, "") + "\n";
      } else text += readCode(child);
    }
  });
  return text;
};

const readImage = (img: HTMLElement): AstNode | null => {
  const src = img.getAttribute("src") ?? "";
  if (!/^https:\/\//i.test(src)) return null;
  const number = (name: string) =>
    Number(img.getAttribute(`data-${name}`)) || undefined;
  return {
    type: "image",
    src,
    title: img.getAttribute("data-title") || undefined,
    altText: img.getAttribute("alt") || undefined,
    width: number("width"),
    height: number("height"),
    handle: img.getAttribute("data-handle") || undefined,
    mimeType: img.getAttribute("data-mime") || undefined,
    children: [{ text: "" }],
  };
};

const readInline = (node: Node, marks: Marks): AstNode[] => {
  if (node.nodeType === 3) {
    const text = (node.nodeValue ?? "")
      .replace(/[\u200b\ufeff]/g, "")
      .replace(/[\t\n\r]+/g, " ")
      .replace(/\u00a0/g, " ");
    return text ? [{ text, ...marks }] : [];
  }
  if (!isElement(node)) return [];
  if (node.tagName === "BR") return [{ text: "\n", ...marks }];
  const mark = TAG_MARKS[node.tagName];
  const inner: Marks = mark ? { ...marks, [mark]: true } : marks;
  const children = Array.from(node.childNodes).reduce<AstNode[]>(
    (all, child) => all.concat(readInline(child, inner)),
    []
  );
  const href = node.getAttribute("href");
  if (node.tagName !== "A" || !isSafeHref(href)) return children;
  const tab = node.getAttribute("data-tab");
  return [
    {
      type: "link",
      href,
      title: node.getAttribute("title") || undefined,
      className: node.getAttribute("data-class") || undefined,
      rel: node.getAttribute("data-rel") || undefined,
      openInNewTab: tab
        ? tab === "true"
        : node.getAttribute("target") === "_blank",
      children: tidyInline(children),
    },
  ];
};

const hasBlockInside = (element: Element): boolean =>
  Array.from(element.children).some(
    (child) => BLOCK_TAGS.test(child.tagName) || hasBlockInside(child)
  );

const readList = (list: HTMLElement): AstNode => {
  const items: AstNode[] = [];
  Array.from(list.children).forEach((child) => {
    if (/^(UL|OL)$/.test(child.tagName)) {
      // Some editors put a nested list next to its item instead of inside.
      const nested = {
        type: "list-item-child",
        children: [readList(child as HTMLElement)],
      };
      const last = items[items.length - 1];
      if (last) last.children!.push(nested);
      else items.push({ type: "list-item", children: [nested] });
      return;
    }
    const parts = readBlocks(child).map((block) => ({
      type: "list-item-child",
      children: block.type === "paragraph" ? block.children : [block],
    }));
    const last = items[items.length - 1];
    // The editor marks "more content of the item above" by hiding the bullet.
    const continues = (child as HTMLElement).style?.display === "block";
    if (continues && last) last.children!.push(...parts);
    else
      items.push({
        type: "list-item",
        children: parts.length
          ? parts
          : [{ type: "list-item-child", children: [{ text: "" }] }],
      });
  });
  return {
    type: list.tagName === "OL" ? "numbered-list" : "bulleted-list",
    children: items,
  };
};

const readTable = (table: HTMLElement): AstNode => {
  const rows = Array.from(table.querySelectorAll("tr"));
  const readRow = (row: Element): AstNode => ({
    type: "table_row",
    children: Array.from(row.children).map((cell) => {
      const blocks = readBlocks(cell);
      const inline = blocks.length === 1 && blocks[0].type === "paragraph";
      return {
        type: cell.tagName === "TH" ? "table_header_cell" : "table_cell",
        children: inline
          ? blocks[0].children
          : blocks.length
            ? blocks
            : [{ text: "" }],
      };
    }),
  });
  const isHeader = (row: Element) =>
    row.children.length > 0 &&
    Array.from(row.children).every((cell) => cell.tagName === "TH");
  const head = rows.length && isHeader(rows[0]) ? [rows[0]] : [];
  return {
    type: "table",
    children: [
      ...(head.length
        ? [{ type: "table_head", children: head.map(readRow) }]
        : []),
      { type: "table_body", children: rows.slice(head.length).map(readRow) },
    ],
  };
};

const readBlock = (element: HTMLElement): AstNode[] => {
  const tag = element.tagName;
  const box = /^box-([a-z]+)-/i.exec(element.id)?.[1];
  if (tag === "DIV" && box)
    return [
      { type: "class", className: box, children: readBlocks(element, true) },
    ];
  if (tag === "HR") return [];
  if (tag === "IMG") {
    const image = readImage(element);
    return image ? [image] : [];
  }
  if (tag === "UL" || tag === "OL") return [readList(element)];
  if (tag === "TABLE") return [readTable(element)];
  if (tag === "PRE") {
    const text = readCode(element)
      .replace(/\u00a0/g, " ")
      .replace(/[\u200b\ufeff]/g, "")
      .replace(/\n$/, "");
    return [{ type: "code-block", children: [{ text }] }];
  }
  if (tag === "BLOCKQUOTE")
    return [{ type: "block-quote", children: readBlocks(element, true) }];
  const blocks = readBlocks(element, true);
  const level = /^H([1-6])$/.exec(tag)?.[1];
  if (!level) return blocks;
  return blocks.map((block) =>
    block.type === "paragraph"
      ? {
          type: `heading-${HEADINGS[Number(level) - 1]}`,
          children: block.children,
        }
      : block
  );
};

/**
 * Splits content into blocks; loose text between them becomes a paragraph.
 * Empty text only counts when it is all there is, as in a blank line.
 */
const readBlocks = (parent: Element, keepBlankLine = false): AstNode[] => {
  const blocks: AstNode[] = [];
  let inline: AstNode[] = [];
  const flush = () => {
    const children = tidyInline(inline);
    if (!isEmpty(children)) blocks.push({ type: "paragraph", children });
    inline = [];
  };
  const read = (node: Node) => {
    if (isElement(node) && BLOCK_TAGS.test(node.tagName)) {
      flush();
      blocks.push(...readBlock(node));
    } else if (isElement(node) && hasBlockInside(node)) {
      // For example a link around an image: keep the image, drop the wrapper.
      Array.from(node.childNodes).forEach(read);
    } else inline = inline.concat(readInline(node, {}));
  };
  Array.from(parent.childNodes).forEach(read);
  flush();
  return blocks.length || !keepBlankLine
    ? blocks
    : [{ type: "paragraph", children: [{ text: "" }] }];
};

export const htmlToAst = (html: string): AstNode[] => {
  const blocks = readBlocks(
    new DOMParser().parseFromString(html, "text/html").body
  );
  // Blank lines at the end are only there to click on.
  while (blocks.length) {
    const { type, children = [] } = blocks[blocks.length - 1];
    if (type !== "paragraph" || !isEmpty(children)) break;
    blocks.pop();
  }
  return blocks;
};

/**
 * Reads pasted HTML without letting any of it run. RoosterJS leaves this to
 * the page: a copied picture with an "onerror" script would run otherwise.
 */
export const parseUntrustedHtml = (html: string): Document => {
  const page = new DOMParser().parseFromString(html, "text/html");
  page
    .querySelectorAll(
      "script,iframe,frame,object,embed,form,input,button,textarea,select,link,meta,base,svg,math,video,audio,template,noscript"
    )
    .forEach((element) => element.remove());
  page.querySelectorAll("*").forEach((element) => {
    Array.from(element.attributes).forEach(({ name, value }) => {
      const isLink = /^(href|src)$/i.test(name);
      const isSafe = isLink
        ? isSafeHref(value) || /^data:image\/(png|jpe?g|gif|webp);/i.test(value)
        : /^(style|class|title|alt|width|height|colspan|rowspan|start|type|target|align|id|lang|dir)$/i.test(
            name
          );
      if (!isSafe) element.removeAttribute(name);
    });
  });
  return page;
};

/* ---------- Comparing ---------- */

/**
 * A plain outline of what a reader would see. Two posts with the same outline
 * look the same, even if their data is nested slightly differently.
 *
 * Two things are left out because they are not visible: bold inside a heading,
 * which is bold already, and the seam between two bullet lists in a row.
 */
export const outline = (nodes: AstNode[]): string => {
  const readText = (node: AstNode, inHeading: boolean) => {
    const text = (node.text ?? "").replace(/[\s\u200b\ufeff]+/g, "");
    const marks = MARK_TAGS.map(([mark]) => mark).filter(
      (mark) => node[mark] && !(inHeading && mark === "bold")
    );
    // Marked letter by letter, so it doesn't matter how the text is split up.
    return marks.length
      ? text.replace(/[^]/g, (letter) => `{${marks.join(" ")}:${letter}}`)
      : text;
  };
  const walk = (node: AstNode, inHeading: boolean): string => {
    if (node.text !== undefined) return readText(node, inHeading);
    const type = node.type ?? "";
    const inner = (node.children ?? [])
      .map((child) => walk(child, inHeading || /^heading/.test(type)))
      .join("");
    switch (type) {
      case "paragraph":
      case "list-item-child":
        return inner && `${inner}¶`;
      case "code-block":
        return `[code ${codeText(node.children).replace(/\s+/g, "")}]`;
      case "image":
        return `[image ${node.src} ${node.width} ${node.height} ${node.altText ?? ""}]`;
      case "link":
        return (
          inner &&
          `[link ${node.href} ${!!node.openInNewTab} ${node.className ?? ""} ${inner}]`
        );
      case "class":
        return `[${node.className} ${inner}]`;
      case "bulleted-list":
        return inner && `[bullets ${inner}bullets]`;
      default:
        return inner && `[${type} ${inner}]`;
    }
  };
  return nodes
    .map((node) => walk(node, false))
    .join("")
    .replace(/¶+(?=[[\]]|bullets\])/g, "")
    .replace(/\]¶+/g, "]")
    .replace(/¶+/g, "¶")
    .replace(/bullets\]\[bullets /g, "");
};
