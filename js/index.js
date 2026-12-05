/**
 * QueueFlow - Customer Token Portal (index.html)
 */
(() => {
  const serviceGrid = document.getElementById("serviceGrid");
  const totalWaitingBadge = document.getElementById("totalWaitingBadge");
  const tokenForm = document.getElementById("tokenForm");
  const appointmentSlotGroup = document.getElementById("appointmentSlotGroup");
  const appointmentSlotSelect = document.getElementById("appointmentSlot");
  const customerNameInput = document.getElementById("customerName");
  const customerPhoneInput = document.getElementById("customerPhone");
  const priorityCheck = document.getElementById("priorityCheck");
  const generateBtn = document.getElementById("generateBtn");
  const visitTypeButtons = document.querySelectorAll("[data-visit-type]");

  // Ticket slip elements
  const ticketStatusLabel = document.getElementById("ticketStatusLabel");
  const ticketHeaderBadge = document.getElementById("ticketHeaderBadge");
  const ticketNumberDisplay = document.getElementById("ticketNumberDisplay");
  const ticketMessage = document.getElementById("ticketMessage");
  const ticketServiceName = document.getElementById("ticketServiceName");
  const ticketVisitType = document.getElementById("ticketVisitType");
  const ticketEstWait = document.getElementById("ticketEstWait");
  const ticketCounters = document.getElementById("ticketCounters");
  const ticketActions = document.getElementById("ticketActions");
  const upNextBanner = document.getElementById("upNextBanner");
  const qrCodeContainer = document.getElementById("qrCodeContainer");
  const qrUrlText = document.getElementById("qrUrlText");
  const trackTokenLink = document.getElementById("trackTokenLink");
  const swapDownUserBtn = document.getElementById("swapDownUserBtn");
  const userSwapFeedback = document.getElementById("userSwapFeedback");
  const liveServingSnapshot = document.getElementById("liveServingSnapshot");
  const heroGetTokenBtn = document.getElementById("heroGetTokenBtn");

  heroGetTokenBtn.addEventListener("click", () => {
    setTimeout(() => customerNameInput.focus(), 100);
  });

  let selectedServiceId = QueueStore.getServices()[0].id;
  let visitType = "Walk-in";
  let lastCreatedToken = null;
  let lastRenderedQrTokenId = null;
  let userClearedPreview = false;
  let notifiedUpNextKey = null;

  function requestNotificationPermissionSafe() {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }

  function maybeNotifyUpNext(token, waitInfo) {
    if (!token || token.status !== "waiting" || !waitInfo || waitInfo.position > 2 || waitInfo.position < 1) {
      if (token && waitInfo && waitInfo.position > 2) {
        notifiedUpNextKey = null;
      }
      return;
    }

    const turnKey = `${token.id}:${token.queueOrder || token.createdAt || "w"}`;
    if (notifiedUpNextKey === turnKey) return;
    notifiedUpNextKey = turnKey;

    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        new Notification("QueueFlow — You're Up Next!", {
          body: `Token ${token.id} is #${waitInfo.position} in line. Please head toward your counter.`
        });
      } catch {
        // Ignore notification errors in restricted contexts
      }
    }
  }

  function renderQrCode(tokenId) {
    if (!tokenId) {
      qrCodeContainer.innerHTML = "";
      qrUrlText.textContent = "";
      lastRenderedQrTokenId = null;
      return;
    }

    if (lastRenderedQrTokenId === tokenId) return;

    const trackUrl = window.location.origin + "/track.html?token=" + encodeURIComponent(tokenId);
    qrCodeContainer.innerHTML = "";
    qrUrlText.textContent = trackUrl;

    if (typeof QRCode !== "undefined") {
      new QRCode(qrCodeContainer, {
        text: trackUrl,
        width: 136,
        height: 136,
        colorDark: "#0f1e36",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M
      });
    } else {
      qrCodeContainer.innerHTML = `<span class="text-sm text-muted">QR library unavailable offline</span>`;
    }

    lastRenderedQrTokenId = tokenId;
  }

  function renderServices() {
    const services = QueueStore.getServices();
    const totalWaiting = QueueStore.getWaitingQueue("all").length;
    totalWaitingBadge.textContent = `${totalWaiting} waiting`;

    serviceGrid.innerHTML = services
      .map((svc) => {
        const est = QueueStore.estimateWaitForService(svc.id);
        const isSelected = svc.id === selectedServiceId;
        return `
          <button
            type="button"
            class="service-item ${isSelected ? "selected" : ""}"
            data-service-id="${svc.id}"
          >
            <div class="service-item-top">
              <span class="service-code">Series ${QueueStore.escapeHtml(svc.prefix)}</span>
              <span class="badge badge-neutral tabular">${est.waitingCount} in queue</span>
            </div>
            <div class="service-title">${QueueStore.escapeHtml(svc.name)}</div>
            <div class="service-desc">${QueueStore.escapeHtml(svc.description)}</div>
            <div class="service-meta">
              <span>Est. ~${est.estimatedMinutes} min</span>
              <span>${QueueStore.escapeHtml(svc.counters.join(", "))}</span>
            </div>
          </button>
        `;
      })
      .join("");

    serviceGrid.querySelectorAll(".service-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedServiceId = btn.dataset.serviceId;
        lastCreatedToken = null;
        userClearedPreview = true;
        userSwapFeedback.classList.add("hidden");
        renderServices();
        updateTicketPreview();
      });
    });
  }

  function updateTicketPreview() {
    if (lastCreatedToken) {
      const svc = QueueStore.getServiceById(lastCreatedToken.serviceId);
      const waitInfo = QueueStore.estimateWaitForToken(lastCreatedToken);
      ticketStatusLabel.textContent = "Issued Ticket";

      if (lastCreatedToken.status === "serving") {
        ticketHeaderBadge.textContent = `Now Serving • ${lastCreatedToken.counter}`;
        ticketHeaderBadge.className = "badge badge-serving";
      } else if (lastCreatedToken.status === "completed") {
        ticketHeaderBadge.textContent = "Completed";
        ticketHeaderBadge.className = "badge badge-completed";
      } else if (lastCreatedToken.status === "skipped") {
        ticketHeaderBadge.textContent = "Skipped";
        ticketHeaderBadge.className = "badge badge-skipped";
      } else {
        ticketHeaderBadge.textContent = lastCreatedToken.isPriority ? "Waiting • Priority" : "Waiting in Queue";
        ticketHeaderBadge.className = "badge badge-waiting";
      }

      ticketNumberDisplay.textContent = lastCreatedToken.id;
      ticketMessage.textContent = `Issued to ${lastCreatedToken.customerName} at ${QueueStore.formatTime(lastCreatedToken.createdAt)}. Please watch the lobby display or track online.`;
      ticketServiceName.textContent = svc.name;
      ticketVisitType.textContent = lastCreatedToken.appointmentSlot
        ? `Appt (${lastCreatedToken.appointmentSlot})`
        : lastCreatedToken.visitType;
      ticketEstWait.textContent =
        lastCreatedToken.status === "waiting"
          ? `~${waitInfo.estimatedMinutes} min (#${waitInfo.position} in line)`
          : lastCreatedToken.status === "serving"
          ? `Serving at ${lastCreatedToken.counter}`
          : lastCreatedToken.status === "completed"
          ? "Completed"
          : "Skipped";
      ticketCounters.textContent = svc.counters.join(", ");
      ticketActions.classList.remove("hidden");
      trackTokenLink.href = `track.html?token=${encodeURIComponent(lastCreatedToken.id)}`;

      // Show "You're Up Next" pulsing alert banner when 1-2 spots away
      if (lastCreatedToken.status === "waiting" && waitInfo.position >= 1 && waitInfo.position <= 2) {
        upNextBanner.className = `up-next-banner ${waitInfo.position === 1 ? "is-next" : "is-soon"}`;
        upNextBanner.innerHTML = `
          <span class="pulse-dot" aria-hidden="true"></span>
          <span>
            ${
              waitInfo.position === 1
                ? "You're next! (#1 in line) — Please head toward your counter."
                : "Almost your turn! (#2 in line) — Please get ready near the counter."
            }
          </span>
        `;
        maybeNotifyUpNext(lastCreatedToken, waitInfo);
      } else {
        upNextBanner.className = "up-next-banner hidden";
        upNextBanner.innerHTML = "";
      }

      // Show "Running Late (Move Down 2 Spots)" only while waiting
      if (lastCreatedToken.status === "waiting") {
        swapDownUserBtn.classList.remove("hidden");
        if (waitInfo.isAtEnd) {
          swapDownUserBtn.disabled = true;
          swapDownUserBtn.textContent = "Already at End of Queue";
        } else {
          swapDownUserBtn.disabled = false;
          swapDownUserBtn.textContent = "Running Late (Move Down 2 Spots)";
        }
      } else {
        swapDownUserBtn.classList.add("hidden");
      }

      renderQrCode(lastCreatedToken.id);
      return;
    }

    const svc = QueueStore.getServiceById(selectedServiceId);
    const est = QueueStore.estimateWaitForService(selectedServiceId);
    ticketStatusLabel.textContent = "Ticket Preview";
    ticketHeaderBadge.textContent = "Ready";
    ticketHeaderBadge.className = "badge badge-serving";
    ticketNumberDisplay.textContent = `${svc.prefix}-•••`;
    ticketMessage.textContent = "Enter your name and click Generate Token to join the queue.";
    ticketServiceName.textContent = svc.name;
    ticketVisitType.textContent =
      visitType === "Appointment" ? `Appt (${appointmentSlotSelect.value})` : "Walk-in";
    ticketEstWait.textContent = `~${est.estimatedMinutes} min (${est.waitingCount} ahead)`;
    ticketCounters.textContent = svc.counters.join(", ");
    ticketActions.classList.add("hidden");
    upNextBanner.className = "up-next-banner hidden";
    upNextBanner.innerHTML = "";
    swapDownUserBtn.classList.add("hidden");
    userSwapFeedback.classList.add("hidden");
    renderQrCode(null);
  }

  function renderServingSnapshot() {
    const serving = QueueStore.getServingTokens();
    if (serving.length === 0) {
      liveServingSnapshot.innerHTML = `
        <tr>
          <td colspan="3" class="empty-state">No counters are currently serving a token.</td>
        </tr>
      `;
      return;
    }

    liveServingSnapshot.innerHTML = serving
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

  visitTypeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      visitType = btn.dataset.visitType;
      visitTypeButtons.forEach((b) => b.classList.toggle("active", b === btn));
      appointmentSlotGroup.classList.toggle("hidden", visitType !== "Appointment");
      lastCreatedToken = null;
      userClearedPreview = true;
      updateTicketPreview();
    });
  });

  appointmentSlotSelect.addEventListener("change", () => {
    lastCreatedToken = null;
    userClearedPreview = true;
    updateTicketPreview();
  });

  tokenForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = customerNameInput.value.trim();
    if (!name) return;

    requestNotificationPermissionSafe();
    generateBtn.disabled = true;
    generateBtn.textContent = "Generating Token...";
    userSwapFeedback.classList.add("hidden");

    try {
      const newToken = await QueueStore.createToken({
        serviceId: selectedServiceId,
        customerName: name,
        phone: customerPhoneInput.value.trim(),
        visitType,
        appointmentSlot: visitType === "Appointment" ? appointmentSlotSelect.value : null,
        isPriority: priorityCheck.checked
      });

      lastCreatedToken = newToken;
      userClearedPreview = false;
      customerNameInput.value = "";
      customerPhoneInput.value = "";
      priorityCheck.checked = false;

      renderServices();
      updateTicketPreview();
      renderServingSnapshot();
    } catch (err) {
      ticketMessage.textContent = `Could not issue token: ${err.message || "Check Firebase Realtime Database rules."}`;
    } finally {
      generateBtn.disabled = false;
      generateBtn.textContent = "Generate Token";
    }
  });

  swapDownUserBtn.addEventListener("click", async () => {
    if (!lastCreatedToken || lastCreatedToken.status !== "waiting") return;
    swapDownUserBtn.disabled = true;
    swapDownUserBtn.textContent = "Updating Position...";
    userSwapFeedback.classList.add("hidden");

    try {
      await QueueStore.swapDownTwo(lastCreatedToken.id);
      lastCreatedToken = QueueStore.getTokenById(lastCreatedToken.id);
      const updatedWait = QueueStore.estimateWaitForToken(lastCreatedToken);
      userSwapFeedback.className = "alert alert-success";
      userSwapFeedback.textContent = `Moved down 2 spots. Updated position: #${updatedWait.position} (~${updatedWait.estimatedMinutes} min wait).`;
      userSwapFeedback.classList.remove("hidden");
      setTimeout(() => userSwapFeedback.classList.add("hidden"), 4500);
      renderServices();
      updateTicketPreview();
    } catch (err) {
      userSwapFeedback.className = "alert alert-warning";
      userSwapFeedback.textContent = `Unable to update position: ${err.message || "Please try again."}`;
      userSwapFeedback.classList.remove("hidden");
      updateTicketPreview();
    }
  });

  function refreshAll() {
    if (!lastCreatedToken && !userClearedPreview && QueueStore.isSynced()) {
      const rememberedId = QueueStore.getLastGeneratedTokenId();
      const remembered = rememberedId ? QueueStore.getTokenById(rememberedId) : null;
      if (remembered && (remembered.status === "waiting" || remembered.status === "serving")) {
        lastCreatedToken = remembered;
        requestNotificationPermissionSafe();
      }
    } else if (lastCreatedToken) {
      lastCreatedToken = QueueStore.getTokenById(lastCreatedToken.id);
    }
    renderServices();
    updateTicketPreview();
    renderServingSnapshot();
  }

  QueueStore.onStoreChange(refreshAll);

  refreshAll();
})();
