# TeamEval - Server-Authoritative Two-Round Evaluation Management Platform

An **Enterprise Evaluation Management Platform** designed for high-stakes hackathons, capstone defenses, and institutional competitions. Built with **Server-Authoritative Processing, Cryptographic SHA-256 Integrity Verification, Finite State Machines, and Immutable Audit Ledgers**.

---

## 🎯 Architectural Highlights

```text
┌────────────────────────────────────────────────────────┐
│                        FRONTEND                        │
│   Evaluator Portal  │  Admin Console  │  Scorecards    │
└───────────────────────────┬────────────────────────────┘
                            │ HTTPS + Request ID (UUID) + Session Token
                            ▼
┌────────────────────────────────────────────────────────┐
│                SECURITY & ACCESS LAYER                 │
│   Token Verification │ RBAC Auth │ Rate Limiting       │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│              SERVER-AUTHORITATIVE ENGINE               │
│   Master Team Resolution (T001 -> Name/Dept/Leader)    │
│   Authoritative Total Calculation (4 Rubrics -> 100)   │
│   State Machine (SUBMITTED -> LOCKED -> FINALIZED)     │
│   Evaluation ID Generator (EVL-2026-R1-T001-...)       │
│   SHA-256 Integrity Hasher (Payload -> Hash)           │
│   Append-Only Versioning (v1, v2, ...)                 │
└──────────────┬──────────────────────────┬──────────────┘
               │                          │
       Atomic Write (LockService)         │
               ▼                          ▼
      ┌─────────────────┐        ┌──────────────────┐
      │  Evaluations    │        │    Audit_Log     │
      │  (with Hashes)  │        │  (Immutable Log) │
      └────────┬────────┘        └────────┬─────────┘
               │                          │
               └──────────────┬───────────┘
                              ▼
                 ┌──────────────────────────┐
                 │  Integrity Reconciliation│
                 │  & Automated Backups     │
                 └──────────────────────────┘
```

---

## 📊 Google Sheets Multi-Sheet Schema

### Sheet 1: `Teams` (Master Teams Directory)
```text
TeamID | TeamName | TeamLeaderName | Department | Status
```

### Sheet 2: `Evaluations` (21 Columns Server-Authoritative Ledger)
```text
Timestamp | EvaluationID | EvaluatorID | Round | TeamID | TeamName | TeamLeaderName | Department | EvaluationDate | Innovation | TechnicalImplementation | Presentation | ImpactFeasibility | TotalScore | Remarks | Status | State | Version | RubricVersion | IntegrityHash | RequestId
```

### Sheet 3: `Audit_Log` (Immutable Security Audit Trail)
```text
Timestamp | Actor | Action | ObjectType | ObjectID | OldValue | NewValue | Reason | SessionToken | IntegrityHash
```

### Sheet 4: `Leaderboard & Analytics` (Automated Live Leaderboard)
```text
Rank | TeamID | Team Name | Department | Team Leader | Round 1 Avg | Round 2 Avg | Growth (Δ) | Combined Score
```

---

## 🔑 Enterprise Accounts & Strong Credentials

| Role | User ID / Full Account | Login Alias | Strong Password | Privileges |
| :--- | :--- | :--- | :--- | :--- |
| **Evaluator 1 (Jagan)** | `eval.jagan@teameval.io` | `eval.jagan` | `Eval#Jagan$2026!Px` | Evaluate teams in R1 & R2, view own review log |
| **Evaluator 2 (Ravi)** | `eval.ravi@teameval.io` | `eval.ravi` | `Eval#Ravi$2026!Qz` | Evaluate teams in R1 & R2, view own review log |
| **Evaluator 3 (Suresh)** | `eval.suresh@teameval.io` | `eval.suresh` | `Eval#Suresh$2026!Wk` | Evaluate teams in R1 & R2, view own review log |
| **Evaluator 4 (Sarah)** | `eval.sarah@teameval.io` | `eval.sarah` | `Eval#Sarah$2026!Tm` | Evaluate teams in R1 & R2, view own review log |
| **Evaluator 5 (Sophia)** | `eval.sophia@teameval.io` | `eval.sophia` | `Eval#Sophia$2026!Vn` | Evaluate teams in R1 & R2, view own review log |
| **Superadmin** | `admin.root@teameval.io` | `admin.root` | `Admin#Master$2026!Sec` | Full access to master logs, KPIs, leaderboard, CSV/JSON |

---

## 🚀 How to Deploy Updated Apps Script

1. In your Google Sheet, open **Extensions** > **Apps Script**.
2. Replace the code with [`backend/Code.gs`](file:///c:/Users/ADMIN/Documents/evaluation%20website/backend/Code.gs) and click **Save** (💾).
3. Click **Deploy** > **Manage deployments** > **Edit** > select **New version** > click **Deploy**.
4. Test by opening [`index.html`](file:///c:/Users/ADMIN/Documents/evaluation%20website/index.html) in your browser.
