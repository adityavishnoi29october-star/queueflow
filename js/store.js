/**
 * QueueFlow - Shared Data Store (Firebase Realtime Database)
 * --------------------------------------------------------------------------
 * Uses Firebase Realtime Database at `/queueflow` so all 5 pages stay
 * synchronized in real time across browsers and devices.
 */

const QueueStore = (() => {
  const DB_PATH = "queueflow";
  const LAST_TOKEN_KEY = "queueflow_last_token_v2";

  const SERVICES = [
    {
      id: "cash-deposit",
      prefix: "D",
      name: "Cash Deposit",
      description: "Cash deposits, cheque drop-offs, and teller receipts.",
      avgMinutes: 5,
      counters: ["Counter 1", "Counter 2"]
    },
    {
      id: "cash-withdrawal",
      prefix: "W",
      name: "Cash Withdrawal",
      description: "Over-the-counter withdrawals and demand drafts.",
      avgMinutes: 6,
      counters: ["Counter 1", "Counter 2"]
    },
    {
      id: "account-services",
      prefix: "A",
      name: "Account Services",
      description: "Account opening, statements, card requests, and transfers.",
      avgMinutes: 9,
      counters: ["Counter 3"]
    },
    {
      id: "kyc",
      prefix: "K",
      name: "KYC & Verification",
      description: "Identity verification, address updates, and compliance.",
      avgMinutes: 10,
      counters: ["Counter 4"]
    }
  ];

  const COUNTERS = [
    { id: "Counter 1", label: "Counter 1", specialty: "Cash Deposit & Withdrawal" },
    { id: "Counter 2", label: "Counter 2", specialty: "Cash Deposit & Withdrawal" },
    { id: "Counter 3", label: "Counter 3", specialty: "Account Services" },
    { id: "Counter 4", label: "Counter 4", specialty: "KYC & Verification" }
  ];

  function minutesAgo(mins) {
    return Date.now() - mins * 60 * 1000;
  }

  function createDemoState() {
    return {
      branchName: "QueueFlow Civic & Banking Center",
      nextNumbers: {
        D: 104,
        W: 204,
        A: 304,
        K: 403
      },
      tokens: [
        {
          id: "D-101",
          serviceId: "cash-deposit",
          customerName: "Aarav Mehta",
          phone: "555-0101",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: false,
          status: "completed",
          counter: "Counter 1",
          createdAt: minutesAgo(58),
          calledAt: minutesAgo(52),
          completedAt: minutesAgo(47)
        },
        {
          id: "W-201",
          serviceId: "cash-withdrawal",
          customerName: "Elena Rostova",
          phone: "555-0102",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: false,
          status: "completed",
          counter: "Counter 2",
          createdAt: minutesAgo(49),
          calledAt: minutesAgo(42),
          completedAt: minutesAgo(36)
        },
        {
          id: "A-301",
          serviceId: "account-services",
          customerName: "Marcus Vance",
          phone: "555-0103",
          visitType: "Appointment",
          appointmentSlot: "09:30 AM",
          isPriority: false,
          status: "completed",
          counter: "Counter 3",
          createdAt: minutesAgo(44),
          calledAt: minutesAgo(35),
          completedAt: minutesAgo(25)
        },
        {
          id: "K-400",
          serviceId: "kyc",
          customerName: "Priya Nair",
          phone: "555-0104",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: false,
          status: "skipped",
          counter: "Counter 4",
          createdAt: minutesAgo(38),
          calledAt: minutesAgo(27),
          completedAt: null
        },
        {
          id: "D-102",
          serviceId: "cash-deposit",
          customerName: "Daniel Kim",
          phone: "555-0105",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: false,
          status: "serving",
          counter: "Counter 1",
          createdAt: minutesAgo(16),
          calledAt: minutesAgo(3),
          completedAt: null
        },
        {
          id: "A-302",
          serviceId: "account-services",
          customerName: "Liam O'Connor",
          phone: "555-0106",
          visitType: "Appointment",
          appointmentSlot: "10:00 AM",
          isPriority: false,
          status: "serving",
          counter: "Counter 3",
          createdAt: minutesAgo(14),
          calledAt: minutesAgo(4),
          completedAt: null
        },
        {
          id: "K-401",
          serviceId: "kyc",
          customerName: "Fatima Al-Zahra",
          phone: "555-0107",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: false,
          status: "serving",
          counter: "Counter 4",
          createdAt: minutesAgo(12),
          calledAt: minutesAgo(2),
          completedAt: null
        },
        {
          id: "W-202",
          serviceId: "cash-withdrawal",
          customerName: "Margaret Chen",
          phone: "555-0108",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: true,
          status: "waiting",
          counter: null,
          createdAt: minutesAgo(11),
          calledAt: null,
          completedAt: null
        },
        {
          id: "D-103",
          serviceId: "cash-deposit",
          customerName: "Noah Williams",
          phone: "555-0109",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: false,
          status: "waiting",
          counter: null,
          createdAt: minutesAgo(9),
          calledAt: null,
          completedAt: null
        },
        {
          id: "A-303",
          serviceId: "account-services",
          customerName: "Chloe Martinez",
          phone: "555-0110",
          visitType: "Appointment",
          appointmentSlot: "10:30 AM",
          isPriority: false,
          status: "waiting",
          counter: null,
          createdAt: minutesAgo(7),
          calledAt: null,
          completedAt: null
        },
        {
          id: "W-203",
          serviceId: "cash-withdrawal",
          customerName: "Lucas Brown",
          phone: "555-0111",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: false,
          status: "waiting",
          counter: null,
          createdAt: minutesAgo(5),
          calledAt: null,
          completedAt: null
        },
        {
          id: "K-402",
          serviceId: "kyc",
          customerName: "Hannah Davis",
          phone: "555-0112",
          visitType: "Walk-in",
          appointmentSlot: null,
          isPriority: false,
          status: "waiting",
          counter: null,
          createdAt: minutesAgo(3),
          calledAt: null,
          completedAt: null
        }
      ],
      activityLog: [
        { time: minutesAgo(4), text: "A-302 called to Counter 3 (Account Services)" },
        { time: minutesAgo(3), text: "D-102 called to Counter 1 (Cash Deposit)" },
        { time: minutesAgo(2), text: "K-401 called to Counter 4 (KYC & Verification)" }
      ]
    };
  }

  function createEmptyState() {
    return {
      branchName: "QueueFlow Civic & Banking Center",
      nextNumbers: { D: 101, W: 201, A: 301, K: 401 },
      tokens: [],
      activityLog: []
    };
  }

  // Firebase RTDB strips empty arrays and converts numeric-key objects in some cases
  function normalizeArray(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.filter(Boolean);
    return Object.values(value).filter(Boolean);
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return createEmptyState();
    }
    return {
      branchName: raw.branchName || "QueueFlow Civic & Banking Center",
      nextNumbers: {
        D: 101,
        W: 201,
        A: 301,
        K: 401,
        ...(raw.nextNumbers || {})
      },
      tokens: normalizeArray(raw.tokens),
      activityLog: normalizeArray(raw.activityLog)
    };
  }

  let cachedState = createEmptyState();
  let hasInitialSync = false;
  let seedingInProgress = false;
  const changeListeners = new Set();
  const connectionListeners = new Set();
  const errorListeners = new Set();

  const db = window.firebaseDb || null;
  const dbRef = db ? db.ref(DB_PATH) : null;

  function notifyChange() {
    changeListeners.forEach((cb) => {
      try {
        cb(cachedState);
      } catch (err) {
        console.error("QueueStore listener error:", err);
      }
    });
  }

  function notifyError(err) {
    console.error("Firebase Realtime Database error:", err);
    errorListeners.forEach((cb) => {
      try {
        cb(err);
      } catch (listenerErr) {
        console.error("Error listener failure:", listenerErr);
      }
    });
  }

  // Subscribe to Firebase Realtime Database once on startup
  if (dbRef) {
    dbRef.on(
      "value",
      (snapshot) => {
        if (!snapshot.exists()) {
          if (!seedingInProgress) {
            seedingInProgress = true;
            const demo = createDemoState();
            dbRef
              .set(demo)
              .catch(notifyError)
              .finally(() => {
                seedingInProgress = false;
              });
          }
          return;
        }

        cachedState = normalizeState(snapshot.val());
        hasInitialSync = true;
        notifyChange();
      },
      (error) => {
        notifyError(error);
      }
    );

    db.ref(".info/connected").on("value", (snap) => {
      const connected = Boolean(snap.val());
      connectionListeners.forEach((cb) => {
        try {
          cb(connected);
        } catch (err) {
          console.error(err);
        }
      });
    });
  } else {
    notifyError(new Error("Firebase database is not initialized."));
  }

  function isSynced() {
    return hasInitialSync;
  }

  function getServices() {
    return SERVICES;
  }

  function getServiceById(serviceId) {
    return SERVICES.find((s) => s.id === serviceId) || SERVICES[0];
  }

  function getCounters() {
    return COUNTERS;
  }

  function getAllTokens() {
    return cachedState.tokens;
  }

  function getTokenById(tokenId) {
    if (!tokenId) return null;
    const normalized = tokenId.trim().toUpperCase();
    return cachedState.tokens.find((t) => t.id.toUpperCase() === normalized) || null;
  }

  function setLastGeneratedTokenId(tokenId) {
    try {
      localStorage.setItem(LAST_TOKEN_KEY, tokenId);
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  function getLastGeneratedTokenId() {
    try {
      return localStorage.getItem(LAST_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  function getOrderValue(t) {
    return typeof t.queueOrder === "number" ? t.queueOrder : (t.createdAt || 0);
  }

  function sortWaiting(tokens) {
    return tokens.slice().sort((a, b) => {
      const diff = getOrderValue(a) - getOrderValue(b);
      if (diff !== 0) return diff;
      if (Boolean(a.isPriority) !== Boolean(b.isPriority)) {
        return a.isPriority ? -1 : 1;
      }
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
  }

  function normalizeWaitingOrders(state) {
    const waiting = sortWaiting(state.tokens.filter((t) => t.status === "waiting"));
    waiting.forEach((t, idx) => {
      t.queueOrder = (idx + 1) * 1000;
    });
    return waiting;
  }

  function getWaitingQueue(serviceFilter = "all") {
    const tokens = cachedState.tokens.filter((t) => t.status === "waiting");
    const filtered =
      serviceFilter === "all"
        ? tokens
        : tokens.filter((t) => t.serviceId === serviceFilter);
    return sortWaiting(filtered);
  }

  function getServingTokens() {
    return cachedState.tokens
      .filter((t) => t.status === "serving")
      .sort((a, b) => (b.calledAt || 0) - (a.calledAt || 0));
  }

  function getSkippedTokens() {
    return cachedState.tokens
      .filter((t) => t.status === "skipped")
      .sort((a, b) => (b.calledAt || b.createdAt || 0) - (a.calledAt || a.createdAt || 0));
  }

  function getActualAvgServiceMinutes(serviceId = null) {
    const completed = cachedState.tokens.filter(
      (t) =>
        t.status === "completed" &&
        typeof t.calledAt === "number" &&
        typeof t.completedAt === "number" &&
        t.completedAt >= t.calledAt &&
        (!serviceId || t.serviceId === serviceId)
    );

    if (completed.length === 0) {
      if (serviceId) {
        return getActualAvgServiceMinutes(null);
      }
      return 3;
    }

    const totalMins = completed.reduce(
      (sum, t) => sum + Math.max(1, (t.completedAt - t.calledAt) / 60000),
      0
    );
    return Math.max(1, Math.round(totalMins / completed.length));
  }

  function estimateWaitForToken(token) {
    if (!token) return { position: 0, estimatedMinutes: 0, aheadCount: 0, totalWaiting: 0, isAtEnd: true };
    if (token.status === "serving") return { position: 0, estimatedMinutes: 0, aheadCount: 0, totalWaiting: 0, isAtEnd: true };
    if (token.status !== "waiting") return { position: null, estimatedMinutes: 0, aheadCount: 0, totalWaiting: 0, isAtEnd: true };

    const allWaiting = getWaitingQueue("all");
    const overallIdx = allWaiting.findIndex((t) => t.id === token.id);
    const aheadCount = overallIdx >= 0 ? overallIdx : 0;

    const service = getServiceById(token.serviceId);
    const dynamicAvg = getActualAvgServiceMinutes(token.serviceId);
    const sharedServiceIds = SERVICES
      .filter((s) => s.counters.some((c) => service.counters.includes(c)))
      .map((s) => s.id);
    const aheadSharingCounter = allWaiting
      .slice(0, aheadCount)
      .filter((t) => sharedServiceIds.includes(t.serviceId)).length;
    const extraGeneralAhead = Math.max(0, aheadCount - aheadSharingCounter);

    const activeCounters = Math.max(1, service.counters.length);
    const estimatedMinutes = Math.max(
      2,
      Math.round(((aheadSharingCounter + 1) * dynamicAvg) / activeCounters + extraGeneralAhead * 2)
    );

    return {
      position: aheadCount + 1,
      aheadCount,
      estimatedMinutes,
      totalWaiting: allWaiting.length,
      isAtEnd: overallIdx === -1 || overallIdx >= allWaiting.length - 1
    };
  }

  function estimateWaitForService(serviceId) {
    const service = getServiceById(serviceId);
    const waiting = getWaitingQueue(serviceId);
    const dynamicAvg = getActualAvgServiceMinutes(serviceId);
    const activeCounters = Math.max(1, service.counters.length);
    const estMins = Math.round(((waiting.length + 1) * dynamicAvg) / activeCounters);
    return {
      waitingCount: waiting.length,
      estimatedMinutes: Math.max(dynamicAvg, estMins)
    };
  }

  function getQueueLoad() {
    const waitingCount = getWaitingQueue("all").length;
    const estimates = SERVICES.map((s) => estimateWaitForService(s.id).estimatedMinutes);
    const nextWaitMinutes = estimates.length ? Math.min(...estimates) : getActualAvgServiceMinutes(null);

    if (waitingCount === 0 || nextWaitMinutes < 5) {
      return {
        level: "light",
        label: "Light",
        detail: waitingCount === 0 ? "Light • No wait" : "Light • < 5 min wait",
        nextWaitMinutes,
        waitingCount
      };
    }

    if (waitingCount <= 6 && nextWaitMinutes <= 12) {
      return {
        level: "moderate",
        label: "Moderate",
        detail: `Moderate • ~${nextWaitMinutes} min wait`,
        nextWaitMinutes,
        waitingCount
      };
    }

    return {
      level: "busy",
      label: "Busy",
      detail: `Busy • ~${nextWaitMinutes} min wait`,
      nextWaitMinutes,
      waitingCount
    };
  }

  function addLog(state, text) {
    state.activityLog = normalizeArray(state.activityLog);
    state.activityLog.unshift({ time: Date.now(), text });
    if (state.activityLog.length > 30) {
      state.activityLog = state.activityLog.slice(0, 30);
    }
  }

  async function runStateTransaction(mutator) {
    if (!dbRef) {
      throw new Error("Firebase Realtime Database is not available.");
    }
    let resultValue = null;
    try {
      const txResult = await dbRef.transaction((raw) => {
        // When Firebase executes locally first, raw can be null before server state arrives
        const base = raw ? normalizeState(raw) : createDemoState();
        resultValue = mutator(base);
        return base;
      });
      if (txResult && txResult.snapshot && txResult.snapshot.exists()) {
        cachedState = normalizeState(txResult.snapshot.val());
        hasInitialSync = true;
        notifyChange();
      }
      return resultValue;
    } catch (err) {
      notifyError(err);
      throw err;
    }
  }

  async function createToken({ serviceId, customerName, phone, visitType, appointmentSlot, isPriority }) {
    const service = getServiceById(serviceId);
    const prefix = service.prefix;

    const created = await runStateTransaction((state) => {
      const nextNum = state.nextNumbers[prefix] || 101;
      state.nextNumbers[prefix] = nextNum + 1;

      const waiting = normalizeWaitingOrders(state);
      let newOrder = (waiting.length + 1) * 1000;
      if (isPriority) {
        const firstNonPriority = waiting.find((t) => !t.isPriority);
        if (firstNonPriority) {
          newOrder = firstNonPriority.queueOrder - 500;
        }
      }

      const newToken = {
        id: `${prefix}-${nextNum}`,
        serviceId: service.id,
        customerName: (customerName || "Walk-in Customer").trim(),
        phone: (phone || "").trim(),
        visitType: visitType || "Walk-in",
        appointmentSlot: visitType === "Appointment" ? (appointmentSlot || "Next Available") : null,
        isPriority: Boolean(isPriority),
        status: "waiting",
        counter: null,
        queueOrder: newOrder,
        createdAt: Date.now(),
        calledAt: null,
        completedAt: null
      };

      state.tokens.push(newToken);
      normalizeWaitingOrders(state);
      addLog(state, `${newToken.id} issued for ${service.name}`);
      return newToken;
    });

    if (created && created.id) {
      setLastGeneratedTokenId(created.id);
    }
    return created;
  }

  async function callNextToken(counterName, serviceFilter = "all") {
    return runStateTransaction((state) => {
      const currentlyServing = state.tokens.find(
        (t) => t.status === "serving" && t.counter === counterName
      );
      if (currentlyServing) {
        currentlyServing.status = "completed";
        currentlyServing.completedAt = Date.now();
        addLog(state, `${currentlyServing.id} completed at ${counterName}`);
      }

      const waiting = sortWaiting(
        state.tokens.filter(
          (t) => t.status === "waiting" && (serviceFilter === "all" || t.serviceId === serviceFilter)
        )
      );

      if (waiting.length === 0) {
        return null;
      }

      const nextToken = waiting[0];
      nextToken.status = "serving";
      nextToken.counter = counterName;
      nextToken.calledAt = Date.now();
      addLog(state, `${nextToken.id} called to ${counterName}`);
      return nextToken;
    });
  }

  async function completeToken(tokenId) {
    return runStateTransaction((state) => {
      const token = state.tokens.find((t) => t.id === tokenId);
      if (!token) return null;

      token.status = "completed";
      token.completedAt = Date.now();
      addLog(state, `${token.id} completed at ${token.counter || "Desk"}`);
      return token;
    });
  }

  async function skipToken(tokenId) {
    return runStateTransaction((state) => {
      const token = state.tokens.find((t) => t.id === tokenId);
      if (!token) return null;

      token.status = "skipped";
      addLog(state, `${token.id} skipped (no-show)`);
      return token;
    });
  }

  async function recallToken(tokenId, counterName = null) {
    return runStateTransaction((state) => {
      const token = state.tokens.find((t) => t.id === tokenId);
      if (!token) return null;

      if (counterName) {
        const active = state.tokens.find((t) => t.status === "serving" && t.counter === counterName);
        if (active) {
          active.status = "completed";
          active.completedAt = Date.now();
        }
        token.status = "serving";
        token.counter = counterName;
        token.calledAt = Date.now();
        addLog(state, `${token.id} recalled to ${counterName}`);
      } else {
        const waiting = normalizeWaitingOrders(state);
        token.status = "waiting";
        token.counter = null;
        token.calledAt = null;
        token.queueOrder = (waiting.length + 1) * 1000;
        normalizeWaitingOrders(state);
        addLog(state, `${token.id} returned to waiting queue`);
      }
      return token;
    });
  }

  async function swapDownTwo(tokenId, counterName = null, serviceFilter = "all") {
    return runStateTransaction((state) => {
      const token = state.tokens.find((t) => t.id === tokenId);
      if (!token || (token.status !== "serving" && token.status !== "waiting")) {
        return null;
      }

      const wasServing = token.status === "serving";
      const deskName = counterName || token.counter;

      const currentWaiting = sortWaiting(state.tokens.filter((t) => t.status === "waiting"));
      const waitingOthers = currentWaiting.filter((t) => t.id !== token.id);

      let insertIdx;
      if (wasServing) {
        insertIdx = Math.min(waitingOthers.length, 2);
      } else {
        const currentIdx = currentWaiting.findIndex((t) => t.id === token.id);
        insertIdx = Math.min(waitingOthers.length, Math.max(0, currentIdx) + 2);
      }

      token.status = "waiting";
      token.counter = null;
      token.calledAt = null;
      token.completedAt = null;

      const orderedWaiting = waitingOthers.slice();
      orderedWaiting.splice(insertIdx, 0, token);
      orderedWaiting.forEach((t, idx) => {
        t.queueOrder = (idx + 1) * 1000;
      });

      let promotedToken = null;
      if (wasServing && deskName) {
        promotedToken =
          orderedWaiting.find(
            (t) => t.id !== token.id && (serviceFilter === "all" || t.serviceId === serviceFilter)
          ) ||
          orderedWaiting.find((t) => t.id !== token.id) ||
          null;

        if (promotedToken) {
          promotedToken.status = "serving";
          promotedToken.counter = deskName;
          promotedToken.calledAt = Date.now();
          addLog(
            state,
            `${token.id} moved down 2 places (running late); ${promotedToken.id} called to ${deskName}`
          );
        } else {
          addLog(state, `${token.id} returned to waiting queue (no other tokens waiting)`);
        }
      } else {
        addLog(state, `${token.id} moved down 2 places in waiting queue`);
      }

      return { swappedToken: token, promotedToken };
    });
  }

  async function resetDemoData() {
    if (!dbRef) {
      throw new Error("Firebase Realtime Database is not available.");
    }
    const fresh = createDemoState();
    await dbRef.set(fresh);
    try {
      localStorage.removeItem(LAST_TOKEN_KEY);
    } catch {
      // Ignore
    }
    cachedState = normalizeState(fresh);
    hasInitialSync = true;
    notifyChange();
    return fresh;
  }

  function getAnalytics() {
    const tokens = cachedState.tokens;

    const total = tokens.length;
    const waiting = tokens.filter((t) => t.status === "waiting").length;
    const serving = tokens.filter((t) => t.status === "serving").length;
    const completed = tokens.filter((t) => t.status === "completed").length;
    const skipped = tokens.filter((t) => t.status === "skipped").length;

    const calledTokens = tokens.filter((t) => t.calledAt && t.createdAt);
    const avgWaitMinutes = calledTokens.length
      ? Math.round(
          calledTokens.reduce((sum, t) => sum + Math.max(1, (t.calledAt - t.createdAt) / 60000), 0) /
            calledTokens.length
        )
      : 0;

    const avgServiceMinutes = getActualAvgServiceMinutes(null);
    const todayStr = new Date().toDateString();
    const servedToday = tokens.filter((t) => {
      if (t.status !== "completed") return false;
      const ts = t.completedAt || t.createdAt;
      return ts ? new Date(ts).toDateString() === todayStr : true;
    }).length;

    const serviceBreakdown = SERVICES.map((svc) => {
      const svcTokens = tokens.filter((t) => t.serviceId === svc.id);
      return {
        ...svc,
        total: svcTokens.length,
        waiting: svcTokens.filter((t) => t.status === "waiting").length,
        serving: svcTokens.filter((t) => t.status === "serving").length,
        completed: svcTokens.filter((t) => t.status === "completed").length,
        skipped: svcTokens.filter((t) => t.status === "skipped").length
      };
    });

    const counterStats = COUNTERS.map((c) => {
      const counterTokens = tokens.filter((t) => t.counter === c.id);
      const active = counterTokens.find((t) => t.status === "serving") || null;
      return {
        ...c,
        servedCount: counterTokens.filter((t) => t.status === "completed").length,
        activeToken: active ? active.id : null
      };
    });

    return {
      branchName: cachedState.branchName,
      total,
      waiting,
      serving,
      completed,
      servedToday,
      skipped,
      avgWaitMinutes,
      avgServiceMinutes,
      serviceBreakdown,
      counterStats,
      activityLog: cachedState.activityLog || []
    };
  }

  function formatTime(timestamp) {
    if (!timestamp) return "—";
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatWaitDuration(createdAt) {
    if (!createdAt) return "0 min";
    const mins = Math.max(1, Math.round((Date.now() - createdAt) / 60000));
    return `${mins} min`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function onStoreChange(callback) {
    changeListeners.add(callback);
    if (hasInitialSync) {
      callback(cachedState);
    }
    return () => changeListeners.delete(callback);
  }

  function onConnectionChange(callback) {
    connectionListeners.add(callback);
    return () => connectionListeners.delete(callback);
  }

  function onError(callback) {
    errorListeners.add(callback);
    return () => errorListeners.delete(callback);
  }

  return {
    isSynced,
    getServices,
    getServiceById,
    getCounters,
    getAllTokens,
    getTokenById,
    setLastGeneratedTokenId,
    getLastGeneratedTokenId,
    getWaitingQueue,
    getServingTokens,
    getSkippedTokens,
    estimateWaitForToken,
    estimateWaitForService,
    getActualAvgServiceMinutes,
    getQueueLoad,
    createToken,
    callNextToken,
    completeToken,
    skipToken,
    recallToken,
    swapDownTwo,
    getAnalytics,
    resetDemoData,
    formatTime,
    formatWaitDuration,
    escapeHtml,
    onStoreChange,
    onConnectionChange,
    onError
  };
})();
