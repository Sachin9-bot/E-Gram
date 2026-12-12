import { useQuery } from "@tanstack/react-query";
import { apiFetch, buildQueryString } from "./client";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export interface DashboardBlockSummary {
  block_id: string;
  lgd_code: string;
  name_en: string;
  name_ta: string;
  visibility: string;
  panchayats_total: number;
  panchayats_verified: number;
  panchayats_with_overview: number;
  facilities_verified: number;
  works_verified: number;
  announcements_verified: number;
  stale_panchayats: number;
}

export interface StaleRecordItem {
  entity_type: string;
  id: string;
  title: string;
  panchayat_name: string;
  block_name: string;
  verification_status: string;
  visibility: string;
  source_name: string | null;
  last_updated_at: string;
}

export interface SourceCoverageItem {
  id: string;
  name: string;
  source_type: string;
  reuse_permitted: boolean;
  record_count: number;
}

export interface DashboardSummary {
  generated_at: string;
  stale_threshold_days: number;
  disclaimer: string;
  totals: {
    blocks_total: number;
    blocks_verified_public: number;
    blocks_demo: number;
    panchayats_total: number;
    panchayats_verified_public: number;
    panchayats_demo: number;
    facilities_total: number;
    facilities_verified: number;
    works_total: number;
    works_verified: number;
    announcements_total: number;
    announcements_verified: number;
    pending_reviews_count: number;
    approved_records_count?: number;
    correction_required_count?: number;
    rejected_records_count?: number;
    draft_records_count?: number;
    stale_records_count: number;
    data_completeness_pct?: number;
  };
  block_summaries: DashboardBlockSummary[];
  stale_records: StaleRecordItem[];
  source_coverage: SourceCoverageItem[];
  distributions?: {
    facility_categories: Array<{ name_en: string; name_ta: string; slug: string; count: number }>;
    work_statuses: Array<{ work_status: string; count: number }>;
    financial_years: Array<{ financial_year: string; count: number }>;
    review_statuses: Array<{ decision: string; count: number }>;
    recent_activity: Array<{
      id: string;
      action: string;
      entity_type: string;
      actor_username: string | null;
      actor_role: string;
      created_at: string;
    }>;
  };
}

export function useDashboardSummary(params: {
  block?: string;
  visibility?: string;
  panchayat?: string;
  financialYear?: string;
  staleDays?: number;
}) {
  const qs = buildQueryString({
    block: params.block,
    visibility: params.visibility,
    panchayat: params.panchayat,
    financial_year: params.financialYear,
    stale_days: params.staleDays,
  });
  return useQuery({
    queryKey: ["admin", "dashboard", qs],
    queryFn: () =>
      apiFetch<DashboardSummary>(`/admin/dashboard/summary/${qs}`),
  });
}

export function getDashboardExportUrl(params: {
  block?: string;
  visibility?: string;
  panchayat?: string;
  financialYear?: string;
  staleDays?: number;
}): string {
  const qs = buildQueryString({
    block: params.block,
    visibility: params.visibility,
    panchayat: params.panchayat,
    financial_year: params.financialYear,
    stale_days: params.staleDays,
  });
  return `${API_BASE}/admin/dashboard/export/${qs}`;
}
