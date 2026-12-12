import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { JurisdictionSummary, RoleCode, ScopeLevel, UserProfile } from "./types";
import type { DataSourceItem } from "./admin";

export interface AdminRoleItem {
  id: string;
  code: RoleCode;
  name: string;
  description: string;
  can_approve_records: boolean;
}

export interface AppConfigItem {
  key: string;
  value: Record<string, unknown>;
  description: string;
  updated_at: string;
}

export interface CsvImportReport {
  import_type: string;
  dry_run: boolean;
  committed: boolean;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  created_count: number;
  errors: Array<{ row: number; message: string }>;
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => apiFetch<UserProfile[]>("/admin/users/"),
  });
}

export function useCreateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      username: string;
      email: string;
      full_name: string;
      designation?: string;
      password: string;
    }) =>
      apiFetch<UserProfile>("/admin/users/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useToggleUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiFetch<UserProfile>(`/admin/users/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ is_active }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useAdminRoles() {
  return useQuery({
    queryKey: ["admin", "roles"],
    queryFn: () => apiFetch<AdminRoleItem[]>("/admin/roles/"),
  });
}

export function useAdminJurisdictions() {
  return useQuery({
    queryKey: ["admin", "jurisdictions"],
    queryFn: () => apiFetch<JurisdictionSummary[]>("/admin/jurisdictions/"),
  });
}

export function useCreateJurisdiction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      user: string;
      role: string;
      scope_level: ScopeLevel;
      district?: string | null;
      block?: string | null;
      panchayat?: string | null;
    }) =>
      apiFetch<JurisdictionSummary>("/admin/jurisdictions/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "jurisdictions"] });
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

export function useCreateDataSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      publisher: string;
      source_type: string;
      base_url?: string;
      reuse_permitted: boolean;
    }) =>
      apiFetch<DataSourceItem>("/admin/sources/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "sources"] }),
  });
}

export function useAppConfig() {
  return useQuery({
    queryKey: ["admin", "config"],
    queryFn: () => apiFetch<AppConfigItem[]>("/admin/config/"),
  });
}

export function useUpdateAppConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: Record<string, unknown> }) =>
      apiFetch<AppConfigItem>(`/admin/config/${encodeURIComponent(key)}/`, {
        method: "PATCH",
        body: JSON.stringify({ value }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "config"] }),
  });
}

export function useCsvImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      importType,
      sourceId,
      visibility,
      dryRun,
      file,
    }: {
      importType: "panchayats" | "facilities";
      sourceId: string;
      visibility: "INTERNAL" | "DEMO";
      dryRun: boolean;
      file: File;
    }) => {
      const formData = new FormData();
      formData.append("import_type", importType);
      formData.append("source", sourceId);
      formData.append("visibility", visibility);
      formData.append("dry_run", String(dryRun));
      formData.append("file", file);
      return apiFetch<CsvImportReport>("/admin/imports/csv/", {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: (report) => {
      if (report.committed) {
        qc.invalidateQueries({ queryKey: ["admin"] });
      }
    },
  });
}
