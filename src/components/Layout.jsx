import { Outlet } from "react-router-dom";
import Analytics from "./Analytics.jsx";
import PageViewTracker from "./PageViewTracker.jsx";
import Footer from "./Footer.jsx";
import LanguageUrlSync from "./LanguageUrlSync.jsx";
import Navbar from "./Navbar.jsx";
import ScrollManager from "./ScrollManager.jsx";
import { SeoManager } from "./Seo.jsx";

export default function Layout() {
  return (
    <div className="min-h-dvh w-full min-w-0 bg-charcoal text-ivory">
      <ScrollManager />
      <LanguageUrlSync />
      <SeoManager />
      <Analytics />
      <PageViewTracker />
      <Navbar />
      <main className="min-w-0">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
