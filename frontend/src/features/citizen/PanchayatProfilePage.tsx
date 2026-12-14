import { Suspense, lazy } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Building2, ExternalLink, HardHat, Megaphone } from "lucide-react";
import {
  usePublicAnnouncements,
  usePublicFacilities,
  usePublicWorks,
} from "@/api/civic";
import { usePublicPanchayatDetail } from "@/api/directory";
import { useDemoMode } from "@/app/demoMode";
import { DemoBadge } from "@/components/common/DemoBadge";
import { NotAvailableText } from "@/components/common/NotAvailableText";
import { SourceCitation } from "@/components/common/SourceCitation";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/StateView";
import { VerificationBadge } from "@/components/common/VerificationBadge";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumbs } from "@/components/ui/Breadcrumb";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { pickLocalized } from "@/lib/i18nHelpers";

const LazyPanchayatMap = lazy(() =>
  import("@/components/common/PanchayatMap").then((m) => ({
    default: m.PanchayatMap,
  })),
);

export function PanchayatProfilePage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { demoMode } = useDemoMode();

  const detailQuery = usePublicPanchayatDetail(id, demoMode);
  const facilitiesQuery = usePublicFacilities({
    includeDemo: demoMode,
    panchayat: id,
  });
  const worksQuery = usePublicWorks({
    includeDemo: demoMode,
    panchayat: id,
  });
  const announcementsQuery = usePublicAnnouncements({
    includeDemo: demoMode,
    panchayat: id,
  });

  if (detailQuery.isLoading) {
    return <CardGridSkeleton count={4} />;
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="space-y-4">
        <Link
          to="/panchayats"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t("directory.backToDirectory")}</span>
        </Link>
        <ErrorState onRetry={() => detailQuery.refetch()} />
      </div>
    );
  }

  const vp = detailQuery.data;
  const displayName = pickLocalized(vp.name_en, vp.name_ta, i18n.language);
  const blockName = pickLocalized(vp.block_name_en, vp.block_name_ta, i18n.language);
  const overview = pickLocalized(vp.overview_en, vp.overview_ta, i18n.language);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.blocks"), to: "/blocks" },
          {
            label: blockName,
            to: `/panchayats?block=${encodeURIComponent(vp.block_lgd_code)}`,
          },
          { label: displayName },
        ]}
      />

      {vp.visibility === "DEMO" && (
        <Alert variant="demo">{t("directory.demoNoticeWarning")}</Alert>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-teal-700 break-words">
              {pickLocalized(vp.district_name_en, vp.district_name_ta, i18n.language)} →{" "}
              {blockName}
            </p>
            <h1 className="mt-1 text-xl sm:text-3xl font-bold text-navy-800 break-words leading-tight">
              {displayName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="break-all">
                {t("directory.officialLgdLabel")}:{" "}
                <span className="font-mono">
                  {vp.official_lgd_code || <NotAvailableText />}
                </span>
              </span>
              <span className="break-all">
                {t("directory.internalIdLabel")}:{" "}
                <span className="font-mono">{vp.internal_code || vp.lgd_code}</span>
              </span>
              {vp.habitations_count != null && (
                <span>
                  {t("directory.habitationsCountLabel")}:{" "}
                  <strong className="text-slate-700">{vp.habitations_count}</strong>
                </span>
              )}
              {vp.wards_count != null && (
                <span>
                  {t("directory.wardsCountLabel")}:{" "}
                  <strong className="text-slate-700">{vp.wards_count}</strong>
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {vp.visibility === "DEMO" && <DemoBadge />}
            <VerificationBadge
              status={vp.verification_status}
              visibility={vp.visibility}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 pt-3 border-t border-slate-100 text-sm">
          <div className="min-w-0">
            <h2 className="font-semibold text-navy-800 mb-1">
              {t("directory.overviewLabel")}
            </h2>
            <p className="text-slate-700 leading-relaxed break-words">
              {overview || <NotAvailableText variant="awaitingVerification" />}
            </p>
          </div>
          <div className="space-y-3 min-w-0">
            <div>
              <h2 className="font-semibold text-navy-800 mb-1">
                {t("directory.officeAddressLabel")}
              </h2>
              <p className="text-slate-700 break-words">
                {vp.office_address || <NotAvailableText />}
              </p>
            </div>
            <div>
              <h2 className="font-semibold text-navy-800 mb-1">
                {t("directory.officialLinkLabel")}
              </h2>
              {vp.official_portal_url ? (
                <a
                  href={vp.official_portal_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] sm:min-h-0 items-start gap-1 break-all text-teal-700 underline"
                >
                  <span>{vp.official_portal_url}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                </a>
              ) : (
                <NotAvailableText />
              )}
            </div>
          </div>
        </div>

        <SourceCitation
          sourceName={vp.source_name}
          sourceUrl={vp.source_url}
          retrievedAt={vp.retrieved_at}
          lastUpdatedAt={vp.last_updated_at}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-navy-800">
          {t("directory.profileSummaryTitle")}
        </h2>
        <div className="grid gap-3 grid-cols-1 min-[420px]:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Building2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                <span>{t("directory.facilitiesCountLabel")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-navy-800">
                {vp.verified_facilities_count}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <HardHat className="h-4 w-4 text-teal-600" aria-hidden="true" />
                <span>{t("directory.worksCountLabel")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-navy-800">
                {vp.verified_works_count}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Megaphone className="h-4 w-4 text-teal-600" aria-hidden="true" />
                <span>{t("directory.announcementsCountLabel")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-navy-800">
                {vp.verified_announcements_count}
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="facilities">
          <TabsList>
            <TabsTrigger value="facilities">
              {t("nav.facilities")} ({vp.verified_facilities_count})
            </TabsTrigger>
            <TabsTrigger value="works">
              {t("nav.works")} ({vp.verified_works_count})
            </TabsTrigger>
            <TabsTrigger value="announcements">
              {t("nav.announcements")} ({vp.verified_announcements_count})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="facilities" className="space-y-3">
            {facilitiesQuery.isLoading ? (
              <LoadingState />
            ) : !facilitiesQuery.data?.results.length ? (
              <EmptyState />
            ) : (
              facilitiesQuery.data.results.map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-4 space-y-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-navy-800">
                        {pickLocalized(item.name_en, item.name_ta, i18n.language)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.visibility === "DEMO" && <DemoBadge />}
                        <Badge variant="teal">
                          {t(`civic.opStatus.${item.operational_status}`, {
                            defaultValue: item.operational_status,
                          })}
                        </Badge>
                      </div>
                    </div>
                    <SourceCitation
                      sourceName={item.source_name}
                      sourceUrl={item.source_url}
                      retrievedAt={item.retrieved_at}
                      lastUpdatedAt={item.last_updated_at}
                    />
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="works" className="space-y-3">
            {worksQuery.isLoading ? (
              <LoadingState />
            ) : !worksQuery.data?.results.length ? (
              <EmptyState />
            ) : (
              worksQuery.data.results.map((work) => (
                <Card key={work.id}>
                  <CardContent className="p-4 space-y-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-navy-800">
                        {pickLocalized(work.title_en, work.title_ta, i18n.language)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {work.visibility === "DEMO" && <DemoBadge />}
                        <Badge variant="navy">
                          {t(`civic.workStatus.${work.work_status}`, {
                            defaultValue: work.work_status,
                          })}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600">
                      {t("civic.sanctionedAmount")}:{" "}
                      {work.sanctioned_amount_inr ? (
                        `₹${Number(work.sanctioned_amount_inr).toLocaleString("en-IN")}`
                      ) : (
                        <NotAvailableText />
                      )}
                    </p>
                    <SourceCitation
                      sourceName={work.source_name}
                      sourceUrl={work.source_url}
                      retrievedAt={work.retrieved_at}
                      lastUpdatedAt={work.last_updated_at}
                    />
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="announcements" className="space-y-3">
            {announcementsQuery.isLoading ? (
              <LoadingState />
            ) : !announcementsQuery.data?.results.length ? (
              <EmptyState />
            ) : (
              announcementsQuery.data.results.map((ann) => (
                <Card key={ann.id}>
                  <CardContent className="p-4 space-y-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-navy-800">
                        {pickLocalized(ann.title_en, ann.title_ta, i18n.language)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {ann.visibility === "DEMO" && <DemoBadge />}
                        <Badge variant="teal">{ann.announcement_type}</Badge>
                      </div>
                    </div>
                    <p className="text-slate-600">
                      {pickLocalized(ann.summary_en, ann.summary_ta, i18n.language) || (
                        <NotAvailableText />
                      )}
                    </p>
                    <SourceCitation
                      sourceName={ann.source_name}
                      sourceUrl={ann.source_url}
                      retrievedAt={ann.retrieved_at}
                      lastUpdatedAt={ann.last_updated_at}
                    />
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-navy-800">
          {t("directory.locationMapLabel")}
        </h2>
        {vp.latitude && vp.longitude ? (
          <Suspense fallback={<LoadingState />}>
            <LazyPanchayatMap
              latitude={vp.latitude}
              longitude={vp.longitude}
              label={displayName}
            />
          </Suspense>
        ) : (
          <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
            {t("directory.coordinatesNotAvailable")}
          </div>
        )}
      </section>
    </div>
  );
}
