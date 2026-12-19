"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ScanSearch, Wand2, Wrench } from "lucide-react";
import { ConditionEditor } from "@/components/ConditionEditor";
import { KeyBanner } from "@/components/KeyBanner";
import { SelectMenu } from "@/components/SelectMenu";
import {
  api,
  type ExceptionCategory,
  type ExceptionSeverity,
  type ScanFinding,
  type StructuredCondition,
} from "@/lib/api";

const EMPTY_CONDITION: StructuredCondition = {
  condition_type: "manual_review",
  summary: "",
  package_name: null,
  version_specifier: null,
  target_date: null,
  reference_ticket: null,
  verification_hint: "",
};

const SAMPLE_PR_DIFF = `+ # SEC-412 temporary workaround while updating Alpine wheel
+ requests.post(webhook_url, json=payload, verify=False)
+ # nosec B105 cryptography>=43.0.0
+ @pytest.mark.skip(reason="Flaky SMTP container in CI")`;

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300/75 bg-white/70 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 backdrop-blur-sm transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/12 dark:bg-white/[0.03] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-white/[0.05]";

export default function CreateExceptionPage() {
  const router = useRouter();

  // Optional PR / Code Bypass Scanner
  const [snippet, setSnippet] = useState("");
  const [scanning, setScanning] = useState(false);
  const [findings, setFindings] = useState<ScanFinding[]>([]);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ExceptionCategory>("disabled_security_check");
  const [system, setSystem] = useState("");
  const [severity, setSeverity] = useState<ExceptionSeverity>("medium");
  const [owner, setOwner] = useState("");
  const [approvedBy, setApprovedBy] = useState("");
  const [description, setDescription] = useState("");
  const [reason, setReason] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [endConditionHint, setEndConditionHint] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date(Date.now() + 14 * 86400 * 1000);
    return d.toISOString().slice(0, 10);
  });

  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parseMessage, setParseMessage] = useState<string | null>(null);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [condition, setCondition] = useState<StructuredCondition | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleScanSnippet = async () => {
    if (!snippet.trim()) return;
    setScanning(true);
    setErrorMessage(null);
    try {
      const res = await api.scanSnippet(snippet, system.trim() || "webhook-dispatcher");
      setFindings(res.findings);
      if (res.findings.length === 0) {
        setParseMessage("No known bypass patterns detected in snippet.");
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to scan snippet.");
    } finally {
      setScanning(false);
    }
  };

  const applyFinding = (f: ScanFinding) => {
    setTitle(f.title);
    setCategory(f.category);
    setSeverity(f.severity);
    if (!system.trim()) setSystem(f.system);
    setDescription(f.description);
    setReason(f.reason_suggestion);
    setEvidenceNote(`Matched line ${f.line_number}: ${f.matched_line}`);
    setCondition(f.condition);
    setFallbackUsed(false);
    setParseMessage(
      "Pre-filled from PR/code scanner. Review reason and confirm end condition below."
    );
  };

  const handleStructure = async () => {
    setParsing(true);
    setErrorMessage(null);
    setParseMessage(null);
    try {
      const res = await api.parseReason({
        title: title.trim(),
        category,
        system: system.trim(),
        description: description.trim(),
        reason: reason.trim(),
        end_condition_hint: endConditionHint.trim() || undefined,
      });
      setCondition(res.condition);
      setFallbackUsed(res.fallback_used);
      setParseMessage(`${res.message} (attempts: ${res.attempts})`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to structure reason.");
    } finally {
      setParsing(false);
    }
  };

  const handleManual = () => {
    setCondition({
      ...EMPTY_CONDITION,
      summary: endConditionHint.trim() || title.trim(),
      verification_hint: `Verify manually on ${system.trim() || "system"} before restoring`,
    });
    setFallbackUsed(true);
    setParseMessage("Manual condition editor opened. Edit and confirm below.");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!condition) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const created = await api.createException({
        title: title.trim(),
        category,
        description: description.trim() || title.trim(),
        owner: owner.trim(),
        system: system.trim(),
        reason: reason.trim(),
        end_condition: condition.summary.trim(),
        condition,
        severity,
        approved_by: approvedBy.trim() || owner.trim(),
        evidence_note: evidenceNote.trim(),
        expires_at: dueDate,
        review_by: dueDate,
      });
      router.push(`/exceptions/${encodeURIComponent(created.id)}`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save exception.");
      setSaving(false);
    }
  };

  const canStructure =
    title.trim().length >= 2 && system.trim().length >= 1 && reason.trim().length >= 5;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <KeyBanner errorMessage={errorMessage} />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Create Exception
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Scan a PR diff or code snippet for bypasses, or document a temporary exception manually.
        </p>
      </div>

      {/* Step progress strip */}
      <div className="flex flex-wrap items-center gap-6 border-b border-slate-200/70 pb-4 text-xs dark:border-white/10">
        <div className="flex items-center gap-2 font-semibold text-blue-600 dark:text-blue-300">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
            1
          </span>
          Capture Reason
        </div>
        <div
          className={`flex items-center gap-2 font-semibold transition-colors ${
            condition
              ? "text-violet-600 dark:text-violet-300"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
              condition
                ? "bg-violet-600 text-white"
                : "bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-400"
            }`}
          >
            2
          </span>
          Structure Condition
        </div>
        <div className="flex items-center gap-2 font-semibold text-slate-500 dark:text-slate-400">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200/80 text-[11px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-400">
            3
          </span>
          Confirm &amp; Save
        </div>
      </div>

      {/* PR / Code Bypass Scanner */}
      <section className="space-y-3 border-b border-slate-200/70 pb-6 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="pr-diff-input"
            className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"
          >
            <ScanSearch className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            Scan Code or PR Diff for Bypasses
          </label>
          <button
            type="button"
            onClick={() => setSnippet(SAMPLE_PR_DIFF)}
            className="rounded-lg bg-slate-900/[0.05] px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-violet-500/15 hover:text-violet-700 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:text-violet-200"
          >
            Load sample PR diff
          </button>
        </div>

        <textarea
          id="pr-diff-input"
          rows={3}
          value={snippet}
          onChange={(e) => setSnippet(e.target.value)}
          placeholder="Paste PR diff or code snippet (detects verify=False, # nosec, @pytest.mark.skip, mute_alert, AdministratorAccess)..."
          className="w-full rounded-lg border border-slate-300/75 bg-white/70 p-3 font-mono text-xs text-slate-900 placeholder-slate-400 backdrop-blur-sm focus:border-violet-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-white/[0.03] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-white/[0.05]"
        />

        <button
          type="button"
          disabled={scanning || !snippet.trim()}
          onClick={handleScanSnippet}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-600/15 px-3.5 py-2 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-600/25 disabled:opacity-50 dark:bg-violet-500/20 dark:text-violet-200 dark:hover:bg-violet-500/30"
        >
          <ScanSearch className="h-3.5 w-3.5" />
          {scanning ? "Scanning..." : "Scan snippet"}
        </button>

        {findings.length > 0 && (
          <div className="divide-y divide-slate-200/70 pt-2 dark:divide-white/10">
            {findings.map((f, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-violet-500/70 py-2.5 pl-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {f.title}
                  </div>
                  <code className="block font-mono text-[11px] text-blue-700 dark:text-blue-300">
                    {f.matched_line}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => applyFinding(f)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
                >
                  Use finding
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="exc-title"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Title
              </label>
              <input
                id="exc-title"
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Skip pip-audit CVE check for cryptography on billing-worker"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="exc-category"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              <SelectMenu
                id="exc-category"
                ariaLabel="Category"
                value={category}
                onChange={(val) => setCategory(val as ExceptionCategory)}
                options={[
                  { value: "disabled_security_check", label: "Disabled security check" },
                  { value: "skipped_test", label: "Skipped test" },
                  { value: "muted_alert", label: "Muted alert" },
                  { value: "extra_access", label: "Extra access" },
                ]}
              />
            </div>

            <div>
              <label
                htmlFor="exc-system"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                System / Service
              </label>
              <input
                id="exc-system"
                required
                type="text"
                value={system}
                onChange={(e) => setSystem(e.target.value)}
                placeholder="e.g. billing-worker"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="exc-owner"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Owner
              </label>
              <input
                id="exc-owner"
                required
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="e.g. maya.chen"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="exc-approved-by"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Approved By
              </label>
              <input
                id="exc-approved-by"
                required
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                placeholder="e.g. sec-lead"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="exc-severity"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Severity
              </label>
              <SelectMenu
                id="exc-severity"
                ariaLabel="Severity"
                value={severity}
                onChange={(val) => setSeverity(val as ExceptionSeverity)}
                options={[
                  { value: "low", label: "Low" },
                  { value: "medium", label: "Medium" },
                  { value: "high", label: "High" },
                  { value: "critical", label: "Critical" },
                ]}
              />
            </div>

            <div>
              <label
                htmlFor="exc-due-date"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Expires / Review By
              </label>
              <input
                id="exc-due-date"
                required
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="exc-description"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                What was bypassed? (Description)
              </label>
              <input
                id="exc-description"
                required
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Bypassed pip-audit dependency gate in billing-worker CI"
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="exc-reason"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Written Reason (why was this exception made?)
              </label>
              <textarea
                id="exc-reason"
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Waiting for Alpine musl wheel fix; upgrade cryptography >=43.0.0"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="exc-hint"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                End Condition Hint (optional)
              </label>
              <input
                id="exc-hint"
                type="text"
                value={endConditionHint}
                onChange={(e) => setEndConditionHint(e.target.value)}
                placeholder="e.g. cryptography>=43.0.0 or SEC-412"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="exc-evidence"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Evidence Note (optional)
              </label>
              <input
                id="exc-evidence"
                type="text"
                value={evidenceNote}
                onChange={(e) => setEvidenceNote(e.target.value)}
                placeholder="e.g. CI build #4412 log link"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!canStructure || parsing}
              onClick={handleStructure}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-violet-500 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {parsing ? "Structuring..." : "Structure reason"}
            </button>

            <button
              type="button"
              onClick={handleManual}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900/[0.05] px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-blue-500/15 hover:text-blue-700 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:text-blue-200"
            >
              <Wrench className="h-3.5 w-3.5" />
              Manual form
            </button>
          </div>

          {parseMessage && (
            <div
              className={`border-l-2 px-4 py-2 text-xs font-medium ${
                fallbackUsed
                  ? "border-amber-500 bg-amber-500/[0.07] text-amber-800 dark:text-amber-200"
                  : "border-emerald-500 bg-emerald-500/[0.07] text-emerald-800 dark:text-emerald-200"
              }`}
            >
              {parseMessage}
            </div>
          )}

          {condition && (
            <div className="space-y-4 border-t border-slate-200/70 pt-5 dark:border-white/10">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Edit &amp; Confirm End Condition
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Verify the structured fields before saving. A human always approves the final
                  record.
                </p>
              </div>

              <ConditionEditor value={condition} onChange={setCondition} />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !owner.trim() || !condition.summary.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Confirm & save exception"}
                </button>
              </div>
            </div>
          )}
        </form>
    </div>
  );
}
