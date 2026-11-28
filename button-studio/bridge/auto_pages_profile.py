"""Generate a derivative Auto Pages profile without changing navigation or hotkeys."""
import io, json, zipfile, hashlib, pathlib, base64
ROOT=pathlib.Path(__file__).resolve().parent
PROFILE='com.jbj.sc-smart-deck.sdPlugin/profiles/SC-Auto-Pages-241-0.streamDeckProfile'
DISPLAY_NAME='Star Citizen - Auto Pages'
def profile_template(old):
    audit=json.loads((ROOT.parent/'src/r5-audit.json').read_bytes())
    page_map=json.loads((ROOT/'auto-pages-page-map.json').read_bytes())
    with zipfile.ZipFile(io.BytesIO(old.read(PROFILE))) as p:
        entries={n:p.read(n) for n in p.namelist()}
    root,= [n for n in entries if n.endswith('.sdProfile/manifest.json')]
    manifest=json.loads(entries[root])
    if manifest['Name']!='Star Citizen - Auto Pages R5':raise ValueError('Unexpected source profile name')
    manifest['Name']=DISPLAY_NAME
    entries[root]=json.dumps(manifest,ensure_ascii=False,indent=2).encode()
    pages={n.split('/')[-2].lower():n for n in entries if n.endswith('/manifest.json') and n!=root}
    mapping={}
    for a in audit['actions']:
        if a['type']=='plugin' or not a.get('profile_image'):continue
        page=pages[page_map[a['page_id'].lower()]]
        manifest=json.loads(entries[page])
        candidates=[(c.get('Actions') or {}).get(a['position']) for c in manifest['Controllers']]
        action,=[k for k in candidates if k is not None]
        if action['UUID']=='com.jbj.sc-smart-deck.ship-toggle':raise ValueError('Profile mapping points to plugin action')
        image=action['States'][0]['Image']
        path=page.rsplit('/',1)[0]+'/'+image
        if hashlib.sha256(entries[path]).hexdigest()!=a['profile_image']['sha256']:raise ValueError('Profile artwork source mismatch: '+a['action_id'])
        key='r5-'+a['action_id'].lower().replace('-','')
        if key in mapping or path in mapping.values():raise ValueError('Duplicate mapped profile key')
        mapping[key]=path
    if len(mapping)!=167:raise ValueError('Expected 167 mapped conventional profile images')
    return entries,mapping
def build_profile(old,transfer,metadata,decode_png):
    entries,mapping=profile_template(old)
    seen=set()
    for item in metadata.get('profileImages',[]):
        key=item['id']
        if key not in mapping or key in seen or item['file']!='profile-images/'+key+'.png':raise ValueError('Invalid profile artwork mapping')
        raw=transfer.read(item['file'])
        if len(raw)>2_000_000:raise ValueError('Profile artwork exceeds 2MB')
        decode_png(raw)
        entries[mapping[key]]=raw
        seen.add(key)
    dest=io.BytesIO()
    with zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_DEFLATED) as p:
        for name,data in sorted(entries.items()):p.writestr(name,data)
    return dest.getvalue()
def browser_profile_template(old):
    entries,mapping=profile_template(old)
    return {'path':PROFILE,'mapping':mapping,'files':[[name,base64.b64encode(data).decode('ascii')] for name,data in sorted(entries.items())]}
