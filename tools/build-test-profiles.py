"""Generate isolated test layouts; no existing profile is read or modified."""
import json, uuid, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/"com.jbj.sc-smart-deck.sdPlugin"/"profiles"
ROOT.mkdir(exist_ok=True)
ALPHABET="0123456789ABCDEFGHIJKLMNOPQRSTUV"
def uid(s): return str(uuid.UUID(bytes=uuid.uuid5(uuid.NAMESPACE_URL,"sc-smart-deck-context-v1/"+s).bytes,version=4))
def folder(s):
    h=s.replace("-","")+"000"
    parts=[]
    for i in range(0,len(h),5):
        n=int(h[i:i+5],16)
        parts.append("".join(ALPHABET[(n>>shift)&31] for shift in (15,10,5,0)))
    return ("".join(parts)[:26].replace("V","W").replace("U","V")+"Z")
def action(key, settings):
    return {"ActionID":uid(key),"LinkedTitle":True,"Name":"Smart Ship Control","UUID":"com.jbj.sc-smart-deck.ship-toggle","Settings":settings,"State":0,"States":[{"Title":"","ShowTitle":False}]}
def metric(id):return {"function":"metric","metric":id,"pressMode":"display"}
def warning(id):return {"function":"annunciator","warning":id,"pressMode":"display"}
def fn(id):return {"function":id}
pages=[
 [fn("breathable"),metric("health"),metric("oxygen"),metric("hunger"),metric("thirst"),metric("heart"),metric("temp"),metric("pressure"),metric("external_temp"),metric("radiation"),metric("gravity")],
 [fn("gear"),fn("vtol"),fn("lights"),fn("decoupled"),fn("master_nav"),fn("power_main"),fn("power_engines"),metric("hydrogen"),metric("speed"),metric("boost"),warning("misl"),fn("ship_identity")],
 [fn("ship_identity"),warning("misl"),metric("decoys"),metric("noise"),fn("turret_light"),metric("health")],
 [fn("ship_identity"),metric("health"),metric("oxygen"),metric("hunger"),metric("thirst")],
 [fn("breathable"),metric("oxygen"),metric("health"),metric("heart"),metric("temp"),metric("thirst")]
]
for typ,cols,rows in [(0,5,3),(1,3,2),(2,8,4),(7,4,2),(8,4,2)]:
    root=uid(str(typ)).upper()+".sdProfile"
    ids=[uid(f"{typ}/page/{i}") for i in range(5)]
    output=ROOT/f"SC-Context-Test-{typ}.streamDeckProfile"
    with zipfile.ZipFile(output,"w",zipfile.ZIP_DEFLATED) as z:
        def put(name, obj): z.writestr(name,json.dumps(obj,separators=(",",":")))
        put(root+"/manifest.json",{"Name":f"SC Smart Deck Context Test ({typ})","Version":"2.0","Pages":{"Current":ids[0],"Pages":ids}})
        for i, content in enumerate(pages):
            entries=[{"function":"context_switch","testPage":i},{"function":"context","pressMode":"display"}]+content
            actions={f"{j%cols},{j//cols}":action(f"{typ}/{i}/{j}",setting) for j,setting in enumerate(entries[:cols*rows])}
            put(f"{root}/Profiles/{folder(ids[i])}/manifest.json",{"Controllers":[{"Type":"Keypad","Actions":actions}]})
    with zipfile.ZipFile(output) as z: assert z.testzip() is None and len(z.namelist())==6
