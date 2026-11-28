#!/usr/bin/env python3
"""Apply a local Button Studio 2.1.9 transfer ZIP to the exact audited SC Smart Deck v0.2.43 plugin.

Standard-library-only, conservative, file based. Never alters existing installation or profile.
Requires Python 3.10+. Example:
 python apply_button_studio.py --plugin com.jbj.sc-smart-deck.streamDeckPlugin --studio SC-Button-Studio-v2.1.9-to-Plugin.zip --out SC-Smart-Deck-Custom.streamDeckPlugin
"""
from __future__ import annotations
from auto_pages_profile import PROFILE, build_profile
import argparse, pathlib, zipfile, json, hashlib, io, zlib, struct, base64, re, sys
ROOT=pathlib.Path(__file__).resolve().parent
PREFIX='com.jbj.sc-smart-deck.sdPlugin/'
PNG_SIG=b'\x89PNG\r\n\x1a\n'

def decode_png(data):
    if not data.startswith(PNG_SIG):raise ValueError('PNG signature invalid')
    chunks=[];off=8
    while off+12<=len(data):
        length=struct.unpack_from('>I',data,off)[0];typ=data[off+4:off+8];start=off+8;end=start+length
        if length>32_000_000 or end+4>len(data):raise ValueError('PNG chunk invalid')
        raw=data[start:end];crc=struct.unpack_from('>I',data,end)[0]
        if zlib.crc32(typ+raw)&0xffffffff!=crc:raise ValueError('PNG CRC mismatch')
        chunks.append((typ,raw));off=end+4
        if typ==b'IEND':break
    ihdr=next((v for k,v in chunks if k==b'IHDR'),None)
    if not ihdr:raise ValueError('Missing IHDR')
    w,h,depth,mode,comp,fltr,inter=struct.unpack('>IIBBBBB',ihdr)
    if (w,h)!=(288,288) or depth!=8 or mode not in (2,6) or comp or fltr or inter:raise ValueError('Only 288x288 RGB/RGBA PNGs supported')
    bpp=4 if mode==6 else 3;packed=zlib.decompress(b''.join(v for k,v in chunks if k==b'IDAT'))
    stride=w*bpp
    if len(packed)!=(stride+1)*h:raise ValueError('PNG dimensions mismatch')
    out=bytearray(w*h*4);prior=bytearray(stride);pos=0
    for y in range(h):
        typ=packed[pos];pos+=1;scan=bytearray(packed[pos:pos+stride]);pos+=stride
        if typ not in (0,1,2,3,4):raise ValueError('Unsupported PNG filter')
        for i in range(stride):
            a=scan[i-bpp] if i>=bpp else 0;b=prior[i];c=prior[i-bpp] if i>=bpp else 0
            if typ==1:scan[i]=(scan[i]+a)&255
            elif typ==2:scan[i]=(scan[i]+b)&255
            elif typ==3:scan[i]=(scan[i]+((a+b)//2))&255
            elif typ==4:
                p=a+b-c;pa=abs(p-a);pb=abs(p-b);pc=abs(p-c)
                scan[i]=(scan[i]+(a if pa<=pb and pa<=pc else b if pb<=pc else c))&255
        for x in range(w):
            raw=scan[x*bpp:(x+1)*bpp];out[(y*w+x)*4:(y*w+x+1)*4]=raw if bpp==4 else raw+b'\xff'
        prior=scan
    return bytes(out)

BASELINE_TREE_SHA256 = '0abc10d0aa0d7d6a83d92cdee68932eac5501ff8fefbf5684b6985ac11d96589'

def verify_baseline(archive):
    # Canonical digest of all 233 files, independent of ZIP compression or timestamps.
    files=sorted(i.filename for i in archive.infolist() if not i.is_dir())
    if len(files)!=233 or len(set(files))!=233:
        raise ValueError('Plugin file inventory is not the audited v0.2.43 baseline')
    digest=hashlib.sha256()
    for name in files:
        digest.update(name.encode('utf8')+b'\0'+hashlib.sha256(archive.read(name)).digest())
    if digest.hexdigest()!=BASELINE_TREE_SHA256:
        raise ValueError('Plugin source bytes do not match the audited v0.2.43 baseline')

def prepared_runtime(old):
    """Shared runtime patch for offline bridge and browser build template."""
    verify_baseline(old)
    need=PREFIX+'bin/plugin.js'
    code=old.read(need).decode('utf8')
    # Update the published plugin's two ambiguous missing states only when
    # building a new customized plugin. No changes to the input package.
    # Connected cockpit + fresh vehicle + unresolved field => UNKNOWN.
    # No applicable vehicle telemetry / on foot / stale => UNAVAILABLE.

    signature="import {isPower,POWER_WARNING,powerVisual,powerFrame} from './power-art.js';"
    if code.count(signature)!=1:raise ValueError('Plugin entrypoint does not match audited baseline')
    code=code.replace(signature,signature+"\nimport {studioMetric,studioWarning,studioState,classifyMissingState} from './studio-runtime.js';",1)
    old_state="return telemetry?.state(id) ?? 'unknown'; }"
    new_state=("const raw=telemetry?.state(id) ?? 'unknown';"
               "if(['breathable','context','ship_identity'].includes(id))return raw;"
               "return classifyMissingState(raw,telemetry?.context(),telemetry?.diagnostics()?.vehicle==='fresh'); }")
    if code.count(old_state)!=1:raise ValueError('Baseline state-classifier hook not found')
    code=code.replace(old_state,new_state,1)

    code=code.replace('renderAtmosphere, isStyledMetric, displayMetricValue','renderAtmosphere, isStyledMetric, displayMetricValue, severityFor',1)
    oldpower="if(isPower(id)){const {visual}=powerStatus(id,state);return imageFor(id,powerFrame(visual),settings);}"
    newpower="if(isPower(id)){const {visual}=powerStatus(id,state);const chosen=powerFrame(visual);const visualState=['unknown','unavailable'].includes(state)?state:visual;const custom=studioState(id,visualState);if(custom&&chosen!=='flash_blank')return custom;return imageFor(id,chosen,settings);}"
    if code.count(oldpower)!=1:raise ValueError('Power-render hook not found')
    code=code.replace(oldpower,newpower,1)
    oldmetric="if(isStyledMetric(settings.metric))return renderMetric(settings.metric,value,settings)||bundled('unknown');"
    newmetric="const studio=studioMetric(settings.metric,value,severityFor(settings.metric,value,settings));if(studio)return studio;if(isStyledMetric(settings.metric))return renderMetric(settings.metric,value,settings)||bundled('unknown');"
    if code.count(oldmetric)!=1:raise ValueError('Numeric-render hook not found')
    code=code.replace(oldmetric,newmetric,1)
    oldwarn="const value=telemetry?.warning(warning);return renderWarning(warning,value||'unknown');"
    newwarn="const value=telemetry?.warning(warning);const now=Date.now();const studio=studioWarning(warning,value,warningFrame(warningVisual(value),now));return studio||renderWarning(warning,value||'unknown',now);"
    # Preserve the baseline phase clock for fallback/blank frames as well.
    warning_signature="function renderWarning(id,value){"
    warning_phase="const visual=warningFrame(warningVisual(value));"
    if code.count(warning_signature)!=1 or code.count(warning_phase)!=1:raise ValueError('Warning phase hook not found')
    code=code.replace(warning_signature,"function renderWarning(id,value,now=Date.now()){",1).replace(warning_phase,"const visual=warningFrame(warningVisual(value),now);",1)
    if code.count(oldwarn)!=1:raise ValueError('Annunciator hook not found')
    code=code.replace(oldwarn,newwarn,1)
    oldend="return imageFor(id,state,settings,telemetry?.context(),telemetry?.ship());"
    newend="return studioState(id,state)||imageFor(id,state,settings,telemetry?.context(),telemetry?.ship());"
    if code.count(oldend)!=1:raise ValueError('Control renderer hook not found')
    code=code.replace(oldend,newend,1)
    # Auto-routing is a special render branch; use its actual armed/paused state.
    oldroute="if(id==='context_switch'){if(isAutoPage(key))return labelImage"
    newroute="if(id==='context_switch'){const custom=studioState(id,state==='on'?'armed':state==='off'?'paused':'unknown');if(custom)return custom;if(isAutoPage(key))return labelImage"
    if code.count(oldroute)!=1:raise ValueError('Routing renderer hook not found')
    code=code.replace(oldroute,newroute,1)
    oldend2="return studioState(id,state)||imageFor(id,state,settings,telemetry?.context(),telemetry?.ship());"
    newend2="if(['context','ship_identity'].includes(id)){if(state==='unknown'||state==='unavailable')return studioState(id,'no_data')||imageFor(id,state,settings,telemetry?.context(),telemetry?.ship());return imageFor(id,state,settings,telemetry?.context(),telemetry?.ship());}return studioState(id,state)||imageFor(id,state,settings,telemetry?.context(),telemetry?.ship());"
    if code.count(oldend2)!=1:raise ValueError('Context missing-state hook not found')
    code=code.replace(oldend2,newend2,1)
    manifest=json.loads(old.read(PREFIX+'manifest.json'));manifest['Version']='0.2.43.6'
    return {PREFIX+'manifest.json':json.dumps(manifest,ensure_ascii=False,indent=2).encode(),need:code.encode(),PREFIX+'bin/studio-runtime.js':(ROOT.parent/'src'/'numeric-compositor.js').read_bytes()+b'\n'+(ROOT/'studio-runtime.js').read_bytes()}

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--plugin',type=pathlib.Path,required=True,help='Original v0.2.43 .streamDeckPlugin package')
    ap.add_argument('--studio',type=pathlib.Path,required=True,help='Button Studio v2.1.9 plugin transfer ZIP')
    ap.add_argument('--out',type=pathlib.Path,required=True,help='New .streamDeckPlugin file (never overwrites input)')
    a=ap.parse_args()
    if a.plugin.resolve()==a.out.resolve() or a.studio.resolve()==a.out.resolve():ap.error('Output must be a separate new file')
    if a.out.suffix!='.streamDeckPlugin':ap.error('Output filename must end with .streamDeckPlugin')
    with zipfile.ZipFile(a.plugin) as old,zipfile.ZipFile(a.studio) as studio:
        verify_baseline(old)
        if len(set(studio.namelist()))!=len(studio.namelist()):raise ValueError('Duplicate transfer archive entries')
        names=set(old.namelist());need=PREFIX+'bin/plugin.js'
        if need not in names:raise ValueError('Input is not the expected SC Smart Deck plugin archive')
        ver=json.loads(old.read(PREFIX+'package.json'))['version']
        if ver!='0.2.43':raise ValueError(f'Plugin version {ver} is not certified for this bridge. Expected 0.2.43; no patch applied.')
        transfer=json.loads(studio.read('bridge.json'))
        if transfer.get('format')!='SC-BUTTON-STUDIO-PLUGIN-BRIDGE' or transfer.get('version')!=1:raise ValueError('Not a compatible Studio transfer ZIP')
        if transfer.get('pluginVersion')!=ver:raise ValueError('Transfer ZIP targets a different plugin version')
        atlas=json.loads(studio.read('glyph-atlas.json'))
        funcs=transfer.get('functions') or [];stateDefs=transfer.get('states') or []
        if not funcs or not stateDefs or len(funcs)>100 or len(stateDefs)>1000:raise ValueError('No designs or unexpected count')
        active={f['id']:f for f in funcs};
        if len(active)!=len(funcs):raise ValueError('Duplicate function ID')
        if any(not re.fullmatch('[a-z0-9_-]{1,90}',f['id']) for f in funcs):raise ValueError('Unsafe function ID')
        if any(f.get('kind') not in ('metric','warning','control','context','routing') for f in funcs):raise ValueError('Unsupported function type for bridge')
        compiled={'format':'SC-BUTTON-STUDIO-PLUGIN-COMPILED','version':1,'studioVersion':transfer.get('studioVersion','2.1'),'functions':funcs,'states':{},'glyphs':atlas}
        for item in stateDefs:
            fid=item['functionId'];st=item['state']
            if fid+'::'+st in compiled['states']:raise ValueError('Duplicate function/state ID')
            if fid not in active or not re.fullmatch('[a-z0-9_-]{1,60}',st):raise ValueError('Unknown state or function ID')
            filename=item['file']
            if not filename.startswith('templates/') or '..' in filename or not filename.endswith('.png'):raise ValueError('Unsafe template filename')
            raw_png=studio.read(filename)
            if len(raw_png)>2_000_000:raise ValueError('Template PNG exceeds 2MB')
            raw_name=item.get('rgbaFile')
            if raw_name is not None:
                if not re.fullmatch(r'raw/[a-z0-9-]+__[a-z0-9-]+\.z',raw_name):raise ValueError('Invalid raw pixel filename')
                compressed=studio.read(raw_name)
                if len(compressed)>2_000_000:raise ValueError('Raw pixel sidecar too large')
                inflator=zlib.decompressobj()
                rgba=inflator.decompress(compressed,288*288*4+1)
                if len(rgba)!=288*288*4 or not inflator.eof:raise ValueError('Raw pixel buffer invalid')
                # Validate the PNG dimensions even when fast-path sidecar is used.
                if inflator.unused_data or inflator.unconsumed_tail:raise ValueError('Unexpected data after raw pixel buffer')
                if decode_png(raw_png)!=rgba:raise ValueError('Template PNG and raw pixel sidecar differ')
            else:rgba=decode_png(raw_png)
            v={'hash':hashlib.sha256(raw_png).hexdigest()[:24],'png':'data:image/png;base64,'+base64.b64encode(raw_png).decode(),'rgbaZ':base64.b64encode(zlib.compress(rgba,6)).decode(),'dynamic':item.get('dynamic')}
            if v['dynamic']:
                dyn=v['dynamic']
                if active[fid]['kind']!='metric' or not (15<=dyn.get('fontSize',0)<=70) or str(dyn['fontSize']) not in atlas:raise ValueError('Invalid dynamic glyph metadata')
                if not isinstance(dyn.get('pattern'),str) or '{{value}}' not in dyn['pattern']:raise ValueError('Missing dynamic token')
            compiled['states'][fid+'::'+st]=v
        additions=prepared_runtime(old)
        version=transfer.get('installerVersion','0.2.43.6')
        if version!='0.2.43.6':
            if not isinstance(version,str) or not re.fullmatch(r'0\.3\.\d{1,5}\.\d{1,5}',version) or int(version.split('.')[2])>65535 or int(version.split('.')[3])>=43200:raise ValueError('Invalid installer version')
            manifest=json.loads(additions[PREFIX+'manifest.json'])
            manifest['Version']=version
            additions[PREFIX+'manifest.json']=json.dumps(manifest,ensure_ascii=False,indent=2).encode()
        additions[PROFILE]=build_profile(old,studio,transfer,decode_png)
        additions[PREFIX+'bin/studio-render-data.json']=json.dumps(compiled,separators=(',',':')).encode()
        a.out.parent.mkdir(parents=True,exist_ok=True)
        with zipfile.ZipFile(a.out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as dest:
            for member in old.infolist():
                if member.filename in additions:dest.writestr(member,additions.pop(member.filename))
                else:dest.writestr(member,old.read(member.filename))
            for name,content in additions.items():dest.writestr(name,content)
        print(f'Created {a.out} (manifest v{version}) with {len(stateDefs)} state overrides for {len(funcs)} functions. Original source archives unchanged; new bundled profile has approved artwork.')
        print('Install by opening the new .streamDeckPlugin in Stream Deck after backing up your current plugin/profile.')
if __name__=='__main__':
    try:main()
    except Exception as e:print('ERROR:',e,file=sys.stderr);sys.exit(1)
