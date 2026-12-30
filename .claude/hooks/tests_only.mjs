#!/usr/bin/env node
// Hook del agente tester: solo puede escribir archivos de test (multiplataforma).
import { posix } from "node:path";

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let data = {};
  try {
    data = JSON.parse(raw || "{}");
  } catch {
    console.error("tests_only: JSON inválido en stdin; bloqueo por seguridad.");
    process.exit(2);
  }
  const ruta = String(data.tool_input?.file_path ?? "").replace(/\\/g, "/");
  const path = ruta && posix.normalize(ruta); // resuelve tests/../app
  const esTest =
    /(^|\/)(tests?|__tests__)\//.test(path) ||
    /\.(test|spec)\.[cm]?[jt]sx?$/.test(path) ||
    /(^|\/)(test_[^/]+|[^/]+_test)\.py$/.test(path) ||
    /(^|\/)conftest\.py$/.test(path);
  if (path && !esTest) {
    console.error(`Bloqueado: el tester solo escribe archivos de test (${path}).`);
    process.exit(2);
  }
  process.exit(0);
});
