import { useTranslation } from "react-i18next";
import {
  usePublicAnnouncements,
  usePublicFacilities,
  usePublicSchemes,
  usePublicWorks,
} from "@/api/civic";
import { usePublicBlocks, usePublicMeta } from "@/api/directory";
import { useDemoMode } from "@/app/demoMode";
import { AnnouncementsSection } from "@/components/home/AnnouncementsSection";
import { DevelopmentBlockGrid } from "@/components/home/DevelopmentBlockGrid";
import { DistrictMapPreview } from "@/components/home/DistrictMapPreview";
import { DistrictOverviewStats } from "@/components/home/DistrictOverviewStats";
import { HeroSection } from "@/components/home/HeroSection";
import { QuickAccessServices } from "@/components/home/QuickAccessServices";
import { Alert } from "@/components/ui/Alert";
import { InstallAppCard } from "@/pwa/InstallAppCard";

export function HomePage() {
  const { t } = useTranslation();
  const { demoMode } = useDemoMode();

  const metaQuery = usePublicMeta();
  const blocksQuery = usePublicBlocks({ includeDemo: demoMode });
  const facilitiesQuery = usePublicFacilities({ includeDemo: demoMode });
  const worksQuery = usePublicWorks({ includeDemo: demoMode });
  const schemesQuery = usePublicSchemes({ includeDemo: demoMode });
  const noticesQuery = usePublicAnnouncements({ includeDemo: demoMode });

  return (
    <div className="pb-10">
      <HeroSection
        districtNameEn={metaQuery.data?.district_name_en}
        districtNameTa={metaQuery.data?.district_name_ta}
        districtLgdCode={metaQuery.data?.district_lgd_code}
        demoMode={demoMode}
      />

      <DistrictOverviewStats
        meta={metaQuery.data}
        metaLoading={metaQuery.isLoading}
        metaError={metaQuery.isError}
        facilitiesCount={facilitiesQuery.data?.count}
        facilitiesLoading={facilitiesQuery.isLoading}
        facilitiesError={facilitiesQuery.isError}
        worksCount={worksQuery.data?.count}
        worksLoading={worksQuery.isLoading}
        worksError={worksQuery.isError}
        demoMode={demoMode}
      />

      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 pt-5 sm:pt-8 space-y-6 sm:space-y-7">
        <QuickAccessServices />

        <InstallAppCard />

        <div className="grid gap-5 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col">
            <DevelopmentBlockGrid
              blocks={blocksQuery.data?.results}
              isLoading={blocksQuery.isLoading}
              isError={blocksQuery.isError}
              onRetry={() => blocksQuery.refetch()}
            />
          </div>

          <div className="lg:col-span-4 xl:col-span-3 flex flex-col">
            <DistrictMapPreview blocks={blocksQuery.data?.results} />
          </div>
        </div>

        {(metaQuery.data && !metaQuery.data.counts_verified) || demoMode ? (
          <div className="space-y-3">
            {metaQuery.data && !metaQuery.data.counts_verified && (
              <Alert variant="info">{t("pages.directoryValidating")}</Alert>
            )}
            {demoMode && (
              <Alert variant="demo">{t("directory.demoNoticeWarning")}</Alert>
            )}
          </div>
        ) : null}

        <AnnouncementsSection
          announcements={noticesQuery.data?.results}
          announcementsLoading={noticesQuery.isLoading}
          announcementsError={noticesQuery.isError}
          onRetryAnnouncements={() => noticesQuery.refetch()}
          schemes={schemesQuery.data?.results}
          schemesLoading={schemesQuery.isLoading}
          schemesError={schemesQuery.isError}
          onRetrySchemes={() => schemesQuery.refetch()}
        />
      </div>
    </div>
  );
}
