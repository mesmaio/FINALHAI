import type { MetadataRoute } from "next";
import { getEvents } from "@/lib/events";
import { SITE_URL } from "@/lib/metadata";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = (await getEvents()).map((event) => `/events/${event.slug}`);
  return ["", "/events", "/register", "/sponsors", "/team", ...events].map((path) => ({ url: SITE_URL + path }));
}
