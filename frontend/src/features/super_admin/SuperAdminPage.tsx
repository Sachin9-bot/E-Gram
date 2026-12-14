import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAdminBlocks, useAdminPanchayats, useAdminSources } from "@/api/admin";
import { ApiError } from "@/api/client";
import { useAuditLogs } from "@/api/governance";
import type { ScopeLevel } from "@/api/types";
import {
  useAdminJurisdictions,
  useAdminRoles,
  useAdminUsers,
  useAppConfig,
  useCreateAdminUser,
  useCreateDataSource,
  useCreateJurisdiction,
  useCsvImport,
  useUpdateAppConfig,
  type CsvImportReport,
} from "@/api/superAdmin";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { EmptyState, LoadingState } from "@/components/common/StateView";

const userSchema = z.object({
  username: z.string().trim().min(3, "Minimum 3 characters"),
  email: z.string().email("Valid email required"),
  full_name: z.string().trim().min(2, "Full name required"),
  designation: z.string().optional(),
  password: z.string().min(10, "Minimum 10 characters"),
});

const sourceSchema = z.object({
  name: z.string().trim().min(3, "Source name required"),
  publisher: z.string().trim().min(2, "Publisher required"),
  source_type: z.enum([
    "official_portal",
    "government_order",
    "open_dataset",
    "field_record",
    "demo_seed",
  ]),
  base_url: z.string().url("Must be valid URL").or(z.literal("")),
  reuse_permitted: z.boolean(),
});

