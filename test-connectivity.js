const { runConnectivityTest } = require("./connectivity");

// Use only a target you own or are authorized to test.
const targetIp = process.argv[2];
const targetPort = Number(process.argv[3]);

if (
  !targetIp ||
  !Number.isInteger(targetPort) ||
  targetPort < 1 ||
  targetPort > 65535
) {
  console.log(
    "Usage: node test-connectivity.js <approved-IP> <port>"
  );
  process.exit(1);
}

runConnectivityTest(targetIp, targetPort);
