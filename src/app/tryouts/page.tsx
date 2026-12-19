"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, RefreshCw, Search, Users } from "lucide-react";
import {
  useGetAdminTryoutApplicantsQuery,
  useGetAdminTryoutsQuery,
  useLazyGetAdminTryoutApplicantsQuery,
} from "@/app/redux/api/adminTryoutsApi";

type RecordValue = Record<string, unknown>;
type Tryout = RecordValue & { _id?: string; id?: string; title?: string; name?: string; sport?: string; location?: string; active?: boolean; status?: string; applicantsCount?: number; applicationCounts?: Record<string, number> };
type Applicant = RecordValue & { _id?: string; id?: string; status?: string; user?: RecordValue; applicant?: RecordValue; profile?: RecordValue };
type Pagination = { page?: number; limit?: number; total?: number; totalResults?: number; totalPages?: number; pages?: number; hasNextPage?: boolean; hasPrevPage?: boolean };

const card = "rounded-2xl border border-white/[0.08] bg-[#11151b] shadow-[0_20px_60px_rgba(0,0,0,0.16)]";
const input = "rounded-lg border border-white/10 bg-[#171c24] px-3 py-2 text-sm text-white outline-none focus:border-[#f26b3a]/60";
const statuses = ["pending", "accepted", "rejected", "withdrawn"];

