import { buildCmsMetadata } from "@/modules/cms/seo/cmsSeo";
import { fetchHotelRouteCms } from "@/modules/cms/services/cmsFetch";
import { buildRequestedPath } from "@/modules/cms/utils/redirectPath";
import CmsHotelListing from "@/modules/hotel/pages/CmsHotelListing";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }) {
  const { city, slug } = await params;
  const cms = await fetchHotelRouteCms(slug, "hotelListing", city);
  return cms ? buildCmsMetadata(cms) : {};
}

export default async function Page({ params }) {
  const { city, slug } = await params;
  const cms = await fetchHotelRouteCms(slug, "hotelListing", city);
  if (!cms) notFound();

  return <CmsHotelListing cms={cms} city={city} path={buildRequestedPath("hotels", city, slug)} />;
}
