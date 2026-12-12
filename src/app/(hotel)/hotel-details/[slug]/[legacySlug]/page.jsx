import { fetchHotelRouteCms, normalizeCmsCitySlug } from "@/modules/cms/services/cmsFetch";
import { resolveCmsRedirect, verifyHotelCmsDestination } from "@/modules/cms/services/cmsRedirect";
import { buildRequestedPath, pickRedirectDestination } from "@/modules/cms/utils/redirectPath";
import HotelDetails from "@/modules/hotel/pages/hotelDetails";
import { notFound, permanentRedirect } from "next/navigation";

export default async function Page({ params, searchParams }) {
  const { slug: city, legacySlug } = await params;
  const requestedPath = buildRequestedPath("hotel-details", city, legacySlug);
  const movedPath = await resolveCmsRedirect(requestedPath);
  const segments = movedPath?.split(/[?#]/)[0].split("/");
  if (segments?.[1] === "hotels" && await verifyHotelCmsDestination(movedPath)) {
    permanentRedirect(movedPath);
  }

  const slug = segments?.[1] === "hotel-details" && segments.length === 3
    ? segments[2]
    : legacySlug;
  for (const candidate of new Set([slug, `${legacySlug}-${city}`])) {
    const hotel = await fetchHotelRouteCms(candidate, "hotel");
    const expectedPath = buildRequestedPath("hotel-details", candidate);
    const hotelCity = hotel?.data?.citySlug ||
      hotel?.data?.cityMeta?.destination?.split(",")[0];
    if (hotelCity && normalizeCmsCitySlug(hotelCity) !== normalizeCmsCitySlug(city) &&
        movedPath !== expectedPath) continue;
    if (hotel?.url === expectedPath && pickRedirectDestination(requestedPath, hotel.url)) {
      const { hid, searchId, hotelDetailId } = await searchParams;
      const query = new URLSearchParams();
      if (String(hotel.entityId) === hid && typeof searchId === "string") {
        query.set("searchId", searchId);
        if (typeof hotelDetailId === "string") query.set("hotelDetailId", hotelDetailId);
      }
      permanentRedirect(query.size ? `${hotel.url}?${query}` : hotel.url);
    }
  }

  const listingPath = buildRequestedPath("hotels", city, legacySlug);
  if (await verifyHotelCmsDestination(listingPath)) permanentRedirect(listingPath);

  // Search results can still open supplier hotels that have no CMS landing page.
  const { hid, searchId, supplierHotelId, hotelDetailId } = await searchParams;
  if (typeof hid !== "string" || !hid || typeof searchId !== "string" || !searchId) {
    notFound();
  }

  return (
    <HotelDetails initialPayload={{
      hotelId: hid,
      supplierHotelId: typeof supplierHotelId === "string" ? supplierHotelId : hid,
      searchId,
      hotelDetailId: typeof hotelDetailId === "string" ? hotelDetailId : "",
      hotelMeta: { hotelSlug: legacySlug },
    }} />
  );
}
