#!/usr/bin/env python3
"""Reversible production cleanup of public.materials (no hard deletes).

Usage (needs BOYE_SUPABASE_URL and BOYE_SUPABASE_SERVICE_ROLE_KEY in the environment):
  cleanup_2026_11_29.py plan     # print the planned before/after for every row, change nothing
  cleanup_2026_11_29.py apply    # save before-snapshot, apply the changes, write change log + revert.sql
  cleanup_2026_11_29.py revert   # restore every changed column from the before-snapshot

Outputs go to docs/data-cleanup/ (snapshot, change log, revert.sql). Secrets are never printed or written.
"""
import json, os, sys, urllib.request, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "docs", "data-cleanup"))
SNAP = os.path.join(OUT, "before-snapshot-2026-11-29.json")
LOG = os.path.join(OUT, "change-log-2026-11-29.json")
REVERT_SQL = os.path.join(OUT, "revert-2026-11-29.sql")
PDF_BASE = "https://raw.githubusercontent.com/Remmy1-AI/engineering-brain-bank/main/"

LOCK_STUBS = """4635fbf3-7910-4ffd-814c-81ace8462b33 c984d090-bb4e-48ed-ba4d-f9a1af9a63b0 3e1cebcf-bc9a-458d-8f00-826dbdccddd2
3ffe6905-162d-4ea4-8ad9-94174854828d 7f468131-f045-4ba1-a7a3-05c54e3f1863 c932a12b-475e-4b09-9d46-5014a5babbc8
b197f00a-cf1b-4994-a303-1c9f203619b4 bc55111a-6111-4bd7-93b5-e2f87ebf3d17 54e98650-d841-4ebc-a55b-1f5f77b41036
e85eb997-5318-4756-8c21-ff40c2bc96b2 cdb15e35-01f9-4303-ace4-9f8b69e1f99f a7144bf6-cd68-4e75-8b72-617c7890efbc
f41e5e70-d03b-4bce-96fa-92d462f3aeef e7b2f2c8-da09-4156-8ce8-ea72287e100c 71b45aac-cab3-4a56-9ec2-0b460b0279b9
7572fca0-6cc1-4693-9e7e-4950f606cbf9""".split()
EMPTY_PDFS = ["da44e70e-0806-4775-81d2-28a82fbe2e94", "7c130629-6f96-4c2d-ac37-41a3bc90a147"]
EXTLESS_PDFS = """7d774629-24b9-4b35-b6d9-36073fbced28 8b87b255-5384-4f55-9569-beda059b2418 fb65e02c-40c7-4f48-ac1f-ad04750ad76a
03862822-e407-47b4-b678-0ca145e96b62 56a035e3-5e9d-4ef1-ab9e-8db9b371610f a9418b89-eab5-4be2-a860-ac499bbe2290
57a6408f-25e3-497f-a005-a6bc40bbcb41 71a336da-0051-4bf3-93b9-3981c62ad4fe 34c86c3e-1e39-4edd-b65c-e80151e67984
cc1fd930-5564-4395-b9ef-c8a836d8fd16 f7718f3c-0560-47f4-b37b-4f459fd3b294 68e8688a-1ef0-4f44-9ade-c6bda3b3bccc
c633199d-2f9d-48dd-8dd5-3955c271268e 5faaface-7cb0-4aa2-aed9-4cb62b2f4316""".split()
# Link/reading lists -> notes; ME 259 simulation recordings and stills -> tutorials.
RECATEGORISE = {
    "95723b78-1075-4a14-9698-85178dc6273f": "notes",
    "9bbf976b-eb9d-4cff-81c9-167067ab8fce": "notes",
    "1b4dda44-ebff-4d0e-872c-8a427371ff22": "notes",
    "ee4f3114-86c4-4c55-addd-f1408c083df6": "tutorials",
    "fb42f3eb-14cf-4ed2-bea0-850ffceb6df2": "tutorials",
    "397ca2e3-5276-4b1f-b07d-f397e2a55650": "tutorials",
}
COLUMNS = ["published", "file_name", "mime_type", "material_type"]

