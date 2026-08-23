# Static Team Evaluation Website (Two-Round Evaluation System)

A **fully static Team Evaluation Management System** built with **HTML5, CSS3, Vanilla JavaScript, Bootstrap 5, and Chart.js**. It features a **Two-Sheet & Two-Round Google Sheets Architecture** and enforces independent evaluation rounds (**Round 1** & **Round 2**).

---

## 🎯 Two-Round Evaluation Architecture (Mandatory)

Evaluators evaluate teams in two independent rounds:
* **Round 1 Evaluation**
* **Round 2 Evaluation**

### 🔒 Core Uniqueness Rule:
Each evaluator can evaluate each team **once per round** (`EvaluatorID + TeamID + Round` uniqueness constraint):

* `eval.jagan@teameval.io` &rarr; `Dream Hackers` &rarr; `Round 1` &rarr; **Allowed**
* `eval.jagan@teameval.io` &rarr; `Dream Hackers` &rarr; `Round 2` &rarr; **Allowed**
* `eval.jagan@teameval.io` &rarr; `Alpha Coders` &rarr; `Round 1` &rarr; **Allowed**
* `eval.jagan@teameval.io` &rarr; `Dream Hackers` &rarr; `Round 1` again &rarr; **Blocked (Duplicate in Round 1)**
* `eval.jagan@teameval.io` &rarr; `Dream Hackers` &rarr; `Round 2` again &rarr; **Blocked (Duplicate in Round 2)**

---

## 📊 Google Sheets Two-Sheet Schema

### Sheet 1: `Teams` (Master Teams Directory)
```text
TeamID | TeamName | TeamLeaderName | Department
```

### Sheet 2: `Evaluations` (15 Columns Schema)
```text
Timestamp | EvaluatorID | Round | TeamID | TeamName | TeamLeaderName | Department | EvaluationDate | Innovation | TechnicalImplementation | Presentation | ImpactFeasibility | TotalScore | Remarks | Status
```

---

## 🛠️ Features & Workflows

### 1. Evaluator Dashboard (`dashboard.html`)
* **Evaluation Round Selector**: Switch between `Round 1` and `Round 2`.
* **Dynamic Team Dropdown**: Options reflect availability for the selected round:
  * `Dream Hackers (kandukuri jagan) — [Round 1 Submitted ✅]`
  * `Dream Hackers (kandukuri jagan) — [Round 2 Available]`
* **Live Validation**:
  * Selecting an already-evaluated team in the chosen round displays a warning:
    > **"You have already evaluated this team in Round X."**
  * The **Submit** button is disabled.
* **4 Rubrics (100 Marks Max)**:
  * Innovation (0–25)
  * Technical Implementation (0–25)
  * Presentation (0–25)
  * Impact & Feasibility (0–25)
  * Live auto-calculated Total Score out of **100**.

### 2. Mandatory Server-Side Duplicate Prevention (`backend/Code.gs`)
* `doPost()` scans the `Evaluations` sheet for matching `EvaluatorID` **AND** `Round` **AND** `TeamID`/`TeamName`.
* Rejects duplicate submissions per round:
  ```json
  {
    "status": "error",
    "success": false,
    "message": "This evaluator has already evaluated the selected team in Round X."
  }
  ```

### 3. Admin Analytics (`admin.html`)
* **Round Filtering**: Filter records by `All Rounds`, `Round 1`, or `Round 2`.
* **Round 1 vs Round 2 Comparison**: Visual breakdown of reviews and average scores.
* **Combined Leaderboard**: Displays Round 1 average, Round 2 average, and overall combined average score.
* **15-Column CSV Exporter**: Downloads full evaluation logs including the `Round` column.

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
