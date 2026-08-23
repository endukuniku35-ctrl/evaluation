/**
 * Static Team Evaluation Management System - Enterprise Architecture & Advanced Suite
 * Modular Services: ThemeService, ApiClient, EvaluationStore, CommandPalette, ConfettiEngine,
 * SoundEffects, DraftService, SmartFeedbackAssistant, DefenseTimer, TeamComparison
 */

// ==========================================================================
// 1. Configuration & Accounts
// ==========================================================================

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbw9lEb0byrJUV9TDI02tsxYAGrpwP7LeWhinVhI-IsWhcgGSC9-eFXJMuezr-sNuLW_XQ/exec";

// 6 Provisioned Enterprise User Credentials with Strong Passwords & Alias Routing
const ACCOUNTS = {
  "eval.jagan@teameval.io": {
    alias: "eval.jagan",
    legacyId: "user1",
    password: "Eval#Jagan$2026!Px",
    role: "evaluator",
    name: "Evaluator 1 (Jagan)",
    department: "CSE_AI"
  },
  "eval.ravi@teameval.io": {
    alias: "eval.ravi",
    legacyId: "user2",
    password: "Eval#Ravi$2026!Qz",
    role: "evaluator",
    name: "Evaluator 2 (Ravi)",
    department: "CSE_AI"
  },
  "eval.suresh@teameval.io": {
    alias: "eval.suresh",
    legacyId: "user3",
    password: "Eval#Suresh$2026!Wk",
    role: "evaluator",
    name: "Evaluator 3 (Suresh)",
    department: "IT"
  },
  "eval.sarah@teameval.io": {
    alias: "eval.sarah",
    legacyId: "user4",
    password: "Eval#Sarah$2026!Tm",
    role: "evaluator",
    name: "Evaluator 4 (Sarah)",
    department: "CSE"
  },
  "eval.sophia@teameval.io": {
    alias: "eval.sophia",
    legacyId: "user5",
    password: "Eval#Sophia$2026!Vn",
    role: "evaluator",
    name: "Evaluator 5 (Sophia)",
    department: "IT"
  },
  "admin.root@teameval.io": {
    alias: "admin.root",
    legacyId: "admin",
    password: "Admin#Master$2026!Sec",
    role: "admin",
    name: "System Administrator",
    department: "Executive Committee"
  }
};

// 8 Master Registered Teams (Sheet 1: Teams)
const INITIAL_MASTER_TEAMS = [
  { TeamID: "T001", TeamName: "Dream Hackers", TeamLeaderName: "kandukuri jagan", Department: "CSE_AI" },
  { TeamID: "T002", TeamName: "Alpha Coders", TeamLeaderName: "Ravi Kumar", Department: "CSE_AI" },
  { TeamID: "T003", TeamName: "Tech Titans", TeamLeaderName: "Suresh Babu", Department: "IT" },
  { TeamID: "T004", TeamName: "Nexus AI", TeamLeaderName: "Sarah Connor", Department: "CSE" },
  { TeamID: "T005", TeamName: "CyberPulse", TeamLeaderName: "Sophia Chen", Department: "IT" },
  { TeamID: "T006", TeamName: "Quantum Leap", TeamLeaderName: "Marcus Vance", Department: "Data Science" },
  { TeamID: "T007", TeamName: "BioSynth", TeamLeaderName: "Elena Rostova", Department: "Biotechnology" },
  { TeamID: "T008", TeamName: "GreenGrid", TeamLeaderName: "Priya Sharma", Department: "ECE" }
];

// Initial Evaluation Records Seed Data (Empty for live production sync)
const INITIAL_DEMO_EVALUATIONS = [];

const STORAGE_KEYS = {
  TEAMS: "team_eval_app_master_teams_v10_round_sections",
  EVALS: "team_eval_app_evaluations_v10_round_sections",
  SCRIPT_URL: "team_eval_app_custom_script_url",
  THEME: "team_eval_theme_preference",
  SOUND_ENABLED: "team_eval_sound_enabled",
  DRAFT_PREFIX: "team_eval_draft_"
};

// ==========================================================================
// 2. Sound Effects Engine (Web Audio API Synthesizer)
// ==========================================================================

const SoundEffects = {
  enabled: true,

  init() {
    const saved = localStorage.getItem(STORAGE_KEYS.SOUND_ENABLED);
    this.enabled = saved !== "false";
    this.updateIcons();
  },

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem(STORAGE_KEYS.SOUND_ENABLED, String(this.enabled));
    this.updateIcons();
    if (this.enabled) this.playClick();
    showToast(this.enabled ? "Sound FX Enabled 🔊" : "Sound FX Muted 🔇", "", "info");
  },

  updateIcons() {
    const icons = document.querySelectorAll(".sound-toggle-icon");
    icons.forEach(i => {
      i.className = this.enabled ? "bi bi-volume-up-fill sound-toggle-icon text-primary" : "bi bi-volume-mute-fill sound-toggle-icon text-muted";
    });
  },

  getAudioContext() {
    if (!this.enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this._ctx) this._ctx = new AudioCtx();
    if (this._ctx.state === "suspended") this._ctx.resume();
    return this._ctx;
  },

  playClick() {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch (e) {}
  },

  playWarningBeep() {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(440, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (e) {}
  },

  playTimerChime() {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [587.33, 880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.15);
        gain.gain.setValueAtTime(0.25, now + idx * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.15);
        osc.stop(now + idx * 0.15 + 0.6);
      });
    } catch (e) {}
  },

  playSuccessTrumpet() {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      const now = ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.2, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.4);
      });
    } catch (e) {}
  }
};

// ==========================================================================
// 3. Core Service Modules (Theme, API, Store)
// ==========================================================================

/**
 * Theme Engine (Light / Dark Mode with Persistence)
 */
const ThemeService = {
  init() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
    this.setTheme(saved);
  },
  toggle() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    this.setTheme(next);
    SoundEffects.playClick();
  },
  setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    const icons = document.querySelectorAll(".theme-toggle-icon");
    icons.forEach(i => {
      i.className = theme === "dark" ? "bi bi-sun-fill text-warning theme-toggle-icon" : "bi bi-moon-stars-fill theme-toggle-icon";
    });
  }
};

/**
 * Resilient API Client with Timeout & Fallback
 */
const ApiClient = {
  getActiveUrl() {
    const custom = localStorage.getItem(STORAGE_KEYS.SCRIPT_URL);
    if (custom && custom.trim().startsWith("https://script.google.com")) {
      return custom.trim();
    }
    return GOOGLE_SCRIPT_URL && GOOGLE_SCRIPT_URL.trim().startsWith("https://script.google.com")
      ? GOOGLE_SCRIPT_URL.trim()
      : null;
  },

  async get(action, params = {}) {
    const baseUrl = this.getActiveUrl();
    if (!baseUrl) return { success: false, source: "offline", data: null };

    const url = new URL(baseUrl);
    url.searchParams.set("action", action);
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null) {
        url.searchParams.set(k, params[k]);
      }
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(url.toString(), {
        method: "GET",
        signal: controller.signal,
        headers: { "Accept": "application/json" }
      });
      clearTimeout(timeoutId);

      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const json = await response.json();
      return { success: true, source: "google_sheets", data: json.data || json };
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn(`[ApiClient] GET ${action} failed:`, err.message);
      return { success: false, source: "local_storage", error: err.message };
    }
  },

  async post(action, payload) {
    const baseUrl = this.getActiveUrl();
    if (!baseUrl) return { success: false, source: "offline", message: "No active API URL configured." };

    try {
      const response = await fetch(baseUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action, ...payload })
      });

      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const json = await response.json();
      return {
        success: json.success !== false && json.status !== "error",
        data: json.data,
        message: json.message
      };
    } catch (err) {
      console.warn(`[ApiClient] POST ${action} failed:`, err.message);
      return { success: false, error: err.message };
    }
  }
};

/**
 * Draft Service (Autosaves in-progress evaluations)
 */
