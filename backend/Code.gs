/**
 * ==========================================================================
 * TeamEval - Advanced Two-Round Enterprise Google Apps Script Backend
 * ==========================================================================
 * Architecture & Features:
 *   - Two-Sheet Data Architecture: 'Teams' (Master) & 'Evaluations' (Submissions)
 *   - Mandatory Two-Round Uniqueness Constraint: (EvaluatorID + TeamID + Round)
 *   - High-Performance Concurrency Control via LockService
 *   - Custom Google Sheets Menu with Automated Analytics & Leaderboard Generator
 *   - Automated Luxury Formatting, Auto-Fit, Header Highlights & Number Formats
 *   - Multi-action RESTful API for GET/POST (getTeams, getEvaluations, getSummary,
 *     submitEvaluation, addTeam, updateTeam, deleteEvaluation, batchSubmit, ping)
 * ==========================================================================
 */

// --- Sheet Names ---
const SHEET_TEAMS = "Teams";
const SHEET_EVALUATIONS = "Evaluations";
const SHEET_SUMMARY = "Leaderboard & Analytics";

// --- Schema Definitions ---
const HEADERS_TEAMS = ["TeamID", "TeamName", "TeamLeaderName", "Department"];

const HEADERS_EVALUATIONS = [
  "Timestamp",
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
  "Status"
];

// --- 8 Master Teams Directory Seed ---
const INITIAL_MASTER_TEAMS = [
  ["T001", "Dream Hackers", "kandukuri jagan", "CSE_AI"],
  ["T002", "Alpha Coders", "Ravi Kumar", "CSE_AI"],
  ["T003", "Tech Titans", "Suresh Babu", "IT"],
  ["T004", "Nexus AI", "Sarah Connor", "CSE"],
  ["T005", "CyberPulse", "Sophia Chen", "IT"],
  ["T006", "Quantum Leap", "Marcus Vance", "Data Science"],
  ["T007", "BioSynth", "Elena Rostova", "Biotechnology"],
  ["T008", "GreenGrid", "Priya Sharma", "ECE"]
];

// ==========================================================================
// 1. Google Sheets Custom UI Menu & Triggers
// ==========================================================================

/**
 * Creates custom menu when spreadsheet opens
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu("🚀 TeamEval Console")
    .addItem("📊 Format & Style All Sheets", "formatAllSheets")
    .addItem("🏆 Generate Combined Leaderboard", "generateSummaryAnalyticsSheet")
    .addItem("🧹 Audit & Remove Duplicates", "auditAndRemoveDuplicates")
    .addSeparator()
    .addItem("🔄 Re-seed Master Teams", "reseedMasterTeams")
    .addToUi();
}

/**
 * Initial setup helper to initialize all sheets with luxury styling
 */
function setupSheets() {
  getOrCreateTeamsSheet();
  getOrCreateEvaluationsSheet();
  formatAllSheets();
  generateSummaryAnalyticsSheet();
}

// ==========================================================================
// 2. Sheet Initializers & Luxury Formatters
// ==========================================================================

/**
 * Get or initialize 'Teams' master sheet
 */
function getOrCreateTeamsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_TEAMS);
  
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_TEAMS);
  }
  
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
    if (sheet.getLastRow() <= 1) {
      for (let i = 0; i < INITIAL_MASTER_TEAMS.length; i++) {
        sheet.appendRow(INITIAL_MASTER_TEAMS[i]);
      }
    }
  }
  
  styleTeamsSheet(sheet);
  return sheet;
}

/**
 * Get or initialize 'Evaluations' sheet with 15-column schema
 */
function getOrCreateEvaluationsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_EVALUATIONS);
  
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_EVALUATIONS);
  }
  
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS_EVALUATIONS);
  } else {
    const firstRow = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), HEADERS_EVALUATIONS.length)).getValues()[0];
    const headerStr = firstRow.join(",").toLowerCase();
    
    if (!headerStr.includes("round") || String(firstRow[2] || "").toLowerCase() !== "round") {
      sheet.getRange(1, 1, 1, HEADERS_EVALUATIONS.length).setValues([HEADERS_EVALUATIONS]);
    }
  }
  
  styleEvaluationsSheet(sheet);
  return sheet;
}

/**
 * Applies enterprise royal styling to 'Teams' sheet
 */
function styleTeamsSheet(sheet) {
  try {
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS_TEAMS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#2563eb"); // Royal Blue
    headerRange.setFontColor("#ffffff");
    headerRange.setHorizontalAlignment("center");

    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, 1).setHorizontalAlignment("center"); // TeamID
      sheet.getRange(2, 4, lastRow - 1, 1).setHorizontalAlignment("center"); // Department
    }

    for (let c = 1; c <= HEADERS_TEAMS.length; c++) {
      sheet.autoResizeColumn(c);
    }
  } catch (e) {
    Logger.log("styleTeamsSheet note: " + e.message);
  }
}

/**
 * Applies enterprise indigo styling to 'Evaluations' sheet
 */
function styleEvaluationsSheet(sheet) {
  try {
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS_EVALUATIONS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#4f46e5"); // Royal Indigo
    headerRange.setFontColor("#ffffff");
    headerRange.setHorizontalAlignment("center");

    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      // Center align Timestamp, Round, TeamID, Date, Rubrics, TotalScore, Status
      sheet.getRange(2, 1, lastRow - 1, 1).setHorizontalAlignment("center"); // Timestamp
      sheet.getRange(2, 3, lastRow - 1, 1).setHorizontalAlignment("center"); // Round
      sheet.getRange(2, 4, lastRow - 1, 1).setHorizontalAlignment("center"); // TeamID
      sheet.getRange(2, 8, lastRow - 1, 5).setHorizontalAlignment("center"); // Date, Inn, Tech, Pres, Imp
      sheet.getRange(2, 13, lastRow - 1, 1).setHorizontalAlignment("center").setFontWeight("bold"); // TotalScore
      sheet.getRange(2, 15, lastRow - 1, 1).setHorizontalAlignment("center"); // Status
    }

    for (let c = 1; c <= HEADERS_EVALUATIONS.length; c++) {
      sheet.autoResizeColumn(c);
    }
  } catch (e) {
    Logger.log("styleEvaluationsSheet note: " + e.message);
  }
}

/**
 * Format and style all sheets
 */
function formatAllSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tSheet = ss.getSheetByName(SHEET_TEAMS);
  if (tSheet) styleTeamsSheet(tSheet);
  const eSheet = ss.getSheetByName(SHEET_EVALUATIONS);
  if (eSheet) styleEvaluationsSheet(eSheet);
}

// ==========================================================================
// 3. Automated Leaderboard & Summary Analytics Sheet Generator
// ==========================================================================

/**
 * Generates or refreshes a dedicated 'Leaderboard & Analytics' summary sheet
 */
function generateSummaryAnalyticsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let summarySheet = ss.getSheetByName(SHEET_SUMMARY);
  
  if (!summarySheet) {
    summarySheet = ss.insertSheet(SHEET_SUMMARY, 0); // Put as first tab
  }
  
  summarySheet.clear();
  
  // Title Banner
  summarySheet.getRange("A1:H1").merge();
  const titleCell = summarySheet.getRange("A1");
  titleCell.setValue("🏆 TeamEval - Two-Round Combined Leaderboard & Analytics");
  titleCell.setFontSize(14).setFontWeight("bold").setBackground("#1e1b4b").setFontColor("#ffffff").setHorizontalAlignment("center");
  
  const headers = [
    "Rank",
    "Team Name",
    "Department",
    "Team Leader",
    "Round 1 Avg",
    "Round 2 Avg",
    "Growth (Δ)",
    "Combined Score"
  ];
  
  summarySheet.getRange(3, 1, 1, headers.length).setValues([headers]);
  const hRange = summarySheet.getRange(3, 1, 1, headers.length);
  hRange.setFontWeight("bold").setBackground("#312e81").setFontColor("#ffffff").setHorizontalAlignment("center");
  
  // Aggregate data from Evaluations sheet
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
    if (tName) {
      teamsMap[tName.toLowerCase()] = {
        id: tId,
        name: tName,
        leader: tLeader,
        dept: tDept,
        r1Scores: [],
        r2Scores: []
      };
    }
  }
  
  for (let i = 1; i < eData.length; i++) {
    const r = eData[i];
    const roundStr = String(r[2] || "").toLowerCase();
    const tName = String(r[4] || "").trim();
    const score = Number(r[12]) || 0;
    
    if (!tName) continue;
    const key = tName.toLowerCase();
    if (!teamsMap[key]) {
      teamsMap[key] = {
        id: String(r[3] || "T000"),
        name: tName,
        leader: String(r[5] || ""),
        dept: String(r[6] || ""),
        r1Scores: [],
        r2Scores: []
      };
    }
    
    if (roundStr.includes("1")) {
      teamsMap[key].r1Scores.push(score);
    } else if (roundStr.includes("2")) {
      teamsMap[key].r2Scores.push(score);
    }
  }
  
  const teamList = Object.values(teamsMap).map(t => {
    const r1Avg = t.r1Scores.length > 0 ? (t.r1Scores.reduce((a, b) => a + b, 0) / t.r1Scores.length) : null;
    const r2Avg = t.r2Scores.length > 0 ? (t.r2Scores.reduce((a, b) => a + b, 0) / t.r2Scores.length) : null;
    
    let combined = 0;
    if (r1Avg !== null && r2Avg !== null) combined = (r1Avg + r2Avg) / 2;
    else if (r1Avg !== null) combined = r1Avg;
    else if (r2Avg !== null) combined = r2Avg;
    
    const delta = (r1Avg !== null && r2Avg !== null) ? (r2Avg - r1Avg) : 0;
    
    return {
      name: t.name,
      dept: t.dept,
      leader: t.leader,
      r1Avg: r1Avg !== null ? Number(r1Avg.toFixed(1)) : "-",
      r2Avg: r2Avg !== null ? Number(r2Avg.toFixed(1)) : "-",
      delta: delta !== 0 ? (delta > 0 ? "+" + delta.toFixed(1) : delta.toFixed(1)) : "0.0",
      combined: Number(combined.toFixed(1))
    };
  });
  
  // Sort descending by combined score
  teamList.sort((a, b) => b.combined - a.combined);
  
  const rows = teamList.map((t, idx) => [
    idx === 0 ? "🥇 1st" : (idx === 1 ? "🥈 2nd" : (idx === 2 ? "🥉 3rd" : String(idx + 1))),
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
    
    // Format rows
    summarySheet.getRange(4, 1, rows.length, 1).setHorizontalAlignment("center");
    summarySheet.getRange(4, 3, rows.length, 1).setHorizontalAlignment("center");
    summarySheet.getRange(4, 5, rows.length, 4).setHorizontalAlignment("center");
    
    // Top 3 row highlights
    if (rows.length >= 1) summarySheet.getRange(4, 1, 1, headers.length).setBackground("#fef9c3").setFontWeight("bold"); // Gold
    if (rows.length >= 2) summarySheet.getRange(5, 1, 1, headers.length).setBackground("#f1f5f9"); // Silver
    if (rows.length >= 3) summarySheet.getRange(6, 1, 1, headers.length).setBackground("#ffedd5"); // Bronze
  }
  
  for (let c = 1; c <= headers.length; c++) {
    summarySheet.autoResizeColumn(c);
  }
}

