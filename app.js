/**
 * ==========================================================================
 * INTERNAL HACKATHON 2026 - ULTRA-PREMIUM 3D REGISTRATION CONTROLLER (app.js)
 * Features:
 *   - Real-time Three.js WebGL 3D Cyber Wave Mesh Background
 *   - 3D Luminous Particle Swarm Cursor (Zero click delay, 100% responsive)
 *   - Smooth 3D Card Perspective Tilt & Dynamic Specular Shine
 *   - 100% Native, Zero-Lag Direct Input Focus & Live Validation
 *   - Direct 1-Step Submission to Google Sheets Web App
 *   - Instant Official Boarding Pass Ticket Generation
 * ==========================================================================
 */

// Application State
const state = {
  members: [], // [{ id, regNo, name, email, mobile }]
  memberCounter: 0,
  isSubmitting: false,
  successData: null
};

// DOM References
const elements = {
  formSection: document.getElementById("formSection"),
  successSection: document.getElementById("successSection"),
  form: document.getElementById("registrationForm"),
  
  teamName: document.getElementById("teamName"),
  teamNameCount: document.getElementById("teamNameCount"),
  collegeName: document.getElementById("collegeName"),
  leaderRegNo: document.getElementById("leaderRegNo"),
  leaderName: document.getElementById("leaderName"),
  leaderEmail: document.getElementById("leaderEmail"),
  leaderMobile: document.getElementById("leaderMobile"),
  
  membersContainer: document.getElementById("membersContainer"),
  addMemberBtn: document.getElementById("addMemberBtn"),
  memberLimitLabel: document.getElementById("memberLimitLabel"),
  slotCountText: document.getElementById("slotCountText"),
  slotDot1: document.getElementById("slotDot1"),
  slotDot2: document.getElementById("slotDot2"),
  slotDot3: document.getElementById("slotDot3"),
  
  validationErrorBox: document.getElementById("validationErrorBox"),
  errorList: document.getElementById("errorList"),
  submitBtn: document.getElementById("submitBtn"),
  
  // Success Ticket Card
  successRegId: document.getElementById("successRegId"),
  successTeamName: document.getElementById("successTeamName"),
  successCollegeName: document.getElementById("successCollegeName"),
  successLeaderName: document.getElementById("successLeaderName"),
  successTeamSize: document.getElementById("successTeamSize"),
  successRosterBody: document.getElementById("successRosterBody"),
  successTimestamp: document.getElementById("successTimestamp"),
  printBtn: document.getElementById("printBtn"),
  registerAnotherBtn: document.getElementById("registerAnotherBtn"),

  // Overlays, Canvas & 3D
  loadingOverlay: document.getElementById("loadingOverlay"),
  globalAlert: document.getElementById("globalAlert"),
  globalAlertTitle: document.getElementById("globalAlertTitle"),
  globalAlertMessage: document.getElementById("globalAlertMessage"),
  closeAlertBtn: document.getElementById("closeAlertBtn"),
  toastContainer: document.getElementById("toastContainer"),
  confettiCanvas: document.getElementById("confettiCanvas"),
  threeJsCanvas: document.getElementById("threeJsCanvas"),
  cursor3dCanvas: document.getElementById("cursor3dCanvas"),
  ambientSpotlight: document.getElementById("ambientSpotlight")
};

// ============================================================================
// INITIALIZATION
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  init3DBackgroundWave();
  init3DCursorAnimation();
  init3DTiltPhysics();
  initAmbientSpotlight();
  initMembers();
  bindEvents();
});

