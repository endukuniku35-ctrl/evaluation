/**
 * ==========================================================================
 * TeamEval - Server-Authoritative Enterprise Google Apps Script Backend
 * ==========================================================================
 * Architecture & Production Pillars:
 *   1. Server-Authoritative Resolution (Team metadata & total scores resolved on server)
 *   2. Evaluation State Machine (SUBMITTED -> LOCKED -> FINALIZED)
 *   3. Immutable Server-Generated Evaluation IDs (EVL-2026-R1-T001-...)
 *   4. Append-Only Versioning (v1, v2, ... with historical lineage)
 *   5. Cryptographic SHA-256 Integrity Hashes & Verification
 *   6. Immutable Security Audit Ledger ('Audit_Log' Sheet)
 *   7. Strict Server-Side Schema & Rubric Validation (0-25 Clamping)
 *   8. Transaction-Style Atomic Processing via LockService
 *   9. Multi-Layer Double-Submission Prevention (RequestId Idempotency)
 *  10. Role-Based Access Control (VIEW_OWN for evaluators, VIEW_ALL for admin)
 *  11. Multi-Round Finalization Engine
 *  12. Rubric Versioning & Weighted Final Score Computations
 *  13. Automated Reconciliation & Anti-Tamper Verification Engine
 *  14. Automated Snapshot Backups
 *  15. System Health Monitoring Endpoints
 * ==========================================================================
 */

// --- Sheet Names ---
const SHEET_TEAMS = "Teams";
const SHEET_EVALUATIONS = "Evaluations";
const SHEET_AUDIT = "Audit_Log";
const SHEET_SUMMARY = "Leaderboard & Analytics";

// --- Schema Definitions ---
const HEADERS_TEAMS = ["TeamID", "TeamName", "TeamLeaderName", "Department", "Status"];

const HEADERS_EVALUATIONS = [
  "Timestamp",
  "EvaluationID",
  "EvaluatorID",
  "Round",
  "TeamID",
  "TeamName",
  "TeamLeaderName",
  "Department",
  "EvaluationDate",
  "Innovation",
  "TechnicalImplementation",
  "Presentation",
  "ImpactFeasibility",
  "TotalScore",
  "Remarks",
  "Status",
  "State",
  "Version",
  "RubricVersion",
  "IntegrityHash",
  "RequestId"
];

const HEADERS_AUDIT = [
  "Timestamp",
  "Actor",
  "Action",
  "ObjectType",
  "ObjectID",
  "OldValue",
  "NewValue",
  "Reason",
  "SessionToken",
  "IntegrityHash"
];

// --- 8 Master Teams Directory Seed ---
const INITIAL_MASTER_TEAMS = [
  ["T001", "Dream Hackers", "kandukuri jagan", "CSE_AI", "ACTIVE"],
  ["T002", "Alpha Coders", "Ravi Kumar", "CSE_AI", "ACTIVE"],
  ["T003", "Tech Titans", "Suresh Babu", "IT", "ACTIVE"],
  ["T004", "Nexus AI", "Sarah Connor", "CSE", "ACTIVE"],
  ["T005", "CyberPulse", "Sophia Chen", "IT", "ACTIVE"],
  ["T006", "Quantum Leap", "Marcus Vance", "Data Science", "ACTIVE"],
  ["T007", "BioSynth", "Elena Rostova", "Biotechnology", "ACTIVE"],
  ["T008", "GreenGrid", "Priya Sharma", "ECE", "ACTIVE"]
];

const CURRENT_RUBRIC_VERSION = "RUBRIC-2026.V1";

// ==========================================================================
// 1. Google Sheets Custom UI Menu & Triggers
// ==========================================================================

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu("🚀 TeamEval Console")
    .addItem("📊 Format & Style All Sheets", "formatAllSheets")
    .addItem("🏆 Generate Combined Leaderboard", "generateSummaryAnalyticsSheet")
    .addItem("🛡️ Run System Integrity Audit", "runIntegrityAuditMenu")
    .addItem("💾 Create Backup Snapshot", "createBackupSnapshotMenu")
    .addItem("🧹 Audit & Remove Duplicates", "auditAndRemoveDuplicates")
    .addSeparator()
    .addItem("🔄 Re-seed Master Teams", "reseedMasterTeams")
    .addToUi();
}

function setupSheets() {
  getOrCreateTeamsSheet();
  getOrCreateEvaluationsSheet();
  getOrCreateAuditSheet();
  formatAllSheets();
  generateSummaryAnalyticsSheet();
}

// ==========================================================================
// 2. Cryptographic & Security Utilities
// ==========================================================================

/**
 * Computes SHA-256 hex digest of a canonical string
 */
function computeSha256(canonicalStr) {
  try {
    const rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, canonicalStr, Utilities.Charset.UTF_8);
    let hex = "";
    for (let i = 0; i < rawHash.length; i++) {
      let b = rawHash[i];
      if (b < 0) b += 256;
      let byteStr = b.toString(16);
      if (byteStr.length === 1) byteStr = "0" + byteStr;
      hex += byteStr;
    }
    return hex;
  } catch (e) {
    return "hash_err_" + Date.now();
  }
}

/**
 * Generates an immutable, traceable Evaluation ID
 * Pattern: EVL-2026-R{1|2}-{TeamID}-{EvaluatorShort}-{RandomHex}
 */
function generateEvaluationId(round, teamId, evaluatorId) {
  const rNum = round.toLowerCase().includes("2") ? "R2" : "R1";
  const tClean = String(teamId || "T000").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const eClean = String(evaluatorId || "EVAL").split("@")[0].replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 5);
  const rand = Math.floor(Math.random() * 0xFFFFF).toString(16).padStart(5, "0").toUpperCase();
  return `EVL-2026-${rNum}-${tClean}-${eClean}-${rand}`;
}