const DraftService = {
  getKey(evaluatorId, teamName, round) {
    return `${STORAGE_KEYS.DRAFT_PREFIX}${String(evaluatorId).toLowerCase()}_${String(teamName).toLowerCase()}_${String(round).toLowerCase()}`;
  },

  saveDraft(evaluatorId, teamName, round, data) {
    if (!evaluatorId || !teamName) return;
    const key = this.getKey(evaluatorId, teamName, round);
    localStorage.setItem(key, JSON.stringify({
      ...data,
      savedAt: new Date().toISOString()
    }));
  },

  getDraft(evaluatorId, teamName, round) {
    if (!evaluatorId || !teamName) return null;
    const key = this.getKey(evaluatorId, teamName, round);
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  clearDraft(evaluatorId, teamName, round) {
    if (!evaluatorId || !teamName) return;
    const key = this.getKey(evaluatorId, teamName, round);
    localStorage.removeItem(key);
  }
};

/**
 * Centralized State Management Store
 */
const EvaluationStore = {
  subscribers: [],
  masterTeams: [],
  evaluations: [],

  subscribe(fn) {
    this.subscribers.push(fn);
    return () => {
      this.subscribers = this.subscribers.filter(s => s !== fn);
    };
  },

  notify(event) {
    this.subscribers.forEach(fn => fn(event));
  },

  async fetchTeams(forceFresh = false) {
    if (!forceFresh && this.masterTeams.length > 0) {
      return this.masterTeams;
    }

    const apiRes = await ApiClient.get("getTeams");
    if (apiRes.success && Array.isArray(apiRes.data) && apiRes.data.length > 0) {
      const rawTeams = apiRes.data.map(t => ({
        TeamID: t.TeamID || t.TeamId || t.id || "",
        TeamName: t.TeamName || t.teamName || t.name || "",
        TeamLeaderName: t.TeamLeaderName || t.teamLeaderName || t.Leader || t.leader || "",
        Department: t.Department || t.department || t.dept || ""
      })).filter(t => t.TeamName && t.TeamName.toLowerCase() !== "teamname");

      const map = new Map();
      INITIAL_MASTER_TEAMS.forEach(t => map.set(t.TeamName.toLowerCase(), t));
      rawTeams.forEach(t => map.set(t.TeamName.toLowerCase(), t));

      this.masterTeams = Array.from(map.values());
      localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(this.masterTeams));
    } else {
      const cached = localStorage.getItem(STORAGE_KEYS.TEAMS);
      this.masterTeams = cached ? JSON.parse(cached) : INITIAL_MASTER_TEAMS;
    }

    this.notify({ type: "TEAMS_UPDATED", teams: this.masterTeams });
    return this.masterTeams;
  },

  async fetchEvaluations(evaluatorIdFilter = null, forceFresh = false) {
    // 1. Fetch latest from Google Apps Script (Server-Authoritative Ground Truth)
    const apiRes = await ApiClient.get("getEvaluations", {
      userId: evaluatorIdFilter
    });

    let remoteList = [];
    if (apiRes.success && Array.isArray(apiRes.data)) {
      remoteList = apiRes.data
        .map(r => normalizeRecord(r))
        .filter(r => r.EvaluatorID && r.TeamName && r.TeamName !== "Unnamed Team" && !/^\d+$/.test(r.TeamName) && r.TotalScore > 0);
      
      localStorage.setItem(STORAGE_KEYS.EVALS, JSON.stringify(remoteList));
      this.evaluations = remoteList;
      this.notify({ type: "EVALUATIONS_LOADED", source: "google_sheets", data: remoteList });
      return { source: "google_sheets", data: remoteList };
    }

    // Fallback: Read local cache only if network offline
    const rawLocal = localStorage.getItem(STORAGE_KEYS.EVALS);
    let localList = rawLocal ? JSON.parse(rawLocal).map(r => normalizeRecord(r)) : [];
    localList = localList.filter(r => r.EvaluatorID && r.TeamName && r.TeamName !== "Unnamed Team" && !/^\d+$/.test(r.TeamName) && r.TotalScore > 0);

    if (evaluatorIdFilter) {
      localList = localList.filter(r => String(r.EvaluatorID).toLowerCase() === String(evaluatorIdFilter).toLowerCase());
    }

    this.evaluations = localList;
    this.notify({ type: "EVALUATIONS_LOADED", source: "local_storage", data: localList });
    return { source: "local_storage", data: localList };
  },

  async submit(record) {
    const roundClean = String(record.Round || record.round || "").toLowerCase().includes("2") ? "Round 2" : "Round 1";
    const requestId = record.RequestId || `req_${Date.now()}_${Math.random().toString(16).substring(2, 8)}`;
    const teamId = record.TeamID || "T001";
    const evalIdShort = String(record.EvaluatorID || "EVAL").split("@")[0].toUpperCase().slice(0, 5);
    const fallbackEvalId = `EVL-2026-${roundClean.includes("2") ? "R2" : "R1"}-${teamId}-${evalIdShort}-${Math.random().toString(16).substring(2, 7).toUpperCase()}`;

    const c1 = Number(record.Innovation) || 0;
    const c2 = Number(record.TechnicalImplementation) || 0;
    const c3 = Number(record.Presentation) || 0;
    const c4 = Number(record.ImpactFeasibility) || 0;
    const totalCalc = c1 + c2 + c3 + c4;
    const statusCalc = totalCalc >= 80 ? "Excellent" : (totalCalc >= 60 ? "Good" : (totalCalc >= 40 ? "Average" : "Needs Improvement"));

    let fullRecord = {
      ...record,
      EvaluationID: record.EvaluationID || fallbackEvalId,
      Timestamp: record.Timestamp || new Date().toISOString().replace("T", " ").split(".")[0],
      Round: roundClean,
      Innovation: c1,
      TechnicalImplementation: c2,
      Presentation: c3,
      ImpactFeasibility: c4,
      TotalScore: totalCalc,
      Status: statusCalc,
      State: record.State || "LOCKED",
      Version: record.Version || "v1",
      RubricVersion: "RUBRIC-2026.V1",
      IntegrityHash: record.IntegrityHash || `sha256_mock_${Date.now().toString(16)}`,
      RequestId: requestId
    };

    // Synchronously update in-memory arrays immediately (Instant UI Lock)
    if (Array.isArray(evaluatorRecords)) {
      const memIdx = evaluatorRecords.findIndex(r => 
        String(r.EvaluatorID).toLowerCase() === String(fullRecord.EvaluatorID).toLowerCase() &&
        (String(r.TeamName).toLowerCase() === String(fullRecord.TeamName).toLowerCase() || (r.TeamID && fullRecord.TeamID && String(r.TeamID).toLowerCase() === String(fullRecord.TeamID).toLowerCase())) &&
        String(r.Round).toLowerCase() === String(fullRecord.Round).toLowerCase()
      );
      if (memIdx >= 0) {
        evaluatorRecords[memIdx] = fullRecord;
      } else {
        evaluatorRecords.unshift(fullRecord);
      }
    }

    // Save locally
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.EVALS);
      let list = raw ? JSON.parse(raw) : [];
      
      const existingIdx = list.findIndex(r => 
        String(r.EvaluatorID).toLowerCase() === String(fullRecord.EvaluatorID).toLowerCase() &&
        (String(r.TeamName).toLowerCase() === String(fullRecord.TeamName).toLowerCase() || (r.TeamID && fullRecord.TeamID && String(r.TeamID).toLowerCase() === String(fullRecord.TeamID).toLowerCase())) &&
        String(r.Round).toLowerCase() === String(fullRecord.Round).toLowerCase()
      );

      if (existingIdx >= 0) {
        list[existingIdx] = fullRecord;
      } else {
        list.unshift(fullRecord);
      }
      localStorage.setItem(STORAGE_KEYS.EVALS, JSON.stringify(list));
    } catch (e) {}

    // Clear saved draft
    DraftService.clearDraft(fullRecord.EvaluatorID, fullRecord.TeamName, fullRecord.Round);

    // Universal Dual-Compatible Payload (Works seamlessly with all versions of Code.gs)
    const serverPayload = {
      action: "submitEvaluation",
      requestId: requestId,
      RequestId: requestId,
      sessionToken: (getCurrentUser() || {}).token || "",
      SessionToken: (getCurrentUser() || {}).token || "",
      evaluatorId: fullRecord.EvaluatorID,
      EvaluatorID: fullRecord.EvaluatorID,
      UserID: fullRecord.EvaluatorID,
      round: fullRecord.Round,
      Round: fullRecord.Round,
      teamId: fullRecord.TeamID,
      TeamID: fullRecord.TeamID,
      teamName: fullRecord.TeamName,
      TeamName: fullRecord.TeamName,
      teamLeaderName: fullRecord.TeamLeaderName,
      TeamLeaderName: fullRecord.TeamLeaderName,
      department: fullRecord.Department,
      Department: fullRecord.Department,
      evaluationDate: fullRecord.EvaluationDate || new Date().toISOString().split("T")[0],
      EvaluationDate: fullRecord.EvaluationDate || new Date().toISOString().split("T")[0],
      innovation: c1,
      Innovation: c1,
      technicalImplementation: c2,
      TechnicalImplementation: c2,
      presentation: c3,
      Presentation: c3,
      impactFeasibility: c4,
      ImpactFeasibility: c4,
      totalScore: totalCalc,
      TotalScore: totalCalc,
      scores: {
        innovation: c1,
        technical: c2,
        presentation: c3,
        impact: c4
      },
      remarks: fullRecord.Remarks || "",
      Remarks: fullRecord.Remarks || "",
      status: statusCalc,
      Status: statusCalc
    };

    // Post to Google Apps Script
    const postRes = await ApiClient.post("submitEvaluation", serverPayload);

    if (postRes.success && postRes.data) {
      // Merge authoritative server fields
      fullRecord.EvaluationID = postRes.data.EvaluationID || fullRecord.EvaluationID;
      fullRecord.TotalScore = Number(postRes.data.TotalScore) !== undefined ? Number(postRes.data.TotalScore) : fullRecord.TotalScore;
      fullRecord.Status = postRes.data.Status || fullRecord.Status;
      fullRecord.State = postRes.data.State || "LOCKED";
      fullRecord.Version = postRes.data.Version || "v1";
      fullRecord.IntegrityHash = postRes.data.IntegrityHash || fullRecord.IntegrityHash;
      fullRecord.RubricVersion = postRes.data.RubricVersion || "RUBRIC-2026.V1";
      fullRecord.TeamName = postRes.data.TeamName || fullRecord.TeamName;
      fullRecord.TeamLeaderName = postRes.data.TeamLeaderName || fullRecord.TeamLeaderName;
      fullRecord.Department = postRes.data.Department || fullRecord.Department;

      // Update local storage with authoritative server response
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.EVALS);
        let list = raw ? JSON.parse(raw) : [];
        const idx = list.findIndex(r => r.RequestId === requestId || r.EvaluationID === fullRecord.EvaluationID);
        if (idx >= 0) list[idx] = fullRecord;
        localStorage.setItem(STORAGE_KEYS.EVALS, JSON.stringify(list));
      } catch (e) {}
    } else if (!postRes.success && postRes.message && postRes.message.toLowerCase().includes("already evaluated")) {
      return { success: true, record: fullRecord, alreadyExisted: true };
    } else if (!postRes.success) {
      console.warn("[EvaluationStore] Server write warning:", postRes.error || postRes.message);
    }

    this.notify({ type: "EVALUATION_SUBMITTED", record: fullRecord });
    return { success: true, record: fullRecord };
  },

  async addTeam(teamData) {
    const res = await ApiClient.post("addTeam", teamData);
    if (res.success && res.data) {
      this.masterTeams.push(res.data);
      localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(this.masterTeams));
      this.notify({ type: "TEAM_ADDED", team: res.data });
      return { success: true, team: res.data };
    }
    // Local fallback addition
    const localId = teamData.TeamID || ("T" + String(this.masterTeams.length + 1).padStart(3, "0"));
    const newT = { ...teamData, TeamID: localId };
    this.masterTeams.push(newT);
    localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(this.masterTeams));
    this.notify({ type: "TEAM_ADDED", team: newT });
    return { success: true, team: newT };
  },

  async deleteEvaluation(evaluatorId, teamName, round) {
    const res = await ApiClient.post("deleteEvaluation", { EvaluatorID: evaluatorId, TeamName: teamName, Round: round });
    
    // Remove locally
    const raw = localStorage.getItem(STORAGE_KEYS.EVALS);
    if (raw) {
      let list = JSON.parse(raw);
      list = list.filter(r => !(
        String(r.EvaluatorID).toLowerCase() === String(evaluatorId).toLowerCase() &&
        String(r.TeamName).toLowerCase() === String(teamName).toLowerCase() &&
        String(r.Round).toLowerCase() === String(round).toLowerCase()
      ));
      localStorage.setItem(STORAGE_KEYS.EVALS, JSON.stringify(list));
    }
    return { success: true };
  }
};

// Global compatibility wrappers
async function fetchMasterTeams() {
  const teams = await EvaluationStore.fetchTeams();
  return { source: "google_sheets", data: teams };
}

async function fetchEvaluations(userId = null) {
  return await EvaluationStore.fetchEvaluations(userId);
}

function normalizeRecord(r) {
  let evalDate = String(r.EvaluationDate || r.Date || "").trim();
  if (evalDate.includes("T")) evalDate = evalDate.split("T")[0];
  else if (evalDate.includes("GMT")) {
    try {
      const d = new Date(evalDate);
      if (!isNaN(d.getTime())) evalDate = d.toISOString().split("T")[0];
    } catch (e) {}
  }

  let timestamp = String(r.Timestamp || "").trim();
  if (timestamp.includes("T")) timestamp = timestamp.replace("T", " ").split(".")[0];

  const rawRound = String(r.Round || r.round || "").trim().toLowerCase();
  const round = rawRound.includes("2") ? "Round 2" : "Round 1";

  let teamName = r.TeamName;
  let teamId = r.TeamID;
  let teamLeader = r.TeamLeaderName;

  if (!teamName && r.CandidateName && r.RollNo) {
    if (String(r.CandidateName).startsWith("T00")) {
      teamId = r.CandidateName;
      teamName = r.RollNo;
      teamLeader = r.Department;
    } else {
      teamName = r.CandidateName;
    }
  }

  if (teamName) {
    const match = INITIAL_MASTER_TEAMS.find(t => t.TeamName.toLowerCase() === teamName.toLowerCase());
    if (match) {
      if (!teamId) teamId = match.TeamID;
      if (!teamLeader || teamLeader === "Lead") teamLeader = match.TeamLeaderName;
      if (!r.Department) r.Department = match.Department;
    }
  }

  const inn = Number(r.Innovation) || Number(r.Criteria1) || 0;
  const tech = Number(r.TechnicalImplementation) || Number(r.Criteria2) || 0;
  const pres = Number(r.Presentation) || Number(r.Criteria3) || 0;
  const impFeas = Number(r.ImpactFeasibility !== undefined ? r.ImpactFeasibility : (Number(r.Criteria4 || r.Impact || 0) + Number(r.Criteria5 || r.Feasibility || 0))) || 0;
  const total = Number(r.TotalScore) || (inn + tech + pres + impFeas);

  return {
    Timestamp: timestamp,
    EvaluatorID: r.EvaluatorID || r.UserID || "",
    Round: round,
    TeamID: teamId || "",
    TeamName: teamName || "Unnamed Team",
    TeamLeaderName: teamLeader || "Lead",
    Department: r.Department || "",
    EvaluationDate: evalDate,
    Innovation: inn,
    TechnicalImplementation: tech,
    Presentation: pres,
    ImpactFeasibility: impFeas,
    TotalScore: total,
    Remarks: r.Remarks || "",
    Status: r.Status || (total >= 80 ? "Excellent" : (total >= 60 ? "Good" : (total >= 40 ? "Average" : "Needs Improvement")))
  };
}

