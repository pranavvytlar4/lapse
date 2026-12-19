# Why I Modeled Incident Memory on Hindsight Instead of Reminders

Every engineering team has a graveyard of "temporary" exceptions: a `verify=False` flag to unblock a partner webhook, a `@pytest.mark.skip` on a flaky CI runner, a muted PagerDuty latency alert during a database replica flip, or a `cryptography<43.0.0` waiver because an Alpine image failed to compile CFFI. Six months later, nobody remembers why the bypass existed or whether muting that exact alert caused an outage last quarter.

Calendar reminders fail because they only track a date. When an exception expires on Friday, a reminder bot only says "expired." It cannot tell the on-call engineer that earlier alert mutes on `checkout-api` hid connection pool exhaustion, or that a `cryptography` waiver on `billing-worker` once stayed open 60 days past a runner fix until a pen test flagged it. I built **LAPSE** (FastAPI, SQLite, Next.js, TypeScript) to retain the bypass reason, verifiable end condition, and post-decision outcomes so future reviews learn from history.

## What LAPSE Does and How It Hangs Together

LAPSE is not a chatbot or a reminder scheduler. It tracks four categories (`disabled_security_check`, `skipped_test`, `muted_alert`, `extra_access`) across six views: Dashboard, Exceptions, Create Exception (with a PR diff scanner), Renewal Center, Dependency Checker, and Settings.

On the backend (`backend/app/main.py` and `backend/app/api/`), FastAPI scopes every request via `X-Workspace-Id` (`backend/app/dependencies.py`). SQLite is the source of truth across `workspaces`, `api_keys`, `exceptions`, `outcomes`, and `recommendations`. Responsibilities stay strictly separated:

- **Plain Python enforces deterministic checks:** `backend/app/services/repository.py` evaluates expiry state (`expired`, `upcoming`, `active`, `resolved`), `backend/app/services/version_check.py` compares `requirements.txt` against PEP 440 specifiers (`MET`, `NOT MET`, `CAN'T TELL`), and `backend/app/services/repeat_detector.py` detects repeated bypasses per system.
- **Decision memory recalls precedent:** `backend/app/services/memory.py` indexes reason, end condition, system, category, package, and outcome notes.
- **Structured advice separates Facts from Predictions:** `backend/app/services/llm.py` renders Memory OFF vs Memory ON side by side, validates `StructuredCondition` JSON with Pydantic (retrying once before manual fallback), and requires every past claim to cite a stored record ID.

One invariant never changes: **LAPSE advises only; a human engineer always decides.**

To lower intake friction without trusting free-form prose blindly, `/exceptions/new` pairs a deterministic PR diff scanner (`backend/app/services/bypass_scanner.py`) with schema-validated reason parsing (`parse_reason_with_validation` in `backend/app/services/llm.py`). Pasting a diff containing `verify=False`, `# nosec`, `@pytest.mark.skip`, `mute_alert`, or `AdministratorAccess` extracts draft findings immediately. When turning a written reason into a `StructuredCondition`, Pydantic validates the JSON candidate, retries once with relaxed normalization if explicit package, ticket, or date tokens are missing, and otherwise drops cleanly into a manual editable form before anything touches SQLite.

## Core Story: Retain and Recall Without Hallucinated History

