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
  const swapDownBtn = document.getElementById("swapDownBtn");
  const skipBtn = document.getElementById("skipBtn");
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

  let selectedCounter = QueueStore.getCounters()[0].id;
  let selectedServiceFilter = "all";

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
    opsCompletedCount.textContent = analytics.completed;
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
          </div>
        </div>
      `;

      completeBtn.disabled = false;
      swapDownBtn.disabled = false;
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
      swapDownBtn.disabled = true;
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
          <td colspan="7" class="empty-state">No waiting tokens for the selected filter.</td>
        </tr>
      `;
      return;
    }

    waitingTableBody.innerHTML = waiting
      .map((t, index) => {
        const svc = QueueStore.getServiceById(t.serviceId);
        const isLast = index === waiting.length - 1;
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
            <td style="text-align: right;">
              <button type="button" class="btn btn-warning-outline btn-sm" data-swap-id="${QueueStore.escapeHtml(t.id)}" ${isLast ? "disabled" : ""}>
                Swap Down 2
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    waitingTableBody.querySelectorAll("[data-swap-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.swapId;
        btn.disabled = true;
        try {
          await QueueStore.swapDownTwo(id);
          showFeedback(`Moved ${id} down 2 places in the waiting queue.`, "info");
          renderAll();
        } catch (err) {
          showFeedback(`Failed to swap ${id}: ${err.message}`, "warning");
          renderAll();
        }
      });
    });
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
        try {
          await QueueStore.recallToken(id, selectedCounter);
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
    try {
      const called = await QueueStore.callNextToken(selectedCounter, selectedServiceFilter);
      if (called) {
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

  swapDownBtn.addEventListener("click", async () => {
    const active = getActiveTokenForCounter(selectedCounter);
    if (!active) return;
    swapDownBtn.disabled = true;
    try {
      const res = await QueueStore.swapDownTwo(active.id, selectedCounter, selectedServiceFilter);
      if (res && res.promotedToken) {
        showFeedback(
          `${active.id} moved down 2 places (running late). Promoted ${res.promotedToken.id} to ${selectedCounter}.`,
          "info"
        );
      } else {
        showFeedback(`${active.id} returned to waiting queue.`, "info");
      }
      renderAll();
    } catch (err) {
      showFeedback(`Failed to swap token: ${err.message}`, "warning");
      renderAll();
    }
  });

  skipBtn.addEventListener("click", async () => {
    const active = getActiveTokenForCounter(selectedCounter);
    if (!active) return;
    skipBtn.disabled = true;
    try {
      await QueueStore.skipToken(active.id);
      showFeedback(`Marked token ${active.id} as skipped. You can recall it anytime from the hold queue.`, "warning");
      renderAll();
    } catch (err) {
      showFeedback(`Failed to skip token: ${err.message}`, "warning");
      renderAll();
    }
  });

  if (logoutNavBtn) {
    logoutNavBtn.addEventListener("click", () => {
      QueueAuth.logout("index.html");
    });
  }

  QueueStore.onStoreChange(renderAll);
  setInterval(renderWaitingTable, 30000);

  populateControls();
  renderAll();
})();