// ============================================================================
// 1. THREE.JS 3D FLOWING CYBER WAVE TERRAIN (BACKGROUND)
// ============================================================================
function init3DBackgroundWave() {
  const canvas = elements.threeJsCanvas;
  if (!canvas || typeof THREE === "undefined") return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, -6, 12);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // 3D Flowing Mesh Plane
  const cols = 55;
  const rows = 35;
  const geometry = new THREE.PlaneGeometry(65, 40, cols, rows);
  
  const material = new THREE.MeshBasicMaterial({
    color: 0x4f46e5,
    wireframe: true,
    transparent: true,
    opacity: 0.22
  });

  const waveMesh = new THREE.Mesh(geometry, material);
  waveMesh.rotation.x = -Math.PI / 3.4;
  waveMesh.position.y = -2.5;
  scene.add(waveMesh);

  // Point particles on wave vertices
  const pointsMat = new THREE.PointsMaterial({
    color: 0x06b6d4,
    size: 0.065,
    transparent: true,
    opacity: 0.65
  });
  const wavePoints = new THREE.Points(geometry, pointsMat);
  waveMesh.add(wavePoints);

  // Ambient Star Dust Particles
  const starCount = 80;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount * 3; i += 3) {
    starPos[i] = (Math.random() - 0.5) * 50;
    starPos[i + 1] = (Math.random() - 0.5) * 30;
    starPos[i + 2] = (Math.random() - 0.5) * 20;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));

  const starMat = new THREE.PointsMaterial({
    color: 0x818cf8,
    size: 0.08,
    transparent: true,
    opacity: 0.4
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Mouse & Touch Parallax
  let mouseX = 0, mouseY = 0;
  let targetRotY = 0, targetRotX = 0;

  function updateWavePointer(clientX, clientY) {
    mouseX = (clientX / window.innerWidth - 0.5) * 2;
    mouseY = (clientY / window.innerHeight - 0.5) * 2;
    targetRotY = mouseX * 0.25;
    targetRotX = -mouseY * 0.15;
  }

  window.addEventListener("pointermove", (e) => {
    updateWavePointer(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener("touchmove", (e) => {
    if (e.touches && e.touches.length > 0) {
      updateWavePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const posAttribute = geometry.attributes.position;
  const baseZ = new Float32Array(posAttribute.count);
  for (let i = 0; i < posAttribute.count; i++) {
    baseZ[i] = posAttribute.getZ(i);
  }

  let clock = 0;

  function animate() {
    requestAnimationFrame(animate);
    clock += 0.02;

    for (let i = 0; i < posAttribute.count; i++) {
      const u = (i % (cols + 1)) / cols;
      const v = Math.floor(i / (cols + 1)) / rows;

      const wave1 = Math.sin(u * 7 + clock) * Math.cos(v * 5 + clock * 0.8) * 1.6;
      const wave2 = Math.sin((u + v) * 4 + clock * 1.2) * 0.8;
      
      const distToMouse = Math.hypot(u - (mouseX * 0.5 + 0.5), v - (mouseY * 0.5 + 0.5));
      const mouseWave = Math.max(0, 1 - distToMouse * 2.5) * 1.2;

      posAttribute.setZ(i, baseZ[i] + wave1 + wave2 + mouseWave);
    }
    posAttribute.needsUpdate = true;

    waveMesh.rotation.z += (targetRotY * 0.3 - waveMesh.rotation.z) * 0.04;
    waveMesh.rotation.y += (targetRotY * 0.4 - waveMesh.rotation.y) * 0.04;
    stars.rotation.y += 0.0005;

    renderer.render(scene, camera);
  }

  animate();
}

// ============================================================================
// 2. 3D LUMINOUS PARTICLE SWARM CURSOR & TOUCH PARTICLES
// ============================================================================
function init3DCursorAnimation() {
  const canvas = elements.cursor3dCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  let prevX = -200, prevY = -200;
  const particles = [];
  const rings = [];

  function emitParticles(x, y) {
    const speed = Math.hypot(x - prevX, y - prevY);
    prevX = x;
    prevY = y;

    const count = Math.min(5, Math.floor(speed / 6) + 2);
    for (let i = 0; i < count; i++) {
      const depth = Math.random() * 40 - 20;
      particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        z: depth,
        vx: (Math.random() - 0.5) * 2 + (x - prevX) * 0.08,
        vy: (Math.random() - 0.5) * 2 + (y - prevY) * 0.08,
        vz: (Math.random() - 0.5) * 1.2,
        size: Math.random() * 3 + 1.5,
        alpha: 1,
        color: Math.random() > 0.4 ? "#06b6d4" : "#818cf8"
      });
    }
  }

  function emitShockwave(x, y) {
    rings.push({
      x: x,
      y: y,
      radius: 6,
      maxRadius: 46,
      tilt: Math.random() * 0.4 + 0.3,
      alpha: 1
    });

    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const spd = Math.random() * 4 + 2;
      particles.push({
        x: x,
        y: y,
        z: (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        vz: (Math.random() - 0.5) * 3,
        size: Math.random() * 3.2 + 2,
        alpha: 1,
        color: i % 2 === 0 ? "#06b6d4" : "#f59e0b"
      });
    }
  }

  // Pointer/Mouse events
  window.addEventListener("pointermove", (e) => {
    emitParticles(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener("pointerdown", (e) => {
    emitShockwave(e.clientX, e.clientY);
  }, { passive: true });

  // Mobile Touch events
  window.addEventListener("touchmove", (e) => {
    if (e.touches && e.touches.length > 0) {
      emitParticles(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener("touchstart", (e) => {
    if (e.touches && e.touches.length > 0) {
      emitShockwave(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  function renderCursor() {
    ctx.clearRect(0, 0, width, height);

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.radius += (r.maxRadius - r.radius) * 0.14;
      r.alpha -= 0.035;

      if (r.alpha <= 0) {
        rings.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.scale(1, r.tilt);
      ctx.beginPath();
      ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(6, 182, 212, ${r.alpha})`;
      ctx.lineWidth = 1.8;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#06b6d4";
      ctx.stroke();
      ctx.restore();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;
      p.alpha -= 0.024;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      const scale = Math.max(0.2, (100 + p.z) / 100);
      const renderSize = p.size * scale;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.shadowBlur = 12 * scale;
      ctx.shadowColor = p.color;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, renderSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(renderCursor);
  }

  renderCursor();
}

// ============================================================================
// 3. 3D TILT PHYSICS & AMBIENT SPOTLIGHT
// ============================================================================
function init3DTiltPhysics() {
  const cards = document.querySelectorAll("[data-tilt]");
  if (!cards.length) return;

  // On touch/mobile, tilt physics is gracefully bypassed
  if (window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;

  cards.forEach(card => {
    card.addEventListener("pointermove", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "BUTTON") {
        card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
        return;
      }

      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotX = ((y - centerY) / centerY) * -4;
      const rotY = ((x - centerX) / centerX) * 4;

      card.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.006, 1.006, 1.006)`;
      card.style.setProperty("--shine-x", `${(x / rect.width) * 100}%`);
      card.style.setProperty("--shine-y", `${(y / rect.height) * 100}%`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
    });
  });
}

function initAmbientSpotlight() {
  const spotlight = elements.ambientSpotlight;
  if (!spotlight) return;

  function updateSpotlight(x, y) {
    spotlight.style.left = `${x}px`;
    spotlight.style.top = `${y}px`;
  }

  window.addEventListener("pointermove", (e) => {
    updateSpotlight(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener("touchmove", (e) => {
    if (e.touches && e.touches.length > 0) {
      updateSpotlight(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });
}

// ============================================================================
// 4. TEAM MEMBERS & FORM MANAGEMENT
// ============================================================================
function initMembers() {
  elements.membersContainer.innerHTML = "";
  state.members = [];
  state.memberCounter = 0;

  // 1 default member (Leader + 1 Member = 2 total)
  addMember();
}

function bindEvents() {
  elements.addMemberBtn.addEventListener("click", () => addMember());
  elements.form.addEventListener("submit", handleSubmit);
  elements.printBtn.addEventListener("click", () => window.print());
  elements.registerAnotherBtn.addEventListener("click", resetForm);
  elements.closeAlertBtn.addEventListener("click", () => elements.globalAlert.classList.add("hidden"));

  // Real-time live validation
  elements.teamName.addEventListener("input", (e) => {
    const val = e.target.value;
    if (elements.teamNameCount) elements.teamNameCount.textContent = `${val.length} / 40`;
    validateLive("teamName", val.trim().length >= 3);
  });

  elements.collegeName.addEventListener("input", (e) => {
    validateLive("collegeName", e.target.value.trim().length > 2);
  });

  elements.leaderRegNo.addEventListener("input", (e) => {
    e.target.value = e.target.value.toUpperCase();
    validateLive("leaderRegNo", e.target.value.trim().length >= 3);
  });

  elements.leaderName.addEventListener("input", (e) => {
    validateLive("leaderName", e.target.value.trim().length >= 2);
  });

  elements.leaderEmail.addEventListener("input", (e) => {
    validateLive("leaderEmail", CONFIG.VALIDATION.EMAIL_REGEX.test(e.target.value.trim()));
  });

  elements.leaderMobile.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    validateLive("leaderMobile", CONFIG.VALIDATION.PHONE_REGEX.test(e.target.value));
  });
}

function validateLive(fieldId, isValid) {
  const container = document.getElementById(`field-${fieldId}`);
  if (!container) return;
  if (isValid) {
    container.classList.add("is-valid");
    container.classList.remove("has-error");
  } else {
    container.classList.remove("is-valid");
  }
}

function addMember() {
  const currentCount = state.members.length;
  const maxAdditional = (CONFIG.MAX_TOTAL_TEAM_SIZE || 4) - 1;

  if (currentCount >= maxAdditional) {
    showToast(`Maximum ${CONFIG.MAX_TOTAL_TEAM_SIZE || 4} total team members allowed.`, "error");
    return;
  }

  state.memberCounter++;
  const mId = `m_${Date.now()}_${state.memberCounter}`;
  const memberIndex = currentCount + 1;

  const card = document.createElement("div");
  card.className = "member-item-panel";
  card.id = `card-${mId}`;

  const isRemovable = currentCount >= (CONFIG.MIN_MEMBERS || 1);

  card.innerHTML = `
    <div class="member-panel-head">
      <span class="member-tag-title">
        <i class="fa-solid fa-user-astronaut"></i> 
        <span class="member-name-tag">Team Member #${memberIndex}</span>
        <span class="member-index-badge">Member ${memberIndex}</span>
      </span>
      ${isRemovable ? `
        <button type="button" class="btn-remove-member" data-id="${mId}">
          <i class="fa-solid fa-trash-can"></i> Remove
        </button>
      ` : ""}
    </div>

    <div class="form-grid two-col">
      <div class="form-field" id="field-${mId}-regNo">
        <label for="${mId}-regNo" class="field-label">College Registration Number <span class="req-star">*</span></label>
        <div class="input-box">
          <i class="fa-solid fa-id-badge field-icon"></i>
          <input type="text" id="${mId}-regNo" class="field-input uppercase" placeholder="e.g. 21AI00${memberIndex + 1}" required maxlength="25">
          <div class="input-valid-indicator"><i class="fa-solid fa-circle-check"></i></div>
        </div>
        <div class="field-error-text" id="error-${mId}-regNo"></div>
      </div>

      <div class="form-field" id="field-${mId}-name">
        <label for="${mId}-name" class="field-label">Full Name <span class="req-star">*</span></label>
        <div class="input-box">
          <i class="fa-solid fa-user field-icon"></i>
          <input type="text" id="${mId}-name" class="field-input" placeholder="e.g. Member Full Name" required maxlength="60">
          <div class="input-valid-indicator"><i class="fa-solid fa-circle-check"></i></div>
        </div>
        <div class="field-error-text" id="error-${mId}-name"></div>
      </div>

      <div class="form-field" id="field-${mId}-email">
        <label for="${mId}-email" class="field-label">Email Address <span class="req-star">*</span></label>
        <div class="input-box">
          <i class="fa-solid fa-envelope field-icon"></i>
          <input type="email" id="${mId}-email" class="field-input" placeholder="e.g. member${memberIndex}@example.com" required>
          <div class="input-valid-indicator"><i class="fa-solid fa-circle-check"></i></div>
        </div>
        <div class="field-error-text" id="error-${mId}-email"></div>
      </div>

      <div class="form-field" id="field-${mId}-mobile">
        <label for="${mId}-mobile" class="field-label">Mobile Number <span class="req-star">*</span></label>
        <div class="input-box phone-box">
          <div class="phone-country-tag">
            <span class="phone-flag">🇮🇳</span>
            <span class="phone-code">+91</span>
          </div>
          <input type="tel" id="${mId}-mobile" class="field-input phone-input" placeholder="10-digit mobile number" required maxlength="10">
          <div class="input-valid-indicator"><i class="fa-solid fa-circle-check"></i></div>
        </div>
        <div class="field-error-text" id="error-${mId}-mobile"></div>
      </div>
    </div>
  `;

  elements.membersContainer.appendChild(card);
  state.members.push({ id: mId });

  // Live input handlers
  const regInp = card.querySelector(`#${mId}-regNo`);
  regInp.addEventListener("input", (e) => {
    e.target.value = e.target.value.toUpperCase();
    validateLive(`${mId}-regNo`, e.target.value.trim().length >= 3);
  });

  const nameInp = card.querySelector(`#${mId}-name`);
  nameInp.addEventListener("input", (e) => {
    validateLive(`${mId}-name`, e.target.value.trim().length >= 2);
  });

  const emailInp = card.querySelector(`#${mId}-email`);
  emailInp.addEventListener("input", (e) => {
    validateLive(`${mId}-email`, CONFIG.VALIDATION.EMAIL_REGEX.test(e.target.value.trim()));
  });

  const mobInp = card.querySelector(`#${mId}-mobile`);
  mobInp.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    validateLive(`${mId}-mobile`, CONFIG.VALIDATION.PHONE_REGEX.test(e.target.value));
  });

  const removeBtn = card.querySelector(".btn-remove-member");
  if (removeBtn) {
    removeBtn.addEventListener("click", () => removeMember(mId));
  }

  updateMembersUI();
}

function removeMember(mId) {
  if (state.members.length <= (CONFIG.MIN_MEMBERS || 1)) {
    showToast(`At least ${CONFIG.MIN_MEMBERS || 1} team member is required.`, "error");
    return;
  }

  const card = document.getElementById(`card-${mId}`);
  if (card) card.remove();

  state.members = state.members.filter(m => m.id !== mId);
  updateMembersUI();
}

function updateMembersUI() {
  const cards = elements.membersContainer.querySelectorAll(".member-item-panel");
  cards.forEach((card, idx) => {
    const num = idx + 1;
    const nameTag = card.querySelector(".member-name-tag");
    const badge = card.querySelector(".member-index-badge");
    if (nameTag) nameTag.textContent = `Team Member #${num}`;
    if (badge) badge.textContent = `Member ${num}`;
    
    const removeBtn = card.querySelector(".btn-remove-member");
    if (cards.length <= (CONFIG.MIN_MEMBERS || 1)) {
      if (removeBtn) removeBtn.style.display = "none";
    } else {
      if (removeBtn) removeBtn.style.display = "inline-flex";
    }
  });

  const additionalCount = state.members.length;
  const total = 1 + additionalCount;
  const max = CONFIG.MAX_TOTAL_TEAM_SIZE || 4;

  if (elements.slotCountText) {
    elements.slotCountText.textContent = `${total} / ${max} Slots Filled`;
  }
  if (elements.memberLimitLabel) {
    elements.memberLimitLabel.textContent = `Team Size: ${total} / ${max} Members`;
  }

  if (elements.slotDot1) elements.slotDot1.classList.toggle("filled", additionalCount >= 1);
  if (elements.slotDot2) elements.slotDot2.classList.toggle("filled", additionalCount >= 2);
  if (elements.slotDot3) elements.slotDot3.classList.toggle("filled", additionalCount >= 3);

  elements.addMemberBtn.disabled = additionalCount >= (max - 1);
}

// ============================================================================
// 5. DIRECT SUBMISSION TO GOOGLE SHEETS
// ============================================================================
async function handleSubmit(e) {
  e.preventDefault();
  if (state.isSubmitting) return;

  clearErrors();
  const errors = [];

  // 1. Team Name
  const teamName = elements.teamName.value.trim();
  if (!teamName) {
    setError("teamName", "Team Name is required.");
    errors.push("Team Name is required.");
  } else if (teamName.length < 3) {
    setError("teamName", "Team Name must be at least 3 characters.");
    errors.push("Team Name must be at least 3 characters.");
  }

  // 2. College Name
  const collegeName = elements.collegeName.value.trim();
  if (!collegeName) {
    setError("collegeName", "College Name is required.");
    errors.push("College Name is required.");
  }

  // 3. Team Leader Details
  const leaderRegNo = elements.leaderRegNo.value.trim();
  if (!leaderRegNo) {
    setError("leaderRegNo", "Leader Registration Number is required.");
    errors.push("Leader Registration Number is required.");
  }

  const leaderName = elements.leaderName.value.trim();
  if (!leaderName) {
    setError("leaderName", "Leader Full Name is required.");
    errors.push("Leader Full Name is required.");
  }

  const leaderEmail = elements.leaderEmail.value.trim();
  if (!leaderEmail || !CONFIG.VALIDATION.EMAIL_REGEX.test(leaderEmail)) {
    setError("leaderEmail", "Enter a valid leader email address.");
    errors.push("Leader Email Address is invalid.");
  }

  const leaderMobile = elements.leaderMobile.value.replace(/\D/g, "");
  if (!leaderMobile || !CONFIG.VALIDATION.PHONE_REGEX.test(leaderMobile)) {
    setError("leaderMobile", "Enter a valid 10-digit mobile number.");
    errors.push("Leader Mobile Number is invalid.");
  }

  // 4. Team Members Details
  const memberList = [];
  state.members.forEach((m, idx) => {
    const num = idx + 1;
    const reg = document.getElementById(`${m.id}-regNo`).value.trim();
    const name = document.getElementById(`${m.id}-name`).value.trim();
    const email = document.getElementById(`${m.id}-email`).value.trim();
    const mobile = document.getElementById(`${m.id}-mobile`).value.replace(/\D/g, "");

    if (!reg) {
      setError(`${m.id}-regNo`, `Member #${num} Registration Number is required.`);
      errors.push(`Member #${num} Reg Number is missing.`);
    }
    if (!name) {
      setError(`${m.id}-name`, `Member #${num} Full Name is required.`);
      errors.push(`Member #${num} Name is missing.`);
    }
    if (!email || !CONFIG.VALIDATION.EMAIL_REGEX.test(email)) {
      setError(`${m.id}-email`, `Member #${num} email is invalid.`);
      errors.push(`Member #${num} Email is invalid.`);
    }
    if (!mobile || !CONFIG.VALIDATION.PHONE_REGEX.test(mobile)) {
      setError(`${m.id}-mobile`, `Member #${num} mobile is invalid.`);
      errors.push(`Member #${num} Mobile is invalid.`);
    }

    memberList.push({ regNo: reg, name, email, mobile, id: m.id, role: `Member #${num}` });
  });

  // 5. Intra-form duplicate check
  const people = [
    { role: "Team Leader", regNo: leaderRegNo, email: leaderEmail, mobile: leaderMobile, id: "leader" },
    ...memberList
  ];

  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      const p1 = people[i];
      const p2 = people[j];

      if (p1.regNo && p2.regNo && p1.regNo.toLowerCase() === p2.regNo.toLowerCase()) {
        const msg = `Duplicate Reg No (${p1.regNo}) between ${p1.role} and ${p2.role}.`;
        setError(`${p1.id}-regNo`, msg);
        setError(`${p2.id}-regNo`, msg);
        errors.push(msg);
      }
      if (p1.email && p2.email && p1.email.toLowerCase() === p2.email.toLowerCase()) {
        const msg = `Duplicate Email (${p1.email}) between ${p1.role} and ${p2.role}.`;
        setError(`${p1.id}-email`, msg);
        setError(`${p2.id}-email`, msg);
        errors.push(msg);
      }
      if (p1.mobile && p2.mobile && p1.mobile === p2.mobile) {
        const msg = `Duplicate Mobile (+91 ${p1.mobile}) between ${p1.role} and ${p2.role}.`;
        setError(`${p1.id}-mobile`, msg);
        setError(`${p2.id}-mobile`, msg);
        errors.push(msg);
      }
    }
  }

  // Display errors if any
  if (errors.length > 0) {
    elements.validationErrorBox.classList.remove("hidden");
    elements.errorList.innerHTML = errors.map(err => `<li>${err}</li>`).join("");
    const firstErr = document.querySelector(".form-field.has-error");
    if (firstErr) firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  // Prepare Payload
  const payload = {
    teamName,
    collegeName,
    leader: {
      regNo: leaderRegNo,
      name: leaderName,
      email: leaderEmail,
      mobile: leaderMobile
    },
    members: memberList.map(m => ({
      regNo: m.regNo,
      name: m.name,
      email: m.email,
      mobile: m.mobile
    })),
    submissionToken: "TX_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8)
  };

  // Lock UI & Send Registration with Concurrency Auto-Retry
  state.isSubmitting = true;
  elements.submitBtn.disabled = true;
  elements.submitBtn.innerHTML = `
    <span class="btn-text-content">
      <i class="fa-solid fa-spinner fa-spin"></i>
      <span>Confirming Registration...</span>
    </span>
  `;
  elements.loadingOverlay.classList.remove("hidden");

  try {
    const result = await postWithRetry(getActiveScriptUrl(), payload, 5);

    elements.loadingOverlay.classList.add("hidden");
    elements.submitBtn.disabled = false;
    elements.submitBtn.innerHTML = `
      <div class="btn-glow-layer"></div>
      <span class="btn-text-content">
        <i class="fa-solid fa-shield-check"></i>
        <span>Complete Registration</span>
      </span>
      <i class="fa-solid fa-arrow-right btn-arrow-icon"></i>
    `;
    state.isSubmitting = false;

    if (result && result.success) {
      state.successData = {
        registrationId: result.registrationId,
        teamName: payload.teamName,
        collegeName: payload.collegeName,
        leader: payload.leader,
        members: payload.members,
        teamSize: 1 + payload.members.length,
        timestamp: result.data ? result.data.timestamp : new Date().toLocaleString()
      };

      showSuccess(state.successData);
      triggerConfetti();
      showToast(`Registration Confirmed! Pass ID: ${result.registrationId}`, "success");
    } else {
      showGlobalAlert("Registration Notice", result.message || "Please verify your details and retry.", "error");
      showToast(result.message || "Error completing registration", "error");
    }
  } catch (err) {
    elements.loadingOverlay.classList.add("hidden");
    elements.submitBtn.disabled = false;
    elements.submitBtn.innerHTML = `
      <div class="btn-glow-layer"></div>
      <span class="btn-text-content">
        <i class="fa-solid fa-shield-check"></i>
        <span>Complete Registration</span>
      </span>
      <i class="fa-solid fa-arrow-right btn-arrow-icon"></i>
    `;
    state.isSubmitting = false;

    showGlobalAlert("Connection Notice", "Request encountered a network delay. Please tap Complete Registration to retry.", "error");
    showToast("Network timeout. Please retry.", "error");
  }
}

/**
 * Resilient HTTP POST with Exponential Backoff & Jitter for 500+ Concurrent Users
 */
async function postWithRetry(url, payload, maxRetries = 5) {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      const response = await fetch(url, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "text/plain;charset=utf-8" }
      });
      const result = await response.json();

      // If server lock was busy during a high-concurrency burst, retry with randomized backoff
      if (result && !result.success && result.message && (result.message.includes("busy") || result.message.includes("lock"))) {
        attempt++;
        if (attempt < maxRetries) {
          const delay = 800 * Math.pow(1.6, attempt) + Math.random() * 600;
          await new Promise(r => setTimeout(r, delay));
          continue;
        }
      }
      return result;
    } catch (err) {
      attempt++;
      if (attempt < maxRetries) {
        const delay = 700 * Math.pow(1.6, attempt) + Math.random() * 500;
        await new Promise(r => setTimeout(r, delay));
      } else {
        throw err;
      }
    }
  }
}

function setError(fieldId, msg) {
  const container = document.getElementById(`field-${fieldId}`);
  const errorEl = document.getElementById(`error-${fieldId}`);
  if (container) {
    container.classList.add("has-error");
    container.classList.remove("is-valid");
  }
  if (errorEl) errorEl.textContent = msg;
}

function clearErrors() {
  document.querySelectorAll(".form-field").forEach(el => {
    el.classList.remove("has-error");
  });
  document.querySelectorAll(".field-error-text").forEach(el => el.textContent = "");
  elements.validationErrorBox.classList.add("hidden");
  elements.errorList.innerHTML = "";
  elements.globalAlert.classList.add("hidden");
}

// ============================================================================
// 6. SUCCESS VIEW & REAL HIGH-DENSITY SCANNABLE QR CODE
// ============================================================================
function showSuccess(data) {
  elements.formSection.classList.add("hidden");
  elements.successSection.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });

  elements.successRegId.textContent = data.registrationId;
  elements.successTeamName.textContent = data.teamName;
  elements.successCollegeName.textContent = data.collegeName;
  elements.successLeaderName.textContent = data.leader.name;
  elements.successTeamSize.textContent = `${data.teamSize} Members`;
  elements.successTimestamp.textContent = `Timestamp: ${data.timestamp}`;

  let roster = `
    <tr>
      <td><strong>Team Leader</strong></td>
      <td>${escapeHtml(data.leader.name)}</td>
      <td><code style="color:#818cf8; font-family:var(--font-mono);">${escapeHtml(data.leader.regNo)}</code></td>
      <td>${escapeHtml(data.leader.email)}</td>
      <td>+91 ${escapeHtml(data.leader.mobile)}</td>
    </tr>
  `;

  data.members.forEach((m, idx) => {
    roster += `
      <tr>
        <td>Member #${idx + 1}</td>
        <td>${escapeHtml(m.name)}</td>
        <td><code style="color:#818cf8; font-family:var(--font-mono);">${escapeHtml(m.regNo)}</code></td>
        <td>${escapeHtml(m.email)}</td>
        <td>+91 ${escapeHtml(m.mobile)}</td>
      </tr>
    `;
  });

  elements.successRosterBody.innerHTML = roster;
  init3DTiltPhysics();
}

function resetForm() {
  elements.form.reset();
  initMembers();
  clearErrors();
  
  document.querySelectorAll(".form-field").forEach(el => el.classList.remove("is-valid"));
  if (elements.teamNameCount) elements.teamNameCount.textContent = "0 / 40";
  
  elements.successSection.classList.add("hidden");
  elements.formSection.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function triggerConfetti() {
  const canvas = elements.confettiCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ["#4F46E5", "#06B6D4", "#10B981", "#F59E0B", "#EC4899", "#818CF8"];
  const particles = [];

  for (let i = 0; i < 80; i++) {
    particles.push({
      x: canvas.width / 2,
      y: canvas.height / 2 + 50,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.8) * 14,
      size: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      opacity: 1
    });
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = 0;

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35;
      p.opacity -= 0.012;

      if (p.opacity > 0) {
        active++;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    });

    if (active > 0) requestAnimationFrame(render);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  render();
}

function showGlobalAlert(title, message, type = "error") {
  elements.globalAlertTitle.textContent = title;
  elements.globalAlertMessage.textContent = message;
  elements.globalAlert.className = `global-alert ${type}`;
  elements.globalAlert.classList.remove("hidden");
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast-item ${type}`;
  const icon = type === "success" ? "fa-circle-check text-green" : "fa-circle-xmark" ;
  toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${escapeHtml(message)}</span>`;
  elements.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Suppress Netlify Injected Badge
function removeNetlifyBadge() {
  const selectors = '[data-netlify-badge], .netlify-badge, .netlify-drawer, iframe[src*="netlify"], div[class*="netlify-badge"], div[class*="netlify-drawer"], #netlify-badge, #netlify-drawer-root, [class*="netlify-identity"], .powered-by-netlify, a[href*="netlify.com"]';
  document.querySelectorAll(selectors).forEach(el => el.remove());
}
window.addEventListener("DOMContentLoaded", removeNetlifyBadge);
window.addEventListener("load", removeNetlifyBadge);
setTimeout(removeNetlifyBadge, 500);
setTimeout(removeNetlifyBadge, 1500);
setTimeout(removeNetlifyBadge, 3000);