export function SuperAdminPage() {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<{
    type: "info" | "danger";
    text: string;
  } | null>(null);

  const usersQuery = useAdminUsers();
  const rolesQuery = useAdminRoles();
  const jurisdictionsQuery = useAdminJurisdictions();
  const sourcesQuery = useAdminSources();
  const blocksQuery = useAdminBlocks();
  const panchayatsQuery = useAdminPanchayats();
  const auditQuery = useAuditLogs();
  const configQuery = useAppConfig();

  const createUser = useCreateAdminUser();
  const createJurisdiction = useCreateJurisdiction();
  const createSource = useCreateDataSource();
  const updateConfig = useUpdateAppConfig();
  const csvImport = useCsvImport();

  const [jurisUserId, setJurisUserId] = useState("");
  const [jurisRoleId, setJurisRoleId] = useState("");
  const [jurisScope, setJurisScope] = useState<ScopeLevel>("PANCHAYAT");
  const [jurisBlockId, setJurisBlockId] = useState("");
  const [jurisPanchayatId, setJurisPanchayatId] = useState("");
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [csvType, setCsvType] = useState<"panchayats" | "facilities">("panchayats");
  const [csvSource, setCsvSource] = useState("");
  const [csvVisibility, setCsvVisibility] = useState<"INTERNAL" | "DEMO">("INTERNAL");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvReport, setCsvReport] = useState<CsvImportReport | null>(null);
  const [staleDaysInput, setStaleDaysInput] = useState("90");

  const userForm = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
  });
  const sourceForm = useForm<z.infer<typeof sourceSchema>>({
    resolver: zodResolver(sourceSchema),
    defaultValues: { source_type: "official_portal", reuse_permitted: false, base_url: "" },
  });

  const handleCsvRun = async (dryRun: boolean) => {
    if (!csvFile || !csvSource) {
      setFeedback({ type: "danger", text: "Select both a DataSource and a CSV file." });
      return;
    }
    setFeedback(null);
    try {
      const report = await csvImport.mutateAsync({
        importType: csvType,
        sourceId: csvSource,
        visibility: csvVisibility,
        dryRun,
        file: csvFile,
      });
      setCsvReport(report);
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err instanceof ApiError ? err.message : "CSV import failed.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">
          {t("adminPortal.superTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t("adminPortal.superSubtitle")}
        </p>
      </div>

      <Alert variant="warning">
        Governance guard active: Platform Super Admins cannot approve or publish
        government records. Approval authority rests strictly with authorized Block and
        District reviewers.
      </Alert>

      {feedback && (
        <Alert variant={feedback.type === "danger" ? "danger" : "info"}>
          {feedback.text}
        </Alert>
      )}

      <Tabs defaultValue="users" onValueChange={() => setFeedback(null)}>
        <TabsList>
          <TabsTrigger value="users">Users &amp; Jurisdictions</TabsTrigger>
          <TabsTrigger value="sources">Data Sources</TabsTrigger>
          <TabsTrigger value="import">CSV Import</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          <TabsTrigger value="config">Configuration</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Create Authorized Account</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={userForm.handleSubmit(async (values) => {
                  setFeedback(null);
                  try {
                    await createUser.mutateAsync(values);
                    userForm.reset();
                    setFeedback({ type: "info", text: "User created." });
                  } catch (err) {
                    setFeedback({
                      type: "danger",
                      text: err instanceof ApiError ? err.message : "Failed to create user.",
                    });
                  }
                })}
                className="grid gap-3 grid-cols-1 md:grid-cols-2"
              >
                <div>
                  <Input placeholder="Username" {...userForm.register("username")} />
                  {userForm.formState.errors.username && (
                    <p className="text-xs text-red-700 mt-1">
                      {userForm.formState.errors.username.message}
                    </p>
                  )}
                </div>
                <div>
                  <Input placeholder="Email" {...userForm.register("email")} />
                  {userForm.formState.errors.email && (
                    <p className="text-xs text-red-700 mt-1">
                      {userForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <div>
                  <Input placeholder="Full Name" {...userForm.register("full_name")} />
                </div>
                <div>
                  <Input placeholder="Designation" {...userForm.register("designation")} />
                </div>
                <div>
                  <Input
                    type="password"
                    placeholder="Password (min 10 chars)"
                    {...userForm.register("password")}
                  />
                  {userForm.formState.errors.password && (
                    <p className="text-xs text-red-700 mt-1">
                      {userForm.formState.errors.password.message}
                    </p>
                  )}
                </div>
                <div className="flex items-end">
                  <Button type="submit" disabled={createUser.isPending} className="w-full md:w-auto">
                    Create User
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Assign Jurisdiction &amp; Role</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 grid-cols-1 md:grid-cols-2">
                <select
                  aria-label="Select user for jurisdiction"
                  value={jurisUserId}
                  onChange={(e) => setJurisUserId(e.target.value)}
                  className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
                >
                  <option value="">Select user...</option>
                  {usersQuery.data?.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username} — {u.full_name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select role for jurisdiction"
                  value={jurisRoleId}
                  onChange={(e) => setJurisRoleId(e.target.value)}
                  className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
                >
                  <option value="">Select role...</option>
                  {rolesQuery.data?.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Scope level"
                  value={jurisScope}
                  onChange={(e) => setJurisScope(e.target.value as ScopeLevel)}
                  className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
                >
                  <option value="PANCHAYAT">PANCHAYAT</option>
                  <option value="BLOCK">BLOCK</option>
                  <option value="DISTRICT">DISTRICT</option>
                </select>
                {jurisScope === "BLOCK" && (
                  <select
                    aria-label="Target block"
                    value={jurisBlockId}
                    onChange={(e) => setJurisBlockId(e.target.value)}
                    className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
                  >
                    <option value="">Select block...</option>
                    {blocksQuery.data?.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name_en} ({b.lgd_code})
                      </option>
                    ))}
                  </select>
                )}
                {jurisScope === "PANCHAYAT" && (
                  <select
                    aria-label="Target panchayat"
                    value={jurisPanchayatId}
                    onChange={(e) => setJurisPanchayatId(e.target.value)}
                    className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
                  >
                    <option value="">Select panchayat...</option>
                    {panchayatsQuery.data?.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name_en} ({p.lgd_code})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <Button
                type="button"
                variant="secondary"
                className="w-full md:w-auto"
                disabled={!jurisUserId || !jurisRoleId || createJurisdiction.isPending}
                onClick={() => {
                  setConfirmDialog({
                    title: "Confirm Role & Jurisdiction Assignment",
                    description:
                      "Assigning a role and jurisdiction grants server-enforced access within that administrative boundary. Continue?",
                    onConfirm: async () => {
                      setFeedback(null);
                      try {
                        await createJurisdiction.mutateAsync({
                          user: jurisUserId,
                          role: jurisRoleId,
                          scope_level: jurisScope,
                          block: jurisScope === "BLOCK" ? jurisBlockId || null : null,
                          panchayat:
                            jurisScope === "PANCHAYAT" ? jurisPanchayatId || null : null,
                        });
                        setFeedback({
                          type: "info",
                          text: "Jurisdiction assigned successfully.",
                        });
                      } catch (err) {
                        setFeedback({
                          type: "danger",
                          text:
                            err instanceof ApiError
                              ? err.message
                              : "Failed to assign jurisdiction.",
                        });
                      }
                    },
                  });
                }}
              >
                Assign Jurisdiction
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Role Authority Policy</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 grid-cols-1 sm:grid-cols-2 text-xs">
              {rolesQuery.data?.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded border border-slate-200 p-2.5"
                >
                  <span className="font-medium text-navy-800">{r.name}</span>
                  <Badge variant={r.can_approve_records ? "verified" : "neutral"}>
                    {r.can_approve_records ? "Can Approve" : "No Approval Rights"}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                Users ({usersQuery.data?.length ?? 0}) &amp; Active Jurisdictions (
                {jurisdictionsQuery.data?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {usersQuery.isLoading ? (
                <LoadingState />
              ) : (
                <div className="w-full md:overflow-x-auto md:rounded-lg md:border md:border-slate-200 md:bg-white">
                  <table className="w-full caption-bottom text-xs block md:table">
                    <thead className="hidden md:table-header-group border-b border-slate-200 bg-slate-50">
                      <tr className="md:table-row">
                        <th className="h-10 px-4 text-left align-middle font-semibold uppercase tracking-wider text-slate-600">
                          Username
                        </th>
                        <th className="h-10 px-4 text-left align-middle font-semibold uppercase tracking-wider text-slate-600">
                          Full Name
                        </th>
                        <th className="h-10 px-4 text-left align-middle font-semibold uppercase tracking-wider text-slate-600">
                          Roles
                        </th>
                      </tr>
                    </thead>
                    <tbody className="block md:table-row-group space-y-2 md:space-y-0 md:divide-y md:divide-slate-100">
                      {usersQuery.data?.map((u) => (
                        <tr
                          key={u.id}
                          className="block md:table-row rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-3 md:p-0 md:rounded-none md:border-0 md:bg-transparent"
                        >
                          <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell font-medium text-navy-800">
                            <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                              Username
                            </span>
                            <span>{u.username}</span>
                          </td>
                          <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell">
                            <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                              Full Name
                            </span>
                            <span>{u.full_name}</span>
                          </td>
                          <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell">
                            <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                              Roles
                            </span>
                            <span className="text-right md:text-left">
                              {u.roles.join(", ") || "None"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sources" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Register Data Source</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={sourceForm.handleSubmit(async (values) => {
                  setFeedback(null);
                  try {
                    await createSource.mutateAsync(values);
                    sourceForm.reset({
                      source_type: "official_portal",
                      reuse_permitted: false,
                      base_url: "",
                    });
                    setFeedback({ type: "info", text: "Data source registered." });
                  } catch (err) {
                    setFeedback({
                      type: "danger",
                      text: err instanceof ApiError ? err.message : "Failed to register source.",
                    });
                  }
                })}
                className="grid gap-3 grid-cols-1 md:grid-cols-2"
              >
                <Input placeholder="Source Name" {...sourceForm.register("name")} />
                <Input placeholder="Publisher" {...sourceForm.register("publisher")} />
                <select
                  {...sourceForm.register("source_type")}
                  className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
                >
                  <option value="official_portal">Official Government Portal</option>
                  <option value="government_order">Government Order</option>
                  <option value="open_dataset">Open Dataset</option>
                  <option value="field_record">Field Record</option>
                  <option value="demo_seed">Demo Seed</option>
                </select>
                <Input placeholder="Base URL (optional)" {...sourceForm.register("base_url")} />
                <label className="inline-flex min-h-[44px] md:min-h-0 items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input type="checkbox" className="h-4 w-4" {...sourceForm.register("reuse_permitted")} />
                  <span>Reuse permitted under source terms</span>
                </label>
                <div>
                  <Button type="submit" disabled={createSource.isPending} className="w-full md:w-auto">
                    Add Source
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            {sourcesQuery.data?.map((s) => (
              <Card key={s.id}>
                <CardContent className="p-4 text-sm space-y-1">
                  <div className="font-semibold text-navy-800">{s.name}</div>
                  <div className="text-xs text-slate-600">
                    {s.publisher} • {s.source_type}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="import">
          <Card>
          <CardHeader>
            <CardTitle>CSV Bulk Import (Draft Records Only)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-3 grid-cols-1 md:grid-cols-3">
              <select
                aria-label="Import type"
                value={csvType}
                onChange={(e) => setCsvType(e.target.value as "panchayats" | "facilities")}
                className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
              >
                <option value="panchayats">Village Panchayats</option>
                <option value="facilities">Public Facilities</option>
              </select>
              <select
                aria-label="Data source"
                value={csvSource}
                onChange={(e) => setCsvSource(e.target.value)}
                className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
              >
                <option value="">Select DataSource...</option>
                {sourcesQuery.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Import visibility"
                value={csvVisibility}
                onChange={(e) => setCsvVisibility(e.target.value as "INTERNAL" | "DEMO")}
                className="min-h-[44px] md:min-h-0 h-11 md:h-10 rounded-md border border-slate-300 bg-white px-3 text-base md:text-sm"
              >
                <option value="INTERNAL">INTERNAL (Draft)</option>
                <option value="DEMO">DEMO (Draft)</option>
              </select>
            </div>

            <input
              type="file"
              accept=".csv"
              onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
              className="block w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700"
            />

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={csvImport.isPending}
                onClick={() => handleCsvRun(true)}
                className="w-full sm:w-auto"
              >
                Validate CSV (Dry Run)
              </Button>
              <Button
                type="button"
                disabled={csvImport.isPending}
                onClick={() => handleCsvRun(false)}
                className="w-full sm:w-auto"
              >
                Import Valid Rows as Drafts
              </Button>
            </div>

            {csvReport && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                <div className="font-semibold text-navy-800">
                  Validation Report — Total: {csvReport.total_rows} | Valid:{" "}
                  {csvReport.valid_rows} | Errors: {csvReport.error_rows} | Created:{" "}
                  {csvReport.created_count}
                </div>
                {csvReport.errors.length > 0 && (
                  <ul className="list-disc list-inside text-red-700 space-y-0.5">
                    {csvReport.errors.map((e, idx) => (
                      <li key={idx}>
                        Row {e.row}: {e.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        </TabsContent>

        <TabsContent value="audit">
        <Card>
          <CardHeader>
            <CardTitle>Immutable Audit Log</CardTitle>
          </CardHeader>
          <CardContent>
            {!auditQuery.data?.results.length ? (
              <EmptyState />
            ) : (
              <div className="w-full md:overflow-x-auto md:rounded-lg md:border md:border-slate-200 md:bg-white">
                <table className="w-full caption-bottom text-xs block md:table">
                  <thead className="hidden md:table-header-group border-b border-slate-200 bg-slate-50">
                    <tr className="md:table-row">
                      <th className="h-10 px-4 text-left align-middle font-semibold uppercase tracking-wider text-slate-600">Timestamp</th>
                      <th className="h-10 px-4 text-left align-middle font-semibold uppercase tracking-wider text-slate-600">Actor</th>
                      <th className="h-10 px-4 text-left align-middle font-semibold uppercase tracking-wider text-slate-600">Role</th>
                      <th className="h-10 px-4 text-left align-middle font-semibold uppercase tracking-wider text-slate-600">Action</th>
                      <th className="h-10 px-4 text-left align-middle font-semibold uppercase tracking-wider text-slate-600">Entity</th>
                    </tr>
                  </thead>
                  <tbody className="block md:table-row-group space-y-2 md:space-y-0 md:divide-y md:divide-slate-100">
                    {auditQuery.data.results.map((ev) => (
                      <tr
                        key={ev.id}
                        className="block md:table-row rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-3 md:p-0 md:rounded-none md:border-0 md:bg-transparent"
                      >
                        <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell text-[#64748B]">
                          <span className="text-[11px] font-semibold uppercase md:hidden">Timestamp</span>
                          <span>{new Date(ev.created_at).toLocaleString()}</span>
                        </td>
                        <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell font-medium">
                          <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">Actor</span>
                          <span>{ev.actor_username ?? "System"}</span>
                        </td>
                        <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell">
                          <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">Role</span>
                          <span>{ev.actor_role || "—"}</span>
                        </td>
                        <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell">
                          <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">Action</span>
                          <Badge variant="neutral">{ev.action}</Badge>
                        </td>
                        <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell">
                          <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">Entity</span>
                          <span>{ev.entity_type}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
        </TabsContent>

        <TabsContent value="config">
        <Card>
          <CardHeader>
            <CardTitle>Application Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Stale Record Threshold (Days)
                </label>
                <Input
                  type="number"
                  min={7}
                  value={staleDaysInput}
                  onChange={(e) => setStaleDaysInput(e.target.value)}
                  className="w-full sm:w-36"
                />
              </div>
              <Button
                className="w-full sm:w-auto"
                onClick={() => {
                  const days = Number(staleDaysInput) || 90;
                  setConfirmDialog({
                    title: "Update Stale Threshold",
                    description: `Set stale record threshold to ${days} days across district monitoring?`,
                    onConfirm: async () => {
                      await updateConfig.mutateAsync({
                        key: "stale_record_days",
                        value: { days },
                      });
                      setFeedback({ type: "info", text: "Configuration saved." });
                    },
                  });
                }}
              >
                Update Threshold
              </Button>
            </div>

            <div className="space-y-1 text-xs text-slate-600 break-all">
              {configQuery.data?.map((c) => (
                <div key={c.key}>
                  <code>{c.key}</code>: <code>{JSON.stringify(c.value)}</code>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(confirmDialog)}
        onOpenChange={(open) => {
          if (!open) setConfirmDialog(null);
        }}
      >
        <DialogContent className="max-w-md">
          {confirmDialog && (
            <>
              <DialogHeader>
                <DialogTitle>{confirmDialog.title}</DialogTitle>
                <DialogDescription>{confirmDialog.description}</DialogDescription>
              </DialogHeader>
              <div className="mt-4 flex flex-col-reverse sm:flex-row justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDialog(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={async () => {
                    const action = confirmDialog.onConfirm;
                    setConfirmDialog(null);
                    await action();
                  }}
                >
                  Confirm
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
