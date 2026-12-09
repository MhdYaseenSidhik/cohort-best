"""Validate dashboard_data.json against the S-1 contract.

Checks: 20 rows, exact key set, Months inside Jan-Dec 2025 with full-year
coverage, >=3 distinct plants, non-negative integer quantities.

Run:  python3 validate_dashboard_data.py
"""
import json
import sys
from pathlib import Path

KEYS = ["Material", "Plant", "Month", "Issued Qty", "Stock Qty"]
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
          "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
VALID_MONTHS = [f"{m} 2025" for m in MONTHS]

rows = json.loads(Path(__file__).with_name("dashboard_data.json").read_text())
errors = []

if not isinstance(rows, list):
    errors.append("top level is not a JSON array")
if len(rows) != 20:
    errors.append(f"expected 20 rows, found {len(rows)}")

for i, row in enumerate(rows):
    if list(row.keys()) != KEYS:
        errors.append(f"row {i}: keys {list(row.keys())} != {KEYS}")
    if row.get("Month") not in VALID_MONTHS:
        errors.append(f"row {i}: Month {row.get('Month')!r} outside Jan-Dec 2025")
    for q in ("Issued Qty", "Stock Qty"):
        v = row.get(q)
        if not isinstance(v, int) or isinstance(v, bool) or v < 0:
            errors.append(f"row {i}: {q} {v!r} is not a non-negative integer")

covered = {r.get("Month") for r in rows}
missing = [m for m in VALID_MONTHS if m not in covered]
if missing:
    errors.append(f"months not covered: {missing}")

plants = sorted({r.get("Plant") for r in rows})
if len(plants) < 3:
    errors.append(f"expected >=3 distinct plants, found {plants}")

materials = sorted({r.get("Material") for r in rows})

if errors:
    print("FAIL")
    for e in errors:
        print(" -", e)
    sys.exit(1)

print("PASS")
print(f"rows={len(rows)} plants={len(plants)} {plants}")
print(f"materials={len(materials)} {materials}")
print(f"months covered={len(covered)}/12")
print(f"total issued={sum(r['Issued Qty'] for r in rows)} "
      f"total stock={sum(r['Stock Qty'] for r in rows)}")