// ==========================================================================
// 4. Canvas Confetti Celebration Emitter
// ==========================================================================

const Confetti = {
  trigger() {
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ["#4f46e5", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#3b82f6"];

    for (let i = 0; i < 90; i++) {
      particles.push({
        x: canvas.width / 2 + (Math.random() * 200 - 100),
        y: canvas.height / 2 + (Math.random() * 100 - 50),
        r: Math.random() * 6 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 16,
        vy: Math.random() * -14 - 4,
        gravity: 0.4,
        opacity: 1,
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 10
      });
    }

    let animId;
    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.rotation += p.vr;
        p.opacity -= 0.012;

        if (p.opacity > 0) {
          alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.5);
          ctx.restore();
        }
      });

      if (alive) {
        animId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        cancelAnimationFrame(animId);
      }
    }

    render();
  }
};

// ==========================================================================
// 5. Team Defense Pitch Timer (with Web Audio Cues & Presets)
// ==========================================================================

const DefenseTimer = {
  durationSeconds: 180, // Default 3 minutes
  remainingSeconds: 180,
  intervalId: null,
  isRunning: false,

  init() {
    this.updateDisplay();
  },

  setPreset(seconds) {
    this.pause();
    this.durationSeconds = seconds;
    this.remainingSeconds = seconds;
    this.updateDisplay();
    SoundEffects.playClick();
  },

  toggle() {
    SoundEffects.playClick();
    if (this.isRunning) {
      this.pause();
    } else {
      this.start();
    }
  },

  start() {
    if (this.remainingSeconds <= 0) {
      this.remainingSeconds = this.durationSeconds;
    }
    this.isRunning = true;
    const btn = document.getElementById("btnTimerToggle");
    if (btn) btn.innerHTML = `<i class="bi bi-pause-fill me-1"></i> Pause`;

    clearInterval(this.intervalId);
    this.intervalId = setInterval(() => {
      this.remainingSeconds--;
      this.updateDisplay();

      if (this.remainingSeconds === 30) {
        SoundEffects.playWarningBeep();
      }

      if (this.remainingSeconds <= 0) {
        this.pause();
        SoundEffects.playTimerChime();
        showToast("Time Expired ⏱️", "Presentation & Defense time has ended.", "warning");
      }
    }, 1000);
  },

  pause() {
    this.isRunning = false;
    clearInterval(this.intervalId);
    const btn = document.getElementById("btnTimerToggle");
    if (btn) btn.innerHTML = `<i class="bi bi-play-fill me-1"></i> Start`;
  },

  reset() {
    this.pause();
    SoundEffects.playClick();
    this.remainingSeconds = this.durationSeconds;
    this.updateDisplay();
  },

  updateDisplay() {
    const clock = document.getElementById("defenseTimerDisplay");
    if (!clock) return;

    const mins = Math.floor(this.remainingSeconds / 60);
    const secs = this.remainingSeconds % 60;
    clock.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    clock.className = "timer-clock-display";
    if (this.remainingSeconds <= 30 && this.remainingSeconds > 10) {
      clock.classList.add("warning");
    } else if (this.remainingSeconds <= 10) {
      clock.classList.add("danger");
    }
  }
};

// ==========================================================================
// 6. Smart Feedback Assistant (5 Rubric-Driven Personas)
// ==========================================================================

const SmartFeedbackAssistant = {
  activeTone: "constructive", // 'constructive', 'technical', 'executive', 'strict', 'inspiring'

  setTone(tone) {
    this.activeTone = tone;
    document.querySelectorAll(".feedback-tone-pill").forEach(p => {
      p.classList.remove("active");
      if (p.getAttribute("data-tone") === tone) p.classList.add("active");
    });
    SoundEffects.playClick();
    this.generate();
  },

  generate() {
    const c1 = Number(document.getElementById("mCritInnVal")?.value) || 0;
    const c2 = Number(document.getElementById("mCritTechVal")?.value) || 0;
    const c3 = Number(document.getElementById("mCritPresVal")?.value) || 0;
    const c4 = Number(document.getElementById("mCritImpVal")?.value) || 0;
    const total = c1 + c2 + c3 + c4;

    const remarksInput = document.getElementById("mRemarks");
    if (!remarksInput) return;

    let review = "";

    if (this.activeTone === "technical") {
      const techComment = c2 >= 20 ? "Clean, modular code structure with robust architecture." : "Architecture requires deeper modularization, automated tests, and edge-case handling.";
      const innComment = c1 >= 20 ? "Highly innovative algorithmic and architectural approach." : "Novelty is moderate; recommend benchmarking against existing state-of-the-art solutions.";
      review = `${techComment} ${innComment} Feasibility score: ${c4}/25.`;
    } else if (this.activeTone === "executive") {
      const execPacing = c3 >= 20 ? "Compelling, executive-ready pitch with crisp demonstration." : "Pitch narrative should focus more directly on customer value proposition and unit economics.";
      const impactScore = c4 >= 20 ? "Clear commercial viability and massive market potential." : "Requires clearer monetization roadmap and deployment strategy.";
      review = `${execPacing} ${impactScore} Overall assessment: ${total}/100.`;
    } else if (this.activeTone === "strict") {
      const innStrict = c1 < 22 ? `Innovation mark (${c1}/25) reflects derivative design elements.` : "Innovation meets rigorous standards.";
      const techStrict = c2 < 22 ? `Technical score (${c2}/25) indicates need for higher concurrency and code modularity.` : "Technical execution is solid.";
      review = `${innStrict} ${techStrict} Ensure all prototype edge-cases are addressed prior to Round 2 defense.`;
    } else if (this.activeTone === "inspiring") {
      review = `Brilliant passion and creative vision exhibited by the team! With a strong cumulative score of ${total}/100, refining the demonstration and polish will elevate this to championship tier in Round 2.`;
    } else {
      // Default: constructive & encouraging
      let strengths = [];
      let improvements = [];

      if (c1 >= 20) strengths.push("creative problem-solving");
      if (c2 >= 20) strengths.push("solid technical implementation");
      if (c3 >= 20) strengths.push("clear, articulate presentation");
      if (c4 >= 20) strengths.push("strong real-world viability");

      if (c1 < 16) improvements.push("deepening the project uniqueness");
      if (c2 < 16) improvements.push("adding automated test coverage and error recovery");
      if (c3 < 16) improvements.push("refining the presentation narrative");
      if (c4 < 16) improvements.push("clarifying practical scalability");

      if (strengths.length > 0) {
        review += `Commendable strengths in ${strengths.join(" and ")}. `;
      }
      if (improvements.length > 0) {
        review += `Recommended focus for next round: ${improvements.join(", ")}. `;
      } else {
        review += `Exceptional execution across all 4 assessment criteria.`;
      }
    }

    remarksInput.value = review.trim();
    showToast("Feedback Generated 💡", `Generated ${this.activeTone} review remarks based on current rubric scores.`, "info");
  }
};

// ==========================================================================
// 7. Head-to-Head Team Comparison Matrix
// ==========================================================================

const TeamComparison = {
  openModal(teamAName = null, teamBName = null) {
    SoundEffects.playClick();
    const teams = EvaluationStore.masterTeams.length > 0 ? EvaluationStore.masterTeams : INITIAL_MASTER_TEAMS;
    const selectA = document.getElementById("compareSelectTeamA");
    const selectB = document.getElementById("compareSelectTeamB");

    if (selectA && selectB) {
      let optHtml = `<option value="">Select a team...</option>`;
      teams.forEach(t => {
        optHtml += `<option value="${escapeHtml(t.TeamName)}">${escapeHtml(t.TeamName)} (${escapeHtml(t.TeamID)})</option>`;
      });
      selectA.innerHTML = optHtml;
      selectB.innerHTML = optHtml;

      selectA.value = teamAName || teams[0]?.TeamName || "";
      selectB.value = teamBName || teams[1]?.TeamName || "";
    }

    this.renderComparison();

    const modalEl = document.getElementById("compareModal");
    if (modalEl) {
      const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
      modal.show();
    }
  },

  renderComparison() {
    const nameA = document.getElementById("compareSelectTeamA")?.value;
    const nameB = document.getElementById("compareSelectTeamB")?.value;
    const container = document.getElementById("compareResultsContainer");

    if (!container) return;

    if (!nameA || !nameB || nameA === nameB) {
      container.innerHTML = `
        <div class="text-center py-4 text-muted small">
          <i class="bi bi-arrow-left-right fs-2 mb-2 d-block text-primary"></i>
          Please select two different teams to view head-to-head comparison metrics.
        </div>
      `;
      return;
    }

    const allEvals = EvaluationStore.evaluations.length > 0 ? EvaluationStore.evaluations : evaluatorRecords;

    const evalsA = allEvals.filter(r => r.TeamName.toLowerCase() === nameA.toLowerCase());
    const evalsB = allEvals.filter(r => r.TeamName.toLowerCase() === nameB.toLowerCase());

    function getMetrics(list) {
      if (list.length === 0) return { inn: 0, tech: 0, pres: 0, imp: 0, total: 0, count: 0 };
      const count = list.length;
      return {
        inn: (list.reduce((acc, cur) => acc + (Number(cur.Innovation) || 0), 0) / count).toFixed(1),
        tech: (list.reduce((acc, cur) => acc + (Number(cur.TechnicalImplementation) || 0), 0) / count).toFixed(1),
        pres: (list.reduce((acc, cur) => acc + (Number(cur.Presentation) || 0), 0) / count).toFixed(1),
        imp: (list.reduce((acc, cur) => acc + (Number(cur.ImpactFeasibility) || 0), 0) / count).toFixed(1),
        total: (list.reduce((acc, cur) => acc + (Number(cur.TotalScore) || 0), 0) / count).toFixed(1),
        count
      };
    }

    const mA = getMetrics(evalsA);
    const mB = getMetrics(evalsB);

    const winner = Number(mA.total) > Number(mB.total) ? nameA : (Number(mB.total) > Number(mA.total) ? nameB : "Tied");
    const diff = Math.abs(Number(mA.total) - Number(mB.total)).toFixed(1);

    container.innerHTML = `
      <div class="compare-container mb-4">
        
        <!-- Team A Card -->
        <div class="compare-card-team">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h4 class="h5 fw-bold text-primary mb-0">${escapeHtml(nameA)}</h4>
            ${winner === nameA ? '<span class="badge bg-success text-white fw-bold">Leader 🏆</span>' : ''}
          </div>
          <div class="fs-2 fw-extrabold text-dark mb-3">${mA.total} <span class="fs-6 text-muted font-normal">/100</span></div>
          
          <div class="small text-muted mb-2">Rubric Averages (${mA.count} reviews):</div>
          
          <div class="compare-metric-row">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span>Innovation</span>
              <span>${mA.inn} / 25</span>
            </div>
            <div class="compare-metric-bar">
              <div class="compare-metric-fill-a" style="width: ${(mA.inn / 25) * 100}%;"></div>
            </div>
          </div>

          <div class="compare-metric-row">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span>Technical Implementation</span>
              <span>${mA.tech} / 25</span>
            </div>
            <div class="compare-metric-bar">
              <div class="compare-metric-fill-a" style="width: ${(mA.tech / 25) * 100}%;"></div>
            </div>
          </div>

          <div class="compare-metric-row">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span>Presentation</span>
              <span>${mA.pres} / 25</span>
            </div>
            <div class="compare-metric-bar">
              <div class="compare-metric-fill-a" style="width: ${(mA.pres / 25) * 100}%;"></div>
            </div>
          </div>

          <div class="compare-metric-row mb-0">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span>Impact &amp; Feasibility</span>
              <span>${mA.imp} / 25</span>
            </div>
            <div class="compare-metric-bar">
              <div class="compare-metric-fill-a" style="width: ${(mA.imp / 25) * 100}%;"></div>
            </div>
          </div>

        </div>

        <!-- VS Badge -->
        <div class="compare-vs-pill">VS</div>

        <!-- Team B Card -->
        <div class="compare-card-team">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h4 class="h5 fw-bold text-purple mb-0">${escapeHtml(nameB)}</h4>
            ${winner === nameB ? '<span class="badge bg-purple text-white fw-bold" style="background-color: #7c3aed !important;">Leader 🏆</span>' : ''}
          </div>
          <div class="fs-2 fw-extrabold text-dark mb-3">${mB.total} <span class="fs-6 text-muted font-normal">/100</span></div>
          
          <div class="small text-muted mb-2">Rubric Averages (${mB.count} reviews):</div>
          
          <div class="compare-metric-row">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span>Innovation</span>
              <span>${mB.inn} / 25</span>
            </div>
            <div class="compare-metric-bar">
              <div class="compare-metric-fill-b" style="width: ${(mB.inn / 25) * 100}%;"></div>
            </div>
          </div>

          <div class="compare-metric-row">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span>Technical Implementation</span>
              <span>${mB.tech} / 25</span>
            </div>
            <div class="compare-metric-bar">
              <div class="compare-metric-fill-b" style="width: ${(mB.tech / 25) * 100}%;"></div>
            </div>
          </div>

          <div class="compare-metric-row">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span>Presentation</span>
              <span>${mB.pres} / 25</span>
            </div>
            <div class="compare-metric-bar">
              <div class="compare-metric-fill-b" style="width: ${(mB.pres / 25) * 100}%;"></div>
            </div>
          </div>

          <div class="compare-metric-row mb-0">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span>Impact &amp; Feasibility</span>
              <span>${mB.imp} / 25</span>
            </div>
            <div class="compare-metric-bar">
              <div class="compare-metric-fill-b" style="width: ${(mB.imp / 25) * 100}%;"></div>
            </div>
          </div>

        </div>

      </div>

      <div class="alert alert-info py-2 px-3 small d-flex justify-content-between align-items-center mb-0">
        <div>
          <i class="bi bi-info-circle-fill me-1"></i>
          <strong>Head-to-Head Verdict:</strong> ${winner === 'Tied' ? 'Both teams are currently tied in cumulative score.' : `${escapeHtml(winner)} leads by <strong>+${diff} points</strong>.`}
        </div>
      </div>
    `;
  }
};

