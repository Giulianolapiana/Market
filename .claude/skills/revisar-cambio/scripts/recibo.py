#!/usr/bin/env python3
"""Fingerprint del diff actual y emisión de recibos (RDD).

  recibo.py fingerprint            -> imprime el hash del diff (staged + unstaged + nuevos)
  recibo.py emitir "resumen"       -> guarda .claude/receipts/<hash>.md
  recibo.py verificar              -> exit 0 si existe recibo para el diff actual
"""
import datetime
import hashlib
import subprocess
import sys
from pathlib import Path

RECIBOS = Path(".claude/receipts")


def run(*args: str) -> str:
    return subprocess.run(args, capture_output=True, text=True, check=True).stdout


def fingerprint() -> str:
    diff = run("git", "diff", "HEAD", "--binary")
    nuevos = [
        f for f in run("git", "ls-files", "--others", "--exclude-standard").splitlines()
        if not f.startswith(".claude/receipts/")
    ]
    h = hashlib.sha256(diff.encode())
    for f in sorted(nuevos):
        h.update(f.encode())
        h.update(Path(f).read_bytes())
    return h.hexdigest()[:16]


def main() -> int:
    cmd = sys.argv[1] if len(sys.argv) > 1 else "fingerprint"
    fp = fingerprint()
    if cmd == "fingerprint":
        print(fp)
    elif cmd == "emitir":
        RECIBOS.mkdir(parents=True, exist_ok=True)
        resumen = sys.argv[2] if len(sys.argv) > 2 else ""
        (RECIBOS / f"{fp}.md").write_text(
            f"# Recibo {fp}\n\nFecha: {datetime.datetime.now():%Y-%m-%d %H:%M}\n\n{resumen}\n",
            encoding="utf-8",
        )
        print(f"Recibo emitido: {fp}")
    elif cmd == "verificar":
        if (RECIBOS / f"{fp}.md").exists():
            print(f"OK: hay recibo para {fp}")
            return 0
        print(f"Sin recibo para el diff actual ({fp}). Corré /revisar-cambio.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
