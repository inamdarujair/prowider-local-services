import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  Wind,
  Wrench,
  Building2,
  MapPin,
  Clock,
} from "lucide-react";
import { Navbar } from "@/frontend/components/layout/Navbar";
import { Button } from "@/frontend/components/ui/Button";
import { Card } from "@/frontend/components/ui/Card";

export default function LandingPage() {
  const services = [
    {
      icon: Sparkles,
      name: "Home Cleaning",
      description:
        "Deep residential cleaning, kitchen degreasing, bathroom sanitization, and move-in upkeep.",
      cities: "Mumbai · Pune · Thane · Navi Mumbai · Nagpur · Nashik",
    },
    {
      icon: Wind,
      name: "AC Installation & Repair",
      description:
        "Split & window AC installation, gas top-up, jet-pump coil servicing, and compressor diagnostics.",
      cities: "Mumbai · Pune · Thane · Navi Mumbai · Nagpur · Nashik",
    },
    {
      icon: Wrench,
      name: "Plumbing & Maintenance",
      description:
        "Concealed leak detection, pipe & fixture fitting, motor pump servicing, and general home repairs.",
      cities: "Mumbai · Pune · Thane · Navi Mumbai · Nagpur · Nashik",
    },
  ];

  const steps = [
    {
      step: "01",
      title: "Submit your requirement",
      description:
        "Choose your service category, enter your city and mobile number, and describe the work needed. No account required.",
    },
    {
      step: "02",
      title: "Matched with local businesses",
      description:
        "Prowider validates duplicate enquiries and assigns your request to eligible local service businesses with available capacity.",
    },
    {
      step: "03",
      title: "Direct provider follow-up",
      description:
        "Assigned businesses receive your enquiry in real time and contact you directly to schedule an inspection or quote.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAF8] text-[#17231F]">
      <Navbar />

      {/* Hero */}
      <section className="py-14 sm:py-20 border-b border-[#DCE6E0] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#075C46]">
              Local Home &amp; Facility Services Marketplace
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#17231F] leading-tight">
              Book trusted local services for your home or workplace
            </h1>
            <p className="text-base text-[#66736D] max-w-xl leading-relaxed">
              Submit a single enquiry for Home Cleaning, AC Installation &amp;
              Repair, or Plumbing &amp; Maintenance. Your request is routed
              directly to available regional service providers.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/request-service">
                <Button variant="primary" size="lg">
                  Book a Service
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg">
                  Partner Login
                </Button>
              </Link>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-5 text-xs text-[#66736D]">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#075C46]" />
                Mumbai, Pune, Thane, Navi Mumbai, Nagpur &amp; Nashik
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#075C46]" />
                No customer login required
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#DCE6E0] pb-3">
                <div>
                  <p className="text-xs text-[#66736D]">Service Verticals</p>
                  <p className="text-sm font-semibold text-[#17231F]">
                    Active Categories &amp; Partner Coverage
                  </p>
                </div>
                <span className="text-xs font-medium text-[#075C46] bg-[#EEF6F2] px-2.5 py-1 rounded-md border border-[#DCE6E0]">
                  3 Services
                </span>
              </div>

              <div className="space-y-2.5">
                {services.map((svc) => {
                  const Icon = svc.icon;
                  return (
                    <Link
                      key={svc.name}
                      href="/request-service"
                      className="flex items-center justify-between p-3 rounded-xl bg-[#F7FAF8] border border-[#DCE6E0] hover:border-[#075C46]/40 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#DCEFE7] text-[#075C46] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[#17231F]">
                            {svc.name}
                          </p>
                          <p className="text-xs text-[#66736D] line-clamp-1">
                            {svc.description}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#66736D] shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Service Categories */}
      <section id="services" className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-semibold text-[#17231F]">
                Service Categories
              </h2>
              <p className="text-sm text-[#66736D] mt-1">
                Select a category to raise a service enquiry with local
                businesses.
              </p>
            </div>
            <Link href="/request-service">
              <Button variant="secondary" size="sm">
                Request a Service
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.name} className="space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-lg bg-[#DCEFE7] text-[#075C46] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-semibold text-[#17231F]">
                      {s.name}
                    </h3>
                    <p className="text-sm text-[#66736D] leading-relaxed">
                      {s.description}
                    </p>
                  </div>
                  <p className="pt-3 border-t border-[#DCE6E0] text-xs text-[#66736D]">
                    {s.cities}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="py-14 bg-white border-t border-[#DCE6E0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl font-semibold text-[#17231F]">
              How It Works
            </h2>
            <p className="text-sm text-[#66736D] mt-1">
              Structured intake and capacity-aware enquiry routing.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {steps.map((s) => (
              <Card key={s.step} className="space-y-2.5 bg-[#F7FAF8]">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#075C46] text-white text-xs font-medium">
                  Step {s.step}
                </span>
                <h3 className="text-base font-semibold text-[#17231F]">
                  {s.title}
                </h3>
                <p className="text-sm text-[#66736D] leading-relaxed">
                  {s.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#DCE6E0] bg-[#F7FAF8] py-7">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#075C46] flex items-center justify-center text-white">
              <Building2 className="w-3.5 h-3.5" />
            </div>
            <span className="text-sm font-semibold text-[#17231F]">
              Prowider
            </span>
          </div>
          <p className="text-xs text-[#66736D]">
            Local Services Marketplace &amp; Lead Operations Platform (Sample
            business directory for demonstration)
          </p>
          <div className="flex items-center gap-4 text-xs text-[#66736D]">
            <Link href="/request-service" className="hover:text-[#075C46]">
              Book Service
            </Link>
            <Link href="/dashboard" className="hover:text-[#075C46]">
              Operations
            </Link>
            <Link href="/login" className="hover:text-[#075C46]">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
