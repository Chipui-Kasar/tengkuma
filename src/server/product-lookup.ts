import dns from "dns";
import http from "http";
import https from "https";
import { BlockList, isIP } from "net";
import zlib from "zlib";
import type { Readable } from "stream";
import { AdminError } from "./auth";

const MAX_BYTES = 6 * 1024 * 1024;
const TIMEOUT_MS = 12000;
const MAX_REDIRECTS = 6;

/* ---------- Fetching ---------- */

// Links are fetched from the server, so they must never reach a private
// network. The check runs on the address that is actually connected to.
const privateV4 = new BlockList();
(
  [
    ["0.0.0.0", 8],
    ["10.0.0.0", 8],
    ["100.64.0.0", 10],
    ["127.0.0.0", 8],
    ["169.254.0.0", 16],
    ["172.16.0.0", 12],
    ["192.0.0.0", 24],
    ["192.0.2.0", 24],
    ["192.168.0.0", 16],
    ["198.18.0.0", 15],
    ["198.51.100.0", 24],
    ["203.0.113.0", 24],
    ["224.0.0.0", 3],
  ] as [string, number][]
).forEach(([net, bits]) => privateV4.addSubnet(net, bits, "ipv4"));
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const specialV6 = new BlockList();
specialV6.addSubnet("2001::", 23, "ipv6");
specialV6.addSubnet("2002::", 16, "ipv6");

export const isPublicAddress = (address: string) => {
  const version = isIP(address);
  if (version === 4) return !privateV4.check(address, "ipv4");
  if (version === 6)
    return publicV6.check(address, "ipv6") && !specialV6.check(address, "ipv6");
  return false;
};

const publicLookup = (hostname: string, options: any, callback: any) =>
  dns.lookup(hostname, { ...options, all: true }, (error, addresses: any) => {
    if (error) return callback(error);
    if (!addresses.every((a: dns.LookupAddress) => isPublicAddress(a.address)))
      return callback(new Error("Address is not public"));
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });

const parseLink = (link: string, base?: string) => {
  let url: URL;
  try {
    url = new URL(link, base);
  } catch {
    throw new AdminError("That doesn't look like a web link.");
  }
  if (
    !/^https?:$/.test(url.protocol) ||
    url.username ||
    url.port ||
    isIP(url.hostname.replace(/^\[|\]$/g, "")) ||
    !url.hostname.includes(".")
  )
    throw new AdminError("Paste a normal shop link that starts with https://");
  return url;
};

const get = (url: URL, signal: AbortSignal) =>
  new Promise<http.IncomingMessage>((resolve, reject) => {
    (url.protocol === "https:" ? https : http)
      .get(
        url,
        {
          signal,
          lookup: publicLookup,
          headers: {
            "user-agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)",
            accept: "text/html",
            "accept-language": "en-IN,en",
            "accept-encoding": "gzip, br",
          },
        },
        resolve
      )
      .on("error", reject);
  });

const readBody = async (res: http.IncomingMessage) => {
  const encoding = res.headers["content-encoding"];
  let stream: Readable = res;
  if (encoding === "gzip") stream = res.pipe(zlib.createGunzip());
  if (encoding === "br") stream = res.pipe(zlib.createBrotliDecompress());
  res.on("error", (e) => stream.destroy(e));
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > MAX_BYTES) {
      res.destroy();
      throw new Error("Page is too large");
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
};

const fetchPage = async (link: string) => {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = parseLink(link);
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await get(url, signal);
    const status = res.statusCode ?? 0;
    if (status >= 300 && status < 400 && res.headers.location) {
      res.destroy();
      url = parseLink(res.headers.location, url.href);
      continue;
    }
    if (status !== 200) {
      res.destroy();
      throw Object.assign(new Error(`Shop answered ${status}`), { url });
    }
    return { url, html: await readBody(res) };
  }
  throw new Error("Too many redirects");
};

/* ---------- Reading the page ---------- */

export interface ProductDetails {
  title: string;
  description: string;
  details: string;
  price: number | null;
  imageUrl: string;
}

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
const decode = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? whole;
    const n = /^#x/i.test(code)
      ? parseInt(code.slice(2), 16)
      : parseInt(code.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  });

// Some sellers' text is stored with broken symbols, such as "â„¢" for "™".
const BROKEN: [RegExp, string][] = [
  [/â„¢/g, "™"],
  [/Â®/g, "®"],
  [/Â°/g, "°"],
  [/â€™/g, "’"],
  [/â€[œ\u009d]/g, '"'],
  [/â€[“”]/g, "–"],
];
const clean = (value: unknown) =>
  BROKEN.reduce(
    (text, [from, to]) => text.replace(from, to),
    decode(String(value ?? "").replace(/<[^>]*>/g, " "))
  )
    .replace(/\s+/g, " ")
    .trim();

/** Cuts at the end of a sentence where possible. */
const shorten = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "));
  if (sentence > max * 0.4) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\s]+$/, "") + "…";
};

const parseJson = (text: string) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const visit = (node: any, fn: (value: any, key: string) => void, key = "") => {
  if (!node || typeof node !== "object") return;
  fn(node, key);
  Object.keys(node).forEach((k) => visit(node[k], fn, k));
};

