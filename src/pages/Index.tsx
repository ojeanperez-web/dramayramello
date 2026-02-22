import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { Manifesto } from "@/components/landing/Manifesto";
import { Pillars } from "@/components/landing/Pillars";
import { PlatformPreview } from "@/components/landing/PlatformPreview";
import { Profile } from "@/components/landing/Profile";
import { Programs } from "@/components/landing/Programs";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Objections } from "@/components/landing/Objections";
import { ContactSection } from "@/components/landing/ContactSection";
import { CTASection } from "@/components/landing/CTASection";
import { Footer } from "@/components/landing/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <Manifesto />
      <Pillars />
      <PlatformPreview />
      <Profile />
      <Programs />
      <HowItWorks />
      <Objections />
      <ContactSection />
      <CTASection />
      <Footer />
    </div>
  );
};

export default Index;
