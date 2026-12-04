import { unstable_cache } from "next/cache";
import { cache } from "react";
import { slugify } from "@/utils/slug/slugify";
import { getCmsBySlug } from "./cms.service";

// Published CMS pages are cached for a minute; previews always hit the API.
const getPublishedCmsCached = unstable_cache(
  (slug) => getCmsBySlug(slug, false),
  ["cms-page"],
  { revalidate: 60, tags: ["cms"] },
);

export const fetchCmsBySlug = cache(async (slug, preview = false) => {
  try {
    return preview
      ? await getCmsBySlug(slug, true)
      : await getPublishedCmsCached(slug);
  } catch (error) {
    const status = error?.response?.status;
    if (status === 404) {
      return null;
    }

    if (status) {
      console.error("CMS request failed with status:", status);
    }

    return null;
  }
});

export const normalizeCmsCitySlug = (value) =>
  slugify(String(value ?? "").trim().replace(/_/g, "-"));

const getPublishedHotelRoutePage = cache(async (slug) => {
  try {
    return await getCmsBySlug(slug);
  } catch (error) {
    if (error?.response?.status === 404) return null;
    throw error;
  }
});

export const fetchHotelRouteCms = async (slug, entityType, city) => {
  const cms = await getPublishedHotelRoutePage(slug);
  if (cms?.entityType !== entityType || cms.isPublished === false) return null;
  if (entityType === "hotelListing" &&
      (!normalizeCmsCitySlug(city) ||
       normalizeCmsCitySlug(cms.data?.citySlug) !== normalizeCmsCitySlug(city))) {
    return null;
  }
  if (entityType === "hotel" && !cms.entityId) return null;
  return cms;
};

export const fetchCityCms = async (slug) => {
  const cms = await fetchCmsBySlug(slug);
  return cms?.entityType === "hotelCity" && cms.isPublished !== false ? cms : null;
};
