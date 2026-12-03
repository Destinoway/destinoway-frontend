"use client";

import DOMPurify from "isomorphic-dompurify";
import { useEffect, useState } from "react";
import CMSContentRenderer from "@/modules/cms/renderer/CMSContentRenderer";
import HotelContent from "@/modules/hotel/pages/Hotel";
import HotelDetails from "@/modules/hotel/pages/hotelDetails";
import { slugify } from "@/utils/slug/slugify";
import { getPreviewCitySearch } from "./getPreviewCitySearch";
import { resolveCmsHotelSearch } from "@/modules/hotel/utils/resolveCmsHotelSearch";

const adminOrigins = new Set([
  "http://localhost:3001",
  "https://dev-admin.destinoway.com",
  "https://admin.destinoway.com",
  ...(process.env.NEXT_PUBLIC_CMS_ADMIN_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean),
]);

function safeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, window.location.origin);
    return ["http:", "https:"].includes(url.protocol) ? value.trim() : "";
  } catch {
    return "";
  }
}

function cleanData(data = {}) {
  return {
    ...data,
    content: typeof data.content === "string" ? DOMPurify.sanitize(data.content) : "",
    image: safeUrl(data.image),
    background: safeUrl(data.background),
    buttonLink: safeUrl(data.buttonLink),
    ...(Array.isArray(data.groups) && {
      groups: data.groups.map((group) => ({
        ...group,
        links: (group.links || []).map((link) => ({ ...link, url: safeUrl(link.url) })),
      })),
    }),
  };
}

function cleanDraft(draft) {
  const data = draft.data || {};
  return {
    ...draft,
    data: {
      ...cleanData(data),
      blocks: (data.blocks || []).filter(Boolean).map((block) => ({
        ...block,
        data: cleanData(block.data || {}),
      })),
    },
  };
}

function ListingPreview({ cms }) {
  const [search, setSearch] = useState(undefined);
  const city = slugify(String(cms.entityType === "hotelListing"
    ? cms.data.citySlug ?? ""
    : cms.slug || cms.data.cityMeta?.destination || "").split(",")[0]);

  useEffect(() => {
    let active = true;
    async function loadSearch() {
      try {
        const draftSearch = await resolveCmsHotelSearch({
          city,
          cityMeta: cms.data.cityMeta || {},
          searchDestination: async () => [],
        });
        const result = draftSearch || await getPreviewCitySearch(city);
        if (active) setSearch(result);
      } catch {
        if (active) setSearch(null);
      }
    }
    loadSearch();
    return () => { active = false; };
  }, [city, cms]);

  if (search === undefined) return <p className="p-6" role="status">Loading hotel listings…</p>;
  if (!search) {
    return <>
      <p className="px-6 py-3">Hotel results are unavailable for this city in preview.</p>
      <CMSContentRenderer cms={cms} primaryHeading />
    </>;
  }

  return <HotelContent initialSearchData={search.initialSearchData} cms={cms} />;
}

export default function CMSWebsitePreview() {
  const [cms, setCms] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const nonce = params.get("nonce");
    const adminOrigin = params.get("adminOrigin");
    const admin = window.opener;
    if (!admin || !nonce || !adminOrigins.has(adminOrigin)) return;

    const timeout = window.setTimeout(() => {
      setError("Preview timed out. Open it again from the CMS.");
    }, 20000);
    const receive = (event) => {
      if (event.origin !== adminOrigin || event.source !== admin ||
          event.data?.type !== "cms-preview-draft" || event.data.nonce !== nonce ||
          !event.data.draft || typeof event.data.draft !== "object") return;

      window.clearTimeout(timeout);
      window.removeEventListener("message", receive);
      window.opener = null;
      window.history.replaceState(window.history.state, "", window.location.pathname);
      setCms(cleanDraft(event.data.draft));
    };
    window.addEventListener("message", receive);
    admin.postMessage({ type: "cms-preview-ready", nonce }, adminOrigin);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("message", receive);
    };
  }, []);

  return (
    <>
      <p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-950" role="status">
        {cms ? `Draft preview · ${cms.title || "Untitled page"}` : error || "Open this preview from the CMS editor."}
      </p>
      {(cms?.entityType === "hotelCity" || cms?.entityType === "hotelListing") && <ListingPreview cms={cms} />}
      {cms?.entityType === "hotel" && (
        <HotelDetails cms={cms} initialPayload={{
          hotelId: cms.entityId,
          supplierHotelId: cms.entityId,
          hotelMeta: { hotelName: cms.data.hotelMeta?.hotelName || cms.title, hotelSlug: cms.slug },
        }} />
      )}
      {cms && !["hotelCity", "hotelListing", "hotel"].includes(cms.entityType) &&
        <CMSContentRenderer cms={cms} primaryHeading />}
    </>
  );
}
