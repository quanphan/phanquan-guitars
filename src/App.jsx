import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AdminRoute from "./components/admin/AdminRoute.jsx";
import CustomerRoute from "./components/auth/CustomerRoute.jsx";
import Layout from "./components/Layout.jsx";
import About from "./pages/About.jsx";
import BuildProcess from "./pages/BuildProcess.jsx";
import HowToBuild from "./pages/HowToBuild.jsx";
import Account from "./pages/Account.jsx";
import Gallery from "./pages/Gallery.jsx";
import Guitars from "./pages/Guitars.jsx";
import Home from "./pages/Home.jsx";
import InStock from "./pages/InStock.jsx";
import Services from "./pages/Services.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import AdminIndex from "./pages/admin/AdminIndex.jsx";
import AdminInquiries from "./pages/admin/AdminInquiries.jsx";
import AdminInquiryDetail from "./pages/admin/AdminInquiryDetail.jsx";
import AdminBrandSettings from "./pages/admin/AdminBrandSettings.jsx";
import AdminFooterQuickLinks from "./pages/admin/AdminFooterQuickLinks.jsx";
import FooterQuickLinkEditor from "./pages/admin/FooterQuickLinkEditor.jsx";
import AdminPageContent from "./pages/admin/AdminPageContent.jsx";
import AdminServices from "./pages/admin/AdminServices.jsx";
import AdminAnalytics from "./pages/admin/AdminAnalytics.jsx";
import ServiceCategoryEditor from "./pages/admin/ServiceCategoryEditor.jsx";
import ServiceItemEditor from "./pages/admin/ServiceItemEditor.jsx";
import AdminMessages from "./pages/admin/AdminMessages.jsx";
import AdminMessageDetail from "./pages/admin/AdminMessageDetail.jsx";
import AdminLogin from "./pages/admin/AdminLogin.jsx";
import AdminUserDetail from "./pages/admin/AdminUserDetail.jsx";
import AdminUsers from "./pages/admin/AdminUsers.jsx";
import AdminCatalog from "./pages/admin/AdminCatalog.jsx";
import CatalogKindPage from "./pages/admin/CatalogKindPage.jsx";
import CatalogProductEditor from "./pages/admin/CatalogProductEditor.jsx";
import CatalogProductsPage from "./pages/admin/CatalogProductsPage.jsx";
import CatalogTermEditor from "./pages/admin/CatalogTermEditor.jsx";
import AdminCustomBuildSetup from "./pages/admin/AdminCustomBuildSetup.jsx";
import WizardOptionEditor from "./pages/admin/WizardOptionEditor.jsx";
import Contact from "./pages/Contact.jsx";
import Cart from "./pages/Cart.jsx";
import CartRequest from "./pages/CartRequest.jsx";
import CartConfirmation from "./pages/CartConfirmation.jsx";
import NotFound from "./pages/NotFound.jsx";

const CustomBuild = lazy(() => import("./pages/CustomBuild.jsx"));
const GuitarDetail = lazy(() => import("./pages/GuitarDetail.jsx"));
const StockDetail = lazy(() => import("./pages/StockDetail.jsx"));
const SeriesDetail = lazy(() => import("./pages/SeriesDetail.jsx"));
const GalleryDetail = lazy(() => import("./pages/GalleryDetail.jsx"));
const ServicePage = lazy(() => import("./pages/ServicePage.jsx"));

export default function App() {
  return (
    <Suspense fallback={null}>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/guitars" element={<Guitars />} />
        <Route path="/guitars/:id" element={<GuitarDetail />} />
        <Route path="/series/:slug" element={<SeriesDetail />} />
        <Route path="/in-stock" element={<InStock />} />
        <Route path="/in-stock/:slug" element={<StockDetail />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:slug" element={<ServicePage />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/gallery/:id" element={<GalleryDetail />} />
        <Route path="/custom-build" element={<CustomBuild />} />
        <Route path="/build-process" element={<BuildProcess />} />
        <Route path="/how-to-build" element={<HowToBuild />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/cart/request" element={<CartRequest />} />
        <Route path="/cart/confirmation/:id" element={<CartConfirmation />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<CustomerRoute />}>
          <Route path="/account" element={<Account />} />
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminIndex />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/users/:id" element={<AdminUserDetail />} />
          <Route path="/admin/inquiries" element={<AdminInquiries />} />
          <Route path="/admin/inquiries/:id" element={<AdminInquiryDetail />} />
          <Route path="/admin/messages" element={<AdminMessages />} />
          <Route path="/admin/messages/:id" element={<AdminMessageDetail />} />
          <Route path="/admin/settings/brand" element={<AdminBrandSettings />} />
          <Route path="/admin/settings/footer-links" element={<AdminFooterQuickLinks />} />
          <Route path="/admin/settings/footer-links/new" element={<FooterQuickLinkEditor />} />
          <Route path="/admin/settings/footer-links/:id" element={<FooterQuickLinkEditor />} />
          <Route path="/admin/page-content" element={<AdminPageContent />} />
          <Route path="/admin/services" element={<AdminServices />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/services/categories/new" element={<ServiceCategoryEditor />} />
          <Route path="/admin/services/categories/:id" element={<ServiceCategoryEditor />} />
          <Route path="/admin/services/items/new" element={<ServiceItemEditor />} />
          <Route path="/admin/services/items/:id" element={<ServiceItemEditor />} />
          <Route path="/admin/custom-build-setup" element={<AdminCustomBuildSetup />} />
          <Route path="/admin/custom-build-setup/:categoryId/new" element={<WizardOptionEditor />} />
          <Route path="/admin/custom-build-setup/:categoryId/:optionId" element={<WizardOptionEditor />} />
          <Route path="/admin/catalog" element={<AdminCatalog />}>
            <Route index element={<Navigate to="categories" replace />} />
            <Route path="products" element={<CatalogProductsPage />} />
            <Route path="products/:id" element={<CatalogProductEditor />} />
            <Route path=":kind" element={<CatalogKindPage />} />
            <Route path=":kind/:id" element={<CatalogTermEditor />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
  );
}
