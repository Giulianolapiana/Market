#!/usr/bin/env python3
"""Hook PreToolUse de Claude Code: frena acciones prohibidas.

- Bloquea git commit / git push (lo decide el humano).
- Bloquea escribir archivos sensibles (.env, claves).
Exit code 2 = bloquear; el mensaje de stderr le llega al agente.
"""
import json
import re
import sys

data = json.load(sys.stdin)
tool = data.get("tool_name", "")
inp = data.get("tool_input", {}) or {}

if tool == "Bash":
    cmd = inp.get("command", "")
    if re.search(r"\bgit\s+(commit|push)\b", cmd):
        print("Bloqueado: no se permite git commit/push. Pedile al usuario que lo haga.", file=sys.stderr)
        sys.exit(2)

if tool in ("Edit", "Write"):
    path = inp.get("file_path", "")
    if re.search(r"(^|/)\.env(\.|$)|\.pem$|id_rsa", path):
        print(f"Bloqueado: no se editan archivos sensibles ({path}).", file=sys.stderr)
        sys.exit(2)

sys.exit(0)
