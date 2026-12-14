import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { BrandMark } from "./BrandMark";

export function PublicFooter() {
  const { t } = useTranslation();

  return (
    <footer className="bg-[#06283B] text-slate-300 border-t border-[#0F3B54] mt-auto">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 sm:py-10 grid gap-6 sm:gap-8 md:grid-cols-4 text-xs">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-full bg-white p-0.5 shadow-sm shrink-0">
              <BrandMark className="h-9 w-9" />
            </div>
            <div>
              <div className="font-bold text-white text-sm">
                {t("brand.name")} — {t("brand.subtitle")}
              </div>
              <div className="text-[11px] text-[#88D8D5]">
                {t("pages.homeLocationBadge")}
              </div>
            </div>
          </div>
          <p className="leading-relaxed text-slate-300/90 max-w-xl">
            {t("prototype.footerDisclaimer")}
          </p>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#1E506B] bg-[#0B354C] px-3 py-1 text-[11px] text-[#A8E6E3]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("home.transparencySubtitle")}</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="font-semibold text-white text-xs uppercase tracking-wider">
            Authoritative Portals
          </div>
          <ul className="space-y-1.5">
            <li>
              <a
                href="https://krishnagiri.nic.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#88D8D5] hover:text-[#FFE083] hover:underline transition-colors"
              >
                <span>Krishnagiri District Portal (krishnagiri.nic.in)</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://tnrd.tn.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#88D8D5] hover:text-[#FFE083] hover:underline transition-colors"
              >
                <span>Tamil Nadu RDPR Dept (tnrd.tn.gov.in)</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://lgdirectory.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#88D8D5] hover:text-[#FFE083] hover:underline transition-colors"
              >
                <span>Local Government Directory (LGD)</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://egramswaraj.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#88D8D5] hover:text-[#FFE083] hover:underline transition-colors"
              >
                <span>eGramSwaraj Portal</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <div className="font-semibold text-white text-xs uppercase tracking-wider">
            Platform Governance
          </div>
          <ul className="space-y-1.5">
            <li>
              <NavLink to="/about" className="text-[#88D8D5] hover:text-[#FFE083] hover:underline">
                {t("nav.about")}
              </NavLink>
            </li>
            <li>
              <NavLink to="/blocks" className="text-[#88D8D5] hover:text-[#FFE083] hover:underline">
                {t("nav.blocks")}
              </NavLink>
            </li>
            <li>
              <NavLink to="/panchayats" className="text-[#88D8D5] hover:text-[#FFE083] hover:underline">
                {t("nav.panchayats")}
              </NavLink>
            </li>
            <li>
              <NavLink to="/schemes" className="text-[#88D8D5] hover:text-[#FFE083] hover:underline">
                {t("nav.schemes")}
              </NavLink>
            </li>
            <li>
              <NavLink to="/admin/login" className="text-[#88D8D5] hover:text-[#FFE083] hover:underline">
                {t("nav.adminLogin")}
              </NavLink>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
