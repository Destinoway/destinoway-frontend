import CMSWebsitePreview from "@/modules/cms/preview/CMSWebsitePreview";

export const metadata = {
  title: "Draft preview",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CMSWebsitePreview />;
}
