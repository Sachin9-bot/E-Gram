export type RoleCode =
  | "PANCHAYAT_OPERATOR"
  | "BLOCK_REVIEWER"
  | "DISTRICT_REVIEWER"
  | "PLATFORM_ADMIN";

export type ScopeLevel = "DISTRICT" | "BLOCK" | "PANCHAYAT";

export type VerificationStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "correction_required"
  | "verified"
  | "rejected"
  | "archived";

export type VisibilityLevel = "PUBLIC" | "INTERNAL" | "DEMO";

export interface JurisdictionSummary {
  id: string;
  role_code: RoleCode;
  role_name: string;
  can_approve_records: boolean;
  scope_level: ScopeLevel;
  target_id: string | null;
  target_name: string;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  full_name: string;
  designation: string;
  roles: RoleCode[];
  jurisdictions: JurisdictionSummary[];
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details: unknown;
  };
}
