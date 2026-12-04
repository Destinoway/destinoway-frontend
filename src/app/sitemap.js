import { isSafeLocalPath } from "@/modules/cms/utils/redirectPath";
import { fetchAllPublicBlogs } from "@/modules/blog/api/blog.server";
import { getAllCmsPages } from "@/modules/cms/services/cms.service";
import { isCmsPageIndexable } from "@/modules/cms/utils/cmsIndexing";
import { getSiteUrl, isIndexableSite } from "@/modules/cms/utils/seoUrl";

export const revalidate = 3600;

const toSitemapEntry = (siteUrl, path, lastModified, priority) => ({
  url: `${siteUrl}${path}`,
  ...(lastModified && !Number.isNaN(new Date(lastModified).getTime())
    ? { lastModified: new Date(lastModified) }
    : {}),
  changeFrequency: "monthly",
  priority,
});

const encodePathSegment = (value) => encodeURIComponent(String(value || "").trim());

export const getCmsSitemapPath = (page) => {
  const slug = encodePathSegment(page?.slug);
  if (!slug || slug === "home") return null;

  if (["hotelCity", "hotelListing", "hotel"].includes(page?.entityType)) {
    return isSafeLocalPath(page.url) ? page.url : null;
  }

  return `/${slug}`;
};

export default async function sitemap() {
  if (!isIndexableSite()) return [];

  const siteUrl = getSiteUrl();
  const staticPaths = [
    ["/", 1],
    ["/about-us", 0.8],
    ["/contact-us", 0.7],
    ["/terms-conditions", 0.5],
    ["/grievance-redressal", 0.5],
    ["/blog", 0.7],
    ["/gift-cards", 0.6],
  ];

  const [cmsPages, blogs] = await Promise.all([
    getAllCmsPages().catch(() => {
      console.error("Public CMS sitemap entries could not be loaded.");
      return [];
    }),
    fetchAllPublicBlogs(),
  ]);

  const entries = staticPaths.map(([path, priority]) =>
    toSitemapEntry(siteUrl, path, null, priority),
  );

  for (const page of cmsPages) {
    // Drafts, unpublished, noindex-flagged and empty (no renderable content) pages.
    if (!isCmsPageIndexable(page)) {
      continue;
    }
    const path = getCmsSitemapPath(page);
    if (path) {
      entries.push(
        toSitemapEntry(
          siteUrl,
          path,
          page?.updatedAt,
          page?.entityType === "hotel" ? 0.8 : 0.6,
        ),
      );
    }
  }

  for (const blog of blogs) {
    if (
      !blog?.slug ||
      blog?.noindex === true ||
      blog?.isIndexable === false ||
      blog?.robots?.index === false ||
      blog?.isPublished === false ||
      blog?.status === "draft"
    ) {
      continue;
    }
    entries.push(
      toSitemapEntry(
        siteUrl,
        `/blog/${encodePathSegment(blog.slug)}`,
        blog.updatedAt || blog.createdAt,
        0.6,
      ),
    );
  }

  return Array.from(new Map(entries.map((entry) => [entry.url, entry])).values());
}
