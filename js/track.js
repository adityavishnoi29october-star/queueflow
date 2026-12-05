/**
 * QueueFlow - Token Tracking Page (track.html)
 */
(() => {
  const trackForm = document.getElementById("trackForm");
  const tokenSearchInput = document.getElementById("tokenSearchInput");
  const quickPickButtons = document.getElementById("quickPickButtons");
  const trackResult = document.getElementById("trackResult");
  const currentlyServingList = document.getElementById("currentlyServingList");
  const upNextList = document.getElementById("upNextList");
  const waitingCountBadge = document.getElementById("waitingCountBadge");

  let activeTokenId = null;
  let notifiedTrackTurnKey = null;

  function maybeNotifyUpNext(token, waitInfo) {
    if (!token || token.status !== "waiting" || !waitInfo || waitInfo.position > 2 || waitInfo.position < 1) {
      if (token && waitInfo && waitInfo.position > 2) {
        notifiedTrackTurnKey = null;
      }
      return;
    }
    const turnKey = `${token.id}:${token.queueOrder || token.createdAt || "w"}`;
    if (notifiedTrackTurnKey === turnKey) return;
    notifiedTrackTurnKey = turnKey;
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        new Notification("QueueFlow — You're Up Next!", {
          body: `Token ${token.id} is #${waitInfo.position} in line. Please head toward your counter.`
        });
      } catch {
        // Ignore notification errors
      }
    }
  }

  function getStatusBadge(status, isPriority) {
    const map = {
      waiting: `<span class="badge badge-waiting">Waiting in Queue</span>`,
      serving: `<span class="badge badge-serving">Now Serving</span>`,
      completed: `<span class="badge badge-completed">Completed</span>`,
      skipped: `<span class="badge badge-skipped">Skipped (No-Show)</span>`
    };
    const priorityTag = isPriority ? `<span class="badge badge-priority">Priority</span>` : "";
    return `${map[status] || ""} ${priorityTag}`;
  }

  function renderQuickPicks() {
    const tokens = QueueStore.getAllTokens();
    const samples = [
      ...tokens.filter((t) => t.status === "serving").slice(0, 1),
      ...tokens.filter((t) => t.status === "waiting").slice(0, 3),
      ...tokens.filter((t) => t.status === "skipped").slice(0, 1)
    ];

    quickPickButtons.innerHTML = samples
      .map(
        (t) =>
          `<button type="button" class="btn btn-outline btn-sm" data-pick="${QueueStore.escapeHtml(t.id)}">${QueueStore.escapeHtml(t.id)}</button>`
      )
      .join("");

    quickPickButtons.querySelectorAll("[data-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTokenId = btn.dataset.pick;
        tokenSearchInput.value = activeTokenId;
        renderTrackedToken();
        renderSidePanels();
      });
    });
  }

  function renderTrackedToken() {
    if (!activeTokenId) {
      trackResult.innerHTML = `
        <div class="empty-state">
          ${
            QueueStore.isSynced()
              ? "Enter your token ID above or select a sample token to inspect live status."
              : "Connecting to Firebase Realtime Database..."
          }
        </div>
      `;
      return;
    }

    const token = QueueStore.getTokenById(activeTokenId);
    if (!token) {
      if (!QueueStore.isSynced()) {
        trackResult.innerHTML = `
          <div class="alert alert-info">
            Loading live status for <strong>${QueueStore.escapeHtml(activeTokenId)}</strong> from Firebase...
          </div>
        `;
        return;
      }
      trackResult.innerHTML = `
        <div class="alert alert-warning">
          No token found matching <strong>${QueueStore.escapeHtml(activeTokenId)}</strong>. Verify your token number and try again.
        </div>
      `;
      return;
    }

    const svc = QueueStore.getServiceById(token.serviceId);
    const waitInfo = QueueStore.estimateWaitForToken(token);

    let alertBanner = "";
    if (token.status === "serving") {
      alertBanner = `
        <div class="alert alert-success">
          <strong>Your token is being called.</strong> Please proceed to <strong>${QueueStore.escapeHtml(token.counter)}</strong> immediately.
        </div>
      `;
    } else if (token.status === "waiting") {
      alertBanner = `
        <div class="alert alert-info">
          You are currently <strong>#${waitInfo.position}</strong> in the ${QueueStore.escapeHtml(svc.name)} queue. Estimated wait: <strong>~${waitInfo.estimatedMinutes} minutes</strong>.
        </div>
      `;
    } else if (token.status === "skipped") {
      alertBanner = `
        <div class="alert alert-warning">
          This token was skipped due to no-show when called. Please speak with a counter representative to be recalled.
        </div>
      `;
    } else if (token.status === "completed") {
      alertBanner = `
        <div class="alert alert-success">
          This service request was completed at ${QueueStore.formatTime(token.completedAt)} (${QueueStore.escapeHtml(token.counter || "Desk")}).
        </div>
      `;
    }

    const step1 = "done";
    const step2 = token.status === "waiting" ? "active" : "done";
    const step3 =
      token.status === "serving"
        ? "active"
        : token.status === "completed"
        ? "done"
        : "";

    const positionLabel =
      token.status === "waiting"
        ? `#${waitInfo.position}`
        : token.status === "serving"
        ? "At Desk"
        : "—";

    const waitLabel =
      token.status === "waiting"
        ? `~${waitInfo.estimatedMinutes} min`
        : token.status === "serving"
        ? "Now"
        : "0 min";

    const upNextPulseHtml =
      token.status === "waiting" && waitInfo.position >= 1 && waitInfo.position <= 2
        ? `
          <div class="up-next-banner ${waitInfo.position === 1 ? "is-next" : "is-soon"}" role="status" aria-live="polite">
            <span class="pulse-dot" aria-hidden="true"></span>
            <span>
              ${
                waitInfo.position === 1
                  ? "You're next! (#1 in line) — Please head toward your counter."
                  : "Almost your turn! (#2 in line) — Please get ready near the counter."
              }
            </span>
          </div>
        `
        : "";

    maybeNotifyUpNext(token, waitInfo);

    trackResult.innerHTML = `
      ${upNextPulseHtml || alertBanner}

      <div class="ticket-slip">
        <div class="ticket-slip-head">
          <div>
            <div class="ticket-slip-kicker">Token Number</div>
            <div style="font-family: var(--font-mono); font-size: 2rem; font-weight: 700; line-height: 1.15;">
              ${QueueStore.escapeHtml(token.id)}
            </div>
          </div>
          <div>${getStatusBadge(token.status, token.isPriority)}</div>
        </div>

        <div class="ticket-slip-body">
          <div class="progress-track">
            <div class="progress-step ${step1}">1. Token Issued</div>
            <div class="progress-step ${step2}">2. Waiting (${waitInfo.aheadCount} ahead)</div>
            <div class="progress-step ${step3}">3. ${token.status === "completed" ? "Completed" : "At Counter"}</div>
          </div>

          <div class="kpi-grid kpi-grid-3" style="margin-bottom: 1rem;">
            <div class="kpi-cell">
              <div class="kpi-label">Queue Position</div>
              <div class="kpi-value" style="font-size: 1.4rem;">${positionLabel}</div>
            </div>
            <div class="kpi-cell">
              <div class="kpi-label">Est. Wait Time</div>
              <div class="kpi-value" style="font-size: 1.4rem; color: var(--teal);">${waitLabel}</div>
            </div>
            <div class="kpi-cell">
              <div class="kpi-label">Assigned Counter</div>
              <div class="kpi-value" style="font-size: 1.15rem;">${QueueStore.escapeHtml(token.counter || "Pending")}</div>
            </div>
          </div>

          <div class="ticket-kv-grid">
            <div>
              <span class="kv-label">Service</span>
              <span class="kv-value">${QueueStore.escapeHtml(svc.name)}</span>
            </div>
            <div>
              <span class="kv-label">Customer Name</span>
              <span class="kv-value">${QueueStore.escapeHtml(token.customerName)}</span>
            </div>
            <div>
              <span class="kv-label">Visit Mode</span>
              <span class="kv-value">${token.appointmentSlot ? `Appt (${QueueStore.escapeHtml(token.appointmentSlot)})` : QueueStore.escapeHtml(token.visitType)}</span>
            </div>
            <div>
              <span class="kv-label">Checked In</span>
              <span class="kv-value tabular">${QueueStore.formatTime(token.createdAt)}</span>
            </div>
          </div>

          ${
            token.status === "waiting"
              ? `
                <div class="mt-3" style="border-top: 1px solid var(--border); padding-top: 1rem;">
                  <button
                    type="button"
                    id="trackSwapDownBtn"
                    class="btn btn-warning-outline btn-block"
                    ${waitInfo.isAtEnd ? "disabled" : ""}
                  >
                    ${waitInfo.isAtEnd ? "Already at End of Queue" : "Running Late (Move Down 2 Spots)"}
                  </button>
                </div>
              `
              : ""
          }
        </div>
      </div>
    `;

    const trackSwapDownBtn = document.getElementById("trackSwapDownBtn");
    if (trackSwapDownBtn) {
      trackSwapDownBtn.addEventListener("click", async () => {
        trackSwapDownBtn.disabled = true;
        trackSwapDownBtn.textContent = "Updating Position...";
        try {
          await QueueStore.swapDownTwo(token.id);
          renderTrackedToken();
          renderSidePanels();
        } catch {
          renderTrackedToken();
        }
      });
    }
  }

  function renderSidePanels() {
    const serving = QueueStore.getServingTokens();
    if (serving.length === 0) {
      currentlyServingList.innerHTML = `
        <tr>
          <td colspan="3" class="empty-state">No active desks right now.</td>
        </tr>
      `;
    } else {
      currentlyServingList.innerHTML = serving
        .map((t) => {
          const svc = QueueStore.getServiceById(t.serviceId);
          return `
            <tr>
              <td><span class="token-code">${QueueStore.escapeHtml(t.id)}</span></td>
              <td>${QueueStore.escapeHtml(svc.name)}</td>
              <td><span class="badge badge-serving">${QueueStore.escapeHtml(t.counter)}</span></td>
            </tr>
          `;
        })
        .join("");
    }

    const waiting = QueueStore.getWaitingQueue("all");
    waitingCountBadge.textContent = `${waiting.length} waiting`;

    if (waiting.length === 0) {
      upNextList.innerHTML = `
        <tr>
          <td colspan="4" class="empty-state">Waiting queue is empty.</td>
        </tr>
      `;
    } else {
      upNextList.innerHTML = waiting
        .slice(0, 8)
        .map((t, idx) => {
          const svc = QueueStore.getServiceById(t.serviceId);
          const isMine = activeTokenId && t.id.toUpperCase() === activeTokenId.toUpperCase();
          return `
            <tr style="${isMine ? "background: var(--teal-soft);" : ""}">
              <td class="tabular"><strong>#${idx + 1}</strong></td>
              <td>
                <span class="token-code">${QueueStore.escapeHtml(t.id)}</span>
                ${t.isPriority ? `<span class="badge badge-priority" style="margin-left: 0.25rem;">P</span>` : ""}
              </td>
              <td>${QueueStore.escapeHtml(svc.name)}</td>
              <td class="tabular text-muted">${QueueStore.formatTime(t.createdAt)}</td>
            </tr>
          `;
        })
        .join("");
    }
  }

  trackForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = tokenSearchInput.value.trim().toUpperCase();
    if (!val) return;
    activeTokenId = val;
    renderTrackedToken();
    renderSidePanels();
  });

  function initTokenSelection() {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("token");
    const lastToken = QueueStore.getLastGeneratedTokenId();
    const firstWaiting = QueueStore.getWaitingQueue("all")[0];

    activeTokenId = (urlToken || lastToken || (firstWaiting && firstWaiting.id) || "").toUpperCase();
    if (activeTokenId) {
      tokenSearchInput.value = activeTokenId;
    }
  }

  function refreshAll() {
    if (!activeTokenId && QueueStore.isSynced()) {
      initTokenSelection();
    }
    renderQuickPicks();
    renderTrackedToken();
    renderSidePanels();
  }

  QueueStore.onStoreChange(refreshAll);

  initTokenSelection();
  refreshAll();
})();
