import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

// Run the project-local Expo CLI through the current Node executable. Spawning
// npx.cmd directly is not portable across supported Windows/Node combinations
// and can fail with `spawn EINVAL` before Expo starts.
const expoCli = fileURLToPath(
  new URL("../node_modules/expo/bin/cli", import.meta.url),
);
const child = spawn(
  process.execPath,
  [expoCli, "start", "--dev-client", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    shell: false,
    env: process.env,
  },
);

child.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