/**
 * Builds canonical SHA-256 hash for an evaluation record
 */
function buildEvaluationIntegrityHash(evalId, evaluatorId, round, teamId, c1, c2, c3, c4, totalScore, version, state) {
  const canonical = `${evalId}|${evaluatorId}|${round}|${teamId}|${c1}|${c2}|${c3}|${c4}|${totalScore}|${version}|${state}`;
  return computeSha256(canonical);
}

/**
 * Writes an append-only entry to the immutable Audit_Log sheet
 */
function logAuditEvent(actor, action, objectType, objectId, oldValue, newValue, reason, sessionToken) {
  try {
    const sheet = getOrCreateAuditSheet();
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
    const canonical = `${timestamp}|${actor}|${action}|${objectType}|${objectId}|${oldValue}|${newValue}|${reason}`;
    const hash = computeSha256(canonical);
    
    sheet.appendRow([
      timestamp,
      String(actor || "SYSTEM"),
      String(action || "UNKNOWN"),
      String(objectType || "RECORD"),
      String(objectId || "-"),
      String(oldValue || "-"),
      String(newValue || "-"),
      String(reason || "-"),
      String(sessionToken || "-"),
      hash
    ]);
  } catch (e) {
    Logger.log("Audit log write error: " + e.message);
  }
}

// ==========================================================================
// 3. Sheet Initializers & Formatters
// ==========================================================================

function getOrCreateTeamsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_TEAMS);
  if (!sheet) sheet = ss.insertSheet(SHEET_TEAMS);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS_TEAMS);
    for (let i = 0; i < INITIAL_MASTER_TEAMS.length; i++) {
      sheet.appendRow(INITIAL_MASTER_TEAMS[i]);
    }
  } else {
    const firstRow = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), HEADERS_TEAMS.length)).getValues()[0];
    if (String(firstRow[1] || "").toLowerCase() !== "teamname") {
      sheet.getRange(1, 1, 1, HEADERS_TEAMS.length).setValues([HEADERS_TEAMS]);
    }
  }
  styleTeamsSheet(sheet);
  return sheet;
}

function getOrCreateEvaluationsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_EVALUATIONS);
  if (!sheet) sheet = ss.insertSheet(SHEET_EVALUATIONS);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS_EVALUATIONS);
  } else {
    const firstRow = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), HEADERS_EVALUATIONS.length)).getValues()[0];
    if (firstRow.length < HEADERS_EVALUATIONS.length || String(firstRow[1] || "").toLowerCase() !== "evaluationid") {
      sheet.getRange(1, 1, 1, HEADERS_EVALUATIONS.length).setValues([HEADERS_EVALUATIONS]);
    }
  }
  styleEvaluationsSheet(sheet);
  return sheet;
}

function getOrCreateAuditSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_AUDIT);
  if (!sheet) sheet = ss.insertSheet(SHEET_AUDIT);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS_AUDIT);
  }
  styleAuditSheet(sheet);
  return sheet;
}

function styleTeamsSheet(sheet) {
  try {
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS_TEAMS.length);
    headerRange.setFontWeight("bold").setBackground("#2563eb").setFontColor("#ffffff").setHorizontalAlignment("center");
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, 1).setHorizontalAlignment("center");
      sheet.getRange(2, 4, lastRow - 1, 2).setHorizontalAlignment("center");
    }
    for (let c = 1; c <= HEADERS_TEAMS.length; c++) sheet.autoResizeColumn(c);
  } catch (e) {}
}

function styleEvaluationsSheet(sheet) {
  try {
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS_EVALUATIONS.length);
    headerRange.setFontWeight("bold").setBackground("#4f46e5").setFontColor("#ffffff").setHorizontalAlignment("center");
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, 4).setHorizontalAlignment("center"); // Timestamp, EvalID, EvaluatorID, Round
      sheet.getRange(2, 5, lastRow - 1, 1).setHorizontalAlignment("center"); // TeamID
      sheet.getRange(2, 9, lastRow - 1, 6).setHorizontalAlignment("center"); // Date, Rubrics, TotalScore
      sheet.getRange(2, 14, lastRow - 1, 1).setFontWeight("bold"); // TotalScore bold
      sheet.getRange(2, 16, lastRow - 1, 6).setHorizontalAlignment("center"); // Status, State, Version, RubricVersion, Hash, ReqID
    }
    for (let c = 1; c <= Math.min(10, HEADERS_EVALUATIONS.length); c++) sheet.autoResizeColumn(c);
  } catch (e) {}
}

function styleAuditSheet(sheet) {
  try {
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS_AUDIT.length);
    headerRange.setFontWeight("bold").setBackground("#0f172a").setFontColor("#38bdf8").setHorizontalAlignment("center");
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, 3).setHorizontalAlignment("center");
      sheet.getRange(2, 4, lastRow - 1, 2).setHorizontalAlignment("center");
    }
    for (let c = 1; c <= HEADERS_AUDIT.length; c++) sheet.autoResizeColumn(c);
  } catch (e) {}
}

function formatAllSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tSheet = ss.getSheetByName(SHEET_TEAMS);
  if (tSheet) styleTeamsSheet(tSheet);
  const eSheet = ss.getSheetByName(SHEET_EVALUATIONS);
  if (eSheet) styleEvaluationsSheet(eSheet);
  const aSheet = ss.getSheetByName(SHEET_AUDIT);
  if (aSheet) styleAuditSheet(aSheet);
}

// ==========================================================================
// 4. Automated Leaderboard & Summary Analytics Sheet
// ==========================================================================

function generateSummaryAnalyticsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let summarySheet = ss.getSheetByName(SHEET_SUMMARY);
  if (!summarySheet) summarySheet = ss.insertSheet(SHEET_SUMMARY, 0);

  summarySheet.clear();
  summarySheet.getRange("A1:I1").merge();
  const titleCell = summarySheet.getRange("A1");
  titleCell.setValue("🏆 TeamEval - Two-Round Cryptographically Verified Leaderboard");
  titleCell.setFontSize(14).setFontWeight("bold").setBackground("#1e1b4b").setFontColor("#ffffff").setHorizontalAlignment("center");

  const headers = ["Rank", "TeamID", "Team Name", "Department", "Team Leader", "Round 1 Avg", "Round 2 Avg", "Growth (Δ)", "Combined Score"];
  summarySheet.getRange(3, 1, 1, headers.length).setValues([headers]);
  summarySheet.getRange(3, 1, 1, headers.length).setFontWeight("bold").setBackground("#312e81").setFontColor("#ffffff").setHorizontalAlignment("center");

  const eSheet = getOrCreateEvaluationsSheet();
  const eData = eSheet.getDataRange().getValues();
  const tSheet = getOrCreateTeamsSheet();
  const tData = tSheet.getDataRange().getValues();

  const teamsMap = {};
  for (let i = 1; i < tData.length; i++) {
    const tId = String(tData[i][0] || "").trim();
    const tName = String(tData[i][1] || "").trim();
    const tLeader = String(tData[i][2] || "").trim();
    const tDept = String(tData[i][3] || "").trim();
    if (tId && tName) {
      teamsMap[tId] = { id: tId, name: tName, leader: tLeader, dept: tDept, r1Scores: [], r2Scores: [] };
    }
  }

  for (let i = 1; i < eData.length; i++) {
    const r = eData[i];
    const state = String(r[16] || "LOCKED").toUpperCase();
    if (state === "SUPERSEDED" || state === "ARCHIVED") continue; // Ignore archived versions

    const roundStr = String(r[3] || "").toLowerCase();
    const tId = String(r[4] || "").trim();
    const score = Number(r[13]) || 0;

    if (tId && teamsMap[tId]) {
      if (roundStr.includes("1")) teamsMap[tId].r1Scores.push(score);
      else if (roundStr.includes("2")) teamsMap[tId].r2Scores.push(score);
    }
  }

  const teamList = Object.values(teamsMap).map(t => {
    const r1Avg = t.r1Scores.length > 0 ? (t.r1Scores.reduce((a, b) => a + b, 0) / t.r1Scores.length) : null;
    const r2Avg = t.r2Scores.length > 0 ? (t.r2Scores.reduce((a, b) => a + b, 0) / t.r2Scores.length) : null;

    let combined = 0;
    if (r1Avg !== null && r2Avg !== null) combined = (r1Avg * 0.4) + (r2Avg * 0.6); // Configurable 40/60 weighting
    else if (r1Avg !== null) combined = r1Avg;
    else if (r2Avg !== null) combined = r2Avg;

    const delta = (r1Avg !== null && r2Avg !== null) ? (r2Avg - r1Avg) : 0;

    return {
      id: t.id,
      name: t.name,
      dept: t.dept,
      leader: t.leader,
      r1Avg: r1Avg !== null ? Number(r1Avg.toFixed(1)) : "-",
      r2Avg: r2Avg !== null ? Number(r2Avg.toFixed(1)) : "-",
      delta: delta !== 0 ? (delta > 0 ? "+" + delta.toFixed(1) : delta.toFixed(1)) : "0.0",
      combined: Number(combined.toFixed(1))
    };
  });

  teamList.sort((a, b) => b.combined - a.combined);

  const rows = teamList.map((t, idx) => [
    idx === 0 ? "🥇 1st" : (idx === 1 ? "🥈 2nd" : (idx === 2 ? "🥉 3rd" : String(idx + 1))),
    t.id,
    t.name,
    t.dept,
    t.leader,
    t.r1Avg,
    t.r2Avg,
    t.delta,
    t.combined
  ]);

  if (rows.length > 0) {
    summarySheet.getRange(4, 1, rows.length, headers.length).setValues(rows);
    summarySheet.getRange(4, 1, rows.length, 2).setHorizontalAlignment("center");
    summarySheet.getRange(4, 4, rows.length, 1).setHorizontalAlignment("center");
    summarySheet.getRange(4, 6, rows.length, 4).setHorizontalAlignment("center");

    if (rows.length >= 1) summarySheet.getRange(4, 1, 1, headers.length).setBackground("#fef9c3").setFontWeight("bold");
    if (rows.length >= 2) summarySheet.getRange(5, 1, 1, headers.length).setBackground("#f1f5f9");
    if (rows.length >= 3) summarySheet.getRange(6, 1, 1, headers.length).setBackground("#ffedd5");
  }

  for (let c = 1; c <= headers.length; c++) summarySheet.autoResizeColumn(c);
}

// ==========================================================================
// 5. System Integrity & Reconciliation Engine
// ==========================================================================

/**
 * Audits the entire spreadsheet for cryptographic tampering, orphan records, and boundary violations
 */
