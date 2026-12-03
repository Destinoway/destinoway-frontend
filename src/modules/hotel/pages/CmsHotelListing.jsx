import { getCmsFaqItems } from "@/modules/cms/utils/getCmsFaqItems";
import HotelContent from "@/modules/hotel/pages/Hotel";
import { resolveCmsHotelSearchServer } from "@/modules/hotel/services/cmsHotelSearch.server";
import { notFound } from "next/navigation";
import { getSiteUrl } from "@/modules/cms/utils/seoUrl";

export default async function CmsHotelListing({ cms, city, path }) {
  const siteUrl = getSiteUrl();
  const search = await resolveCmsHotelSearchServer({
    city,
    cityMeta: cms.data?.cityMeta,
    usePublishedCity: cms.entityType === "hotelListing",
  });
  if (!search) notFound();
  const { cityName, cityData, initialSearchData } = search;

  const schema = {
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
            name: cityName,
            item: `${siteUrl}${path}`,
          },
        ],
      },

      {
        "@type": "CollectionPage",
        name: cms.title || `Hotels in ${cityName}`,
        url: `${siteUrl}${path}`,
        description:
          cms?.metaDescription ||
          `Find hotels in ${cityName} with best prices on Destinoway.`,
      },

      {
        "@type": "Organization",
        name: "Destinoway",
        url: siteUrl,
      },
    ],
  };

  const faqBlock = cms?.data?.blocks?.find((block) => block?.type === "faq");
  let faqItems = getCmsFaqItems(faqBlock?.data);

  if (!faqItems.length) {
    faqItems = [
      {
        question: `What are the best areas to stay in ${cityName}?`,
        answer: `The best area depends on your travel needs, budget and nearby attractions in ${cityName}.`,
      },

      {
        question: `When should I book hotels in ${cityName}?`,
        answer: `Booking early is generally recommended during weekends, holidays and peak travel seasons.`,
      },
    ];
  }

  if (faqItems.length) {
    schema["@graph"].push({
      "@type": "FAQPage",

      mainEntity: faqItems.map((item) => ({
        "@type": "Question",

        name: item?.question || "",

        acceptedAnswer: {
          "@type": "Answer",

          text: item?.answer || "",
        },
      })),
    });
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema),
        }}
      />

      <HotelContent
        initialSearchData={initialSearchData}
        cms={cms}
        isValidCity={!!cityData?.id}
      />
    </>
  );
}
