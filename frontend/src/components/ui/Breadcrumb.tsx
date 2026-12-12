import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
      {items.map((item, idx) => (
        <span key={`${idx}-${item.to ?? ""}`} className="inline-flex items-center gap-1.5">
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />}
          {item.to ? (
            <Link to={item.to} className="font-medium text-teal-700 hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-navy-800">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
