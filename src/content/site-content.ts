/**
 * Every piece of page text that can be edited on the admin page, with the
 * wording the site falls back to. Only changed text is stored in Hygraph.
 */
interface ContentField {
  key: string;
  label: string;
  value: string;
  hint?: string;
  long?: boolean;
  /** Left empty, this part of the page is hidden instead of using the default. */
  optional?: boolean;
  type?: "url" | "phone" | "email";
}
interface ContentGroup {
  id: string;
  label: string;
  path?: string;
  fields: readonly ContentField[];
}

const KEYWORDS =
  "Iwui Tengkuma, Chipui Kasar, Chipui, Iwui Tengkuma Chipui, Latest technology, Sharepoint, Artificial Intelligence, SharePoint Online, Reactjs, Nextjs, How to,";
const WELCOME =
  "Welcome to our website blog! Here you'll find articles on a variety of topics, including technology, lifestyle, and more. Iwui Tengkuma";
const SEO_TITLE = "Title in Google and the browser tab";
const SEO_DESCRIPTION = "Description in Google";
const SEO_KEYWORDS = "Search keywords";

export const CONTENT_GROUPS = [
  {
    id: "home",
    label: "Home",
    path: "/",
    fields: [
      {
        key: "home.title",
        label: "Headline",
        value: "Elevate your *business* to new heights",
        hint: "Put *stars* around a word to colour it.",
      },
      {
        key: "home.subtitle",
        label: "Line under the headline",
        value: "Get tips to accelerate your business growth",
        optional: true,
      },
      {
        key: "home.mailButton",
        label: "Email button",
        value: "Tell me",
        optional: true,
        hint: "Leave empty to hide the button.",
      },
      {
        key: "home.mailTo",
        label: "Email button sends to",
        value: "chipuikasar@gmail.com",
        type: "email",
      },
      {
        key: "home.mailSubject",
        label: "Email subject",
        value: "Tell me more about how to boost my business",
        optional: true,
      },
      {
        key: "home.mailBody",
        label: "Email message",
        long: true,
        optional: true,
        value:
          "I'm interested in learning how to improve my business and I would appreciate it if you could provide me with more information on ways to boost it. Whether it's strategies for increasing sales, improving marketing tactics, streamlining operations, or other areas of business development, any insights would be greatly appreciated. I'm eager to enhance my business performance and achieve greater success.",
      },
      {
        key: "home.blogButton",
        label: "Blog button",
        value: "Read the blog",
        optional: true,
        hint: "Leave empty to hide the button.",
      },
      {
        key: "home.recentTitle",
        label: "Recent posts heading",
        value: "Recent posts",
        optional: true,
        hint: "Leave empty to hide this section.",
      },
      {
        key: "home.recentLink",
        label: "Link to all posts",
        value: "See all posts",
        optional: true,
      },
      {
        key: "home.topicsTitle",
        label: "Topics heading",
        value: "Browse by topic",
        optional: true,
        hint: "Leave empty to hide this section.",
      },
      {
        key: "home.seoTitle",
        label: SEO_TITLE,
        value: "Iwui Tengkuma | Chipui kasar",
      },
      {
        key: "home.seoDescription",
        label: SEO_DESCRIPTION,
        value: WELCOME,
        long: true,
      },
      {
        key: "home.seoKeywords",
        label: SEO_KEYWORDS,
        value: KEYWORDS,
        long: true,
        optional: true,
      },
    ],
  },
  {
    id: "shop",
    label: "Shop",
    path: "/store",
    fields: [
      { key: "shop.title", label: "Heading", value: "Shop" },
      {
        key: "shop.note",
        label: "Affiliate note",
        long: true,
        value:
          "These are affiliate links: I may earn a commission if you buy through them, at no extra cost to you. Prices can change, so check the current one in the store.",
        hint: "Flipkart and Indian advertising rules expect a note like this, so it can't be empty.",
      },
      {
        key: "shop.empty",
        label: "Message when there are no products",
        value: "No products here yet. New picks are on the way.",
      },
      {
        key: "shop.seoTitle",
        label: SEO_TITLE,
        value: "Shop | Iwui Tengkuma",
      },
      {
        key: "shop.seoDescription",
        label: SEO_DESCRIPTION,
        long: true,
        value:
          "Products picked by Iwui Tengkuma, with links to buy them on Flipkart.",
      },
    ],
  },
  {
    id: "blog",
    label: "Blog",
    path: "/blog",
    fields: [
      {
        key: "blog.title",
        label: "Heading",
        value: "All the tips in one place",
      },
      { key: "blog.seoTitle", label: SEO_TITLE, value: "Blog" },
      {
        key: "blog.seoDescription",
        label: SEO_DESCRIPTION,
        value: WELCOME,
        long: true,
      },
      {
        key: "blog.seoKeywords",
        label: SEO_KEYWORDS,
        value: KEYWORDS,
        long: true,
        optional: true,
      },
    ],
  },
  {
    id: "contact",
    label: "Contact",
    path: "/contact",
    fields: [
      { key: "contact.title", label: "Heading", value: "Contact me here" },
      {
        key: "contact.whatsapp",
        label: "WhatsApp number",
        value: "918264163783",
        type: "phone",
        hint: "Country code first, digits only. For India that is 91, then the number.",
      },
      {
        key: "contact.button",
        label: "Send button",
        value: "Send on WhatsApp",
      },
      {
        key: "contact.buttonNote",
        label: "Note next to the button",
        value: "Opens WhatsApp with your message ready to send.",
        optional: true,
      },
      {
        key: "contact.socialTitle",
        label: "Heading above the social links",
        value: "Available here too",
      },
      {
        key: "contact.socialNote",
        label: "Line below the social links",
        value: "Looking forward to hearing from you.",
        optional: true,
      },
      { key: "contact.seoTitle", label: SEO_TITLE, value: "Contact" },
      {
        key: "contact.seoDescription",
        label: SEO_DESCRIPTION,
        long: true,
        value:
          "Get in touch with our team for any inquiries or feedback. Our contact form is available 24/7 and we'll get back to you as soon as possible. Iwui Tengkuma",
      },
      {
        key: "contact.seoKeywords",
        label: SEO_KEYWORDS,
        value: KEYWORDS,
        long: true,
        optional: true,
      },
    ],
  },
  {
    id: "work",
    label: "Order with my account",
    path: "/tengkuma",
    fields: [
      {
        key: "work.title",
        label: "Headline",
        value: "Shop from your favourite site and order with my account!",
      },
      {
        key: "work.offer",
        label: "Offer line",
        value: "Get unlimited cashback / Get the product at a lower price",
        optional: true,
      },
      { key: "work.seoTitle", label: SEO_TITLE, value: "Learn and apply" },
      {
        key: "work.seoDescription",
        label: SEO_DESCRIPTION,
        long: true,
        value:
          "Let's work together to achieve your goals! I offer a variety of services, including web design, development, and online shopping. Shop from flipkart, myntra or amazon and send me the link and get the item at discount price. Iwui Tengkuma",
      },
      {
        key: "work.seoKeywords",
        label: SEO_KEYWORDS,
        value:
          "Iwui Tengkuma, online shopping, amazon, flipkart, Chipui Kasar, Chipui, Iwui Tengkuma Chipui, Latest technology, Sharepoint, Artificial Intelligence, SharePoint Online, Reactjs, Nextjs, How to,",
        long: true,
        optional: true,
      },
    ],
  },
  {
    id: "site",
    label: "Menu, footer and links",
    fields: [
      { key: "site.name", label: "Site name", value: "Tengkuma" },
      {
        key: "nav.home",
        label: "Menu: Home",
        value: "Home",
        optional: true,
        hint: "Leave a menu name empty to hide it from the menu.",
      },
      { key: "nav.shop", label: "Menu: Shop", value: "Shop", optional: true },
      { key: "nav.blog", label: "Menu: Blog", value: "Blog", optional: true },
      {
        key: "nav.contact",
        label: "Menu: Contact",
        value: "Contact",
        optional: true,
      },
      {
        key: "band.title",
        label: "Red contact band: heading",
        value: "I'd love to hear from you",
        optional: true,
        hint: "Leave empty to hide the band.",
      },
      {
        key: "band.button",
        label: "Red contact band: button",
        value: "Get in touch",
      },
      {
        key: "footer.text",
        label: "Footer text",
        value: "All rights reserved. Created with ❤ by Tengkuma",
        optional: true,
        hint: "Shown after the © and the year.",
      },
      {
        key: "social.facebook",
        label: "Facebook link",
        value: "https://www.facebook.com/chipui.kasar.3",
        type: "url",
        optional: true,
        hint: "Leave a link empty to hide its icon.",
      },
      {
        key: "social.x",
        label: "X (Twitter) link",
        value: "https://www.twitter.com/ChipuiKasar",
        type: "url",
        optional: true,
      },
      {
        key: "social.instagram",
        label: "Instagram link",
        value: "https://www.instagram.com/chipui_ks",
        type: "url",
        optional: true,
      },
      {
        key: "social.linkedin",
        label: "LinkedIn link",
        value: "https://www.linkedin.com/in/chipui-kasar-78058b104/",
        type: "url",
        optional: true,
      },
    ],
  },
] as const satisfies readonly ContentGroup[];

