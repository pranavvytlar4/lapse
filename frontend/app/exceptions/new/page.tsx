"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ScanSearch, Wand2, Wrench } from "lucide-react";
import { ConditionEditor } from "@/components/ConditionEditor";
import { KeyBanner } from "@/components/KeyBanner";
import { SelectMenu } from "@/components/SelectMenu";
import { SpotlightCard } from "@/components/SpotlightCard";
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
  "w-full rounded-xl border border-line bg-bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none";

export default function CreateExceptionPage() {
  const router = useRouter();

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
    <div className="mx-auto max-w-3xl space-y-5">
      <KeyBanner errorMessage={errorMessage} />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Create Exception
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Scan a PR diff or code snippet for bypasses, or document a temporary exception manually.
        </p>
      </div>

      {/* Step Pills */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 font-semibold text-accent">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-accent-ink">
            1
          </span>
          Capture Reason
        </div>
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-semibold transition-colors ${
            condition
              ? "border-accent/30 bg-accent/10 text-accent"
              : "border-line bg-bg-elev text-ink-muted"
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
              condition ? "bg-accent text-accent-ink" : "bg-bg-subtle text-ink-muted"
            }`}
          >
            2
          </span>
          Structure Condition
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-bg-elev px-3 py-1.5 font-semibold text-ink-muted">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-bg-subtle text-[11px] font-bold text-ink-muted">
            3
          </span>
          Confirm &amp; Save
        </div>
      </div>

      {/* PR / Code Bypass Scanner */}
      <SpotlightCard className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="pr-diff-input"
            className="flex items-center gap-2 text-sm font-semibold text-ink"
          >
            <ScanSearch className="h-4 w-4 text-accent" />
            Scan Code or PR Diff for Bypasses
          </label>
          <button
            type="button"
            onClick={() => setSnippet(SAMPLE_PR_DIFF)}
            className="inline-flex min-h-[32px] items-center rounded-full border border-line bg-bg-subtle px-3.5 py-1 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent"
          >
            Load sample PR diff
          </button>
        </div>

        <textarea
          id="pr-diff-input"
          rows={4}
          value={snippet}
          onChange={(e) => setSnippet(e.target.value)}
          placeholder="Paste PR diff or code snippet (detects verify=False, # nosec, @pytest.mark.skip, mute_alert, AdministratorAccess)..."
          className="mb-3 w-full rounded-xl border border-line bg-bg-subtle p-3.5 font-mono text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />

        <button
          type="button"
          disabled={scanning || !snippet.trim()}
          onClick={handleScanSnippet}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-accent px-5 py-1.5 text-xs font-semibold text-accent-ink shadow-[0_12px_28px_-10px_var(--glow)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-50"
        >
          <ScanSearch className="h-3.5 w-3.5" />
          {scanning ? "Scanning..." : "Scan snippet"}
        </button>

        {findings.length > 0 && (
          <div className="mt-4 space-y-2.5">
            {findings.map((f, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-bg-subtle/60 p-3.5 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-ink">{f.title}</div>
                  <code className="block font-mono text-[11px] text-accent">
                    {f.matched_line}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => applyFinding(f)}
                  className="inline-flex min-h-[34px] items-center rounded-full bg-accent px-4 py-1 text-xs font-semibold text-accent-ink transition hover:brightness-110"
                >
                  Use finding
                </button>
              </div>
            ))}
          </div>
        )}
      </SpotlightCard>

      <SpotlightCard className="p-6">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="exc-title" className="mb-1.5 block text-xs font-medium text-ink-muted">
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
                className="mb-1.5 block text-xs font-medium text-ink-muted"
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
                className="mb-1.5 block text-xs font-medium text-ink-muted"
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
              <label htmlFor="exc-owner" className="mb-1.5 block text-xs font-medium text-ink-muted">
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
                className="mb-1.5 block text-xs font-medium text-ink-muted"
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
                className="mb-1.5 block text-xs font-medium text-ink-muted"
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
                className="mb-1.5 block text-xs font-medium text-ink-muted"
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
                className="mb-1.5 block text-xs font-medium text-ink-muted"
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
                className="mb-1.5 block text-xs font-medium text-ink-muted"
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
              <label htmlFor="exc-hint" className="mb-1.5 block text-xs font-medium text-ink-muted">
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
                className="mb-1.5 block text-xs font-medium text-ink-muted"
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

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!canStructure || parsing}
              onClick={handleStructure}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-accent px-5 py-1.5 text-xs font-semibold text-accent-ink shadow-[0_12px_28px_-10px_var(--glow)] transition hover:brightness-110 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {parsing ? "Structuring..." : "Structure reason"}
            </button>

            <button
              type="button"
              onClick={handleManual}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-line bg-bg-elev px-4 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
            >
              <Wrench className="h-3.5 w-3.5" />
              Manual form
            </button>
          </div>

          {parseMessage && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                fallbackUsed
                  ? "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-200"
                  : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
              }`}
            >
              {parseMessage}
            </div>
          )}

          {condition && (
            <div className="space-y-4 border-t border-line pt-5">
              <div>
                <h2 className="text-sm font-semibold text-ink">Edit &amp; Confirm End Condition</h2>
                <p className="text-xs text-ink-muted">
                  Verify the structured fields before saving. A human always approves the final
                  record.
                </p>
              </div>

              <ConditionEditor value={condition} onChange={setCondition} />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !owner.trim() || !condition.summary.trim()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent px-6 py-2 text-xs font-semibold text-accent-ink shadow-[0_14px_30px_-10px_var(--glow)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Confirm & save exception"}
                </button>
              </div>
            </div>
          )}
        </form>
      </SpotlightCard>
    </div>
  );
}
