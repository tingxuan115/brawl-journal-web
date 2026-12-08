"""Run the same analysis and validation as the local dashboard in a private worker."""
import csv
import io
import json
import secrets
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
allowed = {"profiles","battles","polls","source_checks","source_snapshots","journal_notes","journal_goals"}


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
        for key,goal in changes.get("goals",{}).items():
            if goal is None:
                db.execute("DELETE FROM journal_goals WHERE id=?",(int(key),))
            else:
                db.execute("INSERT OR REPLACE INTO journal_goals VALUES (?,?)",(int(key),json.dumps(goal)))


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
    elif route=="api/annotation":
        obj=req["body"]
        journal.annotation(path,obj)
        goal=obj["type"]=="goal"
        if goal:
            key=int(obj.get("id") or db.execute("SELECT MAX(id) FROM journal_goals").fetchone()[0])
            if not obj.get("id"):
                device_key=2**42+secrets.randbelow(2**42)
                with db:
                    db.execute("UPDATE journal_goals SET id=? WHERE id=?",(device_key,key))
                key=device_key
            row=db.execute("SELECT body FROM journal_goals WHERE id=?",(key,)).fetchone()
        else:
            key=obj["battle"]
            row=db.execute("SELECT body FROM journal_notes WHERE battle=?",(key,)).fetchone()
        value={"saved":True,"group":"goals" if goal else "notes","key":str(key),"record":json.loads(row[0]) if row else None}
    elif route=="journal.csv":
        mode=q.get("export","battles")
        rows=journal.journal(path,q,now,mode)
        fields={"rolling":("t","i","start","value","wins","losses","draws","delta","gap"),
                "snapshots":("t","cups","elo","tier","season","hero"),"battles":store.BATTLE_FIELDS}[mode]
        out=io.StringIO(newline="")
        writer=csv.writer(out)
        writer.writerow(fields)
        for row in rows:
            vals=[row.get(k) for k in fields]
            writer.writerow(["'"+v if isinstance(v,str) and v.lstrip().startswith(("=","+","-","@")) else v for v in vals])
        value="\ufeff"+out.getvalue()
    elif route=="archive.ndjson":
        value="".join(json.dumps(r,ensure_ascii=False)+"\n" for r in store.iter_archive(path))
    else:
        raise ValueError("未知页面")
    return json.dumps(value,ensure_ascii=False)