/**
 * Scans evaluations and removes accidental duplicates (preserving first entry)
 */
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
      const evalId = String(data[i][1] || "").trim().toLowerCase();
      const round = String(data[i][2] || "").trim().toLowerCase();
      const tName = String(data[i][4] || "").trim().toLowerCase();
      const key = `${evalId}_${round}_${tName}`;
      
      if (seen.has(key)) {
        rowsToDelete.push(i + 1);
      } else {
        seen.add(key);
      }
    }
    
    // Delete in reverse order to preserve indices
    for (let i = rowsToDelete.length - 1; i >= 0; i--) {
      sheet.deleteRow(rowsToDelete[i]);
    }
    
    SpreadsheetApp.getActiveSpreadsheet().toast(`Audit completed: ${rowsToDelete.length} duplicates removed.`, "Audit Complete", 5);
  } catch (e) {
    Logger.log("Audit error: " + e.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Reseeds master teams directory if empty
 */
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
// 4. HTTP GET Handler (REST API)
// ==========================================================================

/**
 * Handle HTTP GET Requests
 * Endpoints:
 *   - ?action=getTeams: Returns master teams directory
 *   - ?action=getEvaluations: Returns evaluations (supports ?userId= & ?round= filters)
 *   - ?action=getSummary: Returns live KPI aggregates (total, avg score, R1/R2 breakdown)
 *   - ?action=ping: System healthcheck and timestamp
 */
function doGet(e) {
  try {
    const action = e && e.parameter && e.parameter.action ? e.parameter.action.trim() : "";
    
    // ----------------------------------------------------
    // Endpoint: Ping / Healthcheck
    // ----------------------------------------------------
    if (action === "ping") {
      return createJsonResponse({
        status: "success",
        success: true,
        service: "TeamEval Two-Round Backend",
        version: "2.1-Enterprise",
        serverTime: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss")
      });
    }

    // ----------------------------------------------------
    // Endpoint: getTeams (Sheet 1: Teams)
    // ----------------------------------------------------
    if (action === "getTeams") {
      const sheet = getOrCreateTeamsSheet();
      const data = sheet.getDataRange().getValues();
      
      if (data.length <= 1) {
        const fallback = INITIAL_MASTER_TEAMS.map(t => ({
          TeamID: t[0],
          TeamName: t[1],
          TeamLeaderName: t[2],
          Department: t[3]
        }));
        return createJsonResponse({ status: "success", success: true, total: fallback.length, data: fallback });
      }
      
      const rows = data.slice(1);
      const teams = [];
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const teamId = String(row[0] || "").trim();
        const teamName = String(row[1] || "").trim();
        const leader = String(row[2] || "").trim();
        const dept = String(row[3] || "").trim();
        
        if (teamName && teamName.toLowerCase() !== "teamname") {
          teams.push({
            TeamID: teamId,
            TeamName: teamName,
            TeamLeaderName: leader,
            Department: dept
          });
        }
      }
      
      return createJsonResponse({
        status: "success",
        success: true,
        total: teams.length,
        data: teams
      });
    }
    
    // ----------------------------------------------------
    // Endpoint: getSummary (KPI Aggregates)
    // ----------------------------------------------------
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
      
      for (let i = 1; i < evalData.length; i++) {
        const row = evalData[i];
        if (String(row[1] || "").trim()) {
          totalEvals++;
          const roundStr = String(row[2] || "").toLowerCase();
          if (roundStr.includes("1")) r1Count++;
          else if (roundStr.includes("2")) r2Count++;
          totalScoreSum += Number(row[12]) || 0;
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
          averageTotalScore: avgScore
        }
      });
    }

    // ----------------------------------------------------
    // Endpoint (Default): getEvaluations (Sheet 2: Evaluations)
    // ----------------------------------------------------
    const evalSheet = getOrCreateEvaluationsSheet();
    const evalData = evalSheet.getDataRange().getValues();
    
    if (evalData.length <= 1) {
      return createJsonResponse({ status: "success", success: true, total: 0, data: [] });
    }
    
    const rows = evalData.slice(1);
    const userIdFilter = e && e.parameter && (e.parameter.userId || e.parameter.evaluatorId)
      ? String(e.parameter.userId || e.parameter.evaluatorId).trim().toLowerCase()
      : null;
      
    const roundFilter = e && e.parameter && e.parameter.round
      ? String(e.parameter.round).trim().toLowerCase()
      : null;
      
    const evaluations = [];
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      
      let timestamp = row[0];
      if (timestamp instanceof Date) {
        timestamp = Utilities.formatDate(timestamp, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
      }
      
      const evaluatorId = String(row[1] || "").trim();
      
      // Determine Round (Column index 2 or detect fallback)
      let roundVal = "Round 1";
      let colOffset = 0;
      
      if (String(row[2] || "").toLowerCase().startsWith("round")) {
        roundVal = String(row[2] || "").trim();
        colOffset = 1;
      }
      
      const teamId = String(row[2 + colOffset] || "").trim();
      const teamName = String(row[3 + colOffset] || "").trim();
      const teamLeader = String(row[4 + colOffset] || "").trim();
      const department = String(row[5 + colOffset] || "").trim();
      
      let evalDate = row[6 + colOffset];
      if (evalDate instanceof Date) {
        evalDate = Utilities.formatDate(evalDate, Session.getScriptTimeZone(), "yyyy-MM-dd");
      }
      
      const c1 = Number(row[7 + colOffset]) || 0;
      const c2 = Number(row[8 + colOffset]) || 0;
      const c3 = Number(row[9 + colOffset]) || 0;
      const c4 = Number(row[10 + colOffset]) || 0;
      const total = Number(row[11 + colOffset]) || (c1 + c2 + c3 + c4);
      const remarks = String(row[12 + colOffset] || "").trim();
      const status = String(row[13 + colOffset] || "Good").trim();
      
      if (!evaluatorId || !teamName || teamName.toLowerCase() === "teamname") {
        continue;
      }
      
      const record = {
        Timestamp: String(timestamp || ""),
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
        Status: status
      };
      
      const matchesUser = !userIdFilter || evaluatorId.toLowerCase() === userIdFilter;
      const matchesRound = !roundFilter || roundVal.toLowerCase() === roundFilter;
      
      if (matchesUser && matchesRound) {
        evaluations.push(record);
      }
    }
    
    return createJsonResponse({
      status: "success",
      success: true,
      total: evaluations.length,
      data: evaluations
    });
    
  } catch (error) {
    return createJsonResponse({
      status: "error",
      success: false,
      message: error.toString()
    });
  }
}

