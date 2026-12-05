/**
 * QueueFlow - Staff Counter Operations (staff.html)
 */
(() => {
  const counterSelect = document.getElementById("counterSelect");
  const serviceFilterSelect = document.getElementById("serviceFilterSelect");
  const activeCounterTitle = document.getElementById("activeCounterTitle");
  const deskStatusBadge = document.getElementById("deskStatusBadge");
  const currentTokenPanel = document.getElementById("currentTokenPanel");
  const callNextBtn = document.getElementById("callNextBtn");
  const completeBtn = document.getElementById("completeBtn");
  const pushBackBtn = document.getElementById("pushBackBtn");
  const skipBtn = document.getElementById("skipBtn");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const logoutNavBtn = document.getElementById("logoutNavBtn");
  const waitingBadge = document.getElementById("waitingBadge");
  const waitingTableBody = document.getElementById("waitingTableBody");
  const allCountersList = document.getElementById("allCountersList");
  const skippedBadge = document.getElementById("skippedBadge");
  const skippedList = document.getElementById("skippedList");
  const staffFeedback = document.getElementById("staffFeedback");

  const opsWaitingCount = document.getElementById("opsWaitingCount");
  const opsServingCount = document.getElementById("opsServingCount");
  const opsCompletedCount = document.getElementById("opsCompletedCount");
  const opsAvgServiceSub = document.getElementById("opsAvgServiceSub");

  const SOUND_PREF_KEY = "queueflow_staff_sound_v1";
  let soundEnabled = (() => {
    try {
      return localStorage.getItem(SOUND_PREF_KEY) === "true";
    } catch {
      return false;
    }
  })();
  let audioCtx = null;
  let speechTimer = null;

  let selectedCounter = QueueStore.getCounters()[0].id;
  let selectedServiceFilter = "all";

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
    const counterName = token.counter || selectedCounter;
    const announcement = customerName
      ? `Token ${token.id}, ${customerName}, please proceed to ${counterName}.`
      : `Token ${token.id}, please proceed to ${counterName}.`;

    speechTimer = setTimeout(() => {
      speakText(announcement);
      speechTimer = null;
    }, 450);
  }

  function updateSoundButtonUI() {
    if (!soundToggleBtn) return;
    if (soundEnabled) {
      soundToggleBtn.textContent = "Disable Audio Sound";
      soundToggleBtn.className = "btn btn-accent";
    } else {
      soundToggleBtn.textContent = "Enable Audio Sound";
      soundToggleBtn.className = "btn btn-outline";
    }
  }

  function showFeedback(message, type = "info") {
    staffFeedback.className = `alert alert-${type}`;
    staffFeedback.textContent = message;
    staffFeedback.classList.remove("hidden");
    clearTimeout(showFeedback._timer);
    showFeedback._timer = setTimeout(() => {
      staffFeedback.classList.add("hidden");
    }, 3500);
  }

  function populateControls() {
    const counters = QueueStore.getCounters();
    counterSelect.innerHTML = counters
      .map(
        (c) =>
          `<option value="${QueueStore.escapeHtml(c.id)}">${QueueStore.escapeHtml(c.label)} — ${QueueStore.escapeHtml(c.specialty)}</option>`
      )
      .join("");
    counterSelect.value = selectedCounter;

    const services = QueueStore.getServices();
    serviceFilterSelect.innerHTML =
      `<option value="all">All Services (Priority First)</option>` +
      services
        .map(
          (s) =>
            `<option value="${QueueStore.escapeHtml(s.id)}">${QueueStore.escapeHtml(s.prefix)} — ${QueueStore.escapeHtml(s.name)}</option>`
        )
        .join("");
    serviceFilterSelect.value = selectedServiceFilter;
  }

  function getActiveTokenForCounter(counterId) {
    return QueueStore.getServingTokens().find((t) => t.counter === counterId) || null;
  }

  function renderSummaryCounts() {
    const analytics = QueueStore.getAnalytics();
    opsWaitingCount.textContent = analytics.waiting;
    opsServingCount.textContent = analytics.serving;
    opsCompletedCount.textContent = analytics.servedToday;
    if (opsAvgServiceSub) {
      opsAvgServiceSub.textContent = `Avg service: ~${analytics.avgServiceMinutes} min`;
    }
  }

  function updateGraceTimerDisplay() {
    const timerBox = document.getElementById("graceTimerBox");
    if (!timerBox) return;
    const activeToken = getActiveTokenForCounter(selectedCounter);
    if (!activeToken || !activeToken.calledAt) return;

    const elapsedSec = Math.max(0, Math.floor((Date.now() - activeToken.calledAt) / 1000));
    const remainingSec = Math.max(0, 30 - elapsedSec);

    if (remainingSec > 0) {
      timerBox.className = "grace-timer-bar";
      timerBox.innerHTML = `
        <span>No-Show Grace Period</span>
        <span class="grace-timer-count">${remainingSec}s remaining</span>
      `;
    } else {
      timerBox.className = "grace-timer-bar is-expired";
      timerBox.innerHTML = `
        <span>Grace period expired &mdash; mark no-show or push back</span>
        <span class="grace-timer-count">0s</span>
      `;
    }
  }

  function renderDesk() {
    activeCounterTitle.textContent = `${selectedCounter} — Active Station`;
    const activeToken = getActiveTokenForCounter(selectedCounter);
    const waitingQueue = QueueStore.getWaitingQueue(selectedServiceFilter);

    if (activeToken) {
      const svc = QueueStore.getServiceById(activeToken.serviceId);
      deskStatusBadge.textContent = "Serving";
      deskStatusBadge.className = "badge badge-serving";

      currentTokenPanel.innerHTML = `
        <div class="ticket-slip">
          <div class="ticket-slip-head">
            <div>
              <div class="ticket-slip-kicker">Currently Serving</div>
              <div style="font-family: var(--font-mono); font-size: 2rem; font-weight: 700; line-height: 1.15;">
                ${QueueStore.escapeHtml(activeToken.id)}
              </div>
            </div>
            <div style="text-align: right;">
              ${activeToken.isPriority ? `<span class="badge badge-priority">Priority</span>` : `<span class="badge badge-serving">Active</span>`}
              <div class="text-sm" style="color: #cbd5e1; margin-top: 0.35rem;">Called at ${QueueStore.formatTime(activeToken.calledAt)}</div>
            </div>
          </div>
          <div class="ticket-slip-body">
            <div class="ticket-kv-grid">
              <div>
                <span class="kv-label">Customer</span>
                <span class="kv-value">${QueueStore.escapeHtml(activeToken.customerName)}</span>
              </div>
              <div>
                <span class="kv-label">Service</span>
                <span class="kv-value">${QueueStore.escapeHtml(svc.name)}</span>
              </div>
              <div>
                <span class="kv-label">Visit Mode</span>
                <span class="kv-value">${activeToken.appointmentSlot ? `Appt (${QueueStore.escapeHtml(activeToken.appointmentSlot)})` : QueueStore.escapeHtml(activeToken.visitType)}</span>
              </div>
              <div>
                <span class="kv-label">Contact</span>
                <span class="kv-value">${QueueStore.escapeHtml(activeToken.phone || "Not provided")}</span>
              </div>
            </div>
            <div id="graceTimerBox" class="grace-timer-bar"></div>
          </div>
        </div>
      `;

      updateGraceTimerDisplay();
      completeBtn.disabled = false;
      pushBackBtn.disabled = false;
      skipBtn.disabled = false;
    } else {
      deskStatusBadge.textContent = "Ready";
      deskStatusBadge.className = "badge badge-neutral";

      currentTokenPanel.innerHTML = `
        <div class="empty-state" style="background: var(--bg-inset); border: 1px dashed var(--border-strong); border-radius: var(--radius-md); padding: 1.5rem;">
          No token is currently assigned to <strong>${QueueStore.escapeHtml(selectedCounter)}</strong>.
          <br />Click <strong>Call Next</strong> to summon the next waiting customer.
        </div>
      `;

      completeBtn.disabled = true;
      pushBackBtn.disabled = true;
      skipBtn.disabled = true;
    }

    callNextBtn.disabled = waitingQueue.length === 0;
    callNextBtn.textContent =
      waitingQueue.length > 0 ? `Call Next (${waitingQueue[0].id})` : "Call Next (Queue Empty)";
  }

  function renderWaitingTable() {
    const waiting = QueueStore.getWaitingQueue(selectedServiceFilter);
    waitingBadge.textContent = `${waiting.length} waiting`;

    if (waiting.length === 0) {
      waitingTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-state">No waiting tokens for the selected filter.</td>
        </tr>
      `;
      return;
    }

    waitingTableBody.innerHTML = waiting
      .map((t, index) => {
        const svc = QueueStore.getServiceById(t.serviceId);
        return `
          <tr>
            <td class="tabular"><strong>#${index + 1}</strong></td>
            <td>
              <span class="token-code">${QueueStore.escapeHtml(t.id)}</span>
              ${t.isPriority ? `<span class="badge badge-priority" style="margin-left: 0.25rem;">Priority</span>` : ""}
              ${index === 0 ? `<span class="badge badge-serving" style="margin-left: 0.25rem;">Next</span>` : ""}
            </td>
            <td>${QueueStore.escapeHtml(t.customerName)}</td>
            <td>${QueueStore.escapeHtml(svc.name)}</td>
            <td>${t.appointmentSlot ? `Appt (${QueueStore.escapeHtml(t.appointmentSlot)})` : QueueStore.escapeHtml(t.visitType)}</td>
            <td class="tabular text-muted">${QueueStore.formatWaitDuration(t.createdAt)}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderAllCounters() {
    const counters = QueueStore.getCounters();
    const serving = QueueStore.getServingTokens();

    allCountersList.innerHTML = counters
      .map((c) => {
        const active = serving.find((t) => t.counter === c.id);
        const isCurrent = c.id === selectedCounter;
        return `
          <tr style="${isCurrent ? "background: var(--teal-soft);" : ""}">
            <td>
              <strong>${QueueStore.escapeHtml(c.label)}</strong>
              <div class="text-sm text-muted">${QueueStore.escapeHtml(c.specialty)}</div>
            </td>
            <td>
              ${
                active
                  ? `<span class="token-code">${QueueStore.escapeHtml(active.id)}</span>`
                  : `<span class="badge badge-neutral">Idle</span>`
              }
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderSkipped() {
    const skipped = QueueStore.getSkippedTokens();
    skippedBadge.textContent = String(skipped.length);

    if (skipped.length === 0) {
      skippedList.innerHTML = `
        <tr>
          <td colspan="3" class="empty-state">No skipped tokens.</td>
        </tr>
      `;
      return;
    }

    skippedList.innerHTML = skipped
      .map((t) => {
        const svc = QueueStore.getServiceById(t.serviceId);
        return `
          <tr>
            <td>
              <span class="token-code">${QueueStore.escapeHtml(t.id)}</span>
              <div class="text-sm text-muted">${QueueStore.escapeHtml(svc.name)}</div>
            </td>
            <td>${QueueStore.escapeHtml(t.customerName)}</td>
            <td style="text-align: right;">
              <button type="button" class="btn btn-outline btn-sm" data-recall-id="${QueueStore.escapeHtml(t.id)}">
                Recall
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    skippedList.querySelectorAll("[data-recall-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.recallId;
        btn.disabled = true;
        if (soundEnabled) getOrCreateAudioContext();
        try {
          const recalled = await QueueStore.recallToken(id, selectedCounter);
          if (recalled) {
            announceToken(recalled);
          }
          showFeedback(`Recalled token ${id} to ${selectedCounter}.`, "success");
          renderAll();
        } catch (err) {
          showFeedback(`Failed to recall token ${id}: ${err.message}`, "warning");
          btn.disabled = false;
        }
      });
    });
  }

  function renderAll() {
    renderSummaryCounts();
    renderDesk();
    renderWaitingTable();
    renderAllCounters();
    renderSkipped();
  }

  counterSelect.addEventListener("change", () => {
    selectedCounter = counterSelect.value;
    renderAll();
  });

  serviceFilterSelect.addEventListener("change", () => {
    selectedServiceFilter = serviceFilterSelect.value;
    renderAll();
  });

  callNextBtn.addEventListener("click", async () => {
    callNextBtn.disabled = true;
    if (soundEnabled) getOrCreateAudioContext();
    try {
      const called = await QueueStore.callNextToken(selectedCounter, selectedServiceFilter);
      if (called) {
        announceToken(called);
        showFeedback(`Called token ${called.id} (${called.customerName}) to ${selectedCounter}.`, "info");
      } else {
        showFeedback("No waiting tokens match the selected filter.", "warning");
      }
      renderAll();
    } catch (err) {
      showFeedback(`Failed to call next token: ${err.message}`, "warning");
      renderAll();
    }
  });

  completeBtn.addEventListener("click", async () => {
    const active = getActiveTokenForCounter(selectedCounter);
    if (!active) return;
    completeBtn.disabled = true;
    try {
      await QueueStore.completeToken(active.id);
      showFeedback(`Completed service for token ${active.id}.`, "success");
      renderAll();
    } catch (err) {
      showFeedback(`Failed to complete token: ${err.message}`, "warning");
      renderAll();
    }
  });

  pushBackBtn.addEventListener("click", async () => {
    const active = getActiveTokenForCounter(selectedCounter);
    if (!active) return;
    pushBackBtn.disabled = true;
    if (soundEnabled) getOrCreateAudioContext();
    try {
      const res = await QueueStore.swapDownTwo(active.id, selectedCounter, selectedServiceFilter);
      if (res && res.promotedToken) {
        announceToken(res.promotedToken);
        showFeedback(
          `Pushed ${active.id} back 2 spots in waiting queue. Called ${res.promotedToken.id} to ${selectedCounter}.`,
          "info"
        );
      } else {
        showFeedback(`Returned ${active.id} to the waiting queue.`, "info");
      }
      renderAll();
    } catch (err) {
      showFeedback(`Failed to push back token: ${err.message}`, "warning");
      renderAll();
    }
  });

  skipBtn.addEventListener("click", async () => {
    const active = getActiveTokenForCounter(selectedCounter);
    if (!active) return;
    skipBtn.disabled = true;
    try {
      await QueueStore.skipToken(active.id);
      showFeedback(`Marked ${active.id} as No-Show (archived).`, "warning");
      renderAll();
    } catch (err) {
      showFeedback(`Failed to mark no-show: ${err.message}`, "warning");
      renderAll();
    }
  });

  if (soundToggleBtn) {
    soundToggleBtn.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      try {
        localStorage.setItem(SOUND_PREF_KEY, String(soundEnabled));
      } catch {
        // Ignore storage errors
      }
      updateSoundButtonUI();

      if (soundEnabled) {
        getOrCreateAudioContext();
        playChime();
        speakText("Audio announcements enabled.");
        showFeedback("Audio sound enabled for token calls.", "success");
      } else {
        if (speechTimer) {
          clearTimeout(speechTimer);
          speechTimer = null;
        }
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        showFeedback("Audio sound disabled.", "info");
      }
    });
  }

  if (logoutNavBtn) {
    logoutNavBtn.addEventListener("click", () => {
      QueueAuth.logout("staff-login.html");
    });
  }

  QueueStore.onStoreChange(renderAll);
  setInterval(renderWaitingTable, 30000);
  setInterval(updateGraceTimerDisplay, 1000);

  updateSoundButtonUI();
  populateControls();
  renderAll();
})();
