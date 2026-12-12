import { Suspense } from "react";
import { preload } from "react-dom";
import { getImageProps } from "next/image";
import Herobanner from "@/modules/shared/home/components/cashback_sections/OfferBanner";
import ComingSoonSection from "@/modules/shared/home/components/ComingSoonSection";
import DestinationsSection from "@/modules/shared/home/components/DestinationsSection";
import NewsletterSection from "@/modules/shared/home/components/NewsletterSection";
import TestimonialsSection from "@/modules/shared/home/components/TestimonialsSection";
import TopRatedHotels from "@/modules/shared/home/components/TopRatedHotels";
import VacationSection from "@/modules/shared/home/components/vacation_sections/VacationSection";
import WhySection from "@/modules/shared/home/components/why_sections/WhySection";

import CMSContentRenderer from "@/modules/cms/renderer/CMSContentRenderer";
import { fetchCmsBySlug } from "@/modules/cms/services/cmsFetch";

import Hero from "@/modules/shared/home/components/hero_section/Hero";
import TrustSection from "@/modules/shared/home/components/hero_section/TrustSection";

import { fetchHomeContent } from "@/modules/shared/home/services/homeContentFetch";
import GiftCardSliderServer from "@/modules/shared/home/components/hero_section/GiftCardSliderServer";
import GiftCardSliderFallback from "@/modules/shared/home/components/hero_section/GiftCardSliderFallback";
import { getRobotsMetadata, getSiteUrl } from "@/modules/cms/utils/seoUrl";
import {
  HERO_DESKTOP_MEDIA,
  HERO_QUALITY,
  getHeroBannerSrc,
  isPreOptimizedImage,
} from "@/modules/shared/home/utils/heroBanner";

const SITE_URL = getSiteUrl();
const OG_IMAGE = `${SITE_URL}/images/OGIMAGE1.webp`;

export async function generateMetadata() {
  const homeCms = await fetchCmsBySlug("home");
  const title =
    homeCms?.metaTitle ||
    "Destinoway – Book Hotels, Flights & Travel Deals Online";
  const description =
    homeCms?.metaDescription ||
    "Book hotels, flights and travel packages with Destinoway.";
  const keywords = Array.isArray(homeCms?.keywords)
    ? homeCms.keywords.join(", ")
    : homeCms?.keywords || undefined;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: SITE_URL,
    },

    robots: getRobotsMetadata(),

    openGraph: {
      title,
      description,
      url: SITE_URL,
      siteName: "Destinoway",
      type: "website",
      locale: "en_IN",

      images: [
        {
          url: OG_IMAGE,
          width: 1200,
          height: 630,
          alt: "Destinoway - Travel & Booking",
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE],
    },
  };
}

export default async function Page() {
  preload("/images/heromobile.avif", {
    as: "image",
    imageSrcSet:
      "/images/heromobile.avif 390w, /images/heromobile-2x.avif 780w",
    imageSizes: "100vw",
    media: "(max-width: 777px)",
    fetchPriority: "high",
    type: "image/avif",
  });

  const [homeCms, homeContent] = await Promise.all([
    fetchCmsBySlug("home"),
    fetchHomeContent(),
  ]);

  const { banner, placesAsPerYourVibe, topRatedHotels, popularDestinations } =
    homeContent ?? {};

  // Desktop hero is the LCP image: start downloading it with the HTML instead
  // of waiting for the browser to reach the <img> deep in the document.
  const heroSrc = getHeroBannerSrc(banner);
  if (isPreOptimizedImage(heroSrc)) {
    preload(heroSrc, {
      as: "image",
      media: HERO_DESKTOP_MEDIA,
      fetchPriority: "high",
    });
  } else {
    const { props: heroImage } = getImageProps({
      src: heroSrc,
      alt: "",
      fill: true,
      sizes: "100vw",
      quality: HERO_QUALITY,
    });
    preload(heroImage.src, {
      as: "image",
      imageSrcSet: heroImage.srcSet,
      imageSizes: "100vw",
      media: HERO_DESKTOP_MEDIA,
      fetchPriority: "high",
    });
  }
  const faqBlock = homeCms?.data?.blocks?.find((block) => block.type === "faq");
  const faqItems = faqBlock?.data?.items ?? [];

  const faqSchema =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",

          mainEntity: faqItems.map((item) => ({
            "@type": "Question",

            name: item.question,

            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }
      : null;

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Destinoway",
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/hotels?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Destinoway",
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteSchema),
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(orgSchema),
        }}
      />

      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqSchema),
          }}
        />
      )}

      <Hero banner={banner} />
      <TrustSection spacing="pt-5 min-[778px]:pt-7.5 md:mt-22.5 xl:mt-20 2xl:mt-24.75" />
      <Suspense fallback={<GiftCardSliderFallback />}>
        <GiftCardSliderServer />
      </Suspense>
      <VacationSection vibes={placesAsPerYourVibe} />
      <Herobanner />
      <WhySection />
      <TopRatedHotels hotels={topRatedHotels} />
      <ComingSoonSection />
      <TestimonialsSection />
      <DestinationsSection destinations={popularDestinations} />
      {homeCms && <CMSContentRenderer cms={homeCms} />}
      <NewsletterSection />
    </>
  );
}
