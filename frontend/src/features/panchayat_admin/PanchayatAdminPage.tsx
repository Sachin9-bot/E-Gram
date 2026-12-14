import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import {
  Check,
  Database,
  Landmark,
  Layers,
  Link2,
  MapPin,
  Megaphone,
  Save,
  Users,
  Wrench,
} from "lucide-react";
import {
  useAdminAnnouncements,
  useAdminFacilities,
  useAdminPanchayats,
  useAdminSources,
  useAdminWorks,
  useCreateAdminAnnouncement,
  useCreateAdminFacility,
  useCreateAdminWork,
  useUpdateAdminPanchayat,
} from "@/api/admin";
import { useCurrentUser } from "@/api/auth";
import { useFacilityCategories } from "@/api/civic";
import { ApiError } from "@/api/client";
import type { VerificationStatus, VisibilityLevel } from "@/api/types";
import { DemoBadge } from "@/components/common/DemoBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/StateView";
import { VerificationBadge } from "@/components/common/VerificationBadge";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";
import { Alert } from "@/components/ui/Alert";
import { usePwa } from "@/pwa/context";
import { PrivateAttachmentManager } from "./PrivateAttachmentManager";
import { RecordWorkflowControls } from "./RecordWorkflowControls";

type TabKey = "profile" | "facilities" | "works" | "announcements";

const profileSchema = z.object({
  overview_en: z.string().optional(),
  overview_ta: z.string().optional(),
  office_address: z.string().optional(),
  official_portal_url: z.string().url("Must be a valid URL").or(z.literal("")),
  source: z.string().min(1, "DataSource is required"),
  source_url_or_ref: z.string().optional(),
});

const facilitySchema = z.object({
  category: z.string().min(1, "Category is required"),
  name_en: z.string().trim().min(2, "Facility name is required"),
  name_ta: z.string().optional(),
  operational_status: z.enum(["functional", "partial", "non_functional", "not_available"]),
  location_text: z.string().optional(),
  source: z.string().min(1, "DataSource is required"),
  source_url_or_ref: z.string().optional(),
});

const workSchema = z.object({
  title_en: z.string().trim().min(2, "Work title is required"),
  title_ta: z.string().optional(),
  work_code: z.string().optional(),
  category: z.string().trim().min(2, "Category is required"),
  financial_year: z.string().optional(),
  work_status: z.enum(["planned", "in_progress", "completed", "halted", "not_available"]),
  scheme_name: z.string().optional(),
  source: z.string().min(1, "DataSource is required"),
  source_url_or_ref: z.string().optional(),
});

const announcementSchema = z.object({
  announcement_type: z.enum(["general", "grama_sabha", "public_notice"]),
  title_en: z.string().trim().min(2, "Title is required"),
  title_ta: z.string().optional(),
  summary_en: z.string().optional(),
  event_date: z.string().optional(),
  event_venue: z.string().optional(),
  source: z.string().min(1, "DataSource is required"),
  source_url_or_ref: z.string().optional(),
});

const INPUT_CLASS =
  "min-h-[44px] md:min-h-0 h-11 md:h-10 w-full rounded-xl border border-[#CBD8E4] bg-[#FAFBFD] px-3.5 text-base md:text-sm text-[#102438] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80] disabled:bg-slate-100 disabled:text-slate-600";

const TEXTAREA_CLASS =
  "w-full rounded-xl border border-[#CBD8E4] bg-[#FAFBFD] px-3.5 py-2.5 text-base md:text-sm text-[#102438] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80] disabled:bg-slate-100 disabled:text-slate-600";

