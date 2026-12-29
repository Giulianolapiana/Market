#!/usr/bin/env python3
"""Hook del agente tester: solo puede escribir en carpetas de tests."""
import json
import re
import sys

data = json.load(sys.stdin)
path = (data.get("tool_input") or {}).get("file_path", "").replace("\\", "/")
if path and not re.search(r"(^|/)(tests?|__tests__)/|\.(test|spec)\.[jt]sx?$|(^|/)test_[^/]+\.py$", path):
    print(f"Bloqueado: el tester solo escribe archivos de test ({path}).", file=sys.stderr)
    sys.exit(2)
sys.exit(0)
