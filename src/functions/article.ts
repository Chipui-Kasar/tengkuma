export interface TocItem {
  id: string;
  text: string;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  nbsp: " ",
  "#39": "'",
};

const toPlainText = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, name) => ENTITIES[name])
    .replace(/\s+/g, " ")
    .trim();

// Prepares CMS html for the article page: section headings get ids for the
// table of contents, h1 becomes h2 (the page title is the only h1) and code
// blocks get a wrapper with a copy button.
export const prepareArticle = (html: string) => {
  const headings: (TocItem & { level: number })[] = [];
  const used = new Set<string>();

  const content = html
    .replace(
      /<h([1-3])([^>]*)>([\s\S]*?)<\/h\1>/g,
      (_, rawLevel, attrs, inner) => {
        const level = Math.max(2, Number(rawLevel));
        const text = toPlainText(inner);
        if (!text) return "";
        const base =
          text
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "section";
        let id = base;
        for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
        used.add(id);
        headings.push({ id, text, level });
        return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
      }
    )
    .replace(
      /<pre([^>]*)>/g,
      '<div class="code-block"><button type="button" class="code-copy">Copy</button><pre$1 tabindex="0">'
    )
    .replace(/<\/pre>/g, "</pre></div>")
    .replace(/<table/g, '<div class="table-scroll" tabindex="0"><table')
    .replace(/<\/table>/g, "</table></div>");

  // Many posts only use h3, so list whichever level is the outermost one.
  const top = Math.min(...headings.map((h) => h.level));
  const toc: TocItem[] = headings
    .filter((h) => h.level === top)
    .map(({ id, text }) => ({ id, text }));

  return { content, toc };
};
