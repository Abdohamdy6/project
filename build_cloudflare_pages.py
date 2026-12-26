import json
import os
import shutil
import sys

import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from app import (
    CURRENT_TOTAL_MAX,
    FIFTH_YEAR_TOTAL_MAX,
    FIFTH_YEAR_WORK_MAX,
    GRAND_TOTAL_MAX,
    REMAINING_5TH_YEAR_MAX,
    SUBJECT_DISPLAY_MAP,
    _build_records,
    _normalize_26_row,
    residency_24_df,
    residency_25_df,
    residency_26_df,
    sheet1_df,
    sheet2_df,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.join(BASE_DIR, "dist")


def clean_val(val):
    if pd.isna(val):
        return None
    if isinstance(val, float):
        return int(val) if val.is_integer() else round(val, 4)
    return val


def build_data_json():
    os.makedirs(os.path.join(DIST_DIR, "data"), exist_ok=True)

    # 1. Students & Ranks JSON
    sheet2_map = {}
    for _, row in sheet2_df.iterrows():
        sid = str(row["ID"]).strip()
        sheet2_map[sid] = {
            "FIRST YEAR RANK": clean_val(row.get("FIRST YEAR RANK")),
            "SECOND YEAR RANK C": clean_val(row.get("SECOND YEAR RANK C")),
            "THIRD YEAR RANK C": clean_val(row.get("THIRD YEAR RANK C")),
            "FOURTH YEAR RANK C": clean_val(row.get("FOURTH YEAR RANK C")),
            "FIFTH YEAR RANK C": clean_val(row.get("FIFTH YEAR RANK C")),
        }

    students = {}
    order = []
    valid_totals = []

    for _, row in sheet1_df.iterrows():
        sid = str(row["ID"]).strip()
        raw = row.to_dict()
        cleaned = {}
        for k, v in raw.items():
            cleaned[k.strip()] = clean_val(v)
        tot = cleaned.get("TOTAL")
        if isinstance(tot, (int, float)):
            valid_totals.append(round(float(tot), 4))
        students[sid] = {
            "raw": cleaned,
            "ranks": sheet2_map.get(sid, {}),
        }
        order.append(sid)

    honors_excellent = sum(
        1 for s in students.values() if s["raw"].get("HONORS") == "ممتاز مع مرتبة الشرف"
    )
    honors_very_good = sum(
        1 for s in students.values() if s["raw"].get("HONORS") == "جيد جداً مع مرتبة الشرف"
    )
    honors_eligible = honors_excellent + honors_very_good

    payload = {
        "constants": {
            "CURRENT_TOTAL_MAX": CURRENT_TOTAL_MAX,
            "FIFTH_YEAR_WORK_MAX": FIFTH_YEAR_WORK_MAX,
            "FIFTH_YEAR_TOTAL_MAX": FIFTH_YEAR_TOTAL_MAX,
            "REMAINING_5TH_YEAR_MAX": REMAINING_5TH_YEAR_MAX,
            "GRAND_TOTAL_MAX": GRAND_TOTAL_MAX,
            "SUBJECT_DISPLAY_MAP": SUBJECT_DISPLAY_MAP,
        },
        "cohort_stats": {
            "total_students": len(sheet1_df),
            "ranked_students": len(valid_totals),
            "top_total": round(max(valid_totals), 2) if valid_totals else 0,
            "honors_eligible": honors_eligible,
            "honors_excellent": honors_excellent,
            "honors_very_good": honors_very_good,
        },
        "valid_totals": valid_totals,
        "order": order,
        "students": students,
    }

    with open(os.path.join(DIST_DIR, "data", "students.json"), "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    # 2. Residency JSON
    def norm_df_24_25(df):
        if df.empty:
            return []
        out = []
        for _, r in df.iterrows():
            out.append({
                "RANK": clean_val(r.get("RANK")) or "-",
                "RESIDENCY": str(r.get("RESIDENCY") or "-").strip(),
                "HOSPITAL": str(r.get("HOSPITAL") or "-").strip() if "HOSPITAL" in df.columns else "-",
                "STATUS": str(r.get("STATUS") or "-").strip(),
                "NOTES": str(r.get("NOTES") or "-").strip() if "NOTES" in df.columns else "-",
            })
        return out

    def norm_df_26(df):
        if df.empty:
            return []
        out = []
        for _, r in df.iterrows():
            n = _normalize_26_row(r)
            out.append({
                "RANK": n.get("RANK", "-"),
                "RESIDENCY": n.get("RESIDENCY", "-"),
                "HOSPITAL": n.get("HOSPITAL", "-"),
                "STATUS": n.get("STATUS", "-"),
                "NOTES": n.get("NOTES", "-"),
            })
        return out

    res_24 = norm_df_24_25(residency_24_df)
    res_25 = norm_df_24_25(residency_25_df)
    res_26 = norm_df_26(residency_26_df)
    raw_pred = _build_records(residency_24_df, residency_25_df, residency_26_df)
    pred_records = [
        {
            "year": r["year"],
            "rank": r["rank"],
            "specialty": r["specialty"],
            "hospital": r["hospital"],
            "has_post": r["is_post"],
            "status": r["status"],
        }
        for r in raw_pred
    ]
    pairs_count = len({(r["specialty"], r["hospital"], r["has_post"]) for r in pred_records})

    res_payload = {
        "years": {
            "2024": res_24,
            "2025": res_25,
            "2026": res_26,
        },
        "pred_records": pred_records,
        "pred_stats": {
            "records_count": len(pred_records),
            "post_records": sum(1 for r in pred_records if r["has_post"]),
            "nopost_records": sum(1 for r in pred_records if not r["has_post"]),
            "pairs_count": pairs_count,
        },
    }

    with open(os.path.join(DIST_DIR, "data", "residency.json"), "w", encoding="utf-8") as f:
        json.dump(res_payload, f, ensure_ascii=False, separators=(",", ":"))

    print(f"Exported students.json ({len(students)} students) & residency.json ({len(pred_records)} pred records)")


def copy_static():
    src = os.path.join(BASE_DIR, "static")
    dst = os.path.join(DIST_DIR, "static")
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.copytree(src, dst)
    print("Copied static/ -> dist/static/")


def write_redirects():
    # Clean directory routing is used (dist/index.html, dist/residency/index.html, dist/residency/predict/index.html)
    # Remove legacy _redirects / duplicate html files if present
    for old in ("_redirects", "residency.html", "predict.html"):
        p = os.path.join(DIST_DIR, old)
        if os.path.exists(p):
            os.remove(p)


if __name__ == "__main__":
    os.makedirs(DIST_DIR, exist_ok=True)
    copy_static()
    build_data_json()
    write_redirects()
    print("Data & static assets built in dist/.")
