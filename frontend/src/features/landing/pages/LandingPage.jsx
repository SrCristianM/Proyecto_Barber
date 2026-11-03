import { useEffect } from "react";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import ScrollMarquee from "../components/ScrollMarquee";
import EditorialManifesto from "../components/EditorialManifesto";
import Services from "../components/Services";
import PhilosophyBanner from "../components/PhilosophyBanner";
import BeforeAfterSection from "../components/BeforeAfterSection";
import Gallery from "../components/Gallery";
import BarbersSection from "../components/BarbersSection";
import ProductsShowcase from "../components/ProductsShowcase";
import LoyaltyBanner from "../components/LoyaltyBanner";
import Stats from "../components/Stats";
import ReviewsSection from "../components/ReviewsSection";
import FaqSection from "../components/FaqSection";
import Footer from "../components/Footer";
import GoldGlowCursor from "../components/GoldGlowCursor";
import { useLandingCatalog } from "../services/landingPublicService.js";
import "../styles/landingEditorial.css";

export default function LandingPage() {
  const { catalog } = useLandingCatalog();

  useEffect(() => {
    document.documentElement.classList.add("landing-active");
    return () => {
      document.documentElement.classList.remove("landing-active");
    };
  }, []);

  return (
    <div className="landing-editorial min-h-screen overflow-x-clip relative">
      <GoldGlowCursor />
      <Navbar />

      <main>
        <Hero
          services={catalog.services}
          barbers={catalog.barbers}
          stats={catalog.stats}
        />
        <ScrollMarquee />
        <EditorialManifesto />
        <Services
          services={catalog.services}
          packages={catalog.packages}
        />
        <PhilosophyBanner />
        <BeforeAfterSection />
        <Gallery />
        <BarbersSection barbers={catalog.barbers} />
        <ProductsShowcase products={catalog.products} />
        <LoyaltyBanner />
        <Stats stats={catalog.stats} />
        <ReviewsSection />
        <FaqSection />
      </main>

      <Footer />
    </div>
  );
}
