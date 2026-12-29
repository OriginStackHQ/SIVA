import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const desktopDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(desktopDir, "../..");
const python =
  process.platform === "win32"
    ? join(root, ".venv", "Scripts", "python.exe")
    : join(root, ".venv", "bin", "python");
const distDir = join(desktopDir, "src-tauri", "engine-dist");
const workDir = join(desktopDir, "build", "engine");
const specDir = join(desktopDir, "build", "engine-spec");

if (!existsSync(python)) {
  console.error(`Python venv not found at ${python}. Create .venv and install engine/requirements.txt first.`);
  process.exit(1);
}

rmSync(distDir, { recursive: true, force: true });
mkdirSync(workDir, { recursive: true });
mkdirSync(specDir, { recursive: true });

const args = [
  "-m",
  "PyInstaller",
  "--noconfirm",
  "--clean",
  "--onedir",
  "--name",
  "siva-engine",
  "--distpath",
  distDir,
  "--workpath",
  workDir,
  "--specpath",
  specDir,
  "--paths",
  join(root, "engine"),
  "--collect-all",
  "pipecat",
  "--collect-all",
  "pipecat_gnani",
  "--collect-all",
  "gnani",
  "--collect-all",
  "loguru",
  "--collect-all",
  "uvicorn",
  "--collect-all",
  "fastapi",
  "--collect-all",
  "starlette",
  "--collect-all",
  "pydantic",
  "--collect-all",
  "aiohttp",
  "--collect-all",
  "websockets",
  "--collect-all",
  "mss",
  "--collect-all",
  "PIL",
  "--exclude-module",
  "cv2",
  "--exclude-module",
  "onnxruntime",
  "--exclude-module",
  "ctranslate2",
  "--exclude-module",
  "tensorflow",
  "--exclude-module",
  "torch",
  "--exclude-module",
  "torchaudio",
  "--exclude-module",
  "torchvision",
  "--exclude-module",
  "transformers",
  "--exclude-module",
  "tokenizers",
  "--exclude-module",
  "hf_xet",
  "--exclude-module",
  "tkinter",
  "--exclude-module",
  "_tkinter",
  "--exclude-module",
  "matplotlib",
  "--exclude-module",
  "scipy",
  "--exclude-module",
  "pandas",
  "--exclude-module",
  "sympy",
  "--exclude-module",
  "IPython",
  "--exclude-module",
  "pytest",
  "--exclude-module",
  "sklearn",
  "--exclude-module",
  "numba",
  "--exclude-module",
  "llvmlite",
  "--hidden-import",
  "uvicorn.logging",
  "--hidden-import",
  "uvicorn.loops.auto",
  "--hidden-import",
  "uvicorn.protocols.http.auto",
  "--hidden-import",
  "uvicorn.protocols.websockets.auto",
  "--hidden-import",
  "uvicorn.lifespan.on",
  join(root, "engine", "server.py"),
];

const result = spawnSync(python, args, { stdio: "inherit", cwd: root });
process.exit(result.status ?? 1);
