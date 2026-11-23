import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { getI18n } from "@/lib/i18n/server";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow"
      >
        {t("nav.skip")}
      </a>
      <Navbar />
      <div id="main-content" tabIndex={-1} className="min-h-[70vh] outline-none">{children}</div>
      <Footer />
    </>
  );
}
