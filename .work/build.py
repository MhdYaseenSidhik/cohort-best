import csv, json, os, sys, datetime
sys.path.insert(0, os.path.dirname(__file__))
from sql import SQL, SYNC

W = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(W, "..", "public", "data")
os.makedirs(OUT, exist_ok=True)
INTEGRATION = "6b098812984d26076b4cfd84"
NOW = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
PLANT = "HZL_DEMO_01"


def rd(name):
    with open(os.path.join(W, name), newline="") as f:
        return list(csv.DictReader(f))


def num(x):
    if x is None or x == "":
        return None
    v = float(x)
    return int(v) if v == int(v) and abs(v) < 1e15 else v


def dump(name, obj, compact=True):
    p = os.path.join(OUT, name)
    with open(p, "w") as f:
        json.dump(obj, f, separators=(",", ":") if compact else None, indent=None if compact else 1, ensure_ascii=False)
    return p


dims_rows = rd("dims.csv")
disclaimer = next(r["name"] for r in dims_rows if r["k"] == "DISCLAIMER")
asof = next(r["name"] for r in dims_rows if r["k"] == "ASOF")
uom_by_group = {r["code"]: r["extra"] for r in dims_rows if r["k"] == "GROUP"}

counts = {}

# dims
dims = {
    "plants": [{"plantId": r["code"], "name": r["name"], "type": r["extra"], "region": r["extra2"]} for r in dims_rows if r["k"] == "PLANT"],
    "materialGroups": [{"code": r["code"], "name": r["name"].replace("_", " ").title(), "uom": uom_by_group[r["code"]]} for r in dims_rows if r["k"] == "GROUP"],
    "materialTypes": [{"code": r["code"], "name": r["code"]} for r in dims_rows if r["k"] == "TYPE"],
    "criticality": [{"code": r["code"], "name": r["name"].title(), "serviceLevelPct": num(r["extra"])} for r in dims_rows if r["k"] == "CRITICALITY"],
    "movementClasses": [r["code"] for r in dims_rows if r["k"] == "MOVEMENT_CLASS"],
    "inventoryStatuses": [r["code"] for r in dims_rows if r["k"] == "INVENTORY_STATUS"],
}
dump("dims.json", dims, False)
counts["dims"] = sum(len(v) for v in dims.values())

# kpis
LH, LL, N = "higher_is_better", "lower_is_better", "neutral"
CAT = {
 "ACTIVE_VALUE_INR": ("Active stock value", N, "Value of stock that moved recently (active movement class)."),
 "AVG_INVENTORY_VALUE_12M_INR": ("Average inventory value (12M)", N, "Average inventory value over the trailing 12 months."),
 "CONSUMPTION_QTY": ("Consumption quantity", N, "Net quantity issued to consumption in the month (issues 261 less reversals 262)."),
 "CONSUMPTION_VALUE_INR": ("Consumption value", N, "Value of net consumption in the month."),
 "CRITICAL_SPARE_AVAILABILITY_PCT": ("Critical spare availability", LH, "Share of vital spare lines that had stock available."),
 "DAYS_ON_HAND": ("Days on hand", LL, "Inventory expressed in days of average consumption."),
 "GROSS_INVENTORY_QTY": ("Gross inventory quantity", N, "Total quantity on hand at month end."),
 "GROSS_INVENTORY_VALUE_INR": ("Gross inventory value", N, "Total inventory value at month end."),
 "INVENTORY_TURNOVER": ("Inventory turnover", LH, "Trailing 12-month consumption value divided by average inventory value."),
 "MAINTENANCE_CONSUMPTION_VALUE_INR": ("Maintenance consumption value", N, "Value of consumption issued against maintenance orders."),
 "NON_MOVING_SHARE_PCT": ("Non-moving share", LL, "Share of inventory value classified as non-moving."),
 "NON_MOVING_VALUE_INR": ("Non-moving value", LL, "Inventory value classified as non-moving."),
 "OBSOLETE_SHARE_PCT": ("Obsolete share", LL, "Share of inventory value classified as obsolete."),
 "OBSOLETE_VALUE_INR": ("Obsolete value", LL, "Inventory value classified as obsolete."),
 "ON_ORDER_VALUE_INR": ("On-order value", N, "Value of open purchase orders and requisitions."),
 "PR_COUNT": ("Purchase requisitions", N, "Number of purchase requisitions raised in the month."),
 "RECEIPT_VALUE_INR": ("Receipt value", N, "Value of goods received in the month."),
 "SHUTDOWN_CONSUMPTION_VALUE_INR": ("Shutdown consumption value", N, "Value of consumption linked to planned shutdowns."),
 "SLOW_MOVING_SHARE_PCT": ("Slow-moving share", LL, "Share of inventory value classified as slow-moving."),
 "SLOW_MOVING_VALUE_INR": ("Slow-moving value", LL, "Inventory value classified as slow-moving."),
 "STOCKOUT_LINES": ("Stockout lines", LL, "Number of stock lines with no available stock."),
 "STOCK_LINES": ("Stock lines", N, "Number of material-by-plant stock lines."),
 "T12M_CONSUMPTION_VALUE_INR": ("Trailing 12M consumption value", N, "Consumption value over the trailing 12 months."),
 "UNRESTRICTED_INVENTORY_VALUE_INR": ("Unrestricted inventory value", N, "Value of unrestricted-use stock."),
 "VITAL_LINES_WITH_DEMAND": ("Vital lines with demand", N, "Number of vital-criticality lines that had demand."),
}
krows = rd("kpis.csv")
uoms = {}
for r in krows:
    uoms[r["kpi_code"]] = r["kpi_uom"]
