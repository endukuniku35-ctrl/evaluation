/**
 * Internal Hackathon Registration - Configuration
 * Edit these settings as needed for your hackathon.
 */
const CONFIG = {
  // Hackathon Branding
  HACKATHON_NAME: "INTERNAL HACKATHON 2026",
  HACKATHON_SUBTITLE: "Innovate • Collaborate • Build the Future",
  ACADEMIC_YEAR: "2026",
  
  // Registration ID Prefix (e.g. HK26-0001)
  REG_ID_PREFIX: "HK26-",

  // Team Size Constraints (Leader + Members)
  // MIN_MEMBERS = 1 (Leader + 1 Member = 2 total minimum)
  // MAX_MEMBERS = 3 (Leader + 3 Members = 4 total maximum)
  MIN_MEMBERS: 1,
  MAX_MEMBERS: 3,
  MAX_TOTAL_TEAM_SIZE: 4,
  MIN_TOTAL_TEAM_SIZE: 2,

  // Google Apps Script Web App Deployment URL
  // Replace this with your deployed Google Apps Script Web App URL.
  // Can also be set/overridden in the browser UI.
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzy3sgaMntPLuJZ7a4q5eXNsPDpVxjXsFC8OUUoSq7agmrYH1SWLZkBiHL-VyDUmx49/exec",

  // Validation Rules
  VALIDATION: {
    // 10-digit Indian Mobile Number starting with 6, 7, 8, or 9
    PHONE_REGEX: /^[6-9]\d{9}$/,
    // Standard Email format
    EMAIL_REGEX: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    // Length limits
    MIN_NAME_LENGTH: 2,
    MAX_NAME_LENGTH: 60,
    MIN_TEAM_NAME_LENGTH: 3,
    MAX_TEAM_NAME_LENGTH: 40,
    MIN_REG_NO_LENGTH: 3,
    MAX_REG_NO_LENGTH: 25
  }
};

// Allow user to persist custom Apps Script URL in localStorage for easy testing
function getActiveScriptUrl() {
  const savedUrl = localStorage.getItem("HACKATHON_CUSTOM_SCRIPT_URL");
  if (savedUrl && savedUrl.trim().length > 10) {
    return savedUrl.trim();
  }
  return CONFIG.SCRIPT_URL;
}

function setActiveScriptUrl(url) {
  if (url && url.trim().length > 10) {
    localStorage.setItem("HACKATHON_CUSTOM_SCRIPT_URL", url.trim());
    return true;
  }
  localStorage.removeItem("HACKATHON_CUSTOM_SCRIPT_URL");
  return false;
}