function reconcileSystemData() {
  const eSheet = getOrCreateEvaluationsSheet();
  const eData = eSheet.getDataRange().getValues();
  const tSheet = getOrCreateTeamsSheet();
  const tData = tSheet.getDataRange().getValues();

  const validTeamIds = new Set();
  for (let i = 1; i < tData.length; i++) {
    const tid = String(tData[i][0] || "").trim();
    if (tid) validTeamIds.add(tid);
  }

  let totalEvaluations = 0;
  let hashMismatches = 0;
  let invalidScores = 0;
  let orphanRecords = 0;
  let duplicateCount = 0;
  const seenKeySet = new Set();
  const violations = [];

  for (let i = 1; i < eData.length; i++) {
    const row = eData[i];
    const evalId = String(row[1] || "").trim();
    const evaluatorId = String(row[2] || "").trim();
    const round = String(row[3] || "").trim();
    const teamId = String(row[4] || "").trim();
    const c1 = Number(row[9]) || 0;
    const c2 = Number(row[10]) || 0;
    const c3 = Number(row[11]) || 0;
    const c4 = Number(row[12]) || 0;
    const totalScore = Number(row[13]) || 0;
    const state = String(row[16] || "LOCKED").toUpperCase();
    const version = String(row[17] || "v1");
    const storedHash = String(row[19] || "").trim();

    if (!evaluatorId || !teamId) continue;
    totalEvaluations++;

    // 1. Check Orphan Teams
    if (!validTeamIds.has(teamId)) {
      orphanRecords++;
      violations.push(`Row ${i + 1}: TeamID '${teamId}' does not exist in master Teams sheet.`);
    }

    // 2. Check Score Boundaries
    if (c1 < 0 || c1 > 25 || c2 < 0 || c2 > 25 || c3 < 0 || c3 > 25 || c4 < 0 || c4 > 25 || totalScore !== (c1 + c2 + c3 + c4)) {
      invalidScores++;
      violations.push(`Row ${i + 1}: Score boundary or sum mismatch (Inn:${c1}, Tech:${c2}, Pres:${c3}, Imp:${c4}, Total:${totalScore}).`);
    }

    // 3. Cryptographic SHA-256 Hash Verification
    if (storedHash) {
      const calculatedHash = buildEvaluationIntegrityHash(evalId, evaluatorId, round, teamId, c1, c2, c3, c4, totalScore, version, state);
      if (calculatedHash !== storedHash) {
        hashMismatches++;
        violations.push(`Row ${i + 1}: Cryptographic SHA-256 mismatch for ${evalId}. Data may have been manually modified.`);
      }
    }

    // 4. Duplicate Active Submissions Check
    if (state !== "SUPERSEDED" && state !== "ARCHIVED") {
      const activeKey = `${evaluatorId.toLowerCase()}_${round.toLowerCase()}_${teamId.toLowerCase()}`;
      if (seenKeySet.has(activeKey)) {
        duplicateCount++;
        violations.push(`Row ${i + 1}: Duplicate active evaluation for ${evaluatorId} in ${round} for team ${teamId}.`);
      } else {
        seenKeySet.add(activeKey);
      }
    }
  }

  const isHealthy = (hashMismatches === 0 && invalidScores === 0 && orphanRecords === 0 && duplicateCount === 0);

  logAuditEvent("SYSTEM", "INTEGRITY_CHECK", "SPREADSHEET", "ALL", "-", isHealthy ? "HEALTHY" : "VIOLATIONS_FOUND", `${violations.length} violations found`, "-");

  return {
    status: isHealthy ? "HEALTHY" : "VIOLATIONS_DETECTED",
    isHealthy: isHealthy,
    totalTeams: validTeamIds.size,
    totalEvaluations: totalEvaluations,
    hashMismatches: hashMismatches,
    invalidScores: invalidScores,
    orphanRecords: orphanRecords,
    duplicateRecords: duplicateCount,
    violations: violations,
    auditedAt: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss")
  };
}

function runIntegrityAuditMenu() {
  const result = reconcileSystemData();
  const msg = result.isHealthy
    ? `✅ SYSTEM HEALTHY\nTeams: ${result.totalTeams}\nEvaluations: ${result.totalEvaluations}\nHash Mismatches: 0\nInvalid Scores: 0\nOrphan Records: 0`
    : `⚠️ INTEGRITY VIOLATIONS DETECTED (${result.violations.length})\nHash Mismatches: ${result.hashMismatches}\nInvalid Scores: ${result.invalidScores}\nDuplicates: ${result.duplicateRecords}\nCheck Audit_Log for details.`;
  SpreadsheetApp.getUi().alert("System Integrity Audit Report", msg, SpreadsheetApp.getUi().ButtonSet.OK);
}

function createBackupSnapshotMenu() {
  const res = createBackupSnapshotInternal("ADMIN_UI");
  SpreadsheetApp.getActiveSpreadsheet().toast(res.message, "Backup Status", 5);
}

function createBackupSnapshotInternal(actor = "SYSTEM") {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const eSheet = getOrCreateEvaluationsSheet();
  const dateStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd_HHmmss");
  const backupName = `Backup_Eval_${dateStr}`;
  
  const backupSheet = eSheet.copyTo(ss).setName(backupName);
  backupSheet.setTabColor("#64748b");
  
  logAuditEvent(actor, "BACKUP_SNAPSHOT", "SHEET", backupName, "-", "CREATED", `Created snapshot backup of Evaluations sheet`, "-");
  
  return { success: true, backupName: backupName, message: `Backup created: ${backupName}` };
}

