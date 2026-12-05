import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(fileURLToPath(import.meta.url));
const children = [];
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;

  for (const child of children) {
    if (!child.killed) child.kill();
  }
}

function start(name, scriptPath) {
  const child = spawn(process.execPath, [scriptPath], {
    cwd: projectRoot,
    env: process.env,
    stdio: "inherit",
  });
  children.push(child);

  child.on("error", (error) => {
    console.error(`Could not start ${name}:`, error);
    stop(1);
  });

  child.on("exit", (code, signal) => {
    if (stopping) return;
    console.error(
      `${name} exited with ${signal ? `signal ${signal}` : `code ${code}`}.`
    );
    stop(typeof code === "number" ? code : 1);
  });
}

start("FARMSUTRA assistant API", resolve(projectRoot, "server.js"));
start("Vite", resolve(projectRoot, "node_modules/vite/bin/vite.js"));

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