export default function TryoutsPage() {
  const [page, setPage] = useState(1);
  const [active, setActive] = useState("");
  const [sport, setSport] = useState("");
  const [sportDraft, setSportDraft] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [applicantPage, setApplicantPage] = useState(1);
  const [status, setStatus] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const tryoutsQuery = useGetAdminTryoutsQuery({ page, limit: 20, active, sport });
  const tryoutData = asRecord(tryoutsQuery.currentData);
  const tryouts = arrayAt<Tryout>(tryoutData, "tryouts");
  const pagination = asRecord(tryoutData.pagination) as Pagination;
  const totalPages = pageCount(pagination, tryouts.length);
  const selected = tryouts.find((tryout) => keyOf(tryout) === selectedId) ?? null;
  const selectedKey = selected ? keyOf(selected) : "";
  const applicantsQuery = useGetAdminTryoutApplicantsQuery(
    { id: selectedKey, page: applicantPage, limit: 20, status },
    { skip: !selectedKey },
  );
  const [fetchApplicantsPage] = useLazyGetAdminTryoutApplicantsQuery();
  const applicantData = asRecord(applicantsQuery.currentData);
  const applicants = arrayAt<Applicant>(applicantData, "applicants");
  const applicantPagination = asRecord(applicantData.pagination) as Pagination;
  const applicantPages = pageCount(applicantPagination, applicants.length);
  const applicantTotal = applicantPagination.totalResults ?? applicantPagination.total ?? applicants.length;

  const exportAllApplicants = async () => {
    if (!selectedKey || exporting) return;
    setExporting(true);
    setExportError("");
    try {
      const allApplicants: Applicant[] = [];
      for (let currentPage = 1; currentPage <= applicantPages; currentPage += 1) {
        const pageData = currentPage === applicantPage && applicantsQuery.currentData
          ? applicantsQuery.currentData
          : await fetchApplicantsPage({ id: selectedKey, page: currentPage, limit: 20, status }).unwrap();
        allApplicants.push(...arrayAt<Applicant>(asRecord(pageData), "applicants"));
      }
      if (!allApplicants.length) {
        setExportError("There are no applicants to export for this filter.");
        return;
      }
      downloadApplicantsCsv(allApplicants, text(selected?.title ?? selected?.name, "tryout"), status);
    } catch (error) {
      setExportError(errorText(error));
    } finally {
      setExporting(false);
    }
  };
  const updateFilters = (nextActive: string, nextSport: string) => {
    setPage(1);
    setSelectedId("");
    setActive(nextActive);
    setSport(nextSport);
    setSportDraft(nextSport);
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#ffad8c]">Tryout management</p><h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Tryouts</h1><p className="mt-2 max-w-xl text-sm leading-6 text-[#a3acba]">Browse tryouts, track application totals, and review submitted athlete details.</p></div>
        <button type="button" onClick={() => { tryoutsQuery.refetch(); if (selectedKey) applicantsQuery.refetch(); }} disabled={tryoutsQuery.isFetching || applicantsQuery.isFetching} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 text-sm font-semibold text-[#e5e9ef] hover:bg-white/[0.08] disabled:opacity-50"><RefreshCw size={15} className={tryoutsQuery.isFetching ? "animate-spin" : ""} />Refresh</button>
      </header>

      <section className={`${card} p-4 sm:p-5`}>
        <div className="flex flex-col gap-4 border-b border-white/[0.07] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div><h2 className="font-bold text-white">All tryouts</h2><p className="mt-1 text-xs text-[#8e98a7]">{tryoutsQuery.isLoading ? "Loading tryouts…" : tryoutsQuery.isError ? errorText(tryoutsQuery.error) : `${pagination.totalResults ?? pagination.total ?? tryouts.length} tryouts · page ${page} of ${totalPages}`}</p></div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex items-center gap-2 text-xs text-[#a3acba]">Activity<select aria-label="Filter by activity" className={input} value={active} onChange={(event) => updateFilters(event.target.value, sport)}><option value="">All tryouts</option><option value="true">Active</option><option value="false">Inactive</option></select></label>
            <form className="flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); updateFilters(active, sportDraft); }}><label className="sr-only" htmlFor="tryout-sport">Sport</label><input id="tryout-sport" className={`${input} w-36`} placeholder="Sport (e.g. Football)" value={sportDraft} onChange={(event) => setSportDraft(event.target.value)} /><button type="submit" aria-label="Apply sport filter" className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 text-[#cbd3de] hover:bg-white/[0.06]"><Search size={16} /></button></form>
          </div>
        </div>

        {tryoutsQuery.isLoading ? <StateBox>Loading tryouts…</StateBox> : tryoutsQuery.isError ? <StateBox error>{errorText(tryoutsQuery.error)}<button className="ml-3 underline" onClick={() => tryoutsQuery.refetch()}>Try again</button></StateBox> : tryouts.length === 0 ? <StateBox>No tryouts match these filters.</StateBox> : <div className="divide-y divide-white/[0.07]">
          {tryouts.map((tryout) => {
            const id = keyOf(tryout);
            const counts = asRecord(tryout.applicationCounts);
            return <button type="button" key={id} onClick={() => { setSelectedId(id); setApplicantPage(1); setStatus(""); }} aria-pressed={selectedId === id} className={`block w-full rounded-xl px-3 py-4 text-left transition hover:bg-white/[0.04] ${selectedId === id ? "bg-white/[0.05]" : ""}`}>
              <span className="flex flex-wrap items-start justify-between gap-3"><span><span className="block font-semibold text-white">{text(tryout.title ?? tryout.name, "Untitled tryout")}</span><span className="mt-1 block text-xs text-[#9aa4b2]">{[tryout.sport, tryout.location].filter(Boolean).join(" · ") || "Sport or location not provided"}</span></span><span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tryout.active === false || tryout.status === "inactive" ? "border-white/10 text-[#a3acba]" : "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200"}`}>{tryout.active === false || tryout.status === "inactive" ? "Inactive" : text(tryout.status, "Active")}</span></span>
              <span className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-6"><Count label="Applicants" value={tryout.applicantsCount ?? counts.total} highlight /><Count label="Pending" value={counts.pending} /><Count label="Accepted" value={counts.accepted} /><Count label="Rejected" value={counts.rejected} /><Count label="Withdrawn" value={counts.withdrawn} /><span className="hidden sm:block" /></span>
            </button>;
          })}
        </div>}
        <PaginationBar page={page} pages={totalPages} loading={tryoutsQuery.isFetching} total={pagination.totalResults ?? pagination.total ?? tryouts.length} onPage={setPage} />
      </section>

      {selected && <section className={`${card} p-4 sm:p-5`}>
        <div className="flex flex-col gap-4 border-b border-white/[0.07] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div><p className="text-xs font-bold uppercase tracking-[0.15em] text-[#ffad8c]">Applications</p><h2 className="mt-1 text-xl font-bold text-white">{text(applicantData.tryout && asRecord(applicantData.tryout).title, text(selected.title ?? selected.name, "Selected tryout"))}</h2><p className="mt-1 text-xs text-[#8e98a7]">{applicantsQuery.isLoading ? "Loading applicants…" : `${applicantTotal} applicants · page ${applicantPage} of ${applicantPages}`}</p></div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center"><label className="flex items-center gap-2 text-sm text-[#a3acba]">Status<select className={input} value={status} onChange={(event) => { setStatus(event.target.value); setApplicantPage(1); setExportError(""); }}><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{capitalize(item)}</option>)}</select></label><button type="button" onClick={exportAllApplicants} disabled={exporting || applicantsQuery.isLoading || applicantTotal === 0} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#f26b3a] px-4 text-sm font-semibold text-[#17120f] transition hover:bg-[#ff895d] disabled:cursor-not-allowed disabled:opacity-50"><Download size={16} />{exporting ? "Exporting…" : "Export all CSV"}</button></div>
        </div>
        {exportError && <p role="alert" className="mt-3 text-sm text-red-200">{exportError}</p>}
        {applicantsQuery.isLoading ? <StateBox>Loading applicants…</StateBox> : applicantsQuery.isError ? <StateBox error>{errorText(applicantsQuery.error)}<button className="ml-3 underline" onClick={() => applicantsQuery.refetch()}>Try again</button></StateBox> : applicants.length === 0 ? <StateBox>No applicants{status ? ` with ${status} status` : ""} for this tryout.</StateBox> : <div className="mt-4 overflow-x-auto rounded-xl border border-white/[0.07]"><table className="w-full min-w-[1320px] border-collapse text-left"><thead className="bg-white/[0.035]"><tr>{["Applicant", "Contact", "Status", "Submitted application", "Populated user", "Athlete profile", "Onboarding profile"].map((heading) => <th key={heading} scope="col" className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e98a7]">{heading}</th>)}</tr></thead><tbody className="divide-y divide-white/[0.07]">{applicants.map((applicant) => <ApplicantTableRow key={keyOf(applicant)} applicant={applicant} />)}</tbody></table></div>}
        <PaginationBar page={applicantPage} pages={applicantPages} loading={applicantsQuery.isFetching} total={applicantPagination.totalResults ?? applicantPagination.total ?? applicants.length} onPage={setApplicantPage} />
      </section>}
      {!selected && tryouts.length > 0 && <div className={`${card} flex items-center gap-3 px-5 py-4 text-sm text-[#a3acba]`}><Users size={17} className="text-[#ffad8c]" />Select a tryout to review its applicants.</div>}
    </div>
  );
}

function ApplicantTableRow({ applicant }: { applicant: Applicant }) {
  const user = asRecord(applicant.user ?? applicant.applicant ?? applicant.profile);
  const identity = asRecord(applicant.contactDetails ?? applicant.contact ?? applicant.submittedContact ?? applicant);
  const appFields = asRecord(applicant.application ?? applicant.applicationData ?? applicant.formData ?? applicant);
  const profile = asRecord(applicant.athleteProfile ?? applicant.athlete ?? user.athleteProfile);
  const onboarding = asRecord(applicant.onboardingProfile ?? applicant.onboarding ?? user.onboardingProfile);
  const name = firstText(user.name, user.fullName, [user.firstName, user.lastName].filter(Boolean).join(" "), applicant.name, applicant.fullName) || "Applicant";
  const email = firstText(identity.email, user.email, applicant.email);
  const phone = firstText(identity.phone, identity.phoneNumber, user.phone, applicant.phone);
  const reserved = new Set(["_id", "id", "__v", "user", "applicant", "profile", "athleteProfile", "athlete", "onboardingProfile", "onboarding", "createdAt", "updatedAt", "status", "contactDetails", "contact", "submittedContact", "application", "applicationData", "formData", "userId"]);
  const submitted = Object.fromEntries(Object.entries(appFields).filter(([key]) => !reserved.has(key)));
  const userDetails = Object.fromEntries(Object.entries(user).filter(([key]) => !["_id", "id", "__v", "athleteProfile", "onboardingProfile", "createdAt", "updatedAt"].includes(key)));
  return <tr className="align-top hover:bg-white/[0.025]">
    <td className="max-w-56 px-4 py-4"><span className="block font-semibold text-white">{name}</span><span className="mt-1 block break-all text-xs text-[#8e98a7]">{text(user.username ?? applicant.username, "")}</span></td>
    <td className="max-w-52 px-4 py-4 text-sm leading-5 text-[#cbd3de]"><span className="block break-all">{email || "Not provided"}</span><span className="mt-1 block">{phone || "Not provided"}</span></td>
    <td className="px-4 py-4"><span className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badgeStyle(text(applicant.status, "pending"))}`}>{capitalize(text(applicant.status, "pending"))}</span></td>
    <td className="min-w-64 max-w-80 px-4 py-4"><DetailList value={submitted} empty="No submitted fields" /></td>
    <td className="min-w-56 max-w-72 px-4 py-4"><DetailList value={userDetails} empty="No additional user details" /></td>
    <td className="min-w-56 max-w-72 px-4 py-4"><DetailList value={profile} empty="No athlete profile" /></td>
    <td className="min-w-56 max-w-72 px-4 py-4"><DetailList value={onboarding} empty="No onboarding profile" /></td>
  </tr>;
}

function DetailList({ value, empty }: { value: RecordValue; empty: string }) {
  const entries = Object.entries(value).filter(([key, item]) => !["_id", "id", "__v", "createdAt", "updatedAt"].includes(key) && displayValue(item));
  return entries.length ? <dl className="space-y-2">{entries.map(([key, item]) => <div key={key} className="text-xs leading-4"><dt className="inline font-semibold text-[#8e98a7]">{humanize(key)}: </dt><dd className="inline break-words text-[#dce2ea]">{displayValue(item)}</dd></div>)}</dl> : <span className="text-xs text-[#7f8998]">{empty}</span>;
}

function downloadApplicantsCsv(applicants: Applicant[], tryoutName: string, status: string) {
  const flattened = applicants.map(flattenRecord);
  const columns = [...new Set(flattened.flatMap((row) => Object.keys(row)))];
  const csv = [columns, ...flattened.map((row) => columns.map((column) => row[column] ?? ""))]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${filePart(tryoutName)}-applicants${status ? `-${filePart(status)}` : ""}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function flattenRecord(value: RecordValue) {
  const output: Record<string, string> = {};
  const visit = (item: unknown, path: string) => {
    if (item === undefined) return;
    if (item === null || typeof item !== "object" || item instanceof Date) {
      output[path] = item instanceof Date ? item.toISOString() : String(item ?? "");
      return;
    }
    if (Array.isArray(item)) {
      output[path] = JSON.stringify(item);
      return;
    }
    const entries = Object.entries(item as RecordValue);
    if (!entries.length) output[path] = "{}";
    entries.forEach(([key, nested]) => visit(nested, path ? `${path}.${key}` : key));
  };
  visit(value, "");
  return output;
}

function csvCell(value: unknown) {
  const textValue = String(value ?? "");
  return `"${textValue.replaceAll('"', '""')}"`;
}
function filePart(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "tryout"; }

function Count({ label, value, highlight = false }: { label: string; value?: unknown; highlight?: boolean }) { return <span className="rounded-lg border border-white/[0.06] bg-black/10 px-2.5 py-2"><span className="block text-[10px] font-semibold uppercase tracking-wide text-[#7f8998]">{label}</span><span className={`mt-0.5 block text-sm font-bold ${highlight ? "text-[#ffad8c]" : "text-[#e2e7ee]"}`}>{typeof value === "number" ? value.toLocaleString() : "—"}</span></span>; }
function Info({ label, value }: { label: string; value: string }) { return <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#7f8998]">{label}</p><p className="mt-1 break-words text-sm leading-5 text-[#e2e7ee]">{value}</p></div>; }
function StateBox({ children, error = false }: { children: React.ReactNode; error?: boolean }) { return <div className={`my-4 rounded-xl border px-4 py-7 text-center text-sm ${error ? "border-red-400/20 bg-red-400/[0.04] text-red-200" : "border-white/[0.07] bg-white/[0.02] text-[#9aa4b2]"}`}>{children}</div>; }
function PaginationBar({ page, pages, loading, total, onPage }: { page: number; pages: number; loading: boolean; total: number; onPage: (page: number) => void }) { return <div className="flex items-center justify-between border-t border-white/[0.07] pt-4"><span className="text-xs text-[#8e98a7]">20 per page · {total} total</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || loading} onClick={() => onPage(page - 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-[#dce2ea] hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={16} />Previous</button><button type="button" disabled={page >= pages || loading} onClick={() => onPage(page + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-[#dce2ea] hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40">Next<ChevronRight size={16} /></button></div></div>; }
function asRecord(value: unknown): RecordValue { return value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : {}; }
function arrayAt<T>(record: RecordValue, key: string): T[] { const value = record[key]; return Array.isArray(value) ? value as T[] : []; }
function keyOf(value: RecordValue) { return String(value._id ?? value.id ?? ""); }
function pageCount(pagination: Pagination, length: number) {
  const explicitPages = pagination.totalPages ?? pagination.pages;
  const total = pagination.totalResults ?? pagination.total;
  const calculatedPages = total && pagination.limit ? Math.ceil(total / pagination.limit) : undefined;
  const inferredNextPage = pagination.hasNextPage ? (pagination.page ?? 1) + 1 : undefined;
  return Math.max(1, explicitPages ?? calculatedPages ?? inferredNextPage ?? (length >= 20 ? 2 : 1));
}
function text(value: unknown, fallback = "") { return typeof value === "string" && value.trim() ? value : fallback; }
function firstText(...values: unknown[]) { return values.find((value) => typeof value === "string" && value.trim()) as string | undefined; }
function humanize(value: string) { return value.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function capitalize(value: string) { return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function badgeStyle(status: string) { return status === "accepted" ? "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200" : status === "rejected" ? "border-red-400/20 bg-red-400/[0.06] text-red-200" : status === "withdrawn" ? "border-white/10 text-[#a3acba]" : "border-amber-300/20 bg-amber-300/[0.05] text-amber-100"; }
function displayValue(value: unknown): string { if (value == null || value === "") return ""; if (typeof value === "string") return value; if (typeof value === "number" || typeof value === "boolean") return String(value); if (typeof value === "object") return JSON.stringify(value); return ""; }
function errorText(error: unknown) { const value = error as { status?: number | string; data?: { message?: string }; message?: string }; if (value?.status === 403) return "You do not have permission to view admin tryouts (403)."; return value?.data?.message || value?.message || "The request failed. Please try again."; }