export type ContentKey =
  (typeof CONTENT_GROUPS)[number]["fields"][number]["key"];
export type SiteContent = Record<ContentKey, string>;

const FIELDS = (CONTENT_GROUPS as readonly ContentGroup[]).reduce<
  ContentField[]
>((all, group) => all.concat(group.fields), []);

export const DEFAULT_CONTENT = FIELDS.reduce(
  (all, { key, value }) => ({ ...all, [key]: value }),
  {} as SiteContent
);

/** The saved changes on top of the default wording. */
export const mergeContent = (saved: unknown): SiteContent => {
  const changes = (saved && typeof saved === "object" ? saved : {}) as Record<
    string,
    unknown
  >;
  return FIELDS.reduce((all, { key, value, optional }) => {
    const change = changes[key];
    const isUsable =
      typeof change === "string" && (optional || change.trim() !== "");
    return { ...all, [key]: isUsable ? change : value };
  }, {} as SiteContent);
};

const problemWith = ({ type, label }: ContentField, value: string) => {
  if (value.length > 3000) return `${label} is too long.`;
  if (type === "url" && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(value))
    return `${label} must start with https://`;
  if (type === "phone" && !/^\d{8,15}$/.test(value))
    return `${label} needs 8 to 15 digits, with no spaces or symbols.`;
  if (type === "email" && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(value))
    return `${label} must be an email address.`;
  return null;
};

/** Keeps only known fields that differ from the default wording. */
export const toChanges = (input: unknown) => {
  const values = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const changes: Record<string, string> = {};
  let problem: string | null = null;
  FIELDS.forEach((field) => {
    const raw = values[field.key];
    if (typeof raw !== "string") return;
    const value = raw.trim();
    if (value === field.value || (!value && !field.optional)) return;
    if (value) problem = problem ?? problemWith(field, value);
    changes[field.key] = value;
  });
  return { changes, problem };
};