While designing decision memory, I studied [the Hindsight documentation](https://hindsight.vectorize.io/), [the Hindsight GitHub repository](https://github.com/vectorize-io/hindsight), and [Vectorize's overview of agent memory](https://vectorize.io/what-is-agent-memory). The key principle from Hindsight is separating operational events from the lessons learned afterwards: you do not just retain that a waiver opened—you retain *why* it opened and *what happened afterwards*.

Ungrounded memory destroys engineering trust faster than having no memory at all. If a tool claims "this caused an outage" without a verifiable record ID, engineers ignore it. In `backend/app/services/memory.py`, LAPSE scores workspace records locally against stored SQLite rows and attaches each record's exact outcome summary:

```python
def recall_similar_exceptions(
    target: dict[str, Any],
    all_workspace_exceptions: list[dict[str, Any]],
    limit: int = 6,
) -> list[MemoryCitation]:
    target_id = str(target["id"])
    target_tokens = _tokenize(" ".join([
        target["title"], target["description"], target["reason"],
        target["end_condition"], target["system"], target["category"],
        target["condition"].package_name or "",
    ]))
    target_pkg = (target["condition"].package_name or "").lower()
    scored: list[tuple[float, dict[str, Any], list[str]]] = []

    for candidate in all_workspace_exceptions:
        if str(candidate["id"]) == target_id:
            continue
        outcomes = candidate.get("outcomes", [])
        cand_tokens = _tokenize(" ".join([
            candidate["title"], candidate["description"], candidate["reason"],
            candidate["end_condition"], candidate["system"], candidate["category"],
            candidate["condition"].package_name or "",
            " ".join(o.get("notes", "") for o in outcomes),
        ]))
        overlap = sorted(target_tokens & cand_tokens)
        jaccard = len(overlap) / (len(target_tokens | cand_tokens) or 1)
        score = jaccard * 0.65
        if candidate["system"].lower() == target["system"].lower():
            score += 0.30
        if candidate["category"] == target["category"]:
            score += 0.18
        if target_pkg and (candidate["condition"].package_name or "").lower() == target_pkg:
            score += 0.30
        if outcomes:
            score += 0.08
```

Records with matching `system`, `category`, `package_name`, and recorded `outcomes` rank highest, because resolved incidents and harmless closures carry real signal during renewal triage. Downstream in `backend/app/services/llm.py`, unverified citation IDs are stripped before advice reaches the UI:

```python
    # Memory ON: strictly drop any citation whose record_id is not verified in SQLite
    verified_citations = [c for c in citations if c.record_id in verified_record_ids]
    cited_ids = [c.record_id for c in verified_citations]

    incident_citations = [c for c in verified_citations if c.caused_problem is True]
    harmless_citations = [c for c in verified_citations if c.caused_problem is False]
```

`build_renewal_advice` outputs distinct `facts` and `predictions` arrays, and explicitly states when no matching past records exist.

## Keeping Version Checks Out of Probabilistic Reasoning

Dependency checks never go through probabilistic text logic. Whether `requirements.txt` satisfies `cryptography>=43.0.0` is mathematically decidable. In `backend/app/services/version_check.py`, LAPSE evaluates PEP 440 ranges directly using `packaging`:

```python
def _compare_ranges(found_spec: SpecifierSet, required_spec: SpecifierSet) -> str:
    """Compare PEP 440 SpecifierSets in plain Python: MET, NOT MET, or CAN'T TELL."""
    exact = _extract_exact_pin(found_spec)
    if exact is not None:
        return "MET" if exact in required_spec else "NOT MET"

    if not str(found_spec):
        return "CAN'T TELL"
```

Pinned `cryptography==43.0.1` returns `MET`; `cryptography==41.0.7` returns `NOT MET`; an unpinned floor like `pyjwt>=2.6.0` returns `CAN'T TELL` because the file alone does not prove which version resolved. Meanwhile, `backend/app/services/repeat_detector.py` flags systemic churn across a service:

```python
is_repeated = total >= 3 or (total >= 2 and incident_count >= 1)
```

Once a system hits three exceptions—or two with an incident—LAPSE stops rubber-stamping renewals and recommends fixing the root cause.

## Memory OFF vs. Memory ON in Practice

Running both modes side by side on `sample-01` (*Skip pip-audit CVE check for cryptography on billing-worker*) shows why precedent matters:

1. **Memory OFF (`memory_on=False`):** Evaluates only the isolated row (`expired` by 7 days) and recommends `RESTORE SAFEGUARD` (`medium` confidence).
2. **Memory ON (`memory_on=True`):** Recalls six verified precedents (`sample-08` where an earlier `cryptography` waiver triggered a pen-test finding, plus `sample-09` and `sample-10` on `billing-worker`). Combined with repeat detection (`6` total exceptions, `2` open, `3` incidents), advice shifts from `RESTORE SAFEGUARD (medium)` to `ESCALATE ROOT CAUSE (high)` with six clickable citations.
3. **Closed-loop incident learning:** On a clean system (`payments-core`), two new `muted_alert` exceptions start with `RENEW WITH DEADLINE`. As soon as an engineer records an `incident` outcome via `POST /api/exceptions/{id}/outcomes` on the first one, re-evaluating the second immediately cites that incident and flips to `ESCALATE ROOT CAUSE`.

## What Broke in Production and What I Learned

Local `pytest` passed immediately, but deploying onto serverless functions exposed a split-brain bug. Because serverless requests execute across multiple ephemeral containers, loading 40 sample exceptions populated `/tmp/lapse.db` on container A while navigating to `/exceptions` or `/exceptions/[id]` hit container B and returned `[]` and `404`. I fixed this in `backend/app/db/database.py` by syncing per-workspace SQLite snapshots through Private Vercel Blob using immutable timestamped keys and ETag checks on reads.

Four lessons stand out:

1. **Retain outcomes, not just dates.** Knowing why a bypass existed and whether similar mutes caused blind spots changes decisions.
2. **Keep deterministic math in plain Python.** Dates, PEP 440 comparisons, and citation checks belong in unit-tested code.
3. **Support an explicit `CAN'T TELL` verdict.** Refusing to guess on unpinned dependencies prevents alert fatigue.
4. **Plan storage for stateless containers early.** Container-local `/tmp` state breaks immediately once traffic spans multiple serverless workers.

Hindsight's memory model reframed the whole problem: reliability work isn't only about paging when things break—it's remembering why a team lowered a guardrail months ago, and checking if that reason still holds.
