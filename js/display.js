/**
 * QueueFlow - Public Lobby Display Board (display.html)
 */
(() => {
  const servingGrid = document.getElementById("servingGrid");
  const upcomingList = document.getElementById("upcomingList");
  const servingCountBadge = document.getElementById("servingCountBadge");
  const upcomingCountBadge = document.getElementById("upcomingCountBadge");
  const liveClock = document.getElementById("liveClock");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const waitingTickerTrack = document.getElementById("waitingTickerTrack");
  const staffNavLink = document.getElementById("staffNavLink");
  const adminNavLink = document.getElementById("adminNavLink");
  const loginNavLink = document.getElementById("loginNavLink");

  if (typeof QueueAuth !== "undefined" && QueueAuth.isAuthenticated()) {
    staffNavLink.classList.remove("hidden");
    adminNavLink.classList.remove("hidden");
    loginNavLink.classList.add("hidden");
  }

  let soundEnabled = false;
  let audioCtx = null;
  let speechTimer = null;
  let hasBaseline = false;
  let previousServingByCounter = {};
  const justCalledCounters = new Map();

  function getOrCreateAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playChime() {
    if (!soundEnabled) return;
    try {
      const ctx = getOrCreateAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        gain.gain.setValueAtTime(0.11, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.35);
      });
    } catch {
      // Ignore audio restrictions
    }
  }

  function speakText(message) {
    if (!soundEnabled || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.lang = "en-US";
      utterance.rate = 0.95;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore speech synthesis errors
    }
  }

  function announceToken(token) {
    if (!soundEnabled || !token) return;

    if (speechTimer) {
      clearTimeout(speechTimer);
      speechTimer = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    playChime();

    const customerName = (token.customerName || "").trim();
    const counterName = token.counter || "the counter";
    const announcement = customerName
      ? `Token ${token.id}, ${customerName}, please proceed to ${counterName}.`
      : `Token ${token.id}, please proceed to ${counterName}.`;

    speechTimer = setTimeout(() => {
      speakText(announcement);
      speechTimer = null;
    }, 450);
  }

  function markCounterJustCalled(counterId) {
    if (justCalledCounters.has(counterId)) {
      clearTimeout(justCalledCounters.get(counterId));
    }
    const timer = setTimeout(() => {
      justCalledCounters.delete(counterId);
      renderBoard(false);
    }, 4000);
    justCalledCounters.set(counterId, timer);
  }

  function renderWaitingTicker(waitingTokens) {
    if (!waitingTickerTrack) return;

    if (waitingTokens.length === 0) {
      waitingTickerTrack.style.animation = "none";
      waitingTickerTrack.innerHTML = `<span class="tv-ticker-empty">All queues are currently clear — no tokens waiting.</span>`;
      return;
    }

    const itemsHtml = waitingTokens
      .map((t, index) => {
        const svc = QueueStore.getServiceById(t.serviceId);
        return `
          <span class="tv-ticker-item">
            <span class="tv-ticker-pos">#${index + 1}</span>
            <span class="tv-ticker-token">${QueueStore.escapeHtml(t.id)}</span>
            <span>${QueueStore.escapeHtml(svc.name)}</span>
            ${t.isPriority ? `<span class="badge badge-priority" style="padding: 0.1rem 0.4rem; font-size: 0.68rem;">Priority</span>` : ""}
          </span>
        `;
      })
      .join("");

    // Duplicate items so CSS translateX(-50%) loops seamlessly
    waitingTickerTrack.innerHTML = itemsHtml + itemsHtml;
    const durationSec = Math.max(16, waitingTokens.length * 4.5);
    waitingTickerTrack.style.animation = `tvTickerScroll ${durationSec}s linear infinite`;
  }

  function updateClock() {
    liveClock.textContent = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }

  function renderBoard(detectChanges = false) {
    const counters = QueueStore.getCounters();
    const servingTokens = QueueStore.getServingTokens();
    const waitingTokens = QueueStore.getWaitingQueue("all");

    const currentServingByCounter = {};
    servingTokens.forEach((t) => {
      if (t.counter) {
        currentServingByCounter[t.counter] = `${t.id}:${t.calledAt || ""}`;
      }
    });

    if (QueueStore.isSynced()) {
      if (!hasBaseline) {
        previousServingByCounter = currentServingByCounter;
        hasBaseline = true;
      } else if (detectChanges) {
        const newlyCalled = [];
        servingTokens.forEach((t) => {
          if (!t.counter) return;
          const sig = `${t.id}:${t.calledAt || ""}`;
          if (previousServingByCounter[t.counter] !== sig) {
            newlyCalled.push(t);
            markCounterJustCalled(t.counter);
          }
        });
        previousServingByCounter = currentServingByCounter;

        if (newlyCalled.length > 0) {
          // Announce the most recently called token
          newlyCalled.sort((a, b) => (b.calledAt || 0) - (a.calledAt || 0));
          announceToken(newlyCalled[0]);
        }
      }
    }

    servingCountBadge.textContent = `${servingTokens.length} active ${servingTokens.length === 1 ? "desk" : "desks"}`;

    servingGrid.innerHTML = counters
      .map((c) => {
        const active = servingTokens.find((t) => t.counter === c.id);
        const svc = active ? QueueStore.getServiceById(active.serviceId) : null;
        const isJustCalled = Boolean(active && justCalledCounters.has(c.id));
        return `
          <div class="tv-counter-tile ${active ? "is-serving" : ""} ${isJustCalled ? "just-called" : ""}">
            <div class="tv-counter-label">${QueueStore.escapeHtml(c.label)}</div>
            <div class="tv-token-number">${active ? QueueStore.escapeHtml(active.id) : "—"}</div>
            <div class="tv-service-label">
              ${
                active
                  ? `${QueueStore.escapeHtml(svc.name)}${active.isPriority ? " • Priority" : ""}`
                  : "Counter Available"
              }
            </div>
          </div>
        `;
      })
      .join("");

    upcomingCountBadge.textContent = `${waitingTokens.length} waiting`;
    renderWaitingTicker(waitingTokens);

    if (waitingTokens.length === 0) {
      upcomingList.innerHTML = `
        <tr>
          <td colspan="3" class="empty-state" style="color: #94a3b8;">
            No customers currently waiting in queue.
          </td>
        </tr>
      `;
    } else {
      upcomingList.innerHTML = waitingTokens
        .slice(0, 3)
        .map((t, index) => {
          const svc = QueueStore.getServiceById(t.serviceId);
          return `
            <tr>
              <td class="tabular" style="color: ${index === 0 ? "#2dd4bf" : "#94a3b8"}; font-weight: 700;">
                ${index === 0 ? "NEXT UP" : `#${index + 1}`}
              </td>
              <td>
                <span class="tv-upcoming-token">${QueueStore.escapeHtml(t.id)}</span>
                ${t.isPriority ? `<span class="badge badge-priority" style="margin-left: 0.4rem;">Priority</span>` : ""}
              </td>
              <td style="color: #cbd5e1;">${QueueStore.escapeHtml(svc.name)}</td>
            </tr>
          `;
        })
        .join("");
    }
  }

  function updateSoundButtonUI() {
    if (soundEnabled) {
      soundToggleBtn.textContent = "Sound Enabled";
      soundToggleBtn.style.borderColor = "var(--tv-accent)";
      soundToggleBtn.style.color = "var(--tv-accent)";
    } else {
      soundToggleBtn.textContent = "Enable Sound";
      soundToggleBtn.style.borderColor = "#223554";
      soundToggleBtn.style.color = "#e2e8f0";
    }
  }

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    updateSoundButtonUI();

    if (soundEnabled) {
      // Unlock both AudioContext and speechSynthesis synchronously inside the user gesture
      getOrCreateAudioContext();
      playChime();
      speakText("Voice announcements enabled.");
    } else {
      if (speechTimer) {
        clearTimeout(speechTimer);
        speechTimer = null;
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }
  });

  QueueStore.onStoreChange(() => renderBoard(true));

  updateClock();
  setInterval(updateClock, 1000);
  updateSoundButtonUI();
  renderBoard(false);
})();