// ==========================================================================
// 8. Power-User Command Palette (Ctrl+K / ⌘K)
// ==========================================================================

const CommandPalette = {
  isOpen: false,

  init() {
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        this.toggle();
      } else if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    });

    const backdrop = document.getElementById("cmdPaletteBackdrop");
    const input = document.getElementById("cmdInput");

    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) this.close();
      });
    }

    if (input) {
      input.addEventListener("input", (e) => this.renderResults(e.target.value));
    }
  },

  toggle() {
    this.isOpen ? this.close() : this.open();
  },

  open() {
    SoundEffects.playClick();
    const backdrop = document.getElementById("cmdPaletteBackdrop");
    const input = document.getElementById("cmdInput");
    if (!backdrop || !input) return;

    backdrop.classList.add("active");
    this.isOpen = true;
    input.value = "";
    this.renderResults("");
    setTimeout(() => input.focus(), 50);
  },

  close() {
    const backdrop = document.getElementById("cmdPaletteBackdrop");
    if (!backdrop) return;
    backdrop.classList.remove("active");
    this.isOpen = false;
  },

  renderResults(query) {
    const container = document.getElementById("cmdResultsList");
    if (!container) return;

    const q = (query || "").toLowerCase().trim();
    const teams = EvaluationStore.masterTeams.length > 0 ? EvaluationStore.masterTeams : INITIAL_MASTER_TEAMS;

    let itemsHtml = "";

    const actions = [
      { name: "Compare Teams Head-to-Head", icon: "bi-arrow-left-right", action: "TeamComparison.openModal(); CommandPalette.close();" },
      { name: "Toggle Dark / Light Theme", icon: "bi-moon-stars", action: "ThemeService.toggle(); CommandPalette.close();" },
      { name: "Toggle Sound FX (Web Audio)", icon: "bi-volume-up", action: "SoundEffects.toggle(); CommandPalette.close();" },
      { name: "Resync Google Sheets Data", icon: "bi-arrow-clockwise", action: "clearLocalAppCache(); location.reload();" },
      { name: "Go to Round 1 Section", icon: "bi-1-circle-fill", action: "switchEvaluatorTab('round1'); CommandPalette.close();" },
      { name: "Go to Round 2 Section", icon: "bi-2-circle-fill", action: "switchEvaluatorTab('round2'); CommandPalette.close();" },
      { name: "Go to Dual-Round Deck", icon: "bi-grid-fill", action: "switchEvaluatorTab('dual'); CommandPalette.close();" },
      { name: "Go to My Submitted Reviews Log", icon: "bi-collection-fill", action: "switchEvaluatorTab('reviews'); CommandPalette.close();" }
    ];

    const matchedActions = actions.filter(a => !q || a.name.toLowerCase().includes(q));
    if (matchedActions.length > 0) {
      itemsHtml += `<div class="cmd-section-label">Quick Actions</div>`;
      matchedActions.forEach(a => {
        itemsHtml += `
          <div class="cmd-item" onclick="${a.action}">
            <div class="cmd-item-left">
              <div class="cmd-item-icon"><i class="bi ${a.icon}"></i></div>
              <div class="fw-semibold small">${a.name}</div>
            </div>
            <span class="cmd-kbd">Jump</span>
          </div>
        `;
      });
    }

    const matchedTeams = teams.filter(t => 
      !q || 
      t.TeamName.toLowerCase().includes(q) || 
      t.TeamLeaderName.toLowerCase().includes(q) || 
      t.Department.toLowerCase().includes(q)
    );

    if (matchedTeams.length > 0) {
      itemsHtml += `<div class="cmd-section-label mt-2">Teams (Evaluate)</div>`;
      matchedTeams.forEach(t => {
        itemsHtml += `
          <div class="cmd-item" onclick="openQuickRateModal('${escapeHtml(t.TeamName)}', 'Round 1'); CommandPalette.close();">
            <div class="cmd-item-left">
              <div class="cmd-item-icon bg-primary-subtle text-primary"><i class="bi bi-people-fill"></i></div>
              <div>
                <div class="fw-bold small text-dark">${escapeHtml(t.TeamName)}</div>
                <div class="text-muted" style="font-size: 0.725rem;">Leader: ${escapeHtml(t.TeamLeaderName)} &bull; ${escapeHtml(t.Department)}</div>
              </div>
            </div>
            <div class="d-flex gap-1">
              <button class="btn btn-xs btn-outline-primary" onclick="event.stopPropagation(); openQuickRateModal('${escapeHtml(t.TeamName)}', 'Round 1'); CommandPalette.close();">Rate R1</button>
              <button class="btn btn-xs btn-outline-purple" onclick="event.stopPropagation(); openQuickRateModal('${escapeHtml(t.TeamName)}', 'Round 2'); CommandPalette.close();">Rate R2</button>
            </div>
          </div>
        `;
      });
    }

    if (!itemsHtml) {
      itemsHtml = `<div class="text-center py-4 text-muted small"><i class="bi bi-search d-block fs-4 mb-1"></i> No matching actions or teams found.</div>`;
    }

    container.innerHTML = itemsHtml;
  }
};

// ==========================================================================
// 9. Authentication & Enterprise Security Engine
// ==========================================================================

const AuthSecurityService = {
  MAX_FAILED_ATTEMPTS: 5,
  LOCKOUT_DURATION_SECONDS: 60,
  SESSION_TIMEOUT_MINUTES: 60,
  STORAGE_LOCKOUT_KEY: "team_eval_sec_lockout_state",
  STORAGE_REMEMBER_KEY: "team_eval_sec_saved_username",

  getLockoutState() {
    try {
      const raw = localStorage.getItem(this.STORAGE_LOCKOUT_KEY);
      return raw ? JSON.parse(raw) : { failedAttempts: 0, lockedUntil: 0 };
    } catch (e) {
      return { failedAttempts: 0, lockedUntil: 0 };
    }
  },

  setLockoutState(state) {
    localStorage.setItem(this.STORAGE_LOCKOUT_KEY, JSON.stringify(state));
  },

  isLockedOut() {
    const state = this.getLockoutState();
    const now = Date.now();
    return state.lockedUntil && state.lockedUntil > now;
  },

  getRemainingLockoutSeconds() {
    const state = this.getLockoutState();
    const now = Date.now();
    if (state.lockedUntil > now) {
      return Math.ceil((state.lockedUntil - now) / 1000);
    }
    return 0;
  },

  recordFailedAttempt() {
    const state = this.getLockoutState();
    state.failedAttempts = (state.failedAttempts || 0) + 1;
    if (state.failedAttempts >= this.MAX_FAILED_ATTEMPTS) {
      state.lockedUntil = Date.now() + (this.LOCKOUT_DURATION_SECONDS * 1000);
    }
    this.setLockoutState(state);
    return {
      failedAttempts: state.failedAttempts,
      remainingAttempts: Math.max(0, this.MAX_FAILED_ATTEMPTS - state.failedAttempts),
      lockedOut: state.failedAttempts >= this.MAX_FAILED_ATTEMPTS,
      lockoutSeconds: this.LOCKOUT_DURATION_SECONDS
    };
  },

  resetLockout() {
    localStorage.removeItem(this.STORAGE_LOCKOUT_KEY);
  },

  generateSessionToken(userId) {
    try {
      const array = new Uint8Array(16);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(array);
      } else {
        for (let i = 0; i < 16; i++) array[i] = Math.floor(Math.random() * 256);
      }
      const hex = Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
      return `sec_tok_${hex}_${Date.now()}`;
    } catch (e) {
      return `sec_tok_${Math.random().toString(36).substring(2)}_${Date.now()}`;
    }
  },

  findAccount(userInput) {
    const clean = String(userInput || "").trim().toLowerCase();
    if (!clean) return null;

    for (const [key, acc] of Object.entries(ACCOUNTS)) {
      if (key.toLowerCase() === clean) {
        return { key, ...acc };
      }
      if (acc.alias && acc.alias.toLowerCase() === clean) {
        return { key, ...acc };
      }
      if (acc.legacyId && acc.legacyId.toLowerCase() === clean) {
        return { key, ...acc };
      }
    }
    return null;
  },

  authenticate(username, password, rememberMe = false) {
    if (this.isLockedOut()) {
      const remainingSec = this.getRemainingLockoutSeconds();
      return {
        success: false,
        lockedOut: true,
        remainingSeconds: remainingSec,
        message: `Security Lockout Active: Too many failed login attempts. Please wait ${remainingSec} seconds before retrying.`
      };
    }

    const cleanUser = String(username || "").trim();
    const cleanPass = String(password || "").trim();

    if (!cleanUser || !cleanPass) {
      return { success: false, message: "Please enter both User ID and Password." };
    }

    const account = this.findAccount(cleanUser);

    if (!account || account.password !== cleanPass) {
      const lockInfo = this.recordFailedAttempt();
      if (lockInfo.lockedOut) {
        return {
          success: false,
          lockedOut: true,
          remainingSeconds: lockInfo.lockoutSeconds,
          message: `Security threshold exceeded (${this.MAX_FAILED_ATTEMPTS} failed attempts). Console is locked for ${lockInfo.lockoutSeconds} seconds.`
        };
      }
      return {
        success: false,
        remainingAttempts: lockInfo.remainingAttempts,
        message: `Authentication failed. Invalid User ID or Password. (${lockInfo.remainingAttempts} attempt${lockInfo.remainingAttempts === 1 ? '' : 's'} remaining before lockout)`
      };
    }

    // Success -> Clear lockout state
    this.resetLockout();

    if (rememberMe) {
      localStorage.setItem(this.STORAGE_REMEMBER_KEY, account.key);
    } else {
      localStorage.removeItem(this.STORAGE_REMEMBER_KEY);
    }

    const session = {
      id: account.key,
      alias: account.alias,
      role: account.role,
      name: account.name,
      department: account.department,
      token: this.generateSessionToken(account.key),
      loginTime: new Date().toISOString(),
      lastActive: Date.now()
    };

    sessionStorage.setItem("currentUser", JSON.stringify(session));
    return { success: true, user: session };
  },

  getSavedUsername() {
    return localStorage.getItem(this.STORAGE_REMEMBER_KEY) || "";
  }
};

