import { useEffect } from "react";

interface SeoOptions {
  title: string;
  description?: string;
  image?: string; // absolute path from site root, e.g. "/og-pricing.jpg"
  canonical?: string;
}

const DEFAULTS = {
  description: "Adversarial tax risk analysis for tax advisors.",
  image: "/og-image.jpg",
};

const upsertMeta = (selector: string, attr: "name" | "property", key: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const upsertLink = (rel: string, href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

/**
 * Per-route SEO + social meta. Updates <title>, description, OG, and Twitter
 * tags. Restores previous values on unmount so navigating back re-applies the
 * correct meta for the previous page.
 */
export function useSeo({ title, description, image, canonical }: SeoOptions) {
  useEffect(() => {
    const prevTitle = document.title;
    const desc = description ?? DEFAULTS.description;
    const img = image ?? DEFAULTS.image;
    const absImg = img.startsWith("http") ? img : `${window.location.origin}${img}`;
    const url = canonical ?? window.location.href.split("?")[0].split("#")[0];

    document.title = title;

    upsertMeta('meta[name="description"]', "name", "description", desc);
    upsertMeta('meta[property="og:title"]', "property", "og:title", title);
    upsertMeta('meta[property="og:description"]', "property", "og:description", desc);
    upsertMeta('meta[property="og:image"]', "property", "og:image", absImg);
    upsertMeta('meta[property="og:url"]', "property", "og:url", url);
    upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", title);
    upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", desc);
    upsertMeta('meta[name="twitter:image"]', "name", "twitter:image", absImg);
    upsertMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    upsertLink("canonical", url);

    return () => {
      document.title = prevTitle;
    };
  }, [title, description, image, canonical]);
}
