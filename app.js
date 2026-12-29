(() => {
  const screens = document.querySelectorAll('.screen');
  const navPills = document.querySelectorAll('.nav-pill');

  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');

  let soundEnabled = true;
  let audioCtx = null;

  function playTone(freq = 520, duration = 0.08, type = 'triangle') {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio autoplay restrictions
    }
  }

  function switchScreen(targetId) {
    screens.forEach((s) => s.classList.toggle('active', s.id === `screen-${targetId}`));
    navPills.forEach((p) => p.classList.toggle('active', p.dataset.screen === targetId));
    playTone(440, 0.06);
    if (targetId === 'hud') resizeCanvas();
  }

  navPills.forEach((pill) => {
    pill.addEventListener('click', () => switchScreen(pill.dataset.screen));
  });

  document.getElementById('btn-play-now').addEventListener('click', () => {
    currentLevel = 1;
    switchScreen('hud');
    startGame();
  });

  document.getElementById('btn-play-l2').addEventListener('click', () => {
    currentLevel = 2;
    switchScreen('hud');
    startGame();
  });

  document.getElementById('btn-play-l3').addEventListener('click', () => {
    currentLevel = 3;
    switchScreen('hud');
    startGame();
  });

  const STORAGE_KEY = 'kaleido_aperture_progress';
  let progress = { unlocked: 1, completed: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved.unlocked === 'number') progress = saved;
  } catch { /* ignore */ }

  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch { /* ignore */ }
  }

  function syncLevelUI() {
    [1, 2, 3].forEach((lvl) => {
      const cardBtn = document.getElementById(`btn-card-l${lvl}`);
      const card = cardBtn?.closest('.level-card');
      const menuBtn = lvl === 2 ? document.getElementById('btn-play-l2') : lvl === 3 ? document.getElementById('btn-play-l3') : null;
      const isUnlocked = lvl <= progress.unlocked;
      const isCompleted = progress.completed.includes(lvl);

      if (card) card.classList.toggle('locked', !isUnlocked);
      if (cardBtn) {
        cardBtn.disabled = !isUnlocked;
        cardBtn.textContent = !isUnlocked ? `LOCKED (LVL ${lvl - 1})` : isCompleted ? `COMPLETED • REPLAY` : `PLAY LEVEL ${lvl}`;
      }
      if (menuBtn) {
        menuBtn.disabled = !isUnlocked;
      }
    });
  }
  syncLevelUI();

  document.getElementById('btn-card-l1').addEventListener('click', () => {
    currentLevel = 1;
    switchScreen('hud');
    startGame();
  });
  document.getElementById('btn-card-l2').addEventListener('click', () => {
    currentLevel = 2;
    switchScreen('hud');
    startGame();
  });
  document.getElementById('btn-card-l3').addEventListener('click', () => {
    currentLevel = 3;
    switchScreen('hud');
    startGame();
  });

  // Sound Toggle
  const btnSound = document.getElementById('btn-sound');
  btnSound.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    btnSound.style.opacity = soundEnabled ? '1' : '0.45';
    if (soundEnabled) playTone(660, 0.08);
  });

  // Modal helpers
  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.add('open');
    modalBackdrop.setAttribute('aria-hidden', 'false');
    playTone(380, 0.07);
  }

  function closeModal() {
    modalBackdrop.classList.remove('open');
    modalBackdrop.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('btn-close-modal').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  function showLeaderboard() {
    openModal(
      'CATHEDRAL LEADERBOARD',
      `
      <div class="lb-row"><span>#01 • SOLSTICE_V</span><strong>184,200</strong></div>
      <div class="lb-row"><span>#02 • PRISM_KAI</span><strong>162,950</strong></div>
      <div class="lb-row"><span>#03 • NOCTURNE</span><strong>141,080</strong></div>
      <div class="lb-row"><span>#04 • ARCHON_77 (YOU)</span><strong>124,500</strong></div>
      `
    );
  }

  function showSettings() {
    openModal(
      'SYSTEM CALIBRATION',
      `
      <p>Tune cathedral bloom, audio synthesis, and glass refraction.</p>
      <div class="lb-row"><span>Synth Audio</span><strong>${soundEnabled ? 'ENABLED' : 'MUTED'}</strong></div>
      <div class="lb-row"><span>Scanline Veil</span><strong>${document.body.classList.contains('scanlines') ? 'ON' : 'OFF'}</strong></div>
      <button class="arcade-btn btn-sapphire btn-sm" onclick="document.getElementById('btn-close-modal').click()">DONE</button>
      `
    );
  }

  document.getElementById('btn-open-leaderboard').addEventListener('click', showLeaderboard);
  document.getElementById('btn-settings').addEventListener('click', showSettings);
  document.getElementById('btn-open-settings-2').addEventListener('click', showSettings);

  // UI Kit Controls
  document.getElementById('toggle-scanlines').addEventListener('change', (e) => {
    document.body.classList.toggle('scanlines', e.target.checked);
  });

  const refractionSlider = document.getElementById('refraction-slider');
  const refractionVal = document.getElementById('refraction-val');
  refractionSlider.addEventListener('input', (e) => {
    const val = e.target.value;
    refractionVal.textContent = `${val}%`;
    document.documentElement.style.setProperty('--refraction', (val / 100).toFixed(2));
  });

  // Live Arcade Canvas Mini-Game
  const canvas = document.getElementById('arcade-canvas');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('arena-start-overlay');
  const scoreEl = document.getElementById('hud-score');
  const comboEl = document.getElementById('hud-combo');
  const waveEl = document.getElementById('hud-wave');
  const focusEl = document.getElementById('hud-focus');
  const hpTextEl = document.getElementById('hud-hp-text');
  const feedEl = document.getElementById('hud-feed');
  const barSegs = document.querySelectorAll('#hud-health-bar .bar-seg');

  const JEWEL_COLORS = ['#ff2a5f', '#ffab00', '#00e676', '#2979ff', '#b388ff', '#00e5ff'];
  const SILHOUETTE_TYPES = ['butterfly', 'bird', 'star', 'shard'];

  let currentLevel = 1;
  let gameRunning = false;
  let paused = false;
  let score = 0;
  let combo = 1;
  let lightEnergy = 100;
  let focusQuality = 100;
  let wave = 1;
  let shards = [];
  let particles = [];
  let popups = [];
  let shockwaves = [];
  const unlockedAchievements = new Set();
  let lastSpawn = 0;
  let lastFrameTime = 0;
  let animId = null;

  // Tilting Beam & Fragile Crystal Payload Physics
  let beamAngle = 0;
  let crystalX = 0; // -1 to 1 normalized along beam
  let crystalVx = 0;
  const keysHeld = {};

  // Controllable Symmetry Shared Aperture State
  const SYMMETRY_OPTIONS = [6, 8, 12];
  let symIndex = 1; // default 8x
  let symmetryFolds = SYMMETRY_OPTIONS[symIndex];
  let mouseFollow = true;
  let targetRadius = 90;
  let currentRadius = 90;
  let targetAngle = 0;
  let currentAngle = 0;

  const btnSymmetry = document.getElementById('btn-symmetry-mode');
  const btnMouseFollow = document.getElementById('btn-mouse-follow');

  btnSymmetry.addEventListener('click', () => {
    symIndex = (symIndex + 1) % SYMMETRY_OPTIONS.length;
    symmetryFolds = SYMMETRY_OPTIONS[symIndex];
    btnSymmetry.querySelector('.btn-label').textContent = `SYMMETRY: ${symmetryFolds}x`;
    playTone(580, 0.07);
    setFeed(`APERTURE SYMMETRY SET TO ${symmetryFolds}x`);
  });

  btnMouseFollow.addEventListener('click', () => {
    mouseFollow = !mouseFollow;
    btnMouseFollow.querySelector('.btn-label').textContent = `MOUSE: ${mouseFollow ? 'ON' : 'OFF'}`;
    playTone(460, 0.07);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!mouseFollow) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.5;
    const dx = e.clientX - rect.left - cx;
    const dy = e.clientY - rect.top - cy;
    const maxR = Math.min(cx, cy) * 0.85;
    targetRadius = Math.max(28, Math.min(maxR, Math.hypot(dx, dy)));
    targetAngle = Math.atan2(dy, dx);
  });

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(300, Math.floor(rect.width));
    canvas.height = Math.max(260, Math.floor(rect.height));
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function updateHud() {
    scoreEl.textContent = String(score).padStart(6, '0');
    comboEl.textContent = `x${combo}`;
    waveEl.textContent = `L${currentLevel} • ${String(wave).padStart(2, '0')}`;
    focusEl.textContent = `${Math.round(focusQuality)}%`;
    const pct = Math.max(0, Math.round(lightEnergy));
    hpTextEl.textContent = `${pct}%`;
    const filledCount = Math.ceil((pct / 100) * 5);
    barSegs.forEach((seg, idx) => {
      seg.classList.toggle('filled', idx < filledCount);
    });
  }

  function setFeed(msg) {
    feedEl.innerHTML = `<span class="feed-pill">${msg}</span>`;
  }

  function spawnShard() {
    const size = 18 + Math.random() * 14;
    const type = SILHOUETTE_TYPES[Math.floor(Math.random() * SILHOUETTE_TYPES.length)];
    let laneOffset = 0;
    if (currentLevel === 2) laneOffset = (Math.random() < 0.5 ? -0.25 : 0.25) * canvas.width;
    else if (currentLevel === 3) laneOffset = ([-0.32, 0, 0.32][Math.floor(Math.random() * 3)]) * canvas.width;
    const speedMult = currentLevel === 3 ? 2.6 : currentLevel === 2 ? 1.8 : 0.8;
    const x = Math.max(size + 20, Math.min(canvas.width - size - 20, canvas.width * 0.5 + laneOffset + (Math.random() - 0.5) * (canvas.width * 0.35)));
    shards.push({
      x,
      y: size + 20 + Math.random() * (canvas.height - size * 2 - 90),
      vx: (Math.random() - 0.5) * speedMult,
      vy: (Math.random() - 0.5) * speedMult * 0.85,
      size,
      type,
      color: JEWEL_COLORS[Math.floor(Math.random() * JEWEL_COLORS.length)],
      life: 1,
      decay: (currentLevel === 3 ? 0.0058 : currentLevel === 2 ? 0.0045 : 0.0028) + wave * 0.0008,
      rot: Math.random() * Math.PI * 2,
    });
  }

  function drawSilhouette(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.globalAlpha = Math.max(0.25, s.life);
    ctx.fillStyle = s.color;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 2;

    if (s.type === 'butterfly') {
      ctx.beginPath();
      ctx.ellipse(-s.size * 0.45, -s.size * 0.2, s.size * 0.5, s.size * 0.35, -0.4, 0, Math.PI * 2);
      ctx.ellipse(s.size * 0.45, -s.size * 0.2, s.size * 0.5, s.size * 0.35, 0.4, 0, Math.PI * 2);
      ctx.ellipse(-s.size * 0.35, s.size * 0.3, s.size * 0.35, s.size * 0.25, 0.3, 0, Math.PI * 2);
      ctx.ellipse(s.size * 0.35, s.size * 0.3, s.size * 0.35, s.size * 0.25, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (s.type === 'bird') {
      ctx.beginPath();
      ctx.moveTo(-s.size, -s.size * 0.2);
      ctx.quadraticCurveTo(-s.size * 0.4, -s.size * 0.7, 0, 0);
      ctx.quadraticCurveTo(s.size * 0.4, -s.size * 0.7, s.size, -s.size * 0.2);
      ctx.quadraticCurveTo(0, s.size * 0.25, -s.size, -s.size * 0.2);
      ctx.fill();
      ctx.stroke();
    } else if (s.type === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? s.size : s.size * 0.45;
        const a = (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -s.size);
      ctx.lineTo(s.size * 0.78, 0);
      ctx.lineTo(0, s.size);
      ctx.lineTo(-s.size * 0.78, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function endGame(victory) {
    gameRunning = false;
    if (victory) {
      if (!progress.completed.includes(currentLevel)) progress.completed.push(currentLevel);
      if (currentLevel < 3 && progress.unlocked < currentLevel + 1) progress.unlocked = currentLevel + 1;
      saveProgress();
      syncLevelUI();
    }
    const levelNames = { 1: 'First Light', 2: 'Fractured Symmetry', 3: 'Eternal Prism' };
    const perfScore = (focusQuality * 0.6) + (lightEnergy * 0.4);
    const rating = !victory ? 'F' : perfScore >= 85 ? 'S' : perfScore >= 70 ? 'A' : perfScore >= 55 ? 'B' : 'C';
    const title = victory ? `LEVEL ${currentLevel} COMPLETE!` : 'PRISM SHATTERED';
    const msg = victory
      ? `You mastered ${levelNames[currentLevel]} with ${score.toLocaleString()} points!`
      : `Light faded or crystal destabilized. Final Score: ${score.toLocaleString()}`;

    openModal(
      title,
      `
      <p>${msg}</p>
      <div class="lb-row"><span>Level</span><strong>${currentLevel} • ${levelNames[currentLevel]}</strong></div>
      <div class="lb-row"><span>Performance Rating</span><strong>RANK ${rating}</strong></div>
      <div class="lb-row"><span>Final Score</span><strong>${score.toLocaleString()}</strong></div>
      <div class="lb-row"><span>Focus Accuracy</span><strong>${Math.round(focusQuality)}%</strong></div>
      <div class="menu-row">
        ${victory && currentLevel < 3 ? `<button class="arcade-btn btn-primary btn-sm" id="btn-modal-next">NEXT: LEVEL ${currentLevel + 1}</button>` : ''}
        <button class="arcade-btn btn-sapphire btn-sm" id="btn-modal-replay">REPLAY</button>
        <button class="arcade-btn btn-amethyst btn-sm" id="btn-modal-menu">MAIN MENU</button>
      </div>
      `
    );
    const nextBtn = document.getElementById('btn-modal-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        closeModal();
        currentLevel += 1;
        startGame();
      });
    }
    document.getElementById('btn-modal-replay').addEventListener('click', () => {
      closeModal();
      startGame();
    });
    document.getElementById('btn-modal-menu').addEventListener('click', () => {
      closeModal();
      switchScreen('menu');
    });
  }

  function burstParticles(x, y, color) {
    shockwaves.push({ x, y, r: 8, maxR: 46, color, alpha: 0.9 });
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      const speed = 1.5 + Math.random() * 3;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        alpha: 1,
      });
    }
  }

  function spawnPopup(x, y, text, color = '#00e5ff') {
    popups.push({ x, y, text, color, alpha: 1, vy: -1.1 });
  }

  function checkAchievements() {
    if (score >= 100 && !unlockedAchievements.has('first')) {
      unlockedAchievements.add('first');
      setFeed('ACHIEVEMENT UNLOCKED: FIRST SHATTER');
    } else if (combo >= 10 && !unlockedAchievements.has('combo10')) {
      unlockedAchievements.add('combo10');
      setFeed('ACHIEVEMENT UNLOCKED: PRISM CHAIN x10!');
      playTone(880, 0.14);
    } else if (score >= 2000 && !unlockedAchievements.has('master')) {
      unlockedAchievements.add('master');
      setFeed('ACHIEVEMENT UNLOCKED: CATHEDRAL ARCHON!');
      playTone(960, 0.16);
    }
  }

  function startGame() {
    resizeCanvas();
    score = 0;
    combo = 1;
    lightEnergy = 100;
    focusQuality = 100;
    wave = 1;
    beamAngle = 0;
    crystalX = 0;
    crystalVx = 0;
    shards = [];
    particles = [];
    paused = false;
    gameRunning = true;
    overlay.classList.add('hidden');
    updateHud();
    setFeed(currentLevel === 1 ? 'LEVEL 1: FIRST LIGHT • CATCH SILHOUETTES' : 'LEVEL 2: FRACTURED SYMMETRY • DUAL LANES');
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(loop);
  }

  let beamAngularVel = 0;

  function drawBeamAndCrystal(dt = 1) {
    const tiltInput = (keysHeld['KeyE'] || keysHeld['TiltRight'] ? 1 : 0) - (keysHeld['KeyQ'] || keysHeld['TiltLeft'] ? 1 : 0);
    beamAngularVel += tiltInput * 0.0045 * dt;
    // Gentle self-centering torque when no input
    if (tiltInput === 0) beamAngularVel -= beamAngle * 0.015 * dt;

    // Level-based environmental disturbance
    if (currentLevel === 2) {
      beamAngularVel += Math.sin(performance.now() * 0.0025) * 0.0008 * dt;
    } else if (currentLevel === 3) {
      beamAngularVel += Math.sin(performance.now() * 0.0038) * 0.0014 * dt;
    }

    beamAngularVel *= Math.pow(0.86, dt);
    beamAngle = Math.max(-0.38, Math.min(0.38, beamAngle + beamAngularVel * dt));

    // Sub-stepped 2D crystal gravity along tilting beam
    const subSteps = 2;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      crystalVx += Math.sin(beamAngle) * 0.0038 * subDt;
      crystalVx *= Math.pow(0.965, subDt);
      crystalX += crystalVx * subDt;
    }

    if (Math.abs(crystalX) > 1.05) {
      playTone(140, 0.2, 'sawtooth');
      endGame(false);
      return;
    }

    const bx = canvas.width * 0.5;
    const by = canvas.height - 28;
    const halfLen = Math.min(130, canvas.width * 0.24);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(beamAngle);

    // Tilting beam
    ctx.strokeStyle = '#00e5ff';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-halfLen, 0);
    ctx.lineTo(halfLen, 0);
    ctx.stroke();

    // Fragile crystal payload
    const cx = crystalX * (halfLen - 14);
    ctx.fillStyle = Math.abs(crystalX) > 0.75 ? '#ff2a5f' : '#b388ff';
    ctx.shadowColor = ctx.fillStyle;
    ctx.beginPath();
    ctx.moveTo(cx, -22);
    ctx.lineTo(cx + 10, -10);
    ctx.lineTo(cx, 0);
    ctx.lineTo(cx - 10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawSymmetryAperture(dt = 1) {
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;

    // Frame-rate-independent lerp & shortest-path angle
    const lerpFactor = 1 - Math.pow(0.86, dt);
    currentRadius += (targetRadius - currentRadius) * lerpFactor;
    let angleDiff = targetAngle - currentAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    currentAngle += angleDiff * lerpFactor;
    if (!mouseFollow) currentAngle += 0.012 * dt;

    // Iris Focus Quality (optimal ring ~95px)
    const optimalR = Math.min(canvas.width, canvas.height) * 0.24;
    focusQuality = Math.max(35, 100 - Math.abs(currentRadius - optimalR) * 0.55);

    // Subtle aperture ring guide & misaligned axis in Level 2
    ctx.save();
    ctx.strokeStyle = focusQuality > 80 ? 'rgba(0, 230, 118, 0.35)' : 'rgba(0, 229, 255, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, currentRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const step = (Math.PI * 2) / symmetryFolds;
    const axisDrift = currentLevel === 3
      ? Math.sin(performance.now() * 0.0028) * 0.32
      : currentLevel === 2
        ? Math.sin(performance.now() * 0.0015) * 0.18
        : 0;
    for (let i = 0; i < symmetryFolds; i++) {
      const a = currentAngle + i * step + (i % 2 === 0 ? axisDrift : -axisDrift);
      const bx = cx + Math.cos(a) * currentRadius;
      const by = cy + Math.sin(a) * currentRadius;
      const color = JEWEL_COLORS[i % JEWEL_COLORS.length];

      // Draw symmetric stained-glass blade
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#090b12';
      ctx.stroke();
      ctx.restore();

      // Check collision with falling shards
      for (let j = shards.length - 1; j >= 0; j--) {
        const s = shards[j];
        if (Math.hypot(bx - s.x, by - s.y) <= s.size + 14) {
          burstParticles(s.x, s.y, s.color);
          shards.splice(j, 1);
          const isPerfect = focusQuality >= 85;
          const gained = (isPerfect ? 150 : 100) * combo;
          score += gained;
          combo = Math.min(32, combo + 1);
          lightEnergy = Math.min(100, lightEnergy + (isPerfect ? 6 : 3));
          wave = 1 + Math.floor(score / 2500);
          spawnPopup(s.x, s.y - 10, isPerfect ? `PERFECT! +${gained}` : `+${gained}`, isPerfect ? '#00e676' : s.color);
          checkAchievements();
          // Draw expanding capture shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 2.2 * dt;
        sw.alpha -= 0.045 * dt;
        if (sw.alpha <= 0 || sw.r >= sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      updateHud();
          playTone(440 + combo * 24, 0.06);
          setFeed(isPerfect ? `PERFECT FOCUS • +${gained} (x${combo})` : `APERTURE CATCH • COMBO x${combo}`);
        }
      }
    }
  }

  let obstacleAngle = 0;
  let obstacleCooldown = 0;

  function drawPrismObstacles(dt = 1) {
    if (currentLevel !== 3) return;
    obstacleAngle += 0.022 * dt;
    if (obstacleCooldown > 0) obstacleCooldown = Math.max(0, obstacleCooldown - dt);

    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;
    const orbitR = Math.min(cx, cy) * 0.52;

    for (let k = 0; k < 3; k++) {
      const a = obstacleAngle + (k * Math.PI * 2) / 3;
      const ox = cx + Math.cos(a) * orbitR;
      const oy = cy + Math.sin(a) * orbitR;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(-obstacleAngle * 2);
      ctx.fillStyle = 'rgba(255, 42, 95, 0.85)';
      ctx.shadowColor = '#ff2a5f';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(12, 10);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#090b12';
      ctx.stroke();
      ctx.restore();

      // Check collision with symmetric aperture blades
      if (obstacleCooldown <= 0) {
        const step = (Math.PI * 2) / symmetryFolds;
        const axisDrift = Math.sin(performance.now() * 0.0028) * 0.32;
        for (let i = 0; i < symmetryFolds; i++) {
          const ba = currentAngle + i * step + (i % 2 === 0 ? axisDrift : -axisDrift);
          const bx = cx + Math.cos(ba) * currentRadius;
          const by = cy + Math.sin(ba) * currentRadius;
          if (Math.hypot(bx - ox, by - oy) < 22) {
            obstacleCooldown = 35;
            combo = 1;
            lightEnergy = Math.max(0, lightEnergy - 10);
            spawnPopup(ox, oy - 12, 'HAZARD! -10%', '#ff2a5f');
            playTone(150, 0.14, 'sawtooth');
            setFeed('PRISM OBSTACLE HIT • COMBO RESET');
            break;
          }
        }
      }
    }
  }

  function loop(ts) {
    if (!gameRunning) return;
    const dt = lastFrameTime ? Math.min((ts - lastFrameTime) / 16.6667, 2.5) : 1;
    lastFrameTime = ts;

    if (!paused) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      drawSymmetryAperture(dt);
      drawPrismObstacles(dt);

      if (ts - lastSpawn > Math.max(420, 1100 - wave * 90)) {
        spawnShard();
        lastSpawn = ts;
      }

      // Dynamic light-fading
      const fadeRate = currentLevel === 3 ? 0.062 : currentLevel === 2 ? 0.045 : 0.025;
      lightEnergy = Math.max(0, lightEnergy - fadeRate * dt);
      if (lightEnergy <= 0) {
        // Draw expanding capture shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 2.2 * dt;
        sw.alpha -= 0.045 * dt;
        if (sw.alpha <= 0 || sw.r >= sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      updateHud();
        endGame(false);
        return;
      }

      // Draw silhouettes with arena-bounds reflection
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x < s.size || s.x > canvas.width - s.size) s.vx *= -1;
        if (s.y < s.size || s.y > canvas.height - s.size - 60) s.vy *= -1;
        s.life -= s.decay * dt;
        s.rot += 0.015 * dt;

        if (s.life <= 0) {
          shards.splice(i, 1);
          combo = 1;
          lightEnergy = Math.max(0, lightEnergy - 8);
          // Draw expanding capture shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 2.2 * dt;
        sw.alpha -= 0.045 * dt;
        if (sw.alpha <= 0 || sw.r >= sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      updateHud();
          playTone(180, 0.12, 'sawtooth');
          if (lightEnergy <= 0) {
            endGame(false);
            return;
          }
          continue;
        }

        drawSilhouette(s);
      }

      drawBeamAndCrystal(dt);

      const targetGoal = currentLevel === 3 ? 10000 : currentLevel === 2 ? 6000 : 3000;
      if (score >= targetGoal) {
        playTone(740, 0.18);
        endGame(true);
        return;
      }

      // Draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= 0.03 * dt;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 4, 4);
        ctx.restore();
      }

      // Draw expanding capture shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 2.2 * dt;
        sw.alpha -= 0.045 * dt;
        if (sw.alpha <= 0 || sw.r >= sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      updateHud();

      // Draw floating score & bonus popups
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.y += pop.vy * dt;
        pop.alpha -= 0.022 * dt;
        if (pop.alpha <= 0) {
          popups.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = pop.alpha;
        ctx.font = '700 13px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = pop.color;
        ctx.shadowColor = pop.color;
        ctx.shadowBlur = 10;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
    }
    animId = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!gameRunning || paused) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    for (let i = shards.length - 1; i >= 0; i--) {
      const s = shards[i];
      const dist = Math.hypot(mx - s.x, my - s.y);
      if (dist <= s.size + 10) {
        burstParticles(s.x, s.y, s.color);
        shards.splice(i, 1);
        score += 100 * combo;
        combo = Math.min(32, combo + 1);
        wave = 1 + Math.floor(score / 2500);
        // Draw expanding capture shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 2.2 * dt;
        sw.alpha -= 0.045 * dt;
        if (sw.alpha <= 0 || sw.r >= sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      updateHud();
        playTone(440 + combo * 24, 0.07);
        setFeed(`+${100 * (combo - 1)} • COMBO x${combo}`);
        return;
      }
    }
  });

  function triggerPrismBurst() {
    if (!gameRunning || paused || shards.length === 0) return;
    shards.forEach((s) => {
      burstParticles(s.x, s.y, s.color);
      score += 50 * combo;
    });
    shards = [];
    updateHud();
    playTone(880, 0.14);
    setFeed('PRISM BURST ACTIVATED!');
  }

  document.getElementById('btn-start-game').addEventListener('click', startGame);
  document.getElementById('btn-burst').addEventListener('click', triggerPrismBurst);
  document.getElementById('btn-pause').addEventListener('click', () => {
    if (!gameRunning) return;
    paused = !paused;
    document.getElementById('btn-pause').textContent = paused ? 'RESUME' : 'PAUSE';
    setFeed(paused ? 'PAUSED' : 'RESUMED');
  });

  const btnTiltLeft = document.getElementById('btn-tilt-left');
  const btnTiltRight = document.getElementById('btn-tilt-right');
  btnTiltLeft.addEventListener('pointerdown', () => { keysHeld['TiltLeft'] = true; });
  btnTiltLeft.addEventListener('pointerup', () => { keysHeld['TiltLeft'] = false; });
  btnTiltLeft.addEventListener('pointerleave', () => { keysHeld['TiltLeft'] = false; });
  btnTiltRight.addEventListener('pointerdown', () => { keysHeld['TiltRight'] = true; });
  btnTiltRight.addEventListener('pointerup', () => { keysHeld['TiltRight'] = false; });
  btnTiltRight.addEventListener('pointerleave', () => { keysHeld['TiltRight'] = false; });

  window.addEventListener('keydown', (e) => {
    keysHeld[e.code] = true;
    if (e.code === 'Space' && document.getElementById('screen-hud').classList.contains('active')) {
      e.preventDefault();
      triggerPrismBurst();
    } else if (e.code === 'Escape' && gameRunning) {
      paused = !paused;
      document.getElementById('btn-pause').textContent = paused ? 'RESUME' : 'PAUSE';
      setFeed(paused ? 'PAUSED' : 'RESUMED');
    }
  });
  window.addEventListener('keyup', (e) => {
    keysHeld[e.code] = false;
  });

  // Animated Stained-Glass Rose Window Background Canvas
  const roseCanvas = document.getElementById('rose-canvas');
  const rCtx = roseCanvas.getContext('2d');
  const ROSE_PALETTE = [
    ['rgba(255, 42, 95, 0.42)', 'rgba(255, 42, 95, 0.12)'],
    ['rgba(255, 171, 0, 0.42)', 'rgba(255, 171, 0, 0.12)'],
    ['rgba(0, 230, 118, 0.36)', 'rgba(0, 230, 118, 0.10)'],
    ['rgba(41, 121, 255, 0.42)', 'rgba(41, 121, 255, 0.12)'],
    ['rgba(179, 136, 255, 0.42)', 'rgba(179, 136, 255, 0.12)'],
    ['rgba(0, 229, 255, 0.38)', 'rgba(0, 229, 255, 0.10)'],
  ];

  let rWidth = 0;
  let rHeight = 0;
  const motes = Array.from({ length: 36 }, () => ({
    angle: Math.random() * Math.PI * 2,
    dist: 0.15 + Math.random() * 0.85,
    speed: 0.0004 + Math.random() * 0.001,
    size: 1.5 + Math.random() * 2.5,
    color: JEWEL_COLORS[Math.floor(Math.random() * JEWEL_COLORS.length)],
  }));

  function resizeRoseCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    rWidth = window.innerWidth;
    rHeight = window.innerHeight;
    roseCanvas.width = Math.floor(rWidth * dpr);
    roseCanvas.height = Math.floor(rHeight * dpr);
    rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeRoseCanvas);
  resizeRoseCanvas();

  function drawCrystalRing(cx, cy, innerR, outerR, segments, rotation, pulse, offset) {
    const step = (Math.PI * 2) / segments;
    for (let i = 0; i < segments; i++) {
      const a0 = rotation + i * step;
      const a1 = a0 + step;
      const aMid = (a0 + a1) * 0.5;
      const [cBright, cDim] = ROSE_PALETTE[(i + offset) % ROSE_PALETTE.length];

      const grad = rCtx.createRadialGradient(
        cx + Math.cos(aMid) * innerR,
        cy + Math.sin(aMid) * innerR,
        4,
        cx + Math.cos(aMid) * outerR,
        cy + Math.sin(aMid) * outerR,
        outerR - innerR
      );
      grad.addColorStop(0, cBright);
      grad.addColorStop(1, cDim);

      rCtx.beginPath();
      rCtx.moveTo(cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR);
      rCtx.lineTo(cx + Math.cos(aMid) * (outerR * (1 + 0.03 * pulse)), cy + Math.sin(aMid) * (outerR * (1 + 0.03 * pulse)));
      rCtx.lineTo(cx + Math.cos(a1) * innerR, cy + Math.sin(a1) * innerR);
      rCtx.closePath();

      rCtx.fillStyle = grad;
      rCtx.fill();

      // Specular crystal reflection facet
      rCtx.save();
      rCtx.clip();
      rCtx.fillStyle = `rgba(255, 255, 255, ${0.08 + 0.08 * Math.max(0, Math.sin(aMid + rotation * 2))})`;
      rCtx.beginPath();
      rCtx.moveTo(cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR);
      rCtx.lineTo(cx + Math.cos(aMid) * (outerR * 0.85), cy + Math.sin(aMid) * (outerR * 0.85));
      rCtx.lineTo(cx + Math.cos(aMid) * innerR, cy + Math.sin(aMid) * innerR);
      rCtx.closePath();
      rCtx.fill();
      rCtx.restore();

      rCtx.lineWidth = 2;
      rCtx.strokeStyle = 'rgba(8, 10, 18, 0.88)';
      rCtx.stroke();
    }
  }

  function renderRoseWindow(time) {
    const t = time * 0.001;
    rCtx.clearRect(0, 0, rWidth, rHeight);

    const cx = rWidth * 0.5;
    const cy = rHeight * 0.5;
    const maxR = Math.min(rWidth, rHeight) * 0.48;
    const pulse = Math.sin(t * 1.4);

    // Dynamic orbiting cathedral light source
    const lightX = cx + Math.cos(t * 0.45) * (maxR * 0.32);
    const lightY = cy + Math.sin(t * 0.35) * (maxR * 0.32);
    const halo = rCtx.createRadialGradient(lightX, lightY, maxR * 0.05, cx, cy, maxR * 1.18);
    halo.addColorStop(0, 'rgba(255, 220, 160, 0.22)');
    halo.addColorStop(0.45, 'rgba(179, 136, 255, 0.14)');
    halo.addColorStop(0.75, 'rgba(41, 121, 255, 0.08)');
    halo.addColorStop(1, 'rgba(6, 7, 12, 0)');
    rCtx.fillStyle = halo;
    rCtx.beginPath();
    rCtx.arc(cx, cy, maxR * 1.18, 0, Math.PI * 2);
    rCtx.fill();

    // Concentric stained-glass rings
    drawCrystalRing(cx, cy, maxR * 0.62, maxR * 0.98, 24, t * 0.04, pulse, 0);
    drawCrystalRing(cx, cy, maxR * 0.34, maxR * 0.64, 12, -t * 0.07, -pulse, 2);
    drawCrystalRing(cx, cy, maxR * 0.12, maxR * 0.36, 12, t * 0.11, pulse, 4);

    // Central luminous oculus
    const coreGrad = rCtx.createRadialGradient(cx, cy, 2, cx, cy, maxR * 0.14);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
    coreGrad.addColorStop(0.5, 'rgba(255, 171, 0, 0.45)');
    coreGrad.addColorStop(1, 'rgba(255, 42, 95, 0.15)');
    rCtx.fillStyle = coreGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, maxR * 0.13, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.lineWidth = 2.5;
    rCtx.strokeStyle = '#090b12';
    rCtx.stroke();

    // Floating crystal motes
    motes.forEach((m) => {
      m.angle += m.speed;
      const mx = cx + Math.cos(m.angle) * (maxR * m.dist);
      const my = cy + Math.sin(m.angle) * (maxR * m.dist);
      rCtx.save();
      rCtx.fillStyle = m.color;
      rCtx.shadowColor = m.color;
      rCtx.shadowBlur = 10;
      rCtx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 2 + m.angle);
      rCtx.beginPath();
      rCtx.arc(mx, my, m.size, 0, Math.PI * 2);
      rCtx.fill();
      rCtx.restore();
    });

    requestAnimationFrame(renderRoseWindow);
  }

  requestAnimationFrame(renderRoseWindow);
})();
