import {
  Bell,
  Building,
  Building2,
  FileText,
  Home,
  Info,
  Landmark,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface PublicNavItem {
  to: string;
  key: string;
  icon: LucideIcon;
  end?: boolean;
}

export const CITIZEN_NAV_ITEMS: PublicNavItem[] = [
  { to: "/", key: "nav.home", icon: Home, end: true },
  { to: "/blocks", key: "nav.blocks", icon: Building2 },
  { to: "/panchayats", key: "nav.panchayats", icon: Landmark },
  { to: "/facilities", key: "nav.facilities", icon: Building },
  { to: "/works", key: "nav.works", icon: Wrench },
  { to: "/announcements", key: "nav.announcements", icon: Bell },
  { to: "/schemes", key: "nav.schemes", icon: FileText },
  { to: "/about", key: "nav.about", icon: Info },
];
