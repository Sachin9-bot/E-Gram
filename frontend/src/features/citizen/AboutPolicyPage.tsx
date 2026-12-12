import { useTranslation } from "react-i18next";
import {
  FileCheck2,
  Info,
  Laptop,
  Lock,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { SubpageHeroBanner } from "@/components/layout/SubpageHeroBanner";

interface PolicySectionItem {
  title: string;
  body: string;
  icon: LucideIcon;
  iconBoxClassName: string;
  iconClassName: string;
}

export function AboutPolicyPage() {
  const { t } = useTranslation();

  const sections: PolicySectionItem[] = [
    {
      title: t("about.prototypeStatusTitle"),
      body: t("about.prototypeStatusBody"),
      icon: Laptop,
      iconBoxClassName: "bg-[#E4F6F5] border border-[#BDE9E6]",
      iconClassName: "text-[#087F80]",
    },
    {
      title: t("about.sourcePolicyTitle"),
      body: t("about.sourcePolicyBody"),
      icon: FileCheck2,
      iconBoxClassName: "bg-[#E7F2FD] border border-[#C2DCF9]",
      iconClassName: "text-[#1D6FD6]",
    },
    {
      title: t("about.workflowTitle"),
      body: t("about.workflowBody"),
      icon: ShieldCheck,
      iconBoxClassName: "bg-[#E6F7EC] border border-[#BEE8CD]",
      iconClassName: "text-[#1D8C4E]",
    },
    {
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

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 space-y-4">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <article
              key={section.title}
              className="rounded-2xl border border-[#DCE5EC] bg-white p-5 sm:p-6 shadow-soft flex flex-col sm:flex-row items-start gap-4 sm:gap-5"
            >
              <div
                className={`h-16 w-16 rounded-2xl flex items-center justify-center shrink-0 ${section.iconBoxClassName}`}
              >
                <Icon
                  className={`h-8 w-8 ${section.iconClassName}`}
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1.5 min-w-0">
                <h2 className="font-bold text-base sm:text-lg text-[#06283B] leading-snug">
                  {section.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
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