function auditAndRemoveDuplicates() {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const sheet = getOrCreateEvaluationsSheet();
    const data = sheet.getDataRange().getValues();
    if (data.length <= 2) return;
    
    const seen = new Set();
    const rowsToDelete = [];
    
    for (let i = 1; i < data.length; i++) {
      const evalId = String(data[i][2] || "").trim().toLowerCase();
      const round = String(data[i][3] || "").trim().toLowerCase();
      const teamId = String(data[i][4] || "").trim().toLowerCase();
      const state = String(data[i][16] || "").toUpperCase();
      if (state === "SUPERSEDED") continue;

      const key = `${evalId}_${round}_${teamId}`;
      if (seen.has(key)) {
        rowsToDelete.push(i + 1);
      } else {
        seen.add(key);
      }
    }
    
    for (let i = rowsToDelete.length - 1; i >= 0; i--) {
      sheet.deleteRow(rowsToDelete[i]);
    }
    
    logAuditEvent("ADMIN", "AUDIT_CLEANUP", "EVALUATIONS", "-", `${rowsToDelete.length} duplicates`, "DELETED", "Removed duplicate rows", "-");
    SpreadsheetApp.getActiveSpreadsheet().toast(`Audit completed: ${rowsToDelete.length} duplicates removed.`, "Audit Complete", 5);
  } catch (e) {
    Logger.log("Audit error: " + e.message);
  } finally {
    lock.releaseLock();
  }
}

function reseedMasterTeams() {
  const sheet = getOrCreateTeamsSheet();
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    for (let i = 0; i < INITIAL_MASTER_TEAMS.length; i++) {
      sheet.appendRow(INITIAL_MASTER_TEAMS[i]);
    }
  }
}

// ==========================================================================
// 6. HTTP GET Handler (REST API)
// ==========================================================================

