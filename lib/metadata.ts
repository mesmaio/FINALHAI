import type { Metadata } from "next";

export const SITE_URL = "https://taksh.shark-sphere.com";

const SOCIAL_IMAGE = {
  url: "/assets/img/social.jpg",
  width: 1200,
  height: 630,
  alt: "TAKSH ’27, Apogee of Ambition. 29 January 2027, Newton School of Technology, Pune",
};

/** Link preview for WhatsApp, LinkedIn and others. A page that sets `openGraph` replaces all of the layout's, so each one needs every field. */
export function share(
  title: string,
  description: string,
  image: { url: string; alt: string } = SOCIAL_IMAGE
): Metadata["openGraph"] {
  return { type: "website", siteName: "TAKSH ’27", title, description, images: [image] };
}

/** Title, description, address and link preview of one page. */
export function pageMetadata(
  path: string,
  title: string,
  description: string,
  image?: { url: string; alt: string }
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: share(`${title} | TAKSH ’27`, description, image),
  };
}
