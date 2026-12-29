#!/usr/bin/env bash
# TSK004KN — billing-app-with-shiva-db static SQL verification
# Run from billing-app-with-shiva-db/ (Taskfile.yml cd's here before invoking)

BASELINE_SQL="sql/schema/V1__baseline.sql"
SEED_DIR="sql/seed"
DOCKERFILE="Dockerfile"
RESULTS_DIR="../.gherkin-results/billing-app-with-shiva-db"
DISPLAY_ID="TSK004KN"

PASS=0
FAIL=0
RESULTS_JSON=""

record() {
  local name="$1" status="$2" dur="${3:-0}"
  local entry="{\"name\":\"$name\",\"status\":\"$status\",\"duration\":$dur}"
  if [ -n "$RESULTS_JSON" ]; then
    RESULTS_JSON="${RESULTS_JSON},${entry}"
  else
    RESULTS_JSON="$entry"
  fi
  if [ "$status" = "passed" ]; then
    PASS=$((PASS + 1))
    echo "✅ PASS: $name"
  else
    FAIL=$((FAIL + 1))
    echo "❌ FAIL: $name"
  fi
}

# ---------------------------------------------------------------------------
# Scenario 1: V1 baseline creates all five bounded context schemas
# Uses sqlfluff parse to validate SQL syntax and walk the parse tree for
# schema name presence (tree-structure agnostic JSON search).
# ---------------------------------------------------------------------------
START=$(date +%s%3N)
SCN="V1 baseline migration creates all bounded context schemas"
PARSE_JSON=$(sqlfluff parse --dialect postgres --format json "$BASELINE_SQL" 2>/dev/null)
MISSING=""
for SCHEMA_NAME in invoice_management payment_recording account_balances billing_change_investigation user_access_and_navigation; do
  if ! echo "$PARSE_JSON" | python3 -c "
import json, sys
tree = json.loads(sys.stdin.read())
assert '$SCHEMA_NAME' in json.dumps(tree)
" 2>/dev/null; then
    MISSING="$MISSING $SCHEMA_NAME"
  fi
done
DUR=$(( $(date +%s%3N) - START ))
if [ -z "$MISSING" ]; then
  record "$SCN" "passed" "$DUR"
else
  echo "  Missing schemas:$MISSING"
  record "$SCN" "failed" "$DUR"
fi

# ---------------------------------------------------------------------------
# Scenario 2: No volatile functions (NOW, CURRENT_TIMESTAMP) in CHECK
# constraints, partial-index WHERE clauses, or GENERATED column expressions.
# ---------------------------------------------------------------------------
START=$(date +%s%3N)
SCN="No volatile functions in SQL constraint or index definitions"
VOLATILE_RESULT=$(python3 << 'PYEOF'
import re, sys, os

patterns = [
    r'CHECK\s*\([^)]*\b(?:NOW|CURRENT_TIMESTAMP)\b',
    r'GENERATED\s+ALWAYS\s+AS\s*\([^)]*\b(?:NOW|CURRENT_TIMESTAMP)\b',
    r'(?:CREATE\s+(?:UNIQUE\s+)?INDEX\s+\S+\s+ON\s+[^(]+\([^)]*\))\s+WHERE\s+[^\n;]*\b(?:NOW|CURRENT_TIMESTAMP)\b',
]
found = []
for root, dirs, files in os.walk('sql/schema'):
    for fname in sorted(files):
        if not fname.endswith('.sql'):
            continue
        path = os.path.join(root, fname)
        txt = open(path).read()
        for pat in patterns:
            for m in re.finditer(pat, txt, re.IGNORECASE | re.DOTALL):
                found.append(f'{path}: {m.group()[:80].strip()}')
if found:
    for f in found:
        print(f)
    sys.exit(1)
sys.exit(0)
PYEOF
)
VOLATILE_EXIT=$?
DUR=$(( $(date +%s%3N) - START ))
if [ $VOLATILE_EXIT -eq 0 ]; then
  record "$SCN" "passed" "$DUR"
else
  echo "$VOLATILE_RESULT" | sed 's/^/  /'
  record "$SCN" "failed" "$DUR"
fi

# ---------------------------------------------------------------------------
# Scenario 3: No plaintext password literals in seed files.
# Hashes start with $2a$, $2b$, $argon2, {SHA}, {pbkdf2}, etc.
# ---------------------------------------------------------------------------
START=$(date +%s%3N)
SCN="No plaintext password literals in seed files"
PLAINTEXT_RESULT=$(python3 << 'PYEOF'
import re, sys, os

found = []
for root, dirs, files in os.walk('sql/seed'):
    for fname in sorted(files):
        if not fname.endswith('.sql'):
            continue
        path = os.path.join(root, fname)
        txt = open(path).read()
        # Match any value assigned to a password-like column that lacks a hash prefix
        for m in re.finditer(r"(?:password|passwd|pwd)\s*[=,]\s*'([^']{1,200})'", txt, re.IGNORECASE):
            val = m.group(1)
            if not re.match(r'^\$2[ab]?\$|\$argon2|\{SHA\}|\{pbkdf2\}', val):
                found.append(f'{path}: potential plaintext credential: {val[:30]}')
if found:
    for f in found:
        print(f)
    sys.exit(1)
sys.exit(0)
PYEOF
)
PLAINTEXT_EXIT=$?
DUR=$(( $(date +%s%3N) - START ))
if [ $PLAINTEXT_EXIT -eq 0 ]; then
  record "$SCN" "passed" "$DUR"
else
  echo "$PLAINTEXT_RESULT" | sed 's/^/  /'
  record "$SCN" "failed" "$DUR"
fi

# ---------------------------------------------------------------------------
# Scenario 4: Dockerfile FROM line is exactly flyway/flyway:10 (no :latest)
# ---------------------------------------------------------------------------
START=$(date +%s%3N)
SCN="Dockerfile uses flyway/flyway:10 base image without latest tag"
FROM_LINE=$(grep -i '^FROM' "$DOCKERFILE" 2>/dev/null | head -1 | xargs 2>/dev/null || echo "")
DUR=$(( $(date +%s%3N) - START ))
if [ "$FROM_LINE" = "FROM flyway/flyway:10" ]; then
  record "$SCN" "passed" "$DUR"
else
  echo "  FROM line found: '$FROM_LINE'"
  record "$SCN" "failed" "$DUR"
fi

# ---------------------------------------------------------------------------
# Write results directly (db-flavor fallback tier — no parse-gherkin-results.py)
# ---------------------------------------------------------------------------
mkdir -p "$RESULTS_DIR"
printf '{"total": %d, "failed": %d}\n' "$((PASS + FAIL))" "$FAIL" > "$RESULTS_DIR/$DISPLAY_ID.summary.json"
printf '[%s]\n' "$RESULTS_JSON" > "$RESULTS_DIR/$DISPLAY_ID.ctrf.json"

echo ""
echo "Results: $PASS/$((PASS + FAIL)) passed"

[ "$FAIL" -eq 0 ]