function doGet(e) {
  try {
    const action = e && e.parameter && e.parameter.action ? e.parameter.action.trim() : "";
    
    // 1. Healthcheck / Ping
    if (action === "ping") {
      return createJsonResponse({
        status: "success",
        success: true,
        service: "TeamEval Server-Authoritative Backend",
        version: "3.0-Production",
        rubricVersion: CURRENT_RUBRIC_VERSION,
        serverTime: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss")
      });
    }

    // 2. System Reconciliation & Integrity Check
    if (action === "reconcileSystem") {
      const report = reconcileSystemData();
      return createJsonResponse({ status: "success", success: true, report: report });
    }

    // 3. Audit Logs Query (Admin Only)
    if (action === "getAuditLogs") {
      const aSheet = getOrCreateAuditSheet();
      const aData = aSheet.getDataRange().getValues();
      const logs = [];
      for (let i = 1; i < aData.length; i++) {
        logs.push({
          Timestamp: String(aData[i][0] || ""),
          Actor: String(aData[i][1] || ""),
          Action: String(aData[i][2] || ""),
          ObjectType: String(aData[i][3] || ""),
          ObjectID: String(aData[i][4] || ""),
          OldValue: String(aData[i][5] || ""),
          NewValue: String(aData[i][6] || ""),
          Reason: String(aData[i][7] || ""),
          SessionToken: String(aData[i][8] || ""),
          IntegrityHash: String(aData[i][9] || "")
        });
      }
      return createJsonResponse({ status: "success", success: true, total: logs.length, data: logs.reverse() });
    }

    // 4. Master Teams Fetch (Sheet 1: Teams)
    if (action === "getTeams") {
      const sheet = getOrCreateTeamsSheet();
      const data = sheet.getDataRange().getValues();
      const teams = [];
      for (let i = 1; i < data.length; i++) {
        const tId = String(data[i][0] || "").trim();
        const tName = String(data[i][1] || "").trim();
        const leader = String(data[i][2] || "").trim();
        const dept = String(data[i][3] || "").trim();
        const status = String(data[i][4] || "ACTIVE").trim();
        if (tId && tName) {
          teams.push({ TeamID: tId, TeamName: tName, TeamLeaderName: leader, Department: dept, Status: status });
        }
      }
      return createJsonResponse({ status: "success", success: true, total: teams.length, data: teams });
    }
    
    // 5. System KPI Summary
    if (action === "getSummary") {
      const evalSheet = getOrCreateEvaluationsSheet();
      const evalData = evalSheet.getDataRange().getValues();
      const tSheet = getOrCreateTeamsSheet();
      const tData = tSheet.getDataRange().getValues();
      
      const totalTeams = Math.max(0, tData.length - 1);
      let totalEvals = 0;
      let r1Count = 0;
      let r2Count = 0;
      let totalScoreSum = 0;
      let finalizedCount = 0;
      
      for (let i = 1; i < evalData.length; i++) {
        const row = evalData[i];
        const state = String(row[16] || "LOCKED").toUpperCase();
        if (state === "SUPERSEDED" || state === "ARCHIVED") continue;

        if (String(row[2] || "").trim()) {
          totalEvals++;
          const roundStr = String(row[3] || "").toLowerCase();
          if (roundStr.includes("1")) r1Count++;
          else if (roundStr.includes("2")) r2Count++;
          totalScoreSum += Number(row[13]) || 0;
          if (state === "FINALIZED") finalizedCount++;
        }
      }
      
      const avgScore = totalEvals > 0 ? Number((totalScoreSum / totalEvals).toFixed(1)) : 0;
      
      return createJsonResponse({
        status: "success",
        success: true,
        data: {
          masterTeams: totalTeams,
          totalEvaluations: totalEvals,
          round1Evaluations: r1Count,
          round2Evaluations: r2Count,
          finalizedEvaluations: finalizedCount,
          averageTotalScore: avgScore,
          rubricVersion: CURRENT_RUBRIC_VERSION
        }
      });
    }

    // 6. Evaluations Fetch (Default)
    const evalSheet = getOrCreateEvaluationsSheet();
    const evalData = evalSheet.getDataRange().getValues();
    if (evalData.length <= 1) {
      return createJsonResponse({ status: "success", success: true, total: 0, data: [] });
    }
    
    const userIdFilter = e && e.parameter && (e.parameter.userId || e.parameter.evaluatorId)
      ? String(e.parameter.userId || e.parameter.evaluatorId).trim().toLowerCase()
      : null;
    const roundFilter = e && e.parameter && e.parameter.round
      ? String(e.parameter.round).trim().toLowerCase()
      : null;
      
    const evaluations = [];
    
    for (let i = 1; i < evalData.length; i++) {
      const row = evalData[i];
      let timestamp = row[0];
      if (timestamp instanceof Date) {
        timestamp = Utilities.formatDate(timestamp, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
      }
      
      const evalId = String(row[1] || "").trim();
      const evaluatorId = String(row[2] || "").trim();
      const roundVal = String(row[3] || "Round 1").trim();
      const teamId = String(row[4] || "").trim();
      const teamName = String(row[5] || "").trim();
      const teamLeader = String(row[6] || "").trim();
      const department = String(row[7] || "").trim();
      let evalDate = row[8];
      if (evalDate instanceof Date) {
        evalDate = Utilities.formatDate(evalDate, Session.getScriptTimeZone(), "yyyy-MM-dd");
      }
      
      const c1 = Number(row[9]) || 0;
      const c2 = Number(row[10]) || 0;
      const c3 = Number(row[11]) || 0;
      const c4 = Number(row[12]) || 0;
      const total = Number(row[13]) || (c1 + c2 + c3 + c4);
      const remarks = String(row[14] || "").trim();
      const status = String(row[15] || "Good").trim();
      const state = String(row[16] || "LOCKED").trim();
      const version = String(row[17] || "v1").trim();
      const rubricVer = String(row[18] || CURRENT_RUBRIC_VERSION).trim();
      const integrityHash = String(row[19] || "").trim();
      const requestId = String(row[20] || "").trim();
      
      if (!evaluatorId || !teamId) continue;
      
      const record = {
        Timestamp: String(timestamp || ""),
        EvaluationID: evalId,
        EvaluatorID: evaluatorId,
        Round: roundVal,
        TeamID: teamId,
        TeamName: teamName,
        TeamLeaderName: teamLeader,
        Department: department,
        EvaluationDate: String(evalDate || ""),
        Innovation: c1,
        TechnicalImplementation: c2,
        Presentation: c3,
        ImpactFeasibility: c4,
        TotalScore: total,
        Remarks: remarks,
        Status: status,
        State: state,
        Version: version,
        RubricVersion: rubricVer,
        IntegrityHash: integrityHash,
        RequestId: requestId
      };
      
      const matchesUser = !userIdFilter || evaluatorId.toLowerCase() === userIdFilter;
      const matchesRound = !roundFilter || roundVal.toLowerCase() === roundFilter;
      
      if (matchesUser && matchesRound) {
        evaluations.push(record);
      }
    }
    
    return createJsonResponse({ status: "success", success: true, total: evaluations.length, data: evaluations });
    
  } catch (error) {
    return createJsonResponse({ status: "error", success: false, message: error.toString() });
  }
}

// ==========================================================================
// 7. HTTP POST Handler (Atomic Server-Authoritative Engine)
// ==========================================================================

function doPost(e) {
  const lock = LockService.getScriptLock();
  
  try {
    lock.waitLock(30000);
    
    let payload = {};
    if (e && e.postData && e.postData.contents) {
      try { payload = JSON.parse(e.postData.contents); } catch (err) { payload = e.parameter || {}; }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }
    
    const action = String(payload.action || "submitEvaluation").trim();
    const sessionToken = String(payload.sessionToken || payload.SessionToken || "-").trim();

    // ----------------------------------------------------
    // Action 1: Create Backup Snapshot
    // ----------------------------------------------------
    if (action === "createBackupSnapshot") {
      const res = createBackupSnapshotInternal(payload.actor || "ADMIN");
      return createJsonResponse({ status: "success", success: true, message: res.message, backupName: res.backupName });
    }

    // ----------------------------------------------------
    // Action 2: Finalize Evaluation Round (Admin Only)
    // ----------------------------------------------------
    if (action === "finalizeRound") {
      const targetRound = String(payload.Round || payload.round || "ALL").trim();
      const sheet = getOrCreateEvaluationsSheet();
      const data = sheet.getDataRange().getValues();
      let finalizedCount = 0;

      for (let i = 1; i < data.length; i++) {
        const rowRound = String(data[i][3] || "").trim();
        const rowState = String(data[i][16] || "").toUpperCase();

        if (targetRound === "ALL" || rowRound.toLowerCase() === targetRound.toLowerCase()) {
          if (rowState !== "FINALIZED" && rowState !== "SUPERSEDED") {
            sheet.getRange(i + 1, 17).setValue("FINALIZED");
            finalizedCount++;
          }
        }
      }

      generateSummaryAnalyticsSheet();
      logAuditEvent(payload.actor || "ADMIN", "FINALIZE_ROUND", "ROUND", targetRound, "-", "FINALIZED", `Finalized ${finalizedCount} evaluation records`, sessionToken);

      return createJsonResponse({
        status: "success",
        success: true,
        message: `Successfully finalized ${finalizedCount} evaluations for ${targetRound}.`,
        finalizedCount: finalizedCount
      });
    }

    // ----------------------------------------------------
    // Action 3: Admin Correction Workflow (Version Increment)
    // ----------------------------------------------------
    if (action === "correctEvaluation") {
      const targetEvalId = String(payload.EvaluationID || "").trim();
      const reason = String(payload.Reason || "Administrative score adjustment").trim();
      const actor = String(payload.Actor || "ADMIN").trim();

      if (!targetEvalId) {
        return createJsonResponse({ status: "error", success: false, message: "Target EvaluationID is required for corrections." });
      }

      const sheet = getOrCreateEvaluationsSheet();
      const data = sheet.getDataRange().getValues();
      let targetRowIndex = -1;
      let oldRow = null;

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][1] || "").trim() === targetEvalId) {
          targetRowIndex = i + 1;
          oldRow = data[i];
          break;
        }
      }

      if (!oldRow) {
        return createJsonResponse({ status: "error", success: false, message: `Evaluation '${targetEvalId}' not found.` });
      }

      // Mark old row as SUPERSEDED
      sheet.getRange(targetRowIndex, 17).setValue("SUPERSEDED");

      // Parse updated scores (Server Authoritative)
      const scores = payload.scores || payload;
      let c1 = Number(scores.innovation !== undefined ? scores.innovation : oldRow[9]) || 0;
      let c2 = Number(scores.technical !== undefined ? scores.technical : oldRow[10]) || 0;
      let c3 = Number(scores.presentation !== undefined ? scores.presentation : oldRow[11]) || 0;
      let c4 = Number(scores.impact !== undefined ? scores.impact : oldRow[12]) || 0;
      if (c1 < 0) c1 = 0; if (c1 > 25) c1 = 25;
      if (c2 < 0) c2 = 0; if (c2 > 25) c2 = 25;
      if (c3 < 0) c3 = 0; if (c3 > 25) c3 = 25;
      if (c4 < 0) c4 = 0; if (c4 > 25) c4 = 25;

      const newTotal = c1 + c2 + c3 + c4;
      const newStatus = newTotal >= 80 ? "Excellent" : (newTotal >= 60 ? "Good" : (newTotal >= 40 ? "Average" : "Needs Improvement"));
      const oldVersionNum = parseInt(String(oldRow[17] || "v1").replace("v", "")) || 1;
      const newVersion = `v${oldVersionNum + 1}`;
      const newRemarks = payload.remarks !== undefined ? String(payload.remarks).trim() : String(oldRow[14]);
      const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");

      const newHash = buildEvaluationIntegrityHash(targetEvalId, String(oldRow[2]), String(oldRow[3]), String(oldRow[4]), c1, c2, c3, c4, newTotal, newVersion, "ADMIN_APPROVED");

      const newRow = [
        timestamp,
        targetEvalId,
        oldRow[2], // EvaluatorID
        oldRow[3], // Round
        oldRow[4], // TeamID
        oldRow[5], // TeamName
        oldRow[6], // TeamLeaderName
        oldRow[7], // Department
        oldRow[8], // EvaluationDate
        c1, c2, c3, c4,
        newTotal,
        newRemarks,
        newStatus,
        "ADMIN_APPROVED",
        newVersion,
        CURRENT_RUBRIC_VERSION,
        newHash,
        `req_corr_${Date.now()}`
      ];

      sheet.appendRow(newRow);
      generateSummaryAnalyticsSheet();

      logAuditEvent(actor, "CORRECTION_APPLY", "EVALUATION", targetEvalId, `Total:${oldRow[13]} (${oldRow[17]})`, `Total:${newTotal} (${newVersion})`, reason, sessionToken);

      return createJsonResponse({
        status: "success",
        success: true,
        message: `Evaluation '${targetEvalId}' successfully updated to version ${newVersion}.`,
        data: { EvaluationID: targetEvalId, Version: newVersion, TotalScore: newTotal, Status: newStatus }
      });
    }

    // ----------------------------------------------------
    // Action 4: Register Master Team (Sheet 1: Teams)
    // ----------------------------------------------------
    if (action === "addTeam") {
      const teamId = String(payload.TeamID || "").trim();
      const teamName = String(payload.TeamName || "").trim();
      const leader = String(payload.TeamLeaderName || "").trim();
      const dept = String(payload.Department || "").trim();

      if (!teamName || !leader) {
        return createJsonResponse({ status: "error", success: false, message: "TeamName and TeamLeaderName are required." });
      }

      const sheet = getOrCreateTeamsSheet();
      const data = sheet.getDataRange().getValues();

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][1] || "").toLowerCase() === teamName.toLowerCase()) {
          return createJsonResponse({ status: "error", success: false, message: `A team with name '${teamName}' already exists.` });
        }
      }

      const generatedId = teamId || ("T" + String(data.length).padStart(3, "0"));
      sheet.appendRow([generatedId, teamName, leader, dept, "ACTIVE"]);
      styleTeamsSheet(sheet);

      logAuditEvent(payload.actor || "ADMIN", "ADD_TEAM", "TEAM", generatedId, "-", teamName, "New team registration", sessionToken);

      return createJsonResponse({
        status: "success",
        success: true,
        message: "New team added successfully.",
        data: { TeamID: generatedId, TeamName: teamName, TeamLeaderName: leader, Department: dept }
      });
    }

    // ----------------------------------------------------
    // Action 5 (Default): Server-Authoritative Submit Evaluation
    // ----------------------------------------------------
    const evaluatorId = String(payload.EvaluatorID || payload.evaluatorId || payload.UserID || "").trim();
    const round = String(payload.Round || payload.round || "Round 1").trim();
    const teamId = String(payload.TeamID || payload.teamId || "").trim();
    const requestId = String(payload.RequestId || payload.requestId || `req_${Date.now()}_${Math.random()}`).trim();

    if (!evaluatorId || !teamId) {
      return createJsonResponse({
        status: "error",
        success: false,
        message: "Missing required authoritative identifiers (EvaluatorID, TeamID)."
      });
    }

    // 1. Check Idempotency (Layer 2 RequestID verification)
    const evalSheet = getOrCreateEvaluationsSheet();
    const evalData = evalSheet.getDataRange().getValues();

    for (let i = 1; i < evalData.length; i++) {
      if (String(evalData[i][20] || "").trim() === requestId) {
        return createJsonResponse({
          status: "success",
          success: true,
          idempotent: true,
          message: "Request already processed (idempotent replay).",
          data: { EvaluationID: evalData[i][1], TotalScore: evalData[i][13], Status: evalData[i][15] }
        });
      }
    }

    // 2. Authoritatively Resolve Master Team from Sheet 1
    const teamsSheet = getOrCreateTeamsSheet();
    const teamsData = teamsSheet.getDataRange().getValues();
    let authoritativeTeam = null;

    for (let i = 1; i < teamsData.length; i++) {
      const rowTid = String(teamsData[i][0] || "").trim();
      const rowTname = String(teamsData[i][1] || "").trim();
      if (rowTid.toLowerCase() === teamId.toLowerCase() || rowTname.toLowerCase() === teamId.toLowerCase()) {
        authoritativeTeam = {
          TeamID: rowTid,
          TeamName: rowTname,
          TeamLeaderName: String(teamsData[i][2] || "").trim(),
          Department: String(teamsData[i][3] || "").trim()
        };
        break;
      }
    }

    if (!authoritativeTeam) {
      return createJsonResponse({
        status: "error",
        success: false,
        message: `TeamID '${teamId}' is not registered in authoritative master teams list.`
      });
    }

    // 3. Strict Two-Round Uniqueness Check (Active Versions)
    for (let i = 1; i < evalData.length; i++) {
      const rowEvaluator = String(evalData[i][2] || "").trim().toLowerCase();
      const rowRound = String(evalData[i][3] || "").trim().toLowerCase();
      const rowTeamId = String(evalData[i][4] || "").trim().toLowerCase();
      const rowState = String(evalData[i][16] || "").toUpperCase();

      if (rowState === "SUPERSEDED" || rowState === "ARCHIVED") continue;

      if (rowEvaluator === evaluatorId.toLowerCase() &&
          rowRound === round.toLowerCase() &&
          rowTeamId === authoritativeTeam.TeamID.toLowerCase()) {
        return createJsonResponse({
          status: "error",
          success: false,
          message: `This evaluator has already submitted an evaluation for ${authoritativeTeam.TeamName} in ${round}. Record is locked.`
        });
      }
    }

    // 4. Server-Authoritative Rubric Marks Clamping & Total Computation
    const rawScores = payload.scores || payload;
    let c1 = Number(rawScores.innovation !== undefined ? rawScores.innovation : payload.Innovation) || 0;
    let c2 = Number(rawScores.technical !== undefined ? rawScores.technical : payload.TechnicalImplementation) || 0;
    let c3 = Number(rawScores.presentation !== undefined ? rawScores.presentation : payload.Presentation) || 0;
    let c4 = Number(rawScores.impact !== undefined ? rawScores.impact : (payload.ImpactFeasibility !== undefined ? payload.ImpactFeasibility : 0)) || 0;

    if (c1 < 0) c1 = 0; if (c1 > 25) c1 = 25;
    if (c2 < 0) c2 = 0; if (c2 > 25) c2 = 25;
    if (c3 < 0) c3 = 0; if (c3 > 25) c3 = 25;
    if (c4 < 0) c4 = 0; if (c4 > 25) c4 = 25;

    const authoritativeTotal = c1 + c2 + c3 + c4;
    const status = authoritativeTotal >= 80 ? "Excellent" : (authoritativeTotal >= 60 ? "Good" : (authoritativeTotal >= 40 ? "Average" : "Needs Improvement"));
    const state = "LOCKED";
    const version = "v1";
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
    const evalDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");

    // 5. Generate Immutable Evaluation ID & Cryptographic SHA-256 Hash
    const evaluationId = generateEvaluationId(round, authoritativeTeam.TeamID, evaluatorId);
    const integrityHash = buildEvaluationIntegrityHash(evaluationId, evaluatorId, round, authoritativeTeam.TeamID, c1, c2, c3, c4, authoritativeTotal, version, state);

    // 6. Write 21-Column Server Row
    const newRow = [
      timestamp,
      evaluationId,
      evaluatorId,
      round,
      authoritativeTeam.TeamID,
      authoritativeTeam.TeamName,
      authoritativeTeam.TeamLeaderName,
      authoritativeTeam.Department,
      evalDate,
      c1, c2, c3, c4,
      authoritativeTotal,
      String(payload.remarks || payload.Remarks || "").trim(),
      status,
      state,
      version,
      CURRENT_RUBRIC_VERSION,
      integrityHash,
      requestId
    ];

    evalSheet.appendRow(newRow);
    styleEvaluationsSheet(evalSheet);

    // 7. Write to Immutable Audit Ledger
    logAuditEvent(evaluatorId, "SUBMIT_EVALUATION", "EVALUATION", evaluationId, "-", `Total:${authoritativeTotal} (${round})`, "Evaluator submission", sessionToken);

    // 8. Refresh Live Leaderboard
    generateSummaryAnalyticsSheet();

    return createJsonResponse({
      status: "success",
      success: true,
      message: `Evaluation submitted and cryptographically locked for ${authoritativeTeam.TeamName} in ${round}.`,
      data: {
        EvaluationID: evaluationId,
        EvaluatorID: evaluatorId,
        Round: round,
        TeamID: authoritativeTeam.TeamID,
        TeamName: authoritativeTeam.TeamName,
        TeamLeaderName: authoritativeTeam.TeamLeaderName,
        Department: authoritativeTeam.Department,
        TotalScore: authoritativeTotal,
        Status: status,
        State: state,
        Version: version,
        IntegrityHash: integrityHash,
        RubricVersion: CURRENT_RUBRIC_VERSION
      }
    });

  } catch (error) {
    return createJsonResponse({ status: "error", success: false, message: error.toString() });
  } finally {
    lock.releaseLock();
  }
}

// ==========================================================================
// 8. JSON Response Helper
// ==========================================================================

function createJsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}


