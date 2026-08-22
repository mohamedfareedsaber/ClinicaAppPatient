import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

// Run the project-local Expo CLI through the current Node executable. Spawning
// npx.cmd directly is not portable across supported Windows/Node combinations
// and can fail with `spawn EINVAL` before Expo starts.
const expoCli = fileURLToPath(
  new URL("../node_modules/expo/bin/cli", import.meta.url),
);

const forwardedArgs = process.argv.slice(2);
const hasExplicitPort = forwardedArgs.some((arg) => arg === "--port" || arg === "-p");

function readDefaultPort() {
  const rawPort = process.env.EXPO_DEV_SERVER_PORT ?? process.env.PORT;
  if (!rawPort) {
    return 8081;
  }

  const parsedPort = Number(rawPort);
  return Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 8081;
}

function findAvailablePort(startPort) {
  return new Promise((resolve, reject) => {
    const probe = (port) => {
      if (port > 65535) {
        reject(new Error(`Unable to find a free port starting from ${startPort}.`));
        return;
      }

      const server = net.createServer();
      server.unref();
      server.once("error", () => {
        server.close(() => probe(port + 1));
      });
      server.listen({ port, host: "0.0.0.0" }, () => {
        server.close(() => resolve(port));
      });
    };

    probe(startPort);
  });
}

async function main() {
  const args = [...forwardedArgs];
  if (!hasExplicitPort) {
    const port = await findAvailablePort(readDefaultPort());
    args.push("--port", String(port));
  }

  const child = spawn(process.execPath, [expoCli, "start", "--dev-client", ...args], {
    stdio: "inherit",
    shell: false,
    env: process.env,
  });

  child.on("error", (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });

  child.on("exit", (code) => {
    process.exitCode = code ?? 1;
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
