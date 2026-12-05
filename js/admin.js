/**
 * QueueFlow - Admin Analytics Dashboard (admin.html)
 */
(() => {
  const kpiGrid = document.getElementById("kpiGrid");
  const serviceVolumeCanvas = document.getElementById("serviceVolumeChart");
  const statusDoughnutCanvas = document.getElementById("statusDoughnutChart");
  const statusChartSummary = document.getElementById("statusChartSummary");
  const counterStatsBody = document.getElementById("counterStatsBody");
  const allTokensBody = document.getElementById("allTokensBody");
  const activityFeed = document.getElementById("activityFeed");
  const statusFilterSelect = document.getElementById("statusFilterSelect");
  const resetDemoBtn = document.getElementById("resetDemoBtn");
  const logoutNavBtn = document.getElementById("logoutNavBtn");
  const adminAlert = document.getElementById("adminAlert");

  let serviceChart = null;
  let statusChart = null;

  function statusBadge(status) {
    const map = {
      waiting: `<span class="badge badge-waiting">Waiting</span>`,
      serving: `<span class="badge badge-serving">Serving</span>`,
      completed: `<span class="badge badge-completed">Completed</span>`,
      skipped: `<span class="badge badge-skipped">Skipped</span>`
    };
    return map[status] || `<span class="badge badge-neutral">${QueueStore.escapeHtml(status)}</span>`;
  }

  function renderKPIs(analytics) {
    kpiGrid.innerHTML = `
      <div class="kpi-cell">
        <div class="kpi-label">Total Tokens Today</div>
        <div class="kpi-value">${analytics.total}</div>
        <div class="kpi-meta">${analytics.serving} serving &bull; ${analytics.skipped} skipped</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Average Wait Time</div>
        <div class="kpi-value" style="color: var(--navy);">${analytics.avgWaitMinutes} min</div>
        <div class="kpi-meta">Avg service: ~${analytics.avgServiceMinutes} min</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Currently Waiting</div>
        <div class="kpi-value" style="color: var(--ink-secondary);">${analytics.waiting}</div>
        <div class="kpi-meta">Active queue backlog</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Completed</div>
        <div class="kpi-value" style="color: var(--teal);">${analytics.completed}</div>
        <div class="kpi-meta">Finished consultations</div>
      </div>
    `;
  }

  function renderServiceBarChart(analytics) {
    if (typeof Chart === "undefined" || !serviceVolumeCanvas) return;

    const labels = analytics.serviceBreakdown.map((s) => s.name);
    const servedData = analytics.serviceBreakdown.map((s) => s.completed + s.serving);
    const waitingData = analytics.serviceBreakdown.map((s) => s.waiting);
    const skippedData = analytics.serviceBreakdown.map((s) => s.skipped);

    if (!serviceChart) {
      serviceChart = new Chart(serviceVolumeCanvas, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Served",
              data: servedData,
              backgroundColor: "#0f1e36",
              borderRadius: 3,
              barPercentage: 0.72
            },
            {
              label: "Waiting",
              data: waitingData,
              backgroundColor: "#64748b",
              borderRadius: 3,
              barPercentage: 0.72
            },
            {
              label: "Skipped",
              data: skippedData,
              backgroundColor: "#cbd5e1",
              borderRadius: 3,
              barPercentage: 0.72
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                boxWidth: 12,
                color: "#3f4b5e",
                font: { size: 12, weight: "600" }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: "#3f4b5e", font: { size: 11 } }
            },
            y: {
              beginAtZero: true,
              ticks: { stepSize: 1, precision: 0, color: "#667085" },
              grid: { color: "#e3e0d8" }
            }
          }
        }
      });
    } else {
      serviceChart.data.labels = labels;
      serviceChart.data.datasets[0].data = servedData;
      serviceChart.data.datasets[1].data = waitingData;
      serviceChart.data.datasets[2].data = skippedData;
      serviceChart.update();
    }
  }

  function renderStatusDoughnutChart(analytics) {
    if (typeof Chart === "undefined" || !statusDoughnutCanvas) return;

    statusChartSummary.textContent = `${analytics.total} total tokens`;
    const statusData = [
      analytics.waiting,
      analytics.serving,
      analytics.completed,
      analytics.skipped
    ];

    if (!statusChart) {
      statusChart = new Chart(statusDoughnutCanvas, {
        type: "doughnut",
        data: {
          labels: ["Waiting", "Serving", "Completed", "Skipped"],
          datasets: [
            {
              data: statusData,
              backgroundColor: ["#64748b", "#0f766e", "#0f1e36", "#cbd5e1"],
              borderColor: "#ffffff",
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "64%",
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                boxWidth: 12,
                padding: 14,
                color: "#3f4b5e",
                font: { size: 12, weight: "600" }
              }
            }
          }
        }
      });
    } else {
      statusChart.data.datasets[0].data = statusData;
      statusChart.update();
    }
  }

  function renderCounterStats(analytics) {
    counterStatsBody.innerHTML = analytics.counterStats
      .map(
        (c) => `
          <tr>
            <td><strong>${QueueStore.escapeHtml(c.label)}</strong></td>
            <td class="text-muted">${QueueStore.escapeHtml(c.specialty)}</td>
            <td>${c.activeToken ? `<span class="token-code">${QueueStore.escapeHtml(c.activeToken)}</span>` : `<span class="badge badge-neutral">Idle</span>`}</td>
            <td class="tabular"><strong>${c.servedCount}</strong></td>
          </tr>
        `
      )
      .join("");
  }

  function renderTokensTable() {
    const filter = statusFilterSelect.value;
    const tokens = QueueStore.getAllTokens()
      .filter((t) => filter === "all" || t.status === filter)
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt);

    if (tokens.length === 0) {
      allTokensBody.innerHTML = `<tr><td colspan="7" class="empty-state">No tokens match this filter.</td></tr>`;
      return;
    }

    allTokensBody.innerHTML = tokens
      .map((t) => {
        const svc = QueueStore.getServiceById(t.serviceId);
        const canSwap = t.status === "serving" || t.status === "waiting";
        return `
          <tr>
            <td>
              <span class="token-code">${QueueStore.escapeHtml(t.id)}</span>
              ${t.isPriority ? `<span class="badge badge-priority" style="margin-left: 0.25rem;">P</span>` : ""}
            </td>
            <td>${QueueStore.escapeHtml(t.customerName)}</td>
            <td>${QueueStore.escapeHtml(svc.name)}</td>
            <td>${statusBadge(t.status)}</td>
            <td>${t.counter ? QueueStore.escapeHtml(t.counter) : "—"}</td>
            <td class="tabular text-muted">${QueueStore.formatTime(t.createdAt)}</td>
            <td style="text-align: right;">
              ${
                canSwap
                  ? `<button type="button" class="btn btn-warning-outline btn-sm" data-admin-swap-id="${QueueStore.escapeHtml(t.id)}" data-admin-swap-counter="${QueueStore.escapeHtml(t.counter || "")}">Swap Down 2</button>`
                  : `<span class="text-muted text-sm">—</span>`
              }
            </td>
          </tr>
        `;
      })
      .join("");

    allTokensBody.querySelectorAll("[data-admin-swap-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.adminSwapId;
        const counter = btn.dataset.adminSwapCounter || null;
        btn.disabled = true;
        try {
          const res = await QueueStore.swapDownTwo(id, counter);
          adminAlert.className = "alert alert-info";
          adminAlert.textContent =
            res && res.promotedToken
              ? `${id} moved down 2 places; ${res.promotedToken.id} promoted to ${counter}.`
              : `${id} moved down 2 places in the waiting queue.`;
          adminAlert.classList.remove("hidden");
          setTimeout(() => adminAlert.classList.add("hidden"), 3500);
          renderAll();
        } catch (err) {
          adminAlert.className = "alert alert-warning";
          adminAlert.textContent = `Could not swap ${id}: ${err.message}`;
          adminAlert.classList.remove("hidden");
          btn.disabled = false;
        }
      });
    });
  }

  function renderActivityFeed(analytics) {
    if (!analytics.activityLog.length) {
      activityFeed.innerHTML = `<tr><td colspan="2" class="empty-state">No events recorded yet.</td></tr>`;
      return;
    }

    activityFeed.innerHTML = analytics.activityLog
      .slice(0, 12)
      .map(
        (item) => `
          <tr>
            <td class="tabular text-muted" style="font-family: var(--font-mono); white-space: nowrap;">${QueueStore.formatTime(item.time)}</td>
            <td>${QueueStore.escapeHtml(item.text)}</td>
          </tr>
        `
      )
      .join("");
  }

  function renderAll() {
    const analytics = QueueStore.getAnalytics();
    renderKPIs(analytics);
    renderServiceBarChart(analytics);
    renderStatusDoughnutChart(analytics);
    renderCounterStats(analytics);
    renderTokensTable();
    renderActivityFeed(analytics);
  }

  statusFilterSelect.addEventListener("change", renderTokensTable);

  resetDemoBtn.addEventListener("click", async () => {
    const confirmed = window.confirm(
      "Reset all queue tokens and analytics back to demo data? This will overwrite the live database across all connected devices."
    );
    if (!confirmed) return;

    resetDemoBtn.disabled = true;
    resetDemoBtn.textContent = "Resetting...";
    try {
      await QueueStore.resetDemoData();
      adminAlert.className = "alert alert-success";
      adminAlert.textContent = "Demo queue data has been reset in Firebase across all connected devices.";
      adminAlert.classList.remove("hidden");
      setTimeout(() => adminAlert.classList.add("hidden"), 3500);
      renderAll();
    } catch (err) {
      adminAlert.className = "alert alert-warning";
      adminAlert.textContent = `Could not reset demo data: ${err.message || "Check Firebase permissions."}`;
      adminAlert.classList.remove("hidden");
    } finally {
      resetDemoBtn.disabled = false;
      resetDemoBtn.textContent = "Reset Demo Data";
    }
  });

  if (logoutNavBtn) {
    logoutNavBtn.addEventListener("click", () => {
      QueueAuth.logout("index.html");
    });
  }

  QueueStore.onStoreChange(renderAll);

  renderAll();
})();
