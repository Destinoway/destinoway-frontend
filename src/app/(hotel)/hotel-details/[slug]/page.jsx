import { resolveCmsRedirect, verifyHotelCmsDestination } from "@/modules/cms/services/cmsRedirect";
import { buildRequestedPath } from "@/modules/cms/utils/redirectPath";
import { buildCmsMetadata } from "@/modules/cms/seo/cmsSeo";
import { fetchHotelRouteCms, normalizeCmsCitySlug } from "@/modules/cms/services/cmsFetch";
import { getSiteUrl } from "@/modules/cms/utils/seoUrl";
import HotelDetails from "@/modules/hotel/pages/hotelDetails";
import { notFound, permanentRedirect } from "next/navigation";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const cms = await fetchHotelRouteCms(slug, "hotel");
  return cms ? buildCmsMetadata(cms) : {};
}

export default async function Page({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const cms = await fetchHotelRouteCms(slug, "hotel");
  if (!cms) {
    const destination = await resolveCmsRedirect(buildRequestedPath("hotel-details", slug));
    if (await verifyHotelCmsDestination(destination)) permanentRedirect(destination);
    notFound();
  }

  const siteUrl = getSiteUrl();
  const city = normalizeCmsCitySlug(
    cms.data?.citySlug || cms.data?.cityMeta?.destination?.split(",")[0],
  );
  const canonical = `${siteUrl}/hotel-details/${encodeURIComponent(slug)}`;
  const hotelName =
    cms?.data?.hotelMeta?.hotelName ||
    slug?.replace(/-/g, " ")?.replace(/\b\w/g, (l) => l.toUpperCase());

  const schema = cms?.schema || {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Hotels",
            item: `${siteUrl}/hotels`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: city?.replace(/-/g, " ") || "",
            item: `${siteUrl}/hotels/${city}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: hotelName,
            item: canonical,
          },
        ],
      },

      {
        "@type": "Hotel",

        name: hotelName,

        description:
          cms?.metaDescription ||
          "Hotel details and booking information on Destinoway.",

        url: canonical,

        image: cms?.data?.hotelMeta?.image || cms?.data?.hotelMeta?.images?.[0],

        address: {
          "@type": "PostalAddress",

          addressLocality:
            cms?.data?.cityMeta?.destination || city?.replace(/-/g, " "),
        },

        starRating: cms?.data?.hotelMeta?.starRating
          ? {
              "@type": "Rating",
              ratingValue: cms?.data?.hotelMeta?.starRating,
            }
          : undefined,

        priceRange: cms?.data?.hotelMeta?.priceRange || undefined,

        amenityFeature: cms?.data?.hotelMeta?.amenities?.length
          ? cms.data.hotelMeta.amenities.map((item) => ({
              "@type": "LocationFeatureSpecification",

              name: item,
              value: true,
            }))
          : undefined,

        aggregateRating: cms?.data?.hotelMeta?.rating
          ? {
              "@type": "AggregateRating",

              ratingValue: cms.data.hotelMeta.rating,

              reviewCount: cms.data.hotelMeta.reviews || 1,
            }
          : undefined,

        publisher: {
          "@type": "Organization",

          name: "Destinoway",
        },
      },

      {
        "@type": "Organization",
        name: "Destinoway",
        url: siteUrl,
      },
    ],
  };
  const hotelId = cms.entityId;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema),
        }}
      />

      <HotelDetails
        initialPayload={{
          hotelId,
          searchId: query?.searchId || "",
          supplierHotelId: hotelId,
          hotelDetailId: query?.hotelDetailId || "",
          hotelMeta: {
            hotelName: cms?.data?.hotelMeta?.hotelName || hotelName,
            hotelSlug: slug,
            cityId: cms?.data?.cityMeta?.cityId,
            stateName: cms?.data?.cityMeta?.stateName,
            countryCode: cms?.data?.cityMeta?.countryCode,
          },
          searchContext: {
            fullName: cms?.data?.hotelMeta?.hotelName || hotelName,
          },
        }}
        cms={cms}
      />
    </>
  );
}