missing = set(uoms) - set(CAT)
assert not missing, missing
kpis = {
    "catalog": [{"code": c, "label": CAT[c][0], "uom": uoms[c], "direction": CAT[c][1], "definition": CAT[c][2]} for c in sorted(uoms)],
    "rows": [{"month": r["month"], "plantId": r["plant_id"], "kpiCode": r["kpi_code"], "value": num(r["kpi_value"]), "scenario": r["scenario"]} for r in krows],
}
dump("kpis.json", kpis)
counts["kpis"] = len(kpis["rows"])

# inventory_summary
inv = {"asOf": asof, "rows": [{
    "plantId": r["plant_id"], "materialGroup": r["material_group"], "materialType": r["material_type"], "uom": r["uom"],
    "criticality": r["criticality"], "movementClass": r["movement_class"], "inventoryStatus": r["inventory_status"],
    "abcClass": r["abc_class"], "materials": num(r["materials"]), "availableQty": num(r["available_qty"]), "valueInr": num(r["value_inr"]),
} for r in rd("invsum.csv")]}
dump("inventory_summary.json", inv)
counts["inventory_summary"] = len(inv["rows"])

# materials
mats = {"asOf": asof, "rows": [{
    "materialId": r["material_id"], "plantId": r["plant_id"], "description": r["description"], "materialGroup": r["material_group"],
    "materialType": r["material_type"], "uom": r["uom"], "criticality": r["criticality"], "abcClass": r["abc_class"], "xyzClass": r["xyz_class"],
    "movementClass": r["movement_class"], "inventoryStatus": r["inventory_status"], "availableQty": num(r["available_qty"]),
    "valueInr": num(r["value_inr"]), "daysOnHand": num(r["days_on_hand"]), "daysSinceLastConsumption": num(r["days_since_last_consumption"]),
    "safetyStockQty": num(r["safety_stock_qty"]), "reorderPointQty": num(r["reorder_point_qty"]), "maxStockQty": num(r["max_stock_qty"]),
    "trailing12mDemandQty": num(r["trailing_12m_demand_qty"]),
} for r in rd("materials.csv")]}
dump("materials.json", mats)
counts["materials"] = len(mats["rows"])

