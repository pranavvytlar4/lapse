"use client";

import type { ConditionType, StructuredCondition } from "@/lib/api";
import { SelectMenu } from "./SelectMenu";

interface ConditionEditorProps {
  value: StructuredCondition;
  onChange: (next: StructuredCondition) => void;
}

const CONDITION_TYPES: { value: ConditionType; label: string }[] = [
  { value: "dependency_version", label: "Dependency version (requirements.txt)" },
  { value: "date_deadline", label: "Date deadline" },
  { value: "ticket_or_milestone", label: "Ticket or milestone" },
  { value: "metric_threshold", label: "Metric threshold" },
  { value: "manual_review", label: "Manual review" },
];

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300/75 bg-white/70 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 backdrop-blur-sm transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/12 dark:bg-white/[0.03] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-white/[0.05]";

export function ConditionEditor({ value, onChange }: ConditionEditorProps) {
  const update = (patch: Partial<StructuredCondition>) => {
    onChange({ ...value, ...patch });
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label
          htmlFor="cond-type"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Condition Type
        </label>
        <SelectMenu
          id="cond-type"
          ariaLabel="Condition Type"
          value={value.condition_type}
          onChange={(val) => update({ condition_type: val as ConditionType })}
          options={CONDITION_TYPES}
        />
      </div>

      <div>
        <label
          htmlFor="cond-verify"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Verification Hint
        </label>
        <input
          id="cond-verify"
          type="text"
          value={value.verification_hint}
          onChange={(e) => update({ verification_hint: e.target.value })}
          placeholder="How an engineer verifies this end condition"
          className={INPUT_CLASS}
        />
      </div>

      <div className="sm:col-span-2">
        <label
          htmlFor="cond-summary"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Structured End Condition Summary
        </label>
        <input
          id="cond-summary"
          type="text"
          value={value.summary}
          onChange={(e) => update({ summary: e.target.value })}
          placeholder="When should this exception end?"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor="cond-pkg"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Package Name (optional)
        </label>
        <input
          id="cond-pkg"
          type="text"
          value={value.package_name ?? ""}
          onChange={(e) => update({ package_name: e.target.value || null })}
          placeholder="e.g. cryptography"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor="cond-spec"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Version Specifier (optional)
        </label>
        <input
          id="cond-spec"
          type="text"
          value={value.version_specifier ?? ""}
          onChange={(e) => update({ version_specifier: e.target.value || null })}
          placeholder="e.g. >=43.0.0"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor="cond-date"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Target Date (optional)
        </label>
        <input
          id="cond-date"
          type="text"
          value={value.target_date ?? ""}
          onChange={(e) => update({ target_date: e.target.value || null })}
          placeholder="YYYY-MM-DD"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor="cond-ticket"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Reference Ticket (optional)
        </label>
        <input
          id="cond-ticket"
          type="text"
          value={value.reference_ticket ?? ""}
          onChange={(e) => update({ reference_ticket: e.target.value || null })}
          placeholder="e.g. SEC-412"
          className={INPUT_CLASS}
        />
      </div>
    </div>
  );
}
