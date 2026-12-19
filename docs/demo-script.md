# LAPSE — 2-Minute Product Demo Script

**Tagline:** *Remember every decision. Prevent the next mistake.*

## 0:00–0:20 — Dashboard, Hygiene Score & Repeated Systems
1. Open `http://localhost:3000` and click **Load sample data** (loads 40 synthetic exceptions over 12 months with zero duplicates).
2. Show the **Workspace Hygiene Score**, **12-Month Exception & Incident Trend** chart, and **Blast Radius by Category**.
3. Point out the **Repeated Exceptions Detected** panel (`billing-worker`, `checkout-api`, `auth-gateway`) and click **Export Audit (.md)** to download a complete Markdown audit report.

## 0:20–0:45 — PR / Code Bypass Scanner (Create Exception)
1. Open **Create Exception** (`/exceptions/new`).
2. Click **Load sample PR diff** and **Scan snippet** → LAPSE detects `verify=False`, `# nosec`, and `@pytest.mark.skip` automatically.
3. Click **Use finding** on `# nosec B105 cryptography>=43.0.0` to auto-fill the form and structured `dependency_version` condition in one click.

## 0:45–1:10 — Deterministic Dependency Checker (`MET` / `NOT MET` / `CAN'T TELL`)
1. Open **Dependency Checker** (`/dependencies`).
2. Click **Outdated sample** and **Check all dependency exceptions** → `cryptography==41.0.7` returns **NOT MET**, `pyjwt>=2.6.0` returns **CAN'T TELL**.
3. Click **Upgraded sample** and re-run → `cryptography==43.0.1` returns **MET** via plain Python PEP 440 parsing.

## 1:10–1:40 — Renewal Center, Quick Triage & Evidence View
1. Open **Renewal Center** (`/renewal`) on the **Expired** tab and toggle **Memory OFF** vs **Memory ON** to show how historical incidents shift advice to `ESCALATE ROOT CAUSE`.
2. Click **Full Evidence View** on any exception to show **Facts** separated from **Predictions** and clickable cited records.

## 1:40–2:00 — Live Incident Learning Loop
1. Record a new **Incident** outcome on an open exception (either in Renewal Center or Exception Detail).
2. Refresh a related exception's **Evidence View** and show the newly recorded incident appearing in citations and changing future advice immediately.
