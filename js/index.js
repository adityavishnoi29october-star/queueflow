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
  const qrCodeContainer = document.getElementById("qrCodeContainer");
  const qrUrlText = document.getElementById("qrUrlText");
  const trackTokenLink = document.getElementById("trackTokenLink");
  const liveServingSnapshot = document.getElementById("liveServingSnapshot");

  // Auth & Login Modal Elements
  const staffNavLink = document.getElementById("staffNavLink");
  const adminNavLink = document.getElementById("adminNavLink");
  const openLoginBtn = document.getElementById("openLoginBtn");
  const logoutNavBtn = document.getElementById("logoutNavBtn");
  const heroGetTokenBtn = document.getElementById("heroGetTokenBtn");
  const loginModal = document.getElementById("loginModal");
  const closeLoginModalBtn = document.getElementById("closeLoginModalBtn");
  const cancelLoginBtn = document.getElementById("cancelLoginBtn");
  const loginForm = document.getElementById("loginForm");
  const loginUsernameInput = document.getElementById("loginUsername");
  const loginPinInput = document.getElementById("loginPin");
  const loginDestinationSelect = document.getElementById("loginDestination");
  const loginError = document.getElementById("loginError");

  function syncAuthNavbar() {
    const authed = typeof QueueAuth !== "undefined" && QueueAuth.isAuthenticated();
    staffNavLink.classList.toggle("hidden", !authed);
    adminNavLink.classList.toggle("hidden", !authed);
    openLoginBtn.classList.toggle("hidden", authed);
    logoutNavBtn.classList.toggle("hidden", !authed);
  }

  function openLoginModal() {
    loginError.classList.add("hidden");
    loginModal.classList.remove("hidden");
    loginUsernameInput.focus();
  }

  function closeLoginModal() {
    loginModal.classList.add("hidden");
    loginError.classList.add("hidden");
  }

  openLoginBtn.addEventListener("click", openLoginModal);
  closeLoginModalBtn.addEventListener("click", closeLoginModal);
  cancelLoginBtn.addEventListener("click", closeLoginModal);
  loginModal.addEventListener("click", (e) => {
    if (e.target === loginModal) closeLoginModal();
  });

  logoutNavBtn.addEventListener("click", () => {
    QueueAuth.logout("index.html");
  });

  heroGetTokenBtn.addEventListener("click", () => {
    setTimeout(() => customerNameInput.focus(), 100);
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = QueueAuth.login(loginUsernameInput.value, loginPinInput.value);
    if (!res.ok) {
      loginError.textContent = res.error;
      loginError.classList.remove("hidden");
      return;
    }
    const target = loginDestinationSelect.value || "staff.html";
    window.location.href = target;
  });

  let selectedServiceId = QueueStore.getServices()[0].id;
  let visitType = "Walk-in";
  let lastCreatedToken = null;
  let lastRenderedQrTokenId = null;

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
      ticketHeaderBadge.textContent = lastCreatedToken.isPriority ? "Confirmed • Priority" : "Confirmed";
      ticketHeaderBadge.className = "badge badge-completed";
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
          : lastCreatedToken.status;
      ticketCounters.textContent = svc.counters.join(", ");
      ticketActions.classList.remove("hidden");
      trackTokenLink.href = `track.html?token=${encodeURIComponent(lastCreatedToken.id)}`;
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
      updateTicketPreview();
    });
  });

  appointmentSlotSelect.addEventListener("change", () => {
    lastCreatedToken = null;
    updateTicketPreview();
  });

  tokenForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = customerNameInput.value.trim();
    if (!name) return;

    generateBtn.disabled = true;
    generateBtn.textContent = "Generating Token...";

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

  function refreshAll() {
    if (lastCreatedToken) {
      lastCreatedToken = QueueStore.getTokenById(lastCreatedToken.id);
    }
    renderServices();
    updateTicketPreview();
    renderServingSnapshot();
  }

  QueueStore.onStoreChange(refreshAll);

  syncAuthNavbar();
  if (new URLSearchParams(window.location.search).get("login") === "1" && !QueueAuth.isAuthenticated()) {
    openLoginModal();
  }
  refreshAll();
})();