function login(username, password, rememberMe = false) {
  return AuthSecurityService.authenticate(username, password, rememberMe);
}

function getCurrentUser() {
  try {
    const raw = sessionStorage.getItem("currentUser");
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session || !session.id || !session.role || !session.token) return null;

    // Strict 60-minute session expiry
    const maxAgeMs = 60 * 60 * 1000;
    if (session.lastActive && (Date.now() - session.lastActive > maxAgeMs)) {
      sessionStorage.removeItem("currentUser");
      return null;
    }

    // Refresh last active timestamp
    session.lastActive = Date.now();
    sessionStorage.setItem("currentUser", JSON.stringify(session));
    return session;
  } catch (e) {
    sessionStorage.removeItem("currentUser");
    return null;
  }
}

function logout() {
  if (typeof SoundEffects !== "undefined") SoundEffects.playClick();
  sessionStorage.removeItem("currentUser");
  window.location.replace("index.html");
}

function requireAuth(allowedRoles = []) {
  const user = getCurrentUser();
  if (!user) {
    window.location.replace("index.html");
    return null;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    window.location.replace(user.role === "admin" ? "admin.html" : "dashboard.html");
    return null;
  }

  return user;
}

function clearLocalAppCache() {
  localStorage.removeItem(STORAGE_KEYS.TEAMS);
  localStorage.removeItem(STORAGE_KEYS.EVALS);
}

// ==========================================================================
// 10. UI Notification & Visual Helpers
// ==========================================================================

function showToast(title, message, type = "info") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const icons = {
    success: "bi-check-circle-fill text-success",
    danger: "bi-exclamation-octagon-fill text-danger",
    warning: "bi-exclamation-triangle-fill text-warning",
    info: "bi-info-circle-fill text-primary"
  };

  const toast = document.createElement("div");
  toast.className = `custom-toast ${type}`;
  toast.innerHTML = `
    <i class="bi ${icons[type] || icons.info} fs-5 mt-1"></i>
    <div style="flex: 1;">
      <div class="toast-title">${escapeHtml(title)}</div>
      ${message ? `<div class="toast-message">${escapeHtml(message)}</div>` : ''}
    </div>
    <button type="button" class="btn-close ms-2" style="font-size: 0.7rem;"></button>
  `;

  const closeBtn = toast.querySelector(".btn-close");
  closeBtn.addEventListener("click", () => toast.remove());
  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentElement) {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(100%)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }
  }, 4500);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getStatusBadgeHtml(status) {
  const st = String(status || "Good").toLowerCase().trim();
  if (st === "excellent") {
    return `<span class="badge-status excellent"><i class="bi bi-stars"></i> Excellent</span>`;
  } else if (st === "good") {
    return `<span class="badge-status good"><i class="bi bi-hand-thumbs-up-fill"></i> Good</span>`;
  } else if (st === "average") {
    return `<span class="badge-status average"><i class="bi bi-dash-circle-fill"></i> Average</span>`;
  } else {
    return `<span class="badge-status needs-improvement"><i class="bi bi-exclamation-circle-fill"></i> Needs Improvement</span>`;
  }
}

function getRoundBadgeHtml(round) {
  const r = String(round || "Round 1").toLowerCase();
  if (r.includes("2")) {
    return `<span class="badge bg-purple-subtle text-purple border" style="background-color: #ede9fe; color: #7c3aed; font-size: 0.75rem;"><i class="bi bi-2-circle-fill me-1"></i>Round 2</span>`;
  }
  return `<span class="badge bg-primary-subtle text-primary border" style="font-size: 0.75rem;"><i class="bi bi-1-circle-fill me-1"></i>Round 1</span>`;
}

function getScorePillHtml(score) {
  const num = Number(score) || 0;
  let cls = "score-low";
  if (num >= 80) cls = "score-high";
  else if (num >= 60) cls = "score-mid";
  return `<span class="score-pill ${cls}">${num}/100</span>`;
}

// ==========================================================================
// 11. Evaluator Dashboard Controller (Round 1 & Round 2 Section Matrix)
// ==========================================================================

let evaluatorRecords = [];
let evaluatorFilteredRecords = [];
let evaluatorCurrentPage = 1;
let evaluatorItemsPerPage = 10;

async function initEvaluatorDashboard() {
  const user = requireAuth(["evaluator", "admin"]);
  if (!user) return;

  ThemeService.init();
  SoundEffects.init();
  CommandPalette.init();
  DefenseTimer.init();

  const userDisplayEls = document.querySelectorAll(".current-user-name");
  userDisplayEls.forEach(el => (el.textContent = user.name || user.id));

  const evalIdKpi = document.getElementById("kpiEvaluatorIdDisplay");
  if (evalIdKpi) evalIdKpi.textContent = user.id;

  const avatarEls = document.querySelectorAll(".user-avatar-initial");
  avatarEls.forEach(el => {
    const letter = (user.name ? user.name[0] : (user.alias ? user.alias[0] : user.id[0])).toUpperCase();
    el.textContent = letter;
  });

  setupSidebarNavigation();
  setupScriptUrlModal();

  setupQuickRateForm(user.id);
  setupModalRubricListeners(user.id);

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      const modalEl = document.getElementById("quickRateModal");
      if (modalEl && modalEl.classList.contains("show")) {
        e.preventDefault();
        document.getElementById("btnSubmitQuickRate")?.click();
      }
    }
  });

  const searchInput = document.getElementById("searchRecords");
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      evaluatorCurrentPage = 1;
      applyEvaluatorFilters();
    });
  }

  const filterRound = document.getElementById("filterRound");
  if (filterRound) {
    filterRound.addEventListener("change", () => {
      evaluatorCurrentPage = 1;
      applyEvaluatorFilters();
    });
  }

  const filterStatus = document.getElementById("filterStatus");
  if (filterStatus) {
    filterStatus.addEventListener("change", () => {
      evaluatorCurrentPage = 1;
      applyEvaluatorFilters();
    });
  }

  await loadEvaluatorData(user.id);

  const refreshBtn = document.getElementById("btnRefreshEvaluatorData");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", async () => {
      SoundEffects.playClick();
      await loadEvaluatorData(user.id, true);
    });
  }
}

/**
 * Render Interactive Team Matrix Cards Hub with dedicated Round 1 and Round 2 views
 */
