import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { relative, resolve } from "node:path";
import { execFileSync } from "node:child_process";

const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const artifacts = [
  "manifest.json",
  "background",
  "content",
  "shared",
  "popup",
  "icons",
  "README.md",
  "CHANGELOG.md",
  "LICENSE",
  "docs/ARCHITECTURE.md",
  "docs/DETECTION_ENGINE.md",
  "docs/FUTURE_INTEGRATION.md",
  "docs/PRIVACY.md",
  "docs/TESTING.md",
];
const releaseDirectory = resolve("dist");
mkdirSync(releaseDirectory, { recursive: true });
const temporaryDirectory = mkdtempSync(resolve(releaseDirectory, ".release-"));
const name = "FB-Quick-Copy-v" + manifest.version + ".zip";
const source = resolve(temporaryDirectory, name);
const destination = resolve(releaseDirectory, name);

try {
  const files = artifacts.flatMap((entry) => {
    if (statSync(entry).isFile()) return [entry];
    return readdirSync(entry, { recursive: true, withFileTypes: true })
      .filter((child) => child.isFile() && !child.name.startsWith("."))
      .map((child) =>
        relative(process.cwd(), resolve(child.parentPath, child.name)),
      );
  });
  execFileSync("zip", ["-X", "-q", source, ...files.sort()]);
  execFileSync("unzip", ["-tq", source], { stdio: "inherit" });
  renameSync(source, destination);
  console.log(destination);
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