export function PanchayatAdminPage() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const { setHasUnsavedChanges } = usePwa();
  const isOperator = user?.roles.includes("PANCHAYAT_OPERATOR") ?? false;

  const panchayatsQuery = useAdminPanchayats();
  const sourcesQuery = useAdminSources();
  const categoriesQuery = useFacilityCategories();

  const [selectedId, setSelectedId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  const [feedback, setFeedback] = useState<{ type: "info" | "danger"; text: string } | null>(
    null,
  );

  const selectedPanchayat =
    panchayatsQuery.data?.find((p) => p.id === selectedId) ?? panchayatsQuery.data?.[0];
  const activePanchayatId = selectedPanchayat?.id ?? "";

  const facilitiesQuery = useAdminFacilities(activePanchayatId);
  const worksQuery = useAdminWorks(activePanchayatId);
  const announcementsQuery = useAdminAnnouncements(activePanchayatId);

  const updatePanchayat = useUpdateAdminPanchayat();
  const createFacility = useCreateAdminFacility();
  const createWork = useCreateAdminWork();
  const createAnnouncement = useCreateAdminAnnouncement();

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
  });
  const facilityForm = useForm<z.infer<typeof facilitySchema>>({
    resolver: zodResolver(facilitySchema),
    defaultValues: { operational_status: "not_available" },
  });
  const workForm = useForm<z.infer<typeof workSchema>>({
    resolver: zodResolver(workSchema),
    defaultValues: { work_status: "planned", financial_year: "2026-27" },
  });
  const announcementForm = useForm<z.infer<typeof announcementSchema>>({
    resolver: zodResolver(announcementSchema),
    defaultValues: { announcement_type: "grama_sabha" },
  });

  useEffect(() => {
    if (selectedPanchayat) {
      profileForm.reset({
        overview_en: selectedPanchayat.overview_en,
        overview_ta: selectedPanchayat.overview_ta,
        office_address: selectedPanchayat.office_address,
        official_portal_url: selectedPanchayat.official_portal_url,
        source: selectedPanchayat.source ?? "",
        source_url_or_ref: selectedPanchayat.source_url_or_ref,
      });
    }
  }, [selectedPanchayat, profileForm]);

  const anyDirty =
    profileForm.formState.isDirty ||
    facilityForm.formState.isDirty ||
    workForm.formState.isDirty ||
    announcementForm.formState.isDirty;

  useEffect(() => {
    setHasUnsavedChanges(anyDirty);
    return () => setHasUnsavedChanges(false);
  }, [anyDirty, setHasUnsavedChanges]);

  useEffect(() => {
    if (!anyDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [anyDirty]);

  const confirmDiscardIfDirty = () => {
    if (!anyDirty) return true;
    return window.confirm(
      "You have unsaved draft changes. Switch away and discard unsaved edits?",
    );
  };

  if (panchayatsQuery.isLoading) return <LoadingState />;
  if (panchayatsQuery.isError) {
    return <ErrorState onRetry={() => panchayatsQuery.refetch()} />;
  }
  if (!selectedPanchayat) {
    return (
      <EmptyState
        title="No Assigned Panchayats"
        description="Your account does not have any Village Panchayat assigned in its active jurisdiction."
      />
    );
  }

  const handleError = (err: unknown) => {
    setFeedback({
      type: "danger",
      text: err instanceof ApiError ? err.message : "Operation failed.",
    });
  };

  const renderStatusBadges = (
    visibility: VisibilityLevel,
    verificationStatus: VerificationStatus,
  ) => (
    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
      {visibility === "DEMO" && <DemoBadge />}
      {verificationStatus === "verified" && visibility !== "DEMO" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B6B52]">
          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t("blocksPage.verifiedPill")}</span>
        </span>
      ) : (
        <VerificationBadge
          status={verificationStatus}
          visibility={visibility}
        />
      )}
    </div>
  );

  const tabs: Array<{ key: TabKey; label: string; icon: typeof Users }> = [
    { key: "profile", label: "Panchayat Profile", icon: Users },
    { key: "facilities", label: t("nav.facilities"), icon: Layers },
    { key: "works", label: t("nav.works"), icon: Wrench },
    { key: "announcements", label: t("nav.announcements"), icon: Megaphone },
  ];

  return (
    <div className="space-y-5">
      <AdminPageBanner
        title={t("adminPortal.panchayatTitle")}
        subtitle={t("adminPortal.panchayatSubtitle")}
      />

      {feedback && (
        <Alert variant={feedback.type === "danger" ? "danger" : "info"}>
          {feedback.text}
        </Alert>
      )}

      {/* Combined tabs + assigned panchayat selector */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  if (tab.key !== activeTab && !confirmDiscardIfDirty()) return;
                  setActiveTab(tab.key);
                  setFeedback(null);
                }}
                aria-pressed={isActive}
                className={`inline-flex min-h-[44px] sm:min-h-0 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-[13px] font-semibold transition-colors ${
                  isActive
                    ? "border-[#004D60] bg-[#004D60] text-white shadow-sm"
                    : "border-[#DCE5EC] bg-white text-[#102438] hover:bg-slate-50"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? "text-white" : "text-[#087F80]"}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <label
            htmlFor="assigned-panchayat-select"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] whitespace-nowrap"
          >
            <MapPin className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
            <span>{t("adminPortal.selectPanchayat")}</span>
          </label>
          <select
            id="assigned-panchayat-select"
            value={activePanchayatId}
            onChange={(e) => {
              if (!confirmDiscardIfDirty()) return;
              setSelectedId(e.target.value);
              setFeedback(null);
            }}
            className="min-h-[44px] sm:min-h-0 h-11 sm:h-10 w-full sm:w-auto sm:min-w-[240px] rounded-xl border border-[#DCE5EC] bg-white px-3 text-base sm:text-sm font-medium text-[#06283B] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#087F80]"
          >
            {panchayatsQuery.data?.map((vp) => (
              <option key={vp.id} value={vp.id}>
                {vp.name_en} ({vp.lgd_code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeTab === "profile" && (
        <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 sm:p-6 shadow-soft space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <Landmark className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
              <h3 className="text-base sm:text-lg font-bold text-[#06283B]">
                {selectedPanchayat.name_en} ({selectedPanchayat.lgd_code})
              </h3>
            </div>
            {renderStatusBadges(
              selectedPanchayat.visibility,
              selectedPanchayat.verification_status,
            )}
          </div>

          <form
            onSubmit={profileForm.handleSubmit(async (values) => {
              setFeedback(null);
              try {
                await updatePanchayat.mutateAsync({
                  id: activePanchayatId,
                  payload: values,
                });
                setFeedback({ type: "info", text: t("adminPortal.savedNotice") });
              } catch (err) {
                handleError(err);
              }
            })}
            className="space-y-4"
          >
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                  Overview (English) <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={3}
                  disabled={!isOperator}
                  {...profileForm.register("overview_en")}
                  className={TEXTAREA_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                  Overview (Tamil) <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={3}
                  disabled={!isOperator}
                  {...profileForm.register("overview_ta")}
                  className={TEXTAREA_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                  Office Address
                </label>
                <div className="relative flex items-center">
                  <MapPin
                    className="h-4 w-4 text-[#64748B] absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    disabled={!isOperator}
                    placeholder="Enter office address"
                    {...profileForm.register("office_address")}
                    className={`${INPUT_CLASS} pl-10`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                  Official Reference URL
                </label>
                <div className="relative flex items-center">
                  <Link2
                    className="h-4 w-4 text-[#64748B] absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    disabled={!isOperator}
                    {...profileForm.register("official_portal_url")}
                    className={`${INPUT_CLASS} pl-10`}
                  />
                </div>
                {profileForm.formState.errors.official_portal_url && (
                  <p className="text-xs text-red-700 mt-1">
                    {profileForm.formState.errors.official_portal_url.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                  {t("adminPortal.sourceSelect")} <span className="text-red-600">*</span>
                </label>
                <div className="relative flex items-center">
                  <Database
                    className="h-4 w-4 text-[#087F80] absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <select
                    disabled={!isOperator}
                    {...profileForm.register("source")}
                    className={`${INPUT_CLASS} pl-10`}
                  >
                    <option value="">Select source...</option>
                    {sourcesQuery.data?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                {profileForm.formState.errors.source && (
                  <p className="text-xs text-red-700 mt-1">
                    {profileForm.formState.errors.source.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                  {t("adminPortal.sourceRef")}
                </label>
                <div className="relative flex items-center">
                  <Link2
                    className="h-4 w-4 text-[#64748B] absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    disabled={!isOperator}
                    {...profileForm.register("source_url_or_ref")}
                    className={`${INPUT_CLASS} pl-10`}
                  />
                </div>
              </div>
            </div>

            {isOperator && (
              <div>
                <button
                  type="submit"
                  disabled={updatePanchayat.isPending}
                  className="inline-flex min-h-[44px] sm:min-h-0 h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#004D60] hover:bg-[#087F80] px-4 text-xs sm:text-sm font-semibold text-white shadow-sm disabled:opacity-50 transition-colors"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {updatePanchayat.isPending
                      ? t("adminPortal.saving")
                      : t("adminPortal.saveDraft")}
                  </span>
                </button>
              </div>
            )}
          </form>

          <PrivateAttachmentManager
            entityType="VILLAGE_PANCHAYAT"
            entityId={activePanchayatId}
            canUpload={isOperator}
          />
          <RecordWorkflowControls
            entityType="VILLAGE_PANCHAYAT"
            entityId={activePanchayatId}
            verificationStatus={selectedPanchayat.verification_status}
            canSubmit={isOperator}
          />
        </section>
      )}

      {activeTab === "facilities" && (
        <div className="space-y-5">
          {isOperator && (
            <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 sm:p-6 shadow-soft space-y-4">
              <h3 className="text-base font-bold text-[#06283B]">
                Add Draft Public Facility
              </h3>
              <form
                onSubmit={facilityForm.handleSubmit(async (values) => {
                  setFeedback(null);
                  try {
                    await createFacility.mutateAsync({
                      ...values,
                      panchayat: activePanchayatId,
                    });
                    facilityForm.reset({ operational_status: "not_available" });
                    setFeedback({ type: "info", text: t("adminPortal.savedNotice") });
                  } catch (err) {
                    handleError(err);
                  }
                })}
                className="grid gap-4 grid-cols-1 md:grid-cols-2"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Category
                  </label>
                  <select
                    {...facilityForm.register("category")}
                    className={INPUT_CLASS}
                  >
                    <option value="">Select category...</option>
                    {categoriesQuery.data?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_en}
                      </option>
                    ))}
                  </select>
                  {facilityForm.formState.errors.category && (
                    <p className="text-xs text-red-700 mt-1">
                      {facilityForm.formState.errors.category.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Operational Status
                  </label>
                  <select
                    {...facilityForm.register("operational_status")}
                    className={INPUT_CLASS}
                  >
                    <option value="functional">Functional</option>
                    <option value="partial">Partially Functional</option>
                    <option value="non_functional">Non-Functional</option>
                    <option value="not_available">Not Available</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Facility Name (English)
                  </label>
                  <input
                    {...facilityForm.register("name_en")}
                    className={INPUT_CLASS}
                  />
                  {facilityForm.formState.errors.name_en && (
                    <p className="text-xs text-red-700 mt-1">
                      {facilityForm.formState.errors.name_en.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Facility Name (Tamil)
                  </label>
                  <input
                    {...facilityForm.register("name_ta")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    {t("adminPortal.sourceSelect")}
                  </label>
                  <select
                    {...facilityForm.register("source")}
                    className={INPUT_CLASS}
                  >
                    <option value="">Select source...</option>
                    {sourcesQuery.data?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Location / Ward Details
                  </label>
                  <input
                    {...facilityForm.register("location_text")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={createFacility.isPending}
                    className="inline-flex min-h-[44px] sm:min-h-0 h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#004D60] hover:bg-[#087F80] px-4 text-xs sm:text-sm font-semibold text-white shadow-sm disabled:opacity-50 transition-colors"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>{t("adminPortal.saveDraft")}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          <div className="space-y-3">
            {facilitiesQuery.data?.results.map((f) => (
              <div
                key={f.id}
                className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#06283B]">{f.name_en}</span>
                    <span className="ml-2 text-xs text-[#64748B]">
                      {f.category_name_en}
                    </span>
                  </div>
                  {renderStatusBadges(f.visibility, f.verification_status)}
                </div>
                <PrivateAttachmentManager
                  entityType="PUBLIC_FACILITY"
                  entityId={f.id}
                  canUpload={isOperator}
                />
                <RecordWorkflowControls
                  entityType="PUBLIC_FACILITY"
                  entityId={f.id}
                  verificationStatus={f.verification_status}
                  canSubmit={isOperator}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "works" && (
        <div className="space-y-5">
          {isOperator && (
            <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 sm:p-6 shadow-soft space-y-4">
              <h3 className="text-base font-bold text-[#06283B]">
                Add Draft Development Work
              </h3>
              <form
                onSubmit={workForm.handleSubmit(async (values) => {
                  setFeedback(null);
                  try {
                    await createWork.mutateAsync({
                      ...values,
                      panchayat: activePanchayatId,
                    });
                    workForm.reset({ work_status: "planned", financial_year: "2026-27" });
                    setFeedback({ type: "info", text: t("adminPortal.savedNotice") });
                  } catch (err) {
                    handleError(err);
                  }
                })}
                className="grid gap-4 grid-cols-1 md:grid-cols-2"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Work Title (English)
                  </label>
                  <input
                    {...workForm.register("title_en")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Work Category
                  </label>
                  <input
                    placeholder="e.g., Roads & Connectivity"
                    {...workForm.register("category")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Work Code (Optional)
                  </label>
                  <input
                    {...workForm.register("work_code")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Financial Year
                  </label>
                  <input
                    {...workForm.register("financial_year")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Work Status
                  </label>
                  <select
                    {...workForm.register("work_status")}
                    className={INPUT_CLASS}
                  >
                    <option value="planned">Planned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="halted">Halted</option>
                    <option value="not_available">Not Available</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    {t("adminPortal.sourceSelect")}
                  </label>
                  <select
                    {...workForm.register("source")}
                    className={INPUT_CLASS}
                  >
                    <option value="">Select source...</option>
                    {sourcesQuery.data?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={createWork.isPending}
                    className="inline-flex min-h-[44px] sm:min-h-0 h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#004D60] hover:bg-[#087F80] px-4 text-xs sm:text-sm font-semibold text-white shadow-sm disabled:opacity-50 transition-colors"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>{t("adminPortal.saveDraft")}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          <div className="space-y-3">
            {worksQuery.data?.results.map((w) => (
              <div
                key={w.id}
                className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#06283B]">{w.title_en}</span>
                    <span className="ml-2 text-xs text-[#64748B]">
                      {w.financial_year} • {w.work_status}
                    </span>
                  </div>
                  {renderStatusBadges(w.visibility, w.verification_status)}
                </div>
                <PrivateAttachmentManager
                  entityType="DEVELOPMENT_WORK"
                  entityId={w.id}
                  canUpload={isOperator}
                />
                <RecordWorkflowControls
                  entityType="DEVELOPMENT_WORK"
                  entityId={w.id}
                  verificationStatus={w.verification_status}
                  canSubmit={isOperator}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "announcements" && (
        <div className="space-y-5">
          {isOperator && (
            <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 sm:p-6 shadow-soft space-y-4">
              <h3 className="text-base font-bold text-[#06283B]">
                Add Draft Announcement / Grama Sabha Notice
              </h3>
              <form
                onSubmit={announcementForm.handleSubmit(async (values) => {
                  setFeedback(null);
                  try {
                    await createAnnouncement.mutateAsync({
                      ...values,
                      event_date: values.event_date || null,
                      panchayat: activePanchayatId,
                    });
                    announcementForm.reset({ announcement_type: "grama_sabha" });
                    setFeedback({ type: "info", text: t("adminPortal.savedNotice") });
                  } catch (err) {
                    handleError(err);
                  }
                })}
                className="grid gap-4 grid-cols-1 md:grid-cols-2"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Notice Type
                  </label>
                  <select
                    {...announcementForm.register("announcement_type")}
                    className={INPUT_CLASS}
                  >
                    <option value="grama_sabha">Grama Sabha</option>
                    <option value="public_notice">Public Notice</option>
                    <option value="general">General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Title (English)
                  </label>
                  <input
                    {...announcementForm.register("title_en")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Event Date
                  </label>
                  <input
                    type="date"
                    {...announcementForm.register("event_date")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    {t("adminPortal.sourceSelect")}
                  </label>
                  <select
                    {...announcementForm.register("source")}
                    className={INPUT_CLASS}
                  >
                    <option value="">Select source...</option>
                    {sourcesQuery.data?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#102438] mb-1.5">
                    Summary
                  </label>
                  <textarea
                    rows={2}
                    {...announcementForm.register("summary_en")}
                    className={TEXTAREA_CLASS}
                  />
                </div>
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={createAnnouncement.isPending}
                    className="inline-flex min-h-[44px] sm:min-h-0 h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#004D60] hover:bg-[#087F80] px-4 text-xs sm:text-sm font-semibold text-white shadow-sm disabled:opacity-50 transition-colors"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>{t("adminPortal.saveDraft")}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          <div className="space-y-3">
            {announcementsQuery.data?.results.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#06283B]">{a.title_en}</span>
                    <span className="ml-2 text-xs text-[#64748B]">
                      {a.announcement_type}
                    </span>
                  </div>
                  {renderStatusBadges(a.visibility, a.verification_status)}
                </div>
                <PrivateAttachmentManager
                  entityType="ANNOUNCEMENT"
                  entityId={a.id}
                  canUpload={isOperator}
                />
                <RecordWorkflowControls
                  entityType="ANNOUNCEMENT"
                  entityId={a.id}
                  verificationStatus={a.verification_status}
                  canSubmit={isOperator}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