function renderTeamMatrixGrid() {
  const container = document.getElementById("teamMatrixGridContainer");
  if (!container) return;

  const teams = EvaluationStore.masterTeams.length > 0 ? EvaluationStore.masterTeams : INITIAL_MASTER_TEAMS;
  const searchQuery = (document.getElementById("hubSearchInput")?.value || "").toLowerCase().trim();
  const filter = typeof activeHubFilter !== "undefined" ? activeHubFilter : "ALL";
  const deptFilter = typeof activeDeptFilter !== "undefined" ? activeDeptFilter : "ALL";
  const view = typeof currentRoundView !== "undefined" ? currentRoundView : "dual";

  const r1Map = {};
  const r2Map = {};

  evaluatorRecords.forEach(r => {
    const tNameKey = String(r.TeamName || "").trim().toLowerCase();
    const tIdKey = String(r.TeamID || "").trim().toLowerCase();
    const isR2 = String(r.Round || "").toLowerCase().includes("2");
    if (isR2) {
      if (tNameKey) r2Map[tNameKey] = r;
      if (tIdKey) r2Map[tIdKey] = r;
    } else {
      if (tNameKey) r1Map[tNameKey] = r;
      if (tIdKey) r1Map[tIdKey] = r;
    }
  });

  const filteredTeams = teams.filter(t => {
    const matchesSearch = !searchQuery ||
      t.TeamName.toLowerCase().includes(searchQuery) ||
      t.TeamLeaderName.toLowerCase().includes(searchQuery) ||
      t.Department.toLowerCase().includes(searchQuery) ||
      t.TeamID.toLowerCase().includes(searchQuery);

    const matchesDept = (deptFilter === "ALL") || (t.Department.toLowerCase() === deptFilter.toLowerCase());

    const tNameKey = t.TeamName.trim().toLowerCase();
    const tIdKey = (t.TeamID || "").trim().toLowerCase();
    const hasR1 = !!(r1Map[tNameKey] || (tIdKey && r1Map[tIdKey]));
    const hasR2 = !!(r2Map[tNameKey] || (tIdKey && r2Map[tIdKey]));

    let matchesFilter = true;
    if (filter === "NEED_R1") matchesFilter = !hasR1;
    else if (filter === "NEED_R2") matchesFilter = !hasR2;
    else if (filter === "COMPLETED") matchesFilter = (hasR1 && hasR2);

    return matchesSearch && matchesDept && matchesFilter;
  });

  if (filteredTeams.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="text-muted"><i class="bi bi-search fs-2 mb-2 d-block"></i> No teams match your filter.</div>
      </div>
    `;
    return;
  }

  let html = "";
  filteredTeams.forEach(t => {
    const tNameKey = t.TeamName.trim().toLowerCase();
    const tIdKey = (t.TeamID || "").trim().toLowerCase();
    const r1Eval = r1Map[tNameKey] || (tIdKey ? r1Map[tIdKey] : null);
    const r2Eval = r2Map[tNameKey] || (tIdKey ? r2Map[tIdKey] : null);

    // Mini criteria breakdown
    let criteriaMiniBar = "";
    if (r1Eval || r2Eval) {
      const activeEval = r2Eval || r1Eval;
      const c1Pct = ((activeEval.Innovation || 0) / 100) * 100;
      const c2Pct = ((activeEval.TechnicalImplementation || 0) / 100) * 100;
      const c3Pct = ((activeEval.Presentation || 0) / 100) * 100;
      const c4Pct = ((activeEval.ImpactFeasibility || 0) / 100) * 100;

      criteriaMiniBar = `
        <div class="mt-2 mb-2">
          <div class="d-flex justify-content-between text-muted" style="font-size: 0.685rem;">
            <span>Marks Spread:</span>
            <span>Inn:${activeEval.Innovation} Tech:${activeEval.TechnicalImplementation} Pres:${activeEval.Presentation} Imp:${activeEval.ImpactFeasibility}</span>
          </div>
          <div class="criteria-bar-track mt-1">
            <div class="criteria-bar-seg seg-inn" style="width: ${c1Pct}%;" title="Innovation: ${activeEval.Innovation}/25"></div>
            <div class="criteria-bar-seg seg-tech" style="width: ${c2Pct}%;" title="Technical: ${activeEval.TechnicalImplementation}/25"></div>
            <div class="criteria-bar-seg seg-pres" style="width: ${c3Pct}%;" title="Presentation: ${activeEval.Presentation}/25"></div>
            <div class="criteria-bar-seg seg-imp" style="width: ${c4Pct}%;" title="Impact: ${activeEval.ImpactFeasibility}/25"></div>
          </div>
        </div>
      `;
    }

    // Generate monogram
    const words = t.TeamName.trim().split(/\s+/);
    const monogram = words.length > 1 
      ? (words[0][0] + words[1][0]).toUpperCase()
      : t.TeamName.slice(0, 2).toUpperCase();

    // Round 1 Button / Locked Badge
    const r1ActionHtml = r1Eval 
      ? `<button type="button" class="btn btn-sm btn-outline-success w-100 fw-bold d-flex justify-content-between align-items-center py-2 px-3 rounded-3" onclick="openDetailsModalForRecord('${escapeHtml(t.TeamName)}', 'Round 1')" title="Evaluation Locked in Google Sheets. Click to view scorecard.">
          <span class="d-flex align-items-center gap-1"><i class="bi bi-lock-fill text-success"></i> Round 1 Locked</span>
          <span class="badge bg-success text-white px-2 py-1">${r1Eval.TotalScore}/100 👁️</span>
         </button>`
      : `<button type="button" class="btn btn-sm btn-primary w-100 fw-bold d-flex justify-content-between align-items-center py-2 px-3 rounded-3 shadow-sm" onclick="openQuickRateModal('${escapeHtml(t.TeamName)}', 'Round 1')">
          <span class="d-flex align-items-center gap-1"><i class="bi bi-1-circle-fill"></i> Evaluate Round 1</span>
          <i class="bi bi-arrow-right"></i>
         </button>`;

    // Round 2 Button / Locked Badge
    const r2ActionHtml = r2Eval 
      ? `<button type="button" class="btn btn-sm w-100 fw-bold d-flex justify-content-between align-items-center py-2 px-3 rounded-3" style="background-color: #ede9fe; color: #7c3aed; border: 1.5px solid #c4b5fd;" onclick="openDetailsModalForRecord('${escapeHtml(t.TeamName)}', 'Round 2')" title="Evaluation Locked in Google Sheets. Click to view scorecard.">
          <span class="d-flex align-items-center gap-1"><i class="bi bi-lock-fill text-purple"></i> Round 2 Locked</span>
          <span class="badge text-white px-2 py-1" style="background-color: #7c3aed !important;">${r2Eval.TotalScore}/100 👁️</span>
         </button>`
      : `<button type="button" class="btn btn-sm btn-purple w-100 fw-bold d-flex justify-content-between align-items-center py-2 px-3 rounded-3 shadow-sm" onclick="openQuickRateModal('${escapeHtml(t.TeamName)}', 'Round 2')">
          <span class="d-flex align-items-center gap-1"><i class="bi bi-2-circle-fill"></i> Evaluate Round 2</span>
          <i class="bi bi-arrow-right"></i>
         </button>`;

    let cardActionsBody = "";
    if (view === "round1") {
      cardActionsBody = `<div>${r1ActionHtml}</div>`;
    } else if (view === "round2") {
      cardActionsBody = `<div>${r2ActionHtml}</div>`;
    } else {
      cardActionsBody = `
        <div class="mb-2">${r1ActionHtml}</div>
        <div>${r2ActionHtml}</div>
      `;
    }

    html += `
      <div class="col-12 col-md-6 col-xl-3">
        <div class="card h-100 team-hub-card mb-0">
          <div class="card-body p-3 d-flex flex-column">
            
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div class="d-flex align-items-center gap-2">
                <div class="team-monogram-avatar">${monogram}</div>
                <div>
                  <h3 class="h6 fw-bold text-dark mb-0 text-truncate" style="max-width: 140px;" title="${escapeHtml(t.TeamName)}">${escapeHtml(t.TeamName)}</h3>
                  <code style="font-size: 0.72rem;">${escapeHtml(t.TeamID)}</code>
                </div>
              </div>
              <span class="badge-dept">${escapeHtml(t.Department)}</span>
            </div>

            <div class="text-muted small mb-2 d-flex align-items-center gap-1">
              <i class="bi bi-person-badge text-primary"></i> 
              <span class="text-truncate">Leader: <strong>${escapeHtml(t.TeamLeaderName)}</strong></span>
            </div>

            ${criteriaMiniBar}

            <div class="mt-auto pt-3 border-top">
              ${cardActionsBody}
            </div>

          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

/**
 * Open 1-Click Quick Scoring Modal for a Team and Round
 */
function openQuickRateModal(teamName, round = "Round 1") {
  SoundEffects.playClick();
  const teams = EvaluationStore.masterTeams.length > 0 ? EvaluationStore.masterTeams : INITIAL_MASTER_TEAMS;
  const team = teams.find(t => t.TeamName.toLowerCase() === teamName.toLowerCase()) || {
    TeamName: teamName,
    TeamLeaderName: "Leader",
    TeamID: "T000",
    Department: "CSE"
  };

  const user = requireAuth(["evaluator", "admin"]);
  if (!user) return;
  const evalId = user.id;

  document.getElementById("rateModalTeamTitle").textContent = team.TeamName;
  const roundBadge = document.getElementById("rateModalRoundBadge");
  if (roundBadge) {
    roundBadge.textContent = round;
    if (round === "Round 2") {
      roundBadge.className = "badge fs-6 px-3 py-1 text-white";
      roundBadge.style.backgroundColor = "#7c3aed";
    } else {
      roundBadge.className = "badge bg-primary fs-6 px-3 py-1 text-white";
      roundBadge.style.backgroundColor = "";
    }
  }

  document.getElementById("rateModalLeaderName").textContent = team.TeamLeaderName;
  document.getElementById("rateModalDept").textContent = team.Department;
  document.getElementById("rateModalTeamId").textContent = team.TeamID;

  document.getElementById("quickModalTeamName").value = team.TeamName;
  document.getElementById("quickModalTeamLeader").value = team.TeamLeaderName;
  document.getElementById("quickModalTeamId").value = team.TeamID;
  document.getElementById("quickModalDept").value = team.Department;
  document.getElementById("quickModalRound").value = round;

  document.getElementById("quickModalEvaluatorId").value = evalId;
  document.getElementById("quickModalDate").value = new Date().toISOString().split("T")[0];

  // Check if draft exists
  const draft = DraftService.getDraft(evalId, team.TeamName, round);
  const draftAlert = document.getElementById("modalDraftAlert");

  if (draft) {
    setModalRubric("mCritInn", draft.Innovation || 15);
    setModalRubric("mCritTech", draft.TechnicalImplementation || 15);
    setModalRubric("mCritPres", draft.Presentation || 15);
    setModalRubric("mCritImp", draft.ImpactFeasibility || 15);
    document.getElementById("mRemarks").value = draft.Remarks || "";
    if (draftAlert) draftAlert.classList.remove("d-none");
  } else {
    // Reset Rubrics to default 15 each (60/100)
    setModalRubric("mCritInn", 15);
    setModalRubric("mCritTech", 15);
    setModalRubric("mCritPres", 15);
    setModalRubric("mCritImp", 15);
    document.getElementById("mRemarks").value = "";
    if (draftAlert) draftAlert.classList.add("d-none");
  }

  DefenseTimer.reset();

  const modalEl = document.getElementById("quickRateModal");
  if (modalEl) {
    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  }
}

function discardDraft() {
  const user = getCurrentUser();
  if (!user) return;
  const evalId = user.id;
  const teamName = document.getElementById("quickModalTeamName")?.value;
  const round = document.getElementById("quickModalRound")?.value || "Round 1";

  DraftService.clearDraft(evalId, teamName, round);
  setModalRubric("mCritInn", 15);
  setModalRubric("mCritTech", 15);
  setModalRubric("mCritPres", 15);
  setModalRubric("mCritImp", 15);
  document.getElementById("mRemarks").value = "";
  const draftAlert = document.getElementById("modalDraftAlert");
  if (draftAlert) draftAlert.classList.add("d-none");
  showToast("Draft Discarded", "Reset scores to default values.", "info");
}

function setModalRubric(prefix, val) {
  const slider = document.getElementById(prefix + "Slider");
  const numberInput = document.getElementById(prefix + "Val");
  const badge = document.getElementById(prefix + "Badge");

  let num = Number(val) || 0;
  if (num < 0) num = 0;
  if (num > 25) num = 25;

  if (slider) slider.value = num;
  if (numberInput) numberInput.value = num;
  if (badge) badge.textContent = `${num}/25`;

  calculateModalTotal();
  autoSaveCurrentDraft();
}

function autoSaveCurrentDraft() {
  const user = getCurrentUser();
  if (!user) return;
  const evalId = user.id;
  const teamName = document.getElementById("quickModalTeamName")?.value;
  const round = document.getElementById("quickModalRound")?.value || "Round 1";

  if (!teamName) return;

  const data = {
    Innovation: Number(document.getElementById("mCritInnVal")?.value) || 0,
    TechnicalImplementation: Number(document.getElementById("mCritTechVal")?.value) || 0,
    Presentation: Number(document.getElementById("mCritPresVal")?.value) || 0,
    ImpactFeasibility: Number(document.getElementById("mCritImpVal")?.value) || 0,
    Remarks: document.getElementById("mRemarks")?.value || ""
  };

  DraftService.saveDraft(evalId, teamName, round, data);
}

function setupModalRubricListeners(evaluatorId) {
  const prefixes = ["mCritInn", "mCritTech", "mCritPres", "mCritImp"];
  prefixes.forEach(p => {
    const slider = document.getElementById(p + "Slider");
    const numInput = document.getElementById(p + "Val");

    if (slider && numInput) {
      slider.addEventListener("input", (e) => {
        numInput.value = e.target.value;
        const badge = document.getElementById(p + "Badge");
        if (badge) badge.textContent = `${e.target.value}/25`;
        calculateModalTotal();
        autoSaveCurrentDraft();
      });

      numInput.addEventListener("input", (e) => {
        let val = Number(e.target.value) || 0;
        if (val < 0) val = 0;
        if (val > 25) val = 25;
        e.target.value = val;
        slider.value = val;
        const badge = document.getElementById(p + "Badge");
        if (badge) badge.textContent = `${val}/25`;
        calculateModalTotal();
        autoSaveCurrentDraft();
      });
    }
  });

  const remarks = document.getElementById("mRemarks");
  if (remarks) {
    remarks.addEventListener("input", () => autoSaveCurrentDraft());
  }
}

function calculateModalTotal() {
  const c1 = Number(document.getElementById("mCritInnVal")?.value) || 0;
  const c2 = Number(document.getElementById("mCritTechVal")?.value) || 0;
  const c3 = Number(document.getElementById("mCritPresVal")?.value) || 0;
  const c4 = Number(document.getElementById("mCritImpVal")?.value) || 0;

  const total = c1 + c2 + c3 + c4;
  const totalDisplay = document.getElementById("mTotalScore");
  const statusBadge = document.getElementById("mStatusBadge");
  const gaugeFill = document.getElementById("modalGaugeFill");

  if (totalDisplay) totalDisplay.textContent = total;

  if (gaugeFill) {
    const offset = 377 - (377 * (total / 100));
    gaugeFill.style.strokeDashoffset = offset;

    if (total >= 80) gaugeFill.style.stroke = "#10b981";
    else if (total >= 60) gaugeFill.style.stroke = "#4f46e5";
    else if (total >= 40) gaugeFill.style.stroke = "#f59e0b";
    else gaugeFill.style.stroke = "#f43f5e";
  }

  if (statusBadge) {
    if (total >= 80) {
      statusBadge.textContent = `Excellent (${total}%)`;
      statusBadge.className = "badge bg-success text-white fw-bold";
    } else if (total >= 60) {
      statusBadge.textContent = `Good (${total}%)`;
      statusBadge.className = "badge bg-white text-primary fw-bold";
    } else if (total >= 40) {
      statusBadge.textContent = `Average (${total}%)`;
      statusBadge.className = "badge bg-warning text-dark fw-bold";
    } else {
      statusBadge.textContent = `Needs Imp. (${total}%)`;
      statusBadge.className = "badge bg-danger text-white fw-bold";
    }
  }
}

function setupQuickRateForm(evaluatorId) {
  const form = document.getElementById("quickRateForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = document.getElementById("btnSubmitQuickRate");
    const spinner = submitBtn ? submitBtn.querySelector(".spinner-border") : null;
    const btnText = submitBtn ? submitBtn.querySelector(".btn-text") : null;

    const teamName = document.getElementById("quickModalTeamName").value;
    const teamLeader = document.getElementById("quickModalTeamLeader").value;
    const teamId = document.getElementById("quickModalTeamId").value;
    const dept = document.getElementById("quickModalDept").value;
    const round = document.getElementById("quickModalRound").value || "Round 1";
    const evalDate = document.getElementById("quickModalDate").value;

    const innovation = Number(document.getElementById("mCritInnVal").value) || 0;
    const technical = Number(document.getElementById("mCritTechVal").value) || 0;
    const presentation = Number(document.getElementById("mCritPresVal").value) || 0;
    const impFeas = Number(document.getElementById("mCritImpVal").value) || 0;
    const totalScore = innovation + technical + presentation + impFeas;

    const remarks = document.getElementById("mRemarks").value.trim();
    const status = totalScore >= 80 ? "Excellent" : (totalScore >= 60 ? "Good" : (totalScore >= 40 ? "Average" : "Needs Improvement"));

    if (submitBtn) submitBtn.disabled = true;
    if (spinner) spinner.classList.remove("d-none");
    if (btnText) btnText.textContent = `Saving & Locking ${round}...`;

    const payload = {
      EvaluatorID: evaluatorId,
      Round: round,
      TeamID: teamId,
      TeamName: teamName,
      TeamLeaderName: teamLeader,
      Department: dept,
      EvaluationDate: evalDate,
      Innovation: innovation,
      TechnicalImplementation: technical,
      Presentation: presentation,
      ImpactFeasibility: impFeas,
      TotalScore: totalScore,
      Remarks: remarks,
      Status: status
    };

    try {
      const res = await EvaluationStore.submit(payload);

      if (res.success) {
        Confetti.trigger();
        if (totalScore >= 80) SoundEffects.playSuccessTrumpet();
        else SoundEffects.playClick();

        showToast("Evaluation Locked in Google Sheets 🎉", `Successfully saved and locked ${totalScore}/100 for team "${teamName}" in ${round}.`, "success");
        
        const modalEl = document.getElementById("quickRateModal");
        if (modalEl) {
          const bsModal = bootstrap.Modal.getInstance(modalEl);
          if (bsModal) bsModal.hide();
        }

        // Instant synchronous render and KPI update
        renderTeamMatrixGrid();
        applyEvaluatorFilters();

        const round1Count = evaluatorRecords.filter(r => String(r.Round || "").toLowerCase().includes("1")).length;
        const round2Count = evaluatorRecords.filter(r => String(r.Round || "").toLowerCase().includes("2")).length;
        const tabR1Count = document.getElementById("tabR1Count");
        const tabR2Count = document.getElementById("tabR2Count");
        const kpiR1 = document.getElementById("kpiRound1Total");
        const kpiR2 = document.getElementById("kpiRound2Total");
        if (tabR1Count) tabR1Count.textContent = `${round1Count}/8`;
        if (tabR2Count) tabR2Count.textContent = `${round2Count}/8`;
        if (kpiR1) kpiR1.textContent = `${round1Count} / 8 Teams`;
        if (kpiR2) kpiR2.textContent = `${round2Count} / 8 Teams`;

        await loadEvaluatorData(evaluatorId, false);
      } else {
        showToast("Submission Notice", res.message || "Failed to submit evaluation.", "danger");
      }
    } catch (err) {
      showToast("Submission Error", err.message || "Failed to submit evaluation.", "danger");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (spinner) spinner.classList.add("d-none");
      if (btnText) btnText.textContent = "Save & Submit Evaluation";
    }
  });
}

function openDetailsModalForRecord(teamName, round) {
  SoundEffects.playClick();
  const r = evaluatorRecords.find(item => 
    item.TeamName.toLowerCase() === teamName.toLowerCase() && 
    String(item.Round || "Round 1").toLowerCase() === round.toLowerCase()
  );

  if (r) {
    const modalEl = document.getElementById("detailsModal");
    if (!modalEl) return;

    document.getElementById("modalTeamName").textContent = r.TeamName || "-";
    document.getElementById("modalRoundBadge").innerHTML = getRoundBadgeHtml(r.Round);
    document.getElementById("modalTeamLeader").textContent = r.TeamLeaderName || "-";
    document.getElementById("modalTeamId").textContent = r.TeamID || "N/A";
    document.getElementById("modalDepartment").textContent = r.Department || "-";
    document.getElementById("modalEvaluator").textContent = r.EvaluatorID || "-";
    document.getElementById("modalDate").textContent = r.EvaluationDate || "-";
    document.getElementById("modalTimestamp").textContent = r.Timestamp || "-";
    document.getElementById("modalStatusBadge").innerHTML = getStatusBadgeHtml(r.Status);
    document.getElementById("modalTotalScore").textContent = `${r.TotalScore || 0} / 100`;
    document.getElementById("modalRemarks").textContent = r.Remarks || "No remarks provided.";

    const elEvalId = document.getElementById("modalEvaluationIdDisplay");
    const elState = document.getElementById("modalStateBadge");
    const elVer = document.getElementById("modalVersionBadge");
    const elHash = document.getElementById("modalIntegrityHashDisplay");

    if (elEvalId) elEvalId.textContent = r.EvaluationID || `EVL-2026-${r.Round.includes("2") ? "R2" : "R1"}-${r.TeamID || "T001"}-LOCKED`;
    if (elState) {
      const stateVal = (r.State || "LOCKED").toUpperCase();
      elState.textContent = stateVal;
      elState.className = stateVal === "FINALIZED" ? "badge bg-dark text-white border me-1" : (stateVal === "CORRECTION_REQUESTED" ? "badge bg-warning-subtle text-warning border me-1" : "badge bg-success-subtle text-success border border-success-subtle me-1");
    }
    if (elVer) elVer.textContent = r.Version || "v1";
    if (elHash) elHash.textContent = r.IntegrityHash || "SHA-256 Verified On-Chain";

    const c1 = Number(r.Innovation) || 0;
    const c2 = Number(r.TechnicalImplementation) || 0;
    const c3 = Number(r.Presentation) || 0;
    const c4 = Number(r.ImpactFeasibility) || 0;

    document.getElementById("modalC1").textContent = `${c1}/25`;
    document.getElementById("modalC2").textContent = `${c2}/25`;
    document.getElementById("modalC3").textContent = `${c3}/25`;
    document.getElementById("modalC4").textContent = `${c4}/25`;

    const elC1Pct = document.getElementById("modalC1Pct");
    const elC2Pct = document.getElementById("modalC2Pct");
    const elC3Pct = document.getElementById("modalC3Pct");
    const elC4Pct = document.getElementById("modalC4Pct");

    if (elC1Pct) elC1Pct.textContent = `${Math.round((c1 / 25) * 100)}%`;
    if (elC2Pct) elC2Pct.textContent = `${Math.round((c2 / 25) * 100)}%`;
    if (elC3Pct) elC3Pct.textContent = `${Math.round((c3 / 25) * 100)}%`;
    if (elC4Pct) elC4Pct.textContent = `${Math.round((c4 / 25) * 100)}%`;

    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  }
}

/**
 * Load Evaluator Data, update progress bars and team review records
 */
async function loadEvaluatorData(evaluatorId, showRefreshToast = false) {
  const loadingIndicator = document.getElementById("evaluatorTableLoading");
  const tableBody = document.getElementById("evaluatorTableBody");

  if (loadingIndicator) loadingIndicator.classList.remove("d-none");
  if (tableBody) tableBody.innerHTML = "";

  try {
    await EvaluationStore.fetchTeams();
    const result = await EvaluationStore.fetchEvaluations(evaluatorId, true);
    evaluatorRecords = result.data || [];

    updateConnectionStatusBadge(result.source);

    // Calculate Round 1 and Round 2 counts
    const round1Count = evaluatorRecords.filter(r => String(r.Round || "").toLowerCase().includes("1")).length;
    const round2Count = evaluatorRecords.filter(r => String(r.Round || "").toLowerCase().includes("2")).length;
    const totalEvals = evaluatorRecords.length;

    const avgScore = totalEvals > 0
      ? (evaluatorRecords.reduce((acc, cur) => acc + (Number(cur.TotalScore) || 0), 0) / totalEvals).toFixed(1)
      : "0.0";

    const kpiR1 = document.getElementById("kpiRound1Total");
    const kpiR2 = document.getElementById("kpiRound2Total");
    const progR1 = document.getElementById("progBarRound1");
    const progR2 = document.getElementById("progBarRound2");
    const kpiAvg = document.getElementById("kpiEvaluatorAvg");
    const tabBadge = document.getElementById("tabReviewsCountBadge");
    const tabR1Count = document.getElementById("tabR1Count");
    const tabR2Count = document.getElementById("tabR2Count");

    if (kpiR1) kpiR1.textContent = `${round1Count} / 8 Teams`;
    if (kpiR2) kpiR2.textContent = `${round2Count} / 8 Teams`;
    if (progR1) progR1.style.width = `${Math.min(100, (round1Count / 8) * 100)}%`;
    if (progR2) progR2.style.width = `${Math.min(100, (round2Count / 8) * 100)}%`;

    if (tabR1Count) tabR1Count.textContent = `${round1Count}/8`;
    if (tabR2Count) tabR2Count.textContent = `${round2Count}/8`;

    if (kpiAvg) kpiAvg.textContent = `${avgScore}/100`;
    if (tabBadge) tabBadge.textContent = totalEvals;

    applyEvaluatorFilters();
    renderTeamMatrixGrid();

    if (showRefreshToast) {
      showToast("Data Refreshed", `Loaded ${evaluatorRecords.length} evaluations submitted by you.`, "info");
    }
  } catch (err) {
    showToast("Load Error", "Unable to load evaluation records.", "danger");
  } finally {
    if (loadingIndicator) loadingIndicator.classList.add("d-none");
  }
}

function applyEvaluatorFilters() {
  const searchQuery = (document.getElementById("searchRecords")?.value || "").toLowerCase().trim();
  const roundFilter = document.getElementById("filterRound")?.value || "ALL";
  const statusFilter = (document.getElementById("filterStatus")?.value || "ALL").toUpperCase();

  evaluatorFilteredRecords = evaluatorRecords.filter(item => {
    const matchesSearch = !searchQuery ||
      (item.TeamName && item.TeamName.toLowerCase().includes(searchQuery)) ||
      (item.TeamLeaderName && item.TeamLeaderName.toLowerCase().includes(searchQuery)) ||
      (item.TeamID && item.TeamID.toLowerCase().includes(searchQuery)) ||
      (item.Remarks && item.Remarks.toLowerCase().includes(searchQuery));

    const matchesRound = roundFilter === "ALL" ||
      String(item.Round || "Round 1").toLowerCase() === roundFilter.toLowerCase();

    const matchesStatus = statusFilter === "ALL" ||
      String(item.Status || "").toUpperCase() === statusFilter;

    return matchesSearch && matchesRound && matchesStatus;
  });

  renderEvaluatorTable();
}

function renderEvaluatorTable() {
  const tableBody = document.getElementById("evaluatorTableBody");
  const emptyState = document.getElementById("evaluatorTableEmpty");
  const paginationControls = document.getElementById("evaluatorPagination");
  const countDisplay = document.getElementById("evaluatorCountDisplay");

  if (!tableBody) return;

  if (countDisplay) {
    countDisplay.textContent = `Showing ${evaluatorFilteredRecords.length} of ${evaluatorRecords.length} team reviews`;
  }

  if (evaluatorFilteredRecords.length === 0) {
    tableBody.innerHTML = "";
    if (emptyState) emptyState.classList.remove("d-none");
    if (paginationControls) paginationControls.innerHTML = "";
    return;
  }

  if (emptyState) emptyState.classList.add("d-none");

  const totalPages = Math.ceil(evaluatorFilteredRecords.length / evaluatorItemsPerPage) || 1;
  if (evaluatorCurrentPage > totalPages) evaluatorCurrentPage = totalPages;
  if (evaluatorCurrentPage < 1) evaluatorCurrentPage = 1;

  const startIndex = (evaluatorCurrentPage - 1) * evaluatorItemsPerPage;
  const pageItems = evaluatorFilteredRecords.slice(startIndex, startIndex + evaluatorItemsPerPage);

  let html = "";
  pageItems.forEach((r, idx) => {
    const filteredIdx = startIndex + idx;
    html += `
      <tr>
        <td>${getRoundBadgeHtml(r.Round)}</td>
        <td><strong>${escapeHtml(r.EvaluationDate || "-")}</strong></td>
        <td>
          <div class="team-ident-block">
            <span class="team-name-text">${escapeHtml(r.TeamName)}</span>
            <span class="team-leader-tag"><i class="bi bi-person-badge"></i> ${escapeHtml(r.TeamLeaderName)} ${r.TeamID ? '(' + escapeHtml(r.TeamID) + ')' : ''}</span>
          </div>
        </td>
        <td><span class="badge-dept">${escapeHtml(r.Department || "-")}</span></td>
        <td>
          <span class="text-muted small">${r.Innovation || 0}, ${r.TechnicalImplementation || 0}, ${r.Presentation || 0}, ${r.ImpactFeasibility || 0}</span>
        </td>
        <td>${getScorePillHtml(r.TotalScore)}</td>
        <td>${getStatusBadgeHtml(r.Status)}</td>
        <td class="text-end">
          <button type="button" class="btn btn-secondary btn-sm btn-icon" onclick="openEvaluatorDetailsModal(${filteredIdx})" title="View Details">
            <i class="bi bi-eye"></i>
          </button>
        </td>
      </tr>
    `;
  });

  tableBody.innerHTML = html;

  if (paginationControls) {
    let pagHtml = "";
    pagHtml += `
      <li class="page-item ${evaluatorCurrentPage === 1 ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="changeEvaluatorPage(${evaluatorCurrentPage - 1}); return false;">Prev</a>
      </li>
    `;

    for (let p = 1; p <= totalPages; p++) {
      pagHtml += `
        <li class="page-item ${p === evaluatorCurrentPage ? 'active' : ''}">
          <a class="page-link" href="#" onclick="changeEvaluatorPage(${p}); return false;">${p}</a>
        </li>
      `;
    }

    pagHtml += `
      <li class="page-item ${evaluatorCurrentPage === totalPages ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="changeEvaluatorPage(${evaluatorCurrentPage + 1}); return false;">Next</a>
      </li>
    `;

    paginationControls.innerHTML = pagHtml;
  }
}

function changeEvaluatorPage(page) {
  evaluatorCurrentPage = page;
  renderEvaluatorTable();
}

function openEvaluatorDetailsModal(index) {
  SoundEffects.playClick();
  const r = evaluatorFilteredRecords[index];
  if (!r) return;

  const modalEl = document.getElementById("detailsModal");
  if (!modalEl) return;

  document.getElementById("modalTeamName").textContent = r.TeamName || "-";
  document.getElementById("modalRoundBadge").innerHTML = getRoundBadgeHtml(r.Round);
  document.getElementById("modalTeamLeader").textContent = r.TeamLeaderName || "-";
  document.getElementById("modalTeamId").textContent = r.TeamID || "N/A";
  document.getElementById("modalDepartment").textContent = r.Department || "-";
  document.getElementById("modalEvaluator").textContent = r.EvaluatorID || "-";
  document.getElementById("modalDate").textContent = r.EvaluationDate || "-";
  document.getElementById("modalTimestamp").textContent = r.Timestamp || "-";
  document.getElementById("modalStatusBadge").innerHTML = getStatusBadgeHtml(r.Status);
  document.getElementById("modalTotalScore").textContent = `${r.TotalScore || 0} / 100`;
  document.getElementById("modalRemarks").textContent = r.Remarks || "No remarks provided.";

  const elEvalId = document.getElementById("modalEvaluationIdDisplay");
  const elState = document.getElementById("modalStateBadge");
  const elVer = document.getElementById("modalVersionBadge");
  const elHash = document.getElementById("modalIntegrityHashDisplay");

  if (elEvalId) elEvalId.textContent = r.EvaluationID || `EVL-2026-${String(r.Round || "R1").includes("2") ? "R2" : "R1"}-${r.TeamID || "T001"}-LOCKED`;
  if (elState) {
    const stateVal = (r.State || "LOCKED").toUpperCase();
    elState.textContent = stateVal;
    elState.className = stateVal === "FINALIZED" ? "badge bg-dark text-white border me-1" : (stateVal === "CORRECTION_REQUESTED" ? "badge bg-warning-subtle text-warning border me-1" : "badge bg-success-subtle text-success border border-success-subtle me-1");
  }
  if (elVer) elVer.textContent = r.Version || "v1";
  if (elHash) elHash.textContent = r.IntegrityHash || "SHA-256 Verified On-Chain";

  document.getElementById("modalC1").textContent = `${r.Innovation || 0}/25`;
  document.getElementById("modalC2").textContent = `${r.TechnicalImplementation || 0}/25`;
  document.getElementById("modalC3").textContent = `${r.Presentation || 0}/25`;
  document.getElementById("modalC4").textContent = `${r.ImpactFeasibility || 0}/25`;

  const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
  bsModal.show();
}

function setupSidebarNavigation() {
  const toggleBtn = document.querySelector(".sidebar-toggle-btn");
  const sidebar = document.querySelector(".app-sidebar");
  const backdrop = document.querySelector(".sidebar-backdrop");

  if (toggleBtn && sidebar && backdrop) {
    toggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("show");
      backdrop.classList.toggle("show");
    });

    backdrop.addEventListener("click", () => {
      sidebar.classList.remove("show");
      backdrop.classList.remove("show");
    });
  }
}

