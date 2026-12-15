require("dotenv").config();

const os = require("os");
const { runConnectivityTest } = require("./connectivity");

const BACKEND_URL = (process.env.BACKEND_URL || "").replace(/\/+$/, "");
const AGENT_ID = process.env.AGENT_ID;
const AGENT_TOKEN = process.env.AGENT_TOKEN;
const POLL_INTERVAL = Number(process.env.POLL_INTERVAL_MS || 3000);

// Check the required configuration.
if (!BACKEND_URL || !AGENT_ID || !AGENT_TOKEN) {
  console.error(
    "Missing BACKEND_URL, AGENT_ID, or AGENT_TOKEN in .env"
  );
  process.exit(1);
}

console.log("DR Test Agent started");
console.log("Agent ID:", AGENT_ID);
console.log("Backend:", BACKEND_URL);

// Send BOTH the agent ID and token on every protected request.
function getHeaders() {
  return {
    "x-agent-id": AGENT_ID,
    Authorization: `Bearer ${AGENT_TOKEN}`,
    "Content-Type": "application/json",
  };
}

// Send a request to the backend and parse its response.
async function apiRequest(path, options = {}) {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
    signal: AbortSignal.timeout(15000),
  });

  const text = await response.text();

  let data;

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Backend returned invalid JSON: ${text}`);
  }

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status}: ${data.message || text}`
    );
  }

  return data;
}

// Convert ping output to a status accepted by the backend.
function normalizePingStatus(ping) {
  const status = String(ping?.status || "").toUpperCase();

  if (
    ["PASSED", "ONLINE", "SUCCESS"].includes(status) ||
    ping?.success === true ||
    ping?.reachable === true
  ) {
    return "PASSED";
  }

  return "FAILED";
}

// Convert TCP output to an accepted backend status.
function normalizeTcpStatus(tcp) {
  const status = String(tcp?.status || "").toUpperCase();

  if (
    ["PASSED", "OPEN", "CONNECTED", "SUCCESS"].includes(status)
  ) {
    return "PASSED";
  }

  if (status.includes("REFUSED")) {
    return "REFUSED";
  }

  if (status.includes("TIMEOUT") || status.includes("TIMED OUT")) {
    return "TIMEOUT";
  }

  return "FAILED";
}

// Request the next job assigned to this agent.
async function getNextJob() {
  const data = await apiRequest("/api/agent/jobs/next");
  return data.job || null;
}

// Run ping and TCP tests for one job, then submit the results.
async function processJob(job) {
  console.log("\n--------------------------------");
  console.log("Processing job:", job.id);
  console.log("Target IP:", job.target_ip);
  console.log("Target port:", job.target_port);
  console.log("--------------------------------");

  try {
    const testResult = await runConnectivityTest(
      job.target_ip,
      Number(job.target_port)
    );

    const ping = {
      ...testResult.ping,
      status: normalizePingStatus(testResult.ping),
    };

    const tcp = {
      ...testResult.tcp,
      status: normalizeTcpStatus(testResult.tcp),
    };

    console.log("Ping result:", ping.status);
    console.log("TCP result:", tcp.status);

    const saved = await apiRequest(
      `/api/agent/jobs/${job.id}/result`,
      {
        method: "POST",
        body: JSON.stringify({ ping, tcp }),
      }
    );

    console.log("Result submitted:", saved.message || "Success");

    if (saved.historyId !== undefined) {
      console.log("History ID:", saved.historyId);
    }
  } catch (error) {
    console.error(
      `Could not finish job ${job.id}:`,
      error.message
    );
  }
}

// Keep checking for jobs.
async function startPolling() {
  while (true) {
    try {
      const job = await getNextJob();

      if (job) {
        await processJob(job);
      }

      // Wait before requesting the next job.
      await new Promise((resolve) =>
        setTimeout(resolve, POLL_INTERVAL)
      );
    } catch (error) {
      console.error("Agent polling error:", error.message);

      await new Promise((resolve) =>
        setTimeout(resolve, POLL_INTERVAL)
      );
    }
  }
}

// Display this Ubuntu machine's IPv4 addresses.
function showNetworkInterfaces() {
  console.log("\nUbuntu network interfaces:");

  const interfaces = os.networkInterfaces();

  for (const [name, addresses] of Object.entries(interfaces)) {
    for (const address of addresses || []) {
      if (address.family === "IPv4" && !address.internal) {
        console.log(`${name}: ${address.address}`);
      }
    }
  }
}

showNetworkInterfaces();
startPolling();
