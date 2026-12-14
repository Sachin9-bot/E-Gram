import { useTranslation } from "react-i18next";
import {
  Building2,
  HardHat,
  Layers,
  LayoutGrid,
  MapPin,
  Megaphone,
  Users,
} from "lucide-react";
import { ServiceShortcutCard, type ServiceCardTone } from "./ServiceShortcutCard";

export function QuickAccessServices() {
  const { t } = useTranslation();

  const services: Array<{
    to: string;
    title: string;
    icon: typeof MapPin;
    tone: ServiceCardTone;
    className?: string;
  }> = [
    {
      to: "/blocks",
      title: t("nav.blocks"),
      icon: LayoutGrid,
      tone: "green",
      className: "sm:hidden",
    },
    {
      to: "/panchayats",
      title: t("home.serviceFindPanchayat"),
      icon: MapPin,
      tone: "cyan",
    },
    {
      to: "/facilities",
      title: t("home.servicePublicFacilities"),
      icon: Building2,
      tone: "yellow",
    },
    {
      to: "/works",
      title: t("home.serviceDevelopmentWorks"),
      icon: HardHat,
      tone: "blue",
    },
    {
      to: "/announcements",
      title: t("home.serviceLatestAnnouncements"),
      icon: Megaphone,
      tone: "pink",
    },
    {
      to: "/schemes",
      title: t("home.serviceGovSchemes"),
      icon: Layers,
      tone: "lavender",
    },
    {
      to: "/announcements?type=grama_sabha",
      title: t("home.serviceGramaSabha"),
      icon: Users,
      tone: "green",
      className: "hidden sm:flex",
    },
  ];

  return (
    <section className="space-y-3.5">
      <div className="flex items-center gap-2">
        <LayoutGrid className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
        <h2 className="text-base sm:text-lg font-bold text-[#06283B] tracking-tight">
          {t("home.quickAccessTitle")}
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
        {services.map((service) => (
          <ServiceShortcutCard
            key={service.to + service.tone}
            to={service.to}
            title={service.title}
            icon={service.icon}
            tone={service.tone}
            className={service.className}
          />
        ))}
      </div>
    </section>
  );
}