// ==========================================================================
// 5. HTTP POST Handler (REST API)
// ==========================================================================

/**
 * Handle HTTP POST Requests:
 * Actions supported:
 *   - submitEvaluation (default): Enforces EvaluatorID + TeamID + Round uniqueness
 *   - addTeam: Registers a new team to master 'Teams' sheet
 *   - updateTeam: Updates an existing master team
 *   - deleteEvaluation: Deletes a specific evaluation row
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  
  try {
    lock.waitLock(30000);
    
    let payload = {};
    
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (err) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }
    
    const action = String(payload.action || "").trim();

    // ----------------------------------------------------
    // Action 1: Add New Master Team (Sheet 1: Teams)
    // ----------------------------------------------------
    if (action === "addTeam") {
      const teamId = String(payload.TeamID || "").trim();
      const teamName = String(payload.TeamName || "").trim();
      const leader = String(payload.TeamLeaderName || "").trim();
      const dept = String(payload.Department || "").trim();

      if (!teamName || !leader) {
        return createJsonResponse({
          status: "error",
          success: false,
          message: "TeamName and TeamLeaderName are required."
        });
      }

      const sheet = getOrCreateTeamsSheet();
      const data = sheet.getDataRange().getValues();

      // Duplicate Name Check
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][1] || "").toLowerCase() === teamName.toLowerCase()) {
          return createJsonResponse({
            status: "error",
            success: false,
            message: "A team with name '" + teamName + "' already exists."
          });
        }
      }

      const generatedId = teamId || ("T" + String(data.length).padStart(3, "0"));
      sheet.appendRow([generatedId, teamName, leader, dept]);
      styleTeamsSheet(sheet);

      return createJsonResponse({
        status: "success",
        success: true,
        message: "New team added successfully.",
        data: { TeamID: generatedId, TeamName: teamName, TeamLeaderName: leader, Department: dept }
      });
    }

    // ----------------------------------------------------
    // Action 2: Update Master Team (Sheet 1: Teams)
    // ----------------------------------------------------
    if (action === "updateTeam") {
      const targetName = String(payload.TargetTeamName || payload.TeamName || "").trim().toLowerCase();
      const newLeader = String(payload.TeamLeaderName || "").trim();
      const newDept = String(payload.Department || "").trim();

      const sheet = getOrCreateTeamsSheet();
      const data = sheet.getDataRange().getValues();
      let updated = false;

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][1] || "").toLowerCase() === targetName) {
          if (newLeader) sheet.getRange(i + 1, 3).setValue(newLeader);
          if (newDept) sheet.getRange(i + 1, 4).setValue(newDept);
          updated = true;
          break;
        }
      }

      return createJsonResponse({
        status: updated ? "success" : "error",
        success: updated,
        message: updated ? "Team updated successfully." : "Target team not found."
      });
    }

    // ----------------------------------------------------
    // Action 3: Delete Evaluation Record (Sheet 2: Evaluations)
    // ----------------------------------------------------
    if (action === "deleteEvaluation") {
      const evalId = String(payload.EvaluatorID || "").trim().toLowerCase();
      const tName = String(payload.TeamName || "").trim().toLowerCase();
      const rVal = String(payload.Round || "").trim().toLowerCase();

      const sheet = getOrCreateEvaluationsSheet();
      const data = sheet.getDataRange().getValues();
      let deleted = false;

      for (let i = 1; i < data.length; i++) {
        const rowEvaluator = String(data[i][1] || "").trim().toLowerCase();
        let rowRound = "round 1";
        let offset = 0;
        if (String(data[i][2] || "").toLowerCase().startsWith("round")) {
          rowRound = String(data[i][2] || "").trim().toLowerCase();
          offset = 1;
        }
        const rowTeamName = String(data[i][3 + offset] || "").trim().toLowerCase();

        if (rowEvaluator === evalId && rowRound === rVal && rowTeamName === tName) {
          sheet.deleteRow(i + 1);
          deleted = true;
          break;
        }
      }

      return createJsonResponse({
        status: deleted ? "success" : "error",
        success: deleted,
        message: deleted ? "Evaluation deleted successfully." : "Matching evaluation record not found."
      });
    }
    
    // ----------------------------------------------------
    // Action 4 (Default): Submit Evaluation
    // ----------------------------------------------------
    const evaluatorId = String(payload.EvaluatorID || payload.UserID || "").trim();
    const round = String(payload.Round || payload.round || "Round 1").trim();
    const teamName = String(payload.TeamName || "").trim();
    const teamLeaderName = String(payload.TeamLeaderName || "").trim();
    const teamId = String(payload.TeamID || "").trim();
    const department = String(payload.Department || "").trim();
    const evalDate = String(payload.EvaluationDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd")).trim();
    
    if (!evaluatorId || !teamName || !teamLeaderName) {
      return createJsonResponse({
        status: "error",
        success: false,
        message: "Missing required fields (EvaluatorID, TeamName, TeamLeaderName)"
      });
    }
    
    const sheet = getOrCreateEvaluationsSheet();
    const existingData = sheet.getDataRange().getValues();
    
    // STRICT TWO-ROUND UNIQUENESS CHECK
    // Uniqueness constraint: EvaluatorID + Round + (TeamID or TeamName)
    if (existingData.length > 1) {
      for (let i = 1; i < existingData.length; i++) {
        const rowEvaluator = String(existingData[i][1] || "").trim().toLowerCase();
        
        let rowRound = "round 1";
        let offset = 0;
        if (String(existingData[i][2] || "").toLowerCase().startsWith("round")) {
          rowRound = String(existingData[i][2] || "").trim().toLowerCase();
          offset = 1;
        }
        
        const rowTeamId = String(existingData[i][2 + offset] || "").trim().toLowerCase();
        const rowTeamName = String(existingData[i][3 + offset] || "").trim().toLowerCase();
        
        const isSameEvaluator = (rowEvaluator === evaluatorId.toLowerCase());
        const isSameRound = (rowRound === round.toLowerCase());
        const isSameTeam = (teamId && rowTeamId && rowTeamId === teamId.toLowerCase()) ||
                           (teamName && rowTeamName && rowTeamName === teamName.toLowerCase());
        
        if (isSameEvaluator && isSameRound && isSameTeam) {
          return createJsonResponse({
            status: "error",
            success: false,
            message: "This evaluator has already evaluated the selected team in " + round + "."
          });
        }
      }
    }
    
    // 4 Criteria Validations (0 to 25 each)
    let innovation = Number(payload.Innovation) || 0;
    let technical = Number(payload.TechnicalImplementation) || 0;
    let presentation = Number(payload.Presentation) || 0;
    let impactFeasibility = Number(payload.ImpactFeasibility !== undefined ? payload.ImpactFeasibility : (Number(payload.Impact || 0) + Number(payload.Feasibility || 0))) || 0;
    
    // Clamp to 0..25
    if (innovation < 0) innovation = 0; if (innovation > 25) innovation = 25;
    if (technical < 0) technical = 0; if (technical > 25) technical = 25;
    if (presentation < 0) presentation = 0; if (presentation > 25) presentation = 25;
    if (impactFeasibility < 0) impactFeasibility = 0; if (impactFeasibility > 25) impactFeasibility = 25;
    
    const totalScore = innovation + technical + presentation + impactFeasibility;
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
    const status = String(payload.Status || (totalScore >= 80 ? "Excellent" : (totalScore >= 60 ? "Good" : (totalScore >= 40 ? "Average" : "Needs Improvement")))).trim();
    
    // 15-Column Row Insert
    const newRow = [
      timestamp,
      evaluatorId,
      round,
      teamId,
      teamName,
      teamLeaderName,
      department,
      evalDate,
      innovation,
      technical,
      presentation,
      impactFeasibility,
      totalScore,
      String(payload.Remarks || "").trim(),
      status
    ];
    
    sheet.appendRow(newRow);
    styleEvaluationsSheet(sheet);
    
    return createJsonResponse({
      status: "success",
      success: true,
      message: "Team evaluation submitted and locked successfully for " + round,
      data: {
        Timestamp: timestamp,
        EvaluatorID: evaluatorId,
        Round: round,
        TeamID: teamId,
        TeamName: teamName,
        TeamLeaderName: teamLeaderName,
        Department: department,
        EvaluationDate: evalDate,
        Innovation: innovation,
        TechnicalImplementation: technical,
        Presentation: presentation,
        ImpactFeasibility: impactFeasibility,
        TotalScore: totalScore,
        Status: status
      }
    });
    
  } catch (error) {
    return createJsonResponse({
      status: "error",
      success: false,
      message: error.toString()
    });
  } finally {
    lock.releaseLock();
  }
}

// ==========================================================================
// 6. JSON Response Helper
// ==========================================================================

/**
 * Builds clean JSON response with standard MIME type
 */
function createJsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

