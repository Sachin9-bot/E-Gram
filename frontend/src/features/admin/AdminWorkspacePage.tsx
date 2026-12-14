import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Info,
  Layers,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAdminPanchayats } from "@/api/admin";
import { useCurrentUser } from "@/api/auth";
import { useReviewQueue } from "@/api/governance";
import type { RoleCode } from "@/api/types";
import { NotAvailableText } from "@/components/common/NotAvailableText";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";

export function AdminWorkspacePage({ sectionTitle }: { sectionTitle?: string }) {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const userRoles = user?.roles ?? [];
  const canApprove =
    user?.jurisdictions.some((j) => j.can_approve_records) ?? false;

  const allShortcuts: Array<{
    to: string;
    title: string;
    description: string;
    icon: typeof FileSpreadsheet;
    allowedRoles: RoleCode[];
  }> = [
    {
      to: "/admin/panchayat",
      title: t("adminNav.panchayat"),
      description: t("adminPortal.panchayatSubtitle"),
      icon: FileSpreadsheet,
      allowedRoles: ["PANCHAYAT_OPERATOR", "BLOCK_REVIEWER", "DISTRICT_REVIEWER"],
    },
    {
      to: "/admin/block",
      title: t("adminNav.block"),
      description: t("adminPortal.blockSubtitle"),
      icon: ClipboardCheck,
      allowedRoles: ["BLOCK_REVIEWER", "DISTRICT_REVIEWER"],
    },
    {
      to: "/admin/district",
      title: t("adminNav.district"),
      description: t("adminPortal.districtSubtitle"),
      icon: BarChart3,
      allowedRoles: ["DISTRICT_REVIEWER"],
    },
    {
      to: "/admin/super",
      title: t("adminNav.super"),
      description: t("adminPortal.superSubtitle"),
      icon: ShieldCheck,
      allowedRoles: ["PLATFORM_ADMIN"],
    },
  ];
  const moduleShortcuts = allShortcuts.filter((m) =>
    m.allowedRoles.some((r) => userRoles.includes(r)),
  );

  const panchayatsQuery = useAdminPanchayats();
  const pendingReviewsQuery = useReviewQueue("pending", {
    enabled: canApprove,
  });

  const panchayats = panchayatsQuery.data;
  const scopedDrafts =
    panchayats?.reduce((sum, vp) => sum + vp.draft_count, 0);
  const scopedSubmitted =
    panchayats?.reduce((sum, vp) => sum + vp.submitted_count, 0);
  const scopedVerified =
    panchayats?.reduce((sum, vp) => sum + vp.verified_count, 0);

  const pendingValue = canApprove
    ? pendingReviewsQuery.isLoading
      ? undefined
      : pendingReviewsQuery.isError
        ? null
        : pendingReviewsQuery.data?.count
    : panchayatsQuery.isLoading
      ? undefined
      : panchayatsQuery.isError
        ? null
        : scopedSubmitted;

  const renderMetric = (
    val: number | null | undefined,
    loading: boolean,
    error: boolean,
  ) => {
    if (loading) {
      return <Skeleton className="h-7 w-14 mt-1" />;
    }
    if (error || val === null || val === undefined) {
      return <NotAvailableText className="text-xs font-medium text-slate-500" />;
    }
    return val.toLocaleString();
  };

  const summaryCards = [
    {
      label: "Pending Review",
      value: renderMetric(
        pendingValue,
        canApprove ? pendingReviewsQuery.isLoading : panchayatsQuery.isLoading,
        canApprove ? pendingReviewsQuery.isError : panchayatsQuery.isError,
      ),
      icon: FileText,
      cardClassName: "border-[#C7DCFC] bg-[#F1F6FE]",
      iconBoxClassName: "bg-[#DCEAFE] text-[#1D5FB8]",
    },
    {
      label: "Verified Records",
      value: renderMetric(
        scopedVerified,
        panchayatsQuery.isLoading,
        panchayatsQuery.isError,
      ),
      icon: CheckCircle2,
      cardClassName: "border-[#BCE8CA] bg-[#EFFAF3]",
      iconBoxClassName: "bg-[#D5F2DF] text-[#146C43]",
    },
    {
      label: "Draft Records",
      value: renderMetric(
        scopedDrafts,
        panchayatsQuery.isLoading,
        panchayatsQuery.isError,
      ),
      icon: RefreshCw,
      cardClassName: "border-[#F6E4B4] bg-[#FFFDF3]",
      iconBoxClassName: "bg-[#FEF2CC] text-[#B47B17]",
    },
    {
      label: "Panchayats in Scope",
      value: renderMetric(
        panchayats?.length,
        panchayatsQuery.isLoading,
        panchayatsQuery.isError,
      ),
      icon: Layers,
      cardClassName: "border-[#DBCEF9] bg-[#F6F3FE]",
      iconBoxClassName: "bg-[#EAE2FD] text-[#5B35B5]",
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageBanner
        title={sectionTitle ?? "Administration Workspace"}
        subtitle={`Signed in as ${user?.full_name ?? "Administrator"} (${user?.username ?? ""}). All mutations are validated server-side by role and jurisdiction.`}
      />

      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-[#C6E6E9] bg-[#ECF7F9] px-4 py-3 text-xs sm:text-sm text-[#0F394A]"
      >
        <Info className="h-4 w-4 text-[#087F80] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Administration module workflows (Panchayat CRUD, Block Review Queue,
          District Completeness Dashboard, and Super Admin Console) are connected
          to role- and jurisdiction-scoped backend endpoints.
        </span>
      </div>

      {/* Assigned Roles & Jurisdictions */}
      <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
          <h2 className="text-base sm:text-lg font-bold text-[#06283B]">
            Assigned Roles &amp; Jurisdictions
          </h2>
        </div>

        {user?.jurisdictions.length ? (
          <ul className="space-y-2.5">
            {user.jurisdictions.map((j) => (
              <li
                key={j.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Users
                    className="h-4 w-4 text-[#64748B] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="font-bold text-[#06283B]">
                      {j.role_name}
                    </span>{" "}
                    <span className="text-[#64748B]">
                      ({j.scope_level}: {j.target_name || "Assigned"})
                    </span>
                  </div>
                </div>
                {j.can_approve_records ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-3 py-1 text-xs font-semibold text-[#0B6B52]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Approval Authority</span>
                  </span>
                ) : (
                  <Badge variant="neutral">No Approval Authority</Badge>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[#64748B]">
            No active jurisdiction assignments.
          </p>
        )}
      </section>

      {/* 4 Summary Cards backed by real API data */}
      <section
        aria-label="Jurisdiction record summary"
        className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-3.5 sm:p-4 shadow-soft flex items-center gap-3 sm:gap-3.5 ${card.cardClassName}`}
            >
              <div
                className={`h-10 w-10 sm:h-11 sm:w-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBoxClassName}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs font-medium text-[#475569] leading-snug">
                  {card.label}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#06283B] leading-tight mt-0.5">
                  {card.value}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Authorized Module Shortcuts */}
      {moduleShortcuts.length > 0 && (
        <section className="rounded-2xl border border-[#DCE5EC] bg-white p-4 sm:p-5 shadow-soft space-y-3.5">
          <h2 className="text-base sm:text-lg font-bold text-[#06283B]">
            Authorized Administration Modules
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {moduleShortcuts.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.to}
                  to={mod.to}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-4 min-h-[64px] hover:border-[#087F80] hover:bg-white transition-all"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-[#E7F6F5] border border-[#BEE5E2] text-[#087F80] flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#06283B] group-hover:text-[#087F80]">
                        {mod.title}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">
                        {mod.description}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 text-[#64748B] group-hover:text-[#087F80] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
