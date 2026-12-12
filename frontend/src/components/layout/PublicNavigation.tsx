import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CITIZEN_NAV_ITEMS } from "./citizenNavItems";

export function PublicNavigation() {
  const { t } = useTranslation();

  return (
    <nav
      aria-label="Citizen primary navigation"
      className="hidden xl:flex items-center gap-0.5"
    >
      {CITIZEN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] whitespace-nowrap border transition-colors ${
                isActive
                  ? "bg-[#E7F6F5] border-[#9CD9D5] text-[#004D60] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
                  : "border-transparent text-[#334155] font-medium hover:text-[#06283B] hover:bg-slate-100/80"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isActive ? "text-[#087F80]" : "text-[#64748B]"
                  }`}
                  aria-hidden="true"
                />
                <span>{t(item.key)}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