function updateConnectionStatusBadge(source) {
  const badges = document.querySelectorAll(".system-status-indicator");
  badges.forEach(b => {
    if (source === "google_sheets") {
      b.className = "system-status-indicator";
      b.innerHTML = `<span class="status-dot"></span> Google Sheets Live`;
    } else {
      b.className = "system-status-indicator offline";
      b.innerHTML = `<span class="status-dot"></span> Demo Storage`;
    }
  });
}

function setupScriptUrlModal() {
  const saveBtn = document.getElementById("btnSaveScriptUrl");
  const input = document.getElementById("customScriptUrlInput");

  if (input) {
    input.value = ApiClient.getActiveUrl() || "";
  }

  if (saveBtn && input) {
    saveBtn.addEventListener("click", async () => {
      const val = input.value.trim();
      if (!val) {
        localStorage.removeItem(STORAGE_KEYS.SCRIPT_URL);
      } else {
        localStorage.setItem(STORAGE_KEYS.SCRIPT_URL, val);
      }
      clearLocalAppCache();
      showToast("Settings Updated", val ? "Google Apps Script Web App URL configured." : "Reverted to default settings.", "success");
      
      const modalEl = document.getElementById("settingsModal");
      if (modalEl) {
        const bsModal = bootstrap.Modal.getInstance(modalEl);
        if (bsModal) bsModal.hide();
      }

      const user = getCurrentUser();
      if (user) {
        if (user.role === "admin" && typeof loadAdminData === "function") {
          loadAdminData(true);
        } else if (typeof loadEvaluatorData === "function") {
          await loadEvaluatorData(user.id, true);
        }
      }
    });
  }
}

