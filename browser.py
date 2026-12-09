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
db.execute("BEGIN")
allowed = {"profiles","battles","polls","source_checks","source_snapshots"}


def import_shard(payload):
    shard=json.loads(payload)
    table=shard["table"]
    if table not in allowed:
        raise ValueError("Unknown table")
    columns=[r[1] for r in db.execute("pragma table_info("+table+")")]
    fields=shard["fields"]
    if not fields or any(field not in columns for field in fields):
        raise ValueError("Unknown column")
    for row in shard["rows"]:
        if "raw" in fields:
            i=fields.index("raw")
            row[i]=store.pack(row[i])
    db.executemany("INSERT INTO "+table+" ("+",".join(fields)+") VALUES ("+",".join("?" for _ in fields)+")",shard["rows"])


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