const findProduct = (html: string) => {
  const blocks =
    html.match(/<script[^>]+ld\+json[^>]*>[\s\S]*?<\/script>/gi) ?? [];
  let product: any = null;
  blocks.forEach((block) =>
    visit(parseJson(block.replace(/^<[^>]*>|<\/script>$/gi, "")), (value) => {
      const type = ([] as unknown[]).concat(value["@type"] ?? []);
      if (!product && type.indexOf("Product") >= 0) product = value;
    })
  );
  return product;
};

const findMeta = (html: string) => {
  const meta: Record<string, string> = {};
  (html.match(/<meta\b[^>]*>/gi) ?? []).forEach((tag) => {
    const attr = (name: string) =>
      new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i")
        .exec(tag)
        ?.slice(1)
        .find((v) => v !== undefined);
    const name = attr("property") ?? attr("name");
    const content = attr("content");
    if (name && content && !meta[name.toLowerCase()])
      meta[name.toLowerCase()] = clean(content);
  });
  return meta;
};

const labelText = (label: any) => {
  const text = label?.value?.text;
  return clean(Array.isArray(text) ? text.join(", ") : text);
};

// Facts that don't help someone decide whether to buy.
const SKIPPED_SPECS =
  /^(net quantity|disclaimer|important note|model (id|number|name)|article number|sales package|pack of|ean|brand color|delivery condition|care instructions|trend|other .*)$/i;

/** Flipkart keeps highlights, specifications and the description as data. */
const readFlipkart = (html: string) => {
  const start = html.indexOf("window.__INITIAL_STATE__");
  if (start < 0) return null;
  const end = html.indexOf("</script>", start);
  const state = parseJson(
    html.slice(html.indexOf("{", start), end).replace(/;\s*$/, "")
  );
  if (!state) return null;

  const highlights: string[] = [];
  const specs: string[] = [];
  let description = "";
  const add = (list: string[], text: string) => {
    if (text && text.length <= 90 && list.indexOf(text) < 0) list.push(text);
  };

  visit(state, (value, key) => {
    if (/^product-highlight-list/.test(key)) {
      visit(value, (card, cardKey) => {
        if (/^highlight-card_/.test(cardKey))
          add(highlights, labelText(card?.value?.label_0));
      });
    }
    if (/^rpd_specifications_grid_layout/.test(key)) {
      visit(value, (row) => {
        const label = labelText(row.label_0);
        const text = labelText(row.label_1);
        if (label && text && !SKIPPED_SPECS.test(label))
          add(specs, `${label}: ${text}`);
      });
    }
    if (/^rpd_description_item/.test(key) && !description)
      description = labelText(value?.value?.label_0);
  });
  return { highlights, specs, description };
};

const readPrice = (offers: any): number | null => {
  const offer = Array.isArray(offers) ? offers[0] : offers;
  if (offer?.priceCurrency && offer.priceCurrency !== "INR") return null;
  const price = Number(
    String(offer?.price ?? offer?.lowPrice ?? "").replace(/,/g, "")
  );
  return price > 0 ? price : null;
};

const readImage = (image: any): string => {
  const first = Array.isArray(image) ? image[0] : image;
  const url = typeof first === "string" ? first : (first?.url ?? "");
  return /^https:\/\//i.test(url) ? url : "";
};

// Shops fill the page description with sales lines and prices that go out of
// date, so those are left out rather than repeated on this site.
const isSalesLine = (text: string) =>
  /best price|online at|genuine products|free shipping|cash on delivery|\brs\.?\s?\d/i.test(
    text
  );

export const readProduct = (html: string): ProductDetails | null => {
  const product = findProduct(html);
  const meta = findMeta(html);
  const flipkart = readFlipkart(html);
  const title = clean(product?.name) || meta["og:title"] || "";
  if (!title) return null;

  const details = [
    ...(flipkart?.highlights ?? []),
    ...(flipkart?.specs ?? []),
  ].slice(0, 10);
  const pageDescription = [
    flipkart?.description,
    clean(product?.description),
    meta["og:description"],
    meta.description,
  ].find((text) => text && text.length > 20 && !isSalesLine(text));

  return {
    title: shorten(title, 140),
    description: shorten(
      pageDescription || (flipkart?.highlights ?? []).slice(0, 4).join(", "),
      200
    ),
    details: details.join("\n"),
    price: readPrice(product?.offers),
    imageUrl: readImage(product?.image) || readImage(meta["og:image"]),
  };
};

/** "/apple-iphone-17-lavender/p/itm…" still gives a usable title. */
const titleFromLink = (url: URL) => {
  const slug = url.pathname
    .split("/")
    .filter((part) => /[a-z]+-[a-z\d]+/i.test(part))
    .sort((a, b) => b.length - a.length)[0];
  if (!slug) return "";
  const words = decodeURIComponent(slug).replace(/-+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const lookUpProduct = async (
  link: string
): Promise<{ product: ProductDetails; warning?: string }> => {
  let url = parseLink(link);
  try {
    const page = await fetchPage(link);
    url = page.url;
    const product = readProduct(page.html);
    if (product) return { product };
  } catch (error: any) {
    if (error instanceof AdminError) throw error;
    if (error?.url) url = error.url;
    console.error(`Product lookup on ${url.hostname}:`, error?.message);
  }
  return {
    product: {
      title: titleFromLink(url),
      description: "",
      details: "",
      price: null,
      imageUrl: "",
    },
    warning: `${url.hostname.replace(/^www\./, "")} didn't let the site read this page. Fill in the details by hand, or try again in a minute.`,
  };
};
