import React, { useCallback, useEffect, useState } from "react";
import { adminApi, Saved, savedMessage } from "./admin-api";
import styles from "./admin.module.scss";
import { Field, Notice, NoticeLine, Status } from "./fields";
import { canLeave, useUnsaved } from "./use-unsaved";

interface Product {
  id?: string;
  title: string;
  affiliateLink: string;
  description: string | null;
  details: string | null;
  price: number | null;
  imageUrl: string | null;
  uploadedImage?: string | null;
  isLive?: boolean;
}
interface Form {
  id?: string;
  title: string;
  affiliateLink: string;
  description: string;
  details: string;
  price: string;
  imageUrl: string;
  uploadedImage: string | null;
  isLive: boolean;
}

const toForm = (product: Partial<Product>): Form => ({
  id: product.id,
  title: product.title ?? "",
  affiliateLink: product.affiliateLink ?? "",
  description: product.description ?? "",
  details: product.details ?? "",
  price: product.price == null ? "" : String(product.price),
  imageUrl: product.imageUrl ?? "",
  uploadedImage: product.uploadedImage ?? null,
  isLive: !!product.isLive,
});

const Products = () => {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [link, setLink] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  useUnsaved(isDirty);

  const load = useCallback(async () => {
    const data = await adminApi<{ products: Product[] }>("GET", "products");
    setProducts(data.products);
  }, []);
  useEffect(() => {
    load().catch((e) => setNotice({ text: e.message, isError: true }));
  }, [load]);

  /** Runs one action at a time and shows how it went. */
  const run = async (name: string, action: () => Promise<Notice>) => {
    setBusy(name);
    setNotice(null);
    try {
      setNotice(await action());
    } catch (error: any) {
      setNotice({ text: error.message, isError: true });
    }
    setBusy("");
  };

  const lookUp = (address: string, current?: Form) =>
    run("lookup", async () => {
      const { product, warning } = await adminApi<{
        product: Product;
        warning?: string;
      }>("POST", "lookup", { link: address });
      const found = toForm({ ...product, affiliateLink: address });
      if (!current) setForm(found);
      else if (!warning)
        // Anything the shop didn't give stays as it was.
        setForm({
          ...current,
          title: found.title || current.title,
          description: found.description || current.description,
          details: found.details || current.details,
          price: found.price || current.price,
          imageUrl: found.imageUrl || current.imageUrl,
          uploadedImage: found.imageUrl ? null : current.uploadedImage,
        });
      if (!current || !warning) setIsDirty(true);
      return warning
        ? { text: warning, isError: true }
        : { text: "Details filled in. Check them, then save." };
    });

  const close = () => {
    setForm(null);
    setIsDirty(false);
    setLink("");
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const original = products?.find((p) => p.id === form.id);
    run("save", async () => {
      const saved = await adminApi("POST", "products", {
        ...form,
        removeUploadedImage: !!original?.uploadedImage && !form.uploadedImage,
      });
      if (saved.warning) {
        setForm({ ...form, id: saved.id });
        return { text: saved.warning, isError: true };
      }
      close();
      await load();
      return { text: savedMessage(saved, `Saved “${form.title}”.`) };
    });
  };

  const act = (
    product: { id?: string; title: string },
    done: string,
    request: () => Promise<Saved>
  ) =>
    run(product.id ?? "", async () => {
      const saved = await request();
      close();
      await load();
      return {
        text: saved.stale?.length
          ? `${done} “${product.title}”. The site will catch up within an hour.`
          : `${done} “${product.title}”.`,
      };
    });

  const set = (key: keyof Form) => (value: string) => {
    setForm((f) => f && { ...f, [key]: value });
    setIsDirty(true);
  };

  if (form) {
    const picture = form.uploadedImage ?? form.imageUrl;
    return (
      <form className={styles.panel} onSubmit={save}>
        <div className={styles.panel_head}>
          <h1>{form.id ? "Edit product" : "Add a product"}</h1>
          <button
            type="button"
            className={styles.quiet}
            onClick={() => {
              if (!canLeave()) return;
              close();
              setNotice(null);
            }}
          >
            Back to all products
          </button>
        </div>
        <NoticeLine notice={notice} />

        <div className={styles.product_form}>
          <div className={styles.picture}>
            {picture ? (
              // The address can be on any shop's site, so next/image can't be used.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={picture} alt="Product picture" />
            ) : (
              <span>No picture yet</span>
            )}
          </div>
          <div className={styles.stack}>
            <Field
              label="Shop link"
              type="url"
              required
              value={form.affiliateLink}
              onChange={set("affiliateLink")}
              hint="Your affiliate link. This is where the Buy button goes."
            />
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!!busy || !form.affiliateLink}
              onClick={() => lookUp(form.affiliateLink, form)}
            >
              {busy === "lookup"
                ? "Reading the shop page…"
                : "Fill in again from the link"}
            </button>
            <Field
              label="Title"
              required
              value={form.title}
              onChange={set("title")}
            />
            <Field
              label="Price in ₹"
              inputMode="decimal"
              value={form.price}
              onChange={set("price")}
              hint="Leave empty to show no price."
            />
            <Field
              label="Short description"
              long
              value={form.description}
              onChange={set("description")}
            />
            <Field
              label="Product details"
              long
              rows={9}
              value={form.details}
              onChange={set("details")}
              hint="One detail per line."
            />
            <Field
              label="Picture address"
              type="url"
              value={form.imageUrl}
              onChange={(value) => {
                set("imageUrl")(value);
                setForm((f) => f && { ...f, uploadedImage: null });
              }}
            />
          </div>
        </div>

        <div className={styles.actions}>
          <button type="submit" className="btn" disabled={!!busy}>
            {busy === "save"
              ? "Saving…"
              : form.id && form.isLive
                ? "Save changes"
                : "Add to the shop"}
          </button>
          {form.id && (
            <button
              type="button"
              className={styles.danger}
              disabled={!!busy}
              onClick={() =>
                window.confirm(
                  `Delete “${form.title}” for good? This can't be undone.`
                ) &&
                act(form, "Deleted:", () =>
                  adminApi("DELETE", `products?id=${form.id}`)
                )
              }
            >
              Delete
            </button>
          )}
        </div>
      </form>
    );
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panel_head}>
        <h1>Shop</h1>
      </div>
      <form
        className={styles.add_link}
        onSubmit={(e) => {
          e.preventDefault();
          lookUp(link.trim());
        }}
      >
        <Field
          label="Add a product"
          type="url"
          required
          value={link}
          onChange={setLink}
          hint="Paste a Flipkart affiliate link. The title, description, details, price and picture fill in by themselves."
        />
        <button type="submit" className="btn" disabled={!!busy}>
          {busy === "lookup" ? "Reading the shop page…" : "Get details"}
        </button>
      </form>
      <button
        type="button"
        className={styles.quiet}
        onClick={() => {
          setNotice(null);
          setForm(toForm({ affiliateLink: link.trim() }));
        }}
      >
        Fill in by hand instead
      </button>
      <NoticeLine notice={notice} />

      {!products && !notice?.isError && (
        <p className={styles.hint}>Loading products…</p>
      )}
      {products?.length === 0 && (
        <p className={styles.empty}>
          The shop is empty. Paste your first link above.
        </p>
      )}
      <ul className={styles.rows}>
        {products?.map((product) => {
          const picture = product.uploadedImage ?? product.imageUrl;
          return (
            <li key={product.id}>
              <span className={styles.thumb}>
                {picture && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={picture} alt="" loading="lazy" />
                )}
              </span>
              <span className={styles.row_text}>
                <strong>{product.title}</strong>
                <span>
                  {product.price != null &&
                    `₹${product.price.toLocaleString("en-IN")}`}
                  <Status value={product.isLive ? "live" : "hidden"} />
                </span>
              </span>
              <span className={styles.row_actions}>
                <button
                  type="button"
                  className={styles.quiet}
                  disabled={!!busy}
                  onClick={() =>
                    act(
                      product,
                      product.isLive ? "Hidden:" : "Back in the shop:",
                      () =>
                        adminApi("PUT", "products", {
                          id: product.id,
                          isLive: !product.isLive,
                        })
                    )
                  }
                >
                  {product.isLive ? "Hide" : "Show"}
                  <span className="sr-only"> {product.title}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={!!busy}
                  onClick={() => {
                    setNotice(null);
                    setForm(toForm(product));
                  }}
                >
                  Edit<span className="sr-only"> {product.title}</span>
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default Products;
