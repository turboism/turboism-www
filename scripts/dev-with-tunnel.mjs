import { spawn } from "node:child_process";
import { createConnection } from "node:net";

const DEV_PORT = 3000;
const MAX_RETRIES = 60;

function waitForPort(port, timeout = 1000) {
  return new Promise((resolve, reject) => {
    let interval;
    let attempts = 0;

    const tryConnect = () => {
      const socket = createConnection(port, "localhost");
      socket.once("connect", () => {
        socket.destroy();
        clearInterval(interval);
        resolve();
      });
      socket.once("error", () => {
        socket.destroy();
      });
    };

    interval = setInterval(() => {
      attempts++;
      if (attempts > MAX_RETRIES) {
        clearInterval(interval);
        reject(new Error(`Port ${port} did not open in time`));
      }
      tryConnect();
    }, timeout);

    tryConnect();
  });
}

function waitForTunnelUrl(stream) {
  return new Promise((resolve) => {
    let buffer = "";
    const onData = (data) => {
      buffer += data.toString();
      const match = buffer.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
      if (match) {
        stream.off("data", onData);
        resolve(match[0]);
      }
    };
    stream.on("data", onData);
  });
}

async function main() {
  const nextDev = spawn("npx", ["next", "dev"], {
    stdio: "inherit",
    shell: true,
  });

  console.log(`\n[dev-tunnel] Starting Next.js dev server on port ${DEV_PORT}...\n`);

  await waitForPort(DEV_PORT);
  console.log(`[dev-tunnel] Dev server is ready. Starting Cloudflare tunnel...\n`);

  const tunnel = spawn("npx", ["cloudflared", "tunnel", "--url", `http://localhost:${DEV_PORT}`], {
    stdio: ["inherit", "pipe", "pipe"],
    shell: true,
  });

  const url = await Promise.race([
    waitForTunnelUrl(tunnel.stdout),
    waitForTunnelUrl(tunnel.stderr),
  ]);

  console.log(`\n====================================`);
  console.log(`🌐  Public URL: ${url}`);
  console.log(`====================================\n`);
  console.log(`✅ Dev server + tunnel are running.`);
  console.log(`   Open the URL above in your browser.`);
  console.log(`   Press Ctrl+C to stop.\n`);

  const cleanup = () => {
    nextDev.kill();
    tunnel.kill();
  };

  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);

  nextDev.on("exit", (code) => {
    console.log(`[dev-tunnel] Next.js dev server exited with code ${code}`);
    cleanup();
    process.exit(code ?? 0);
  });

  tunnel.on("exit", (code) => {
    console.log(`[dev-tunnel] Cloudflare tunnel exited with code ${code}`);
    cleanup();
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("[dev-tunnel] Error:", err.message);
  process.exit(1);
});
