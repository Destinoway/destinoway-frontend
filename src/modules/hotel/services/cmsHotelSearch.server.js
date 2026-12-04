import "server-only";

import { fetchHotelRouteCms } from "@/modules/cms/services/cmsFetch";
import { resolveCmsHotelSearch } from "../utils/resolveCmsHotelSearch";
import { searchDestinationServer } from "./search.server";

export async function resolveCmsHotelSearchServer({ city, cityMeta, usePublishedCity }) {
  const publishedCity = usePublishedCity && !cityMeta
    ? await fetchHotelRouteCms(city, "hotelCity")
    : null;

  return resolveCmsHotelSearch({
    city,
    cityMeta: cityMeta || publishedCity?.data?.cityMeta || {},
    searchDestination: searchDestinationServer,
  });
}