URL = os.environ.get("BOYE_SUPABASE_URL", "").rstrip("/")
KEY = os.environ.get("BOYE_SUPABASE_SERVICE_ROLE_KEY", "")


def api(method, query, body=None):
    headers = {"apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json",
               "Prefer": "return=representation"}
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"{URL}/rest/v1/materials?{query}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def fetch(ids):
    return {r["id"]: r for r in api("GET", "select=*&id=in.(" + ",".join(ids) + ")")}


def is_pdf(row):
    path = row["file_path"].replace("\n", "")
    url = PDF_BASE + urllib.parse.quote(path)
    for base in (url, url.replace("://raw.githubusercontent.com/", "://media.githubusercontent.com/media/")):
        try:
            req = urllib.request.Request(base, headers={"Range": "bytes=0-7"})
            with urllib.request.urlopen(req) as r:
                head = r.read(8)
            if head.startswith(b"%PDF"):
                return True
        except Exception:
            pass
    return False


def build_plan(rows):
    plan = {}
    for i in LOCK_STUBS:
        r = rows[i]
        assert r["file_name"].startswith("~$"), i
        plan[i] = {"published": False}
    for i in EMPTY_PDFS:
        assert rows[i]["file_size"] == 0, i
        plan[i] = {"published": False}
    for i in EXTLESS_PDFS:
        r = rows[i]
        name = r["file_name"]
        if not name.lower().endswith(".pdf"):
            name = (name + "pdf") if name.endswith(".") else (name + ".pdf")
        plan[i] = {"file_name": name, "mime_type": "application/pdf"}
    for i, cat in RECATEGORISE.items():
        assert rows[i]["material_type"] == "videos", i
        plan[i] = {"material_type": cat}
    return plan


def sql_lit(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    return "'" + str(v).replace("'", "''") + "'"


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "plan"
    if not URL or not KEY:
        sys.exit("BOYE_SUPABASE_URL and BOYE_SUPABASE_SERVICE_ROLE_KEY must be set")
    os.makedirs(OUT, exist_ok=True)

    if mode == "revert":
        snap = json.load(open(SNAP))
        log = json.load(open(LOG))
        for ch in log["changes"]:
            before = {c: snap[ch["id"]][c] for c in ch["after"]}
            api("PATCH", "id=eq." + ch["id"], before)
            print("reverted", ch["id"])
        return

    all_ids = LOCK_STUBS + EMPTY_PDFS + EXTLESS_PDFS + list(RECATEGORISE)
    assert len(set(all_ids)) == len(all_ids) == 38
    rows = fetch(all_ids)
    assert len(rows) == 38, "some rows missing"
    for i in EXTLESS_PDFS:
        assert is_pdf(rows[i]), "not a PDF: " + i
    plan = build_plan(rows)
    changes = [{"id": i, "file_path": rows[i]["file_path"], "course_code": rows[i]["course_code"],
                "before": {c: rows[i][c] for c in plan[i]}, "after": plan[i]} for i in all_ids]
    if mode == "plan":
        for ch in changes:
            print(ch["id"], json.dumps(ch["before"]), "->", json.dumps(ch["after"]))
        return

    if mode == "apply":
        json.dump(rows, open(SNAP, "w"), indent=1, ensure_ascii=False)
        json.dump({"applied_at": __import__("datetime").datetime.utcnow().isoformat() + "Z", "changes": changes},
                  open(LOG, "w"), indent=1, ensure_ascii=False)
        lines = ["-- Revert of cleanup_2026_11_29.py: restores every changed column to its pre-change value.", "begin;"]
        for ch in changes:
            sets = ", ".join(f"{c} = {sql_lit(v)}" for c, v in ch["before"].items())
            lines.append(f"update public.materials set {sets} where id = '{ch['id']}';")
        lines.append("commit;")
        open(REVERT_SQL, "w").write("\n".join(lines) + "\n")
        for ch in changes:
            api("PATCH", "id=eq." + ch["id"], ch["after"])
        print("applied", len(changes), "row changes")


main()
