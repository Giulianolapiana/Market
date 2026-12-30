#!/usr/bin/env node
// Fingerprint del diff actual y recibos (RDD). Multiplataforma.
//   node recibo.mjs fingerprint        -> hash del diff (staged + unstaged + archivos nuevos)
//   node recibo.mjs emitir "resumen"   -> guarda .claude/receipts/<hash>.md
//   node recibo.mjs verificar          -> exit 0 si hay recibo para el diff actual
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const git = (...args) =>
  execFileSync("git", args, { encoding: "buffer", maxBuffer: 256 * 1024 * 1024 });

const root = git("rev-parse", "--show-toplevel").toString().trim();
const RECIBOS = join(root, ".claude", "receipts");

function fingerprint() {
  const h = createHash("sha256");
  h.update(git("-C", root, "diff", "HEAD", "--binary"));
  const nuevos = git("-C", root, "ls-files", "--others", "--exclude-standard", "-z")
    .toString()
    .split("\0")
    .filter((f) => f && !f.startsWith(".claude/receipts/"))
    .sort();
  for (const f of nuevos) {
    h.update(f);
    h.update(readFileSync(join(root, f)));
  }
  return h.digest("hex").slice(0, 16);
}

const [cmd = "fingerprint", resumen = ""] = process.argv.slice(2);
const fp = fingerprint();

if (cmd === "fingerprint") {
  console.log(fp);
} else if (cmd === "emitir") {
  mkdirSync(RECIBOS, { recursive: true });
  const fecha = new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Mendoza" });
  writeFileSync(join(RECIBOS, `${fp}.md`), `# Recibo ${fp}\n\nFecha: ${fecha}\n\n${resumen}\n`, "utf8");
  console.log(`Recibo emitido: ${fp}`);
} else if (cmd === "verificar") {
  if (existsSync(join(RECIBOS, `${fp}.md`))) {
    console.log(`OK: hay recibo para ${fp}`);
  } else {
    console.error(`Sin recibo para el diff actual (${fp}). Corré /revisar-cambio.`);
    process.exit(1);
  }
} else {
  console.error(`Comando desconocido: ${cmd}`);
  process.exit(1);
}
