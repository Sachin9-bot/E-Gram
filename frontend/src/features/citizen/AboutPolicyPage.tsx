import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ChevronDown,
  FileCheck2,
  Info,
  Laptop,
  Lock,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { SubpageHeroBanner } from "@/components/layout/SubpageHeroBanner";

interface PolicySectionItem {
  id: string;
  title: string;
  body: string;
  icon: LucideIcon;
  iconBoxClassName: string;
  iconClassName: string;
}

export function AboutPolicyPage() {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const sections: PolicySectionItem[] = [
    {
      id: "prototype",
      title: t("about.prototypeStatusTitle"),
      body: t("about.prototypeStatusBody"),
      icon: Laptop,
      iconBoxClassName: "bg-[#E4F6F5] border border-[#BDE9E6]",
      iconClassName: "text-[#087F80]",
    },
    {
      id: "source",
      title: t("about.sourcePolicyTitle"),
      body: t("about.sourcePolicyBody"),
      icon: FileCheck2,
      iconBoxClassName: "bg-[#E7F2FD] border border-[#C2DCF9]",
      iconClassName: "text-[#1D6FD6]",
    },
    {
      id: "workflow",
      title: t("about.workflowTitle"),
      body: t("about.workflowBody"),
      icon: ShieldCheck,
      iconBoxClassName: "bg-[#E6F7EC] border border-[#BEE8CD]",
      iconClassName: "text-[#1D8C4E]",
    },
    {
      id: "privacy",
      title: t("about.privacyTitle"),
      body: t("about.privacyBody"),
      icon: Lock,
      iconBoxClassName: "bg-[#EEF0FD] border border-[#C9CEFA]",
      iconClassName: "text-[#4348B5]",
    },
  ];

  return (
    <div className="pb-12">
      <SubpageHeroBanner
        icon={Info}
        compact
        title={t("about.title")}
        subtitle={t("about.subtitle")}
        breadcrumbs={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.about") },
        ]}
      />

      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 pt-5 sm:pt-6 space-y-3.5 sm:space-y-4">
        {sections.map((section) => {
          const Icon = section.icon;
          const isCollapsed = Boolean(collapsed[section.id]);
          return (
            <article
              key={section.id}
              className="rounded-2xl border border-[#DCE5EC] bg-white p-4 sm:p-6 shadow-soft flex flex-col sm:flex-row items-start gap-3.5 sm:gap-5"
            >
              <div className="flex w-full sm:w-auto items-center justify-between gap-3">
                <div
                  className={`h-12 w-12 sm:h-16 sm:w-16 rounded-2xl flex items-center justify-center shrink-0 ${section.iconBoxClassName}`}
                >
                  <Icon
                    className={`h-6 w-6 sm:h-8 sm:w-8 ${section.iconClassName}`}
                    aria-hidden="true"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCollapsed((prev) => ({
                      ...prev,
                      [section.id]: !prev[section.id],
                    }))
                  }
                  aria-expanded={!isCollapsed}
                  aria-controls={`policy-body-${section.id}`}
                  className="sm:hidden inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#087F80] hover:bg-slate-50"
                >
                  <span>{isCollapsed ? t("mobileNav.showMore") : t("mobileNav.showLess")}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      isCollapsed ? "" : "rotate-180"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <div className="space-y-1.5 min-w-0 flex-1">
                <h2 className="font-bold text-base sm:text-lg text-[#06283B] leading-snug">
                  {section.title}
                </h2>
                <p
                  id={`policy-body-${section.id}`}
                  className={`text-xs sm:text-sm text-[#475569] leading-relaxed ${
                    isCollapsed ? "hidden sm:block" : "block"
                  }`}
                >
                  {section.body}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
