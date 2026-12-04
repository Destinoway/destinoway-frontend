"use server";

import { resolveCmsHotelSearchServer } from "@/modules/hotel/services/cmsHotelSearch.server";

export async function getPreviewCitySearch(city) {
  if (typeof city !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(city) || city.length > 100) {
    return null;
  }

  return resolveCmsHotelSearchServer({ city, usePublishedCity: true });
}