# reorder
ro = {"asOf": asof, "rows": [{
    "recommendationId": r["recommendation_id"], "materialId": r["material_id"], "plantId": r["plant_id"], "materialGroup": r["material_group"],
    "materialType": r["material_type"], "uom": r["uom"], "criticality": r["criticality"], "priority": r["priority"],
    "recommendedPrDate": r["recommended_pr_date"], "recommendedQty": num(r["recommended_qty"]), "estimatedValueInr": num(r["estimated_value_inr"]),
    "availableQty": num(r["available_qty"]), "openPrQty": num(r["open_pr_qty"]), "openPoQty": num(r["open_po_qty"]),
    "safetyStockQty": num(r["safety_stock_qty"]), "reorderPointQty": num(r["reorder_point_qty"]), "reason": r["reason"],
    "shutdownId": r["shutdown_id"] or None,
} for r in rd("reorder.csv")]}
dump("reorder.json", ro)
counts["reorder"] = len(ro["rows"])

# plan_vs_actual (INR, value based)
pva = {"basis": "value_inr", "note": "Value-based (INR). Plan, PO and goods-receipt figures are monetary; uom is the base unit of the material group, for reference only.", "rows": [{
    "month": r["month"], "plantId": r["plant_id"], "materialGroup": r["material_group"], "materialType": r["material_type"], "uom": r["uom"],
    "shutdownDriven": r["shutdown_driven"] == "Y", "planValueInr": num(r["plan_value_inr"]), "actualPoValueInr": num(r["actual_po_value_inr"]),
    "actualGrValueInr": num(r["actual_gr_value_inr"]), "varianceInr": num(r["variance_inr"]), "variancePct": num(r["variance_pct"]),
} for r in rd("planvsactual.csv")]}
dump("plan_vs_actual.json", pva)
counts["plan_vs_actual"] = len(pva["rows"])

# consumption_daily
cr = rd("consumption.csv")
cons = {"from": min(r["date"] for r in cr), "to": max(r["date"] for r in cr), "uom": None,
        "uomNote": "Mixed units (EA, SET, L): every row carries its own uom; never add quantities across units.",
        "rows": [{"date": r["date"], "plantId": r["plant_id"], "materialId": r["material_id"], "materialGroup": r["material_group"],
                  "materialType": r["material_type"], "uom": r["uom"], "netConsumption": num(r["net_consumption"])} for r in cr]}
dump("consumption_daily.json", cons)
counts["consumption_daily"] = len(cons["rows"])

# manifest
files = []
for name in ["dims", "kpis", "inventory_summary", "materials", "reorder", "plan_vs_actual", "consumption_daily"]:
    sid, aid = SYNC[name]
    files.append({"name": name + ".json", "rows": counts[name], "generatedAt": NOW,
                  "source": {"integrationId": INTEGRATION, "syncId": sid, "assetId": aid, "sql": SQL[name]}})
manifest = {"schemaVersion": 4, "generatedAt": NOW, "asOf": asof, "disclaimer": disclaimer, "plant": PLANT,
            "backcastIncluded": False,
            "backcastNote": "No backcast rows are included: count(is_backcast_period = 'Y') = 0 in fact_material_movement_part_001..003 for HZL_DEMO_01 (checked in this run).",
            "dataRange": {"consumptionFrom": cons["from"], "consumptionTo": cons["to"]},
            "files": files, "forecast": None}
dump("manifest.json", manifest, False)

# validation
for n in os.listdir(OUT):
    if n.endswith(".json"):
        json.load(open(os.path.join(OUT, n)))
for n, o in [("inventory_summary", inv), ("materials", mats), ("reorder", ro), ("plan_vs_actual", pva), ("consumption_daily", cons)]:
    assert all(r["plantId"] == PLANT for r in o["rows"]), n
    assert all(r.get("uom") for r in o["rows"]), n
assert {r["plantId"] for r in kpis["rows"]} == {PLANT, "ALL_PLANTS"}
assert len(cons["rows"]) == 50 * 1461 and len({(r["date"], r["materialId"]) for r in cons["rows"]}) == len(cons["rows"])
for f in files:
    print(f["name"], f["rows"], os.path.getsize(os.path.join(OUT, f["name"])))
print("asOf", asof, "range", cons["from"], cons["to"])
