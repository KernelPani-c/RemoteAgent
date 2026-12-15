const { execFile } = require("child_process");
const net = require("net");

// Run ping from this Ubuntu machine.
function pingHost(ip) {
  return new Promise((resolve) => {
    // Send 5 ping packets, with a 2-second timeout per reply.
    execFile(
      "ping",
      ["-c", "5", "-W", "2", ip],
      { timeout: 12000 },
      (error, stdout) => {
        // Count successful ping replies.
        const match = stdout.match(/(\d+)% packet loss/);
        const packetLoss = match ? Number(match[1]) : null;

        resolve({
          status: !error ? "PASSED" : "FAILED",
          packetLoss,
          details: stdout.trim(),
        });
      }
    );
  });
}

// Attempt to establish a TCP connection to the target port.
function checkTcp(ip, port) {
  return new Promise((resolve) => {
    const startedAt = Date.now();

    const socket = net.createConnection({
      host: ip,
      port,
    });

    let finished = false;

    function finish(result) {
      if (finished) return;
      finished = true;

      socket.destroy();
      resolve(result);
    }

    socket.setTimeout(5000);

    socket.on("connect", () => {
      finish({
        status: "PASSED",
        responseTimeMs: Date.now() - startedAt,
      });
    });

    socket.on("timeout", () => {
      finish({ status: "TIMEOUT" });
    });

    socket.on("error", (error) => {
      finish({
        status:
          error.code === "ECONNREFUSED"
            ? "REFUSED"
            : error.code === "ETIMEDOUT"
              ? "TIMEOUT"
              : "FAILED",
        error: error.code || error.message,
      });
    });
  });
}

// Run both tests against the same target.
async function runConnectivityTest(ip, port) {
  console.log(`\nTesting target ${ip}:${port}`);

  const ping = await pingHost(ip);
  const tcp = await checkTcp(ip, port);

  const result = {
    targetIp: ip,
    targetPort: port,
    testedAt: new Date().toISOString(),
    ping,
    tcp,
  };

  console.log(JSON.stringify(result, null, 2));

  return result;
}

module.exports = { runConnectivityTest };
