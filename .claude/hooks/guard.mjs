#!/usr/bin/env node
// Hook PreToolUse de Claude Code (multiplataforma: Windows, macOS, Linux).
// - Bloquea git commit / git push (lo decide el humano), también con flags: git -C x commit.
// - Bloquea editar archivos sensibles (.env, claves), con rutas / o \.
// Exit 2 = bloquear; el mensaje de stderr le llega al agente.
let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let data = {};
  try {
    data = JSON.parse(raw || "{}");
  } catch {
    console.error("guard: JSON inválido en stdin; bloqueo por seguridad.");
    process.exit(2);
  }
  const tool = data.tool_name ?? "";
  const input = data.tool_input ?? {};

  if (tool === "Bash" || tool === "PowerShell") {
    // Une las líneas partidas como cada shell: \ sin espacio (Bash), ` con espacio (PowerShell).
    const cmd = String(input.command ?? "").replace(/\\\r?\n/g, "").replace(/`\r?\n/g, " ");
    if (/\bgit\b[^;&|\n]*\s(commit|push)\b/i.test(cmd)) {
      console.error("Bloqueado: no se permite git commit/push. Pedile al usuario que lo haga.");
      process.exit(2);
    }
  }

  if (["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(tool)) {
    const path = String(input.file_path ?? input.notebook_path ?? "").replace(/\\/g, "/");
    const esEnv = /(^|\/)\.env(\.[^/]*)?$/i.test(path) && !/\.env\.example$/i.test(path);
    const esClave = /\.(pem|key|p12|pfx)$|id_(rsa|ed25519)[^/]*$|service[-_]?account[^/]*\.json$/i.test(path);
    if (esEnv || esClave) {
      console.error(`Bloqueado: no se editan archivos sensibles (${path}).`);
      process.exit(2);
    }
  }
  process.exit(0);
});
