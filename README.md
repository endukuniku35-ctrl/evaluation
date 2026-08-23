# Internal Hackathon Registration Portal 🚀

A modern, high-concurrency, and responsive **College Hackathon Registration Website** with an **advanced Single-Sheet Google Sheets backend** powered by **Google Apps Script**.

All team, leader, and dynamic member data are stored cleanly in **ONE single sheet tab** (`Registrations`) with unified columns.

---

## 📊 Single-Sheet Architecture (`Registrations`)

Every registration is stored as **one complete row** with all fields clearly organized into columns:

| Col # | Field Name | Example Value | Description |
| :---: | :--- | :--- | :--- |
| **1** | `Registration ID` | `HK26-0001` | Sequential unique ID |
| **2** | `Timestamp` | `2026-08-22 14:00:00` | Submission timestamp |
| **3** | `Status` | `Confirmed` | Registration status |
| **4** | `Team Name` | `Dream Hackers` | Unique team name |
| **5** | `College Name` | `ABC Engineering College` | College/Institution |
| **6** | `Total Team Size` | `4` | Total members count |
| **7** | `Leader Registration Number` | `21AI001` | Leader Reg No |
| **8** | `Leader Full Name` | `Kandukuri Jagan` | Leader Name |
| **9** | `Leader Email` | `jagan@example.com` | Leader Email |
| **10** | `Leader Mobile` | `9876543210` | 10-digit Indian Mobile |
| **11** | `Member 1 Registration Number` | `21AI002` | Member 1 Reg No |
| **12** | `Member 1 Full Name` | `Jaswant Krishna` | Member 1 Name |
| **13** | `Member 1 Email` | `jaswant@example.com` | Member 1 Email |
| **14** | `Member 1 Mobile` | `9876543211` | Member 1 Mobile |
| **15** | `Member 2 Registration Number` | `21AI003` | Member 2 Reg No |
| **16** | `Member 2 Full Name` | `Rahul Kumar` | Member 2 Name |
| **17** | `Member 2 Email` | `rahul@example.com` | Member 2 Email |
| **18** | `Member 2 Mobile` | `9876543212` | Member 2 Mobile |
| **19** | `Member 3 Registration Number` | `21AI004` | Member 3 Reg No |
| **20** | `Member 3 Full Name` | `Sneha Reddy` | Member 3 Name |
| **21** | `Member 3 Email` | `sneha@example.com` | Member 3 Email |
| **22** | `Member 3 Mobile` | `9876543213` | Member 3 Mobile |

---

## 🌟 Advantages of the Single-Sheet Model

1. **One Unified Tab:** No extra tabs to switch between. The single sheet tab `Registrations` contains the entire master dataset.
2. **Effortless Sorting & Filtering:** Coordinators can filter by College, sort by Team Name, or export directly to CSV/Excel without complex lookups or joins.
3. **Atomic Single-Row Writes:** Every team submission is inserted in a single atomic row write protected by `LockService`.
4. **Fast Multi-Column Duplicate Detection:** In one memory scan ($O(1)$ lookup), the backend checks uniqueness across the Team Name, Leader identities, and all Member columns.

---

## 🚀 Setup Guide in Google Apps Script

1. Open your Google Sheet and go to **Extensions** $\to$ **Apps Script**.
2. Replace the script code with the updated [`google-apps-script/Code.gs`](google-apps-script/Code.gs) and click **Save** (💾).
3. Select **`setupSheets`** from the function dropdown and click **Run** (this creates and formats the single **`Registrations`** sheet tab).
4. Update the Deployment:
   - Click **Deploy** $\to$ **Manage deployments** $\to$ **Edit** (✏️ pencil icon).
   - Under **Version**, select **New version**.
   - Ensure *Execute as:* **`Me`** and *Who has access:* **`Anyone`**.
   - Click **Deploy**.
5. Open [`index.html`](index.html) in your browser and submit registrations!
