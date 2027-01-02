"""Run the same analysis and validation as the local dashboard in a private worker."""
import csv
import io
import json
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from brawl_tracker import config

config.PLAYER_TAG = player_tag
from brawl_tracker import journal, store

path = Path("/tmp/mobile.sqlite3")
store.initialize(path)
journal.init(path)
db = store.connect(path)
allowed = {"profiles","battles","polls","source_checks","source_snapshots"}
members = {}


def import_shard(payload):
    shard=json.loads(payload)
    table=shard["table"]
    if table not in allowed:
        raise ValueError("Unknown table")
    schema=list(db.execute("pragma table_info("+table+")"))
    columns=[r[1] for r in schema]
    fields=shard["fields"]
    if not fields or any(field not in columns for field in fields):
        raise ValueError("Unknown column")
    primary = [r[1] for r in sorted(schema, key=lambda r: r[5]) if r[5]]
    positions = [fields.index(k) for k in primary]
    keys = []
    for row in shard["rows"]:
        keys.append(tuple(row[i] for i in positions))
        if "raw" in fields:
            i=fields.index("raw")
            row[i]=store.pack(row[i])
    db.executemany("INSERT INTO "+table+" ("+",".join(fields)+") VALUES ("+",".join("?" for _ in fields)+")",shard["rows"])
    return table, primary, keys


def sync_shards(removed, added):
    """Replace only changed chunks; keep local notes, favorites and stable rows."""
    incoming = {}
    with db:
        db.execute("BEGIN")
        for name in removed.to_py():
            table, primary, keys = members[name]
            where = " AND ".join(column + "=?" for column in primary)
            db.executemany("DELETE FROM " + table + " WHERE " + where, keys)
        for name, body in added.to_py():
            incoming[name] = import_shard(body)
    for name in removed.to_py():
        del members[name]
    members.update(incoming)


def overlay_changes(changes):
    with db:
        for key,note in changes.get("notes",{}).items():
            if note is None:
                db.execute("DELETE FROM journal_notes WHERE battle=?",(key,))
            else:
                db.execute("INSERT OR REPLACE INTO journal_notes VALUES (?,?)",(key,json.dumps(note)))
        for key,active in changes.get("favorites",{}).items():
            if active:
                db.execute("INSERT OR IGNORE INTO journal_bookmarks VALUES (?)",(key,))
            else:
                db.execute("DELETE FROM journal_bookmarks WHERE battle=?",(key,))


def run_request(request):
    req=json.loads(request)
    route,q=req["route"],req["query"]
    now=datetime.now(timezone.utc)
    if route=="api/journal":
        if req.get("published") and q.get("period") in ("7", "30", "90"):
            now=datetime.fromisoformat(req["published"])
        value=journal.journal(path,q,now)
    elif route=="api/battle":
        value=store.battle_detail(path,q["id"])
        if value is None:
            raise ValueError("对局不存在")
        note=db.execute("SELECT body FROM journal_notes WHERE battle=?",(q["id"],)).fetchone()
        value["note"]=json.loads(note[0]) if note else {}
        value["favorite"]=bool(db.execute("SELECT 1 FROM journal_bookmarks WHERE battle=?",(q["id"],)).fetchone())
    elif route=="api/annotation":
        obj=req["body"]
        journal.annotation(path,obj)
        key=obj["battle"]
        if obj["type"]=="favorite":
            value={"saved":True,"group":"favorites","key":key,"record":not obj.get("delete",False)}
        else:
            row=db.execute("SELECT body FROM journal_notes WHERE battle=?",(key,)).fetchone()
            value={"saved":True,"group":"notes","key":key,"record":json.loads(row[0]) if row else None}
    else:
        raise ValueError("未知页面")
    return json.dumps(value,ensure_ascii=False)