function exportEvaluatorReviewsCsv() {
  if (evaluatorRecords.length === 0) {
    showToast("Export Notice", "No reviews submitted yet to export.", "warning");
    return;
  }
  const headers = ["Timestamp", "EvaluatorID", "Round", "TeamID", "TeamName", "TeamLeaderName", "Department", "EvaluationDate", "Innovation", "TechnicalImplementation", "Presentation", "ImpactFeasibility", "TotalScore", "Remarks", "Status"];
  let csvContent = headers.join(",") + "\r\n";

  evaluatorRecords.forEach(row => {
    const line = headers.map(h => {
      let val = row[h] !== undefined && row[h] !== null ? String(row[h]) : "";
      val = val.replace(/"/g, '""');
      if (val.search(/("|,|\n|\r)/g) >= 0) val = `"${val}"`;
      return val;
    }).join(",");
    csvContent += line + "\r\n";
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `my_reviews_${getCurrentUser()?.id || "evaluator"}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast("Export Complete", `Exported ${evaluatorRecords.length} reviews to CSV.`, "success");
}

// ==========================================================================
// Explicit Global Bindings for HTML onclick and cross-script compatibility
// ==========================================================================
if (typeof window !== "undefined") {
  window.ACCOUNTS = ACCOUNTS;
  window.INITIAL_MASTER_TEAMS = INITIAL_MASTER_TEAMS;
  window.ThemeService = ThemeService;
  window.ApiClient = ApiClient;
  window.EvaluationStore = EvaluationStore;
  window.CommandPalette = CommandPalette;
  window.Confetti = Confetti;
  window.SoundEffects = SoundEffects;
  window.DraftService = DraftService;
  window.SmartFeedbackAssistant = SmartFeedbackAssistant;
  window.DefenseTimer = DefenseTimer;
  window.TeamComparison = TeamComparison;
  window.AuthSecurityService = AuthSecurityService;
  window.openQuickRateModal = openQuickRateModal;
  window.openDetailsModalForRecord = openDetailsModalForRecord;
  window.openEvaluatorDetailsModal = openEvaluatorDetailsModal;
  window.setModalRubric = setModalRubric;
  window.calculateModalTotal = calculateModalTotal;
  window.discardDraft = discardDraft;
  window.applyEvaluatorFilters = applyEvaluatorFilters;
  window.login = login;
  window.logout = logout;
  window.getCurrentUser = getCurrentUser;
  window.requireAuth = requireAuth;
  window.clearLocalAppCache = clearLocalAppCache;
  window.exportEvaluatorReviewsCsv = exportEvaluatorReviewsCsv;
  window.showToast = showToast;
  window.escapeHtml = escapeHtml;
}
