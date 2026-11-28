#!/usr/bin/env python3
"""Verify owner-approved defaults as actual factory presets and generated plugin art."""
import base64, hashlib, io, json, pathlib, subprocess, sys, tempfile, zipfile, zlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
SOURCE=ROOT/'button-studio/src/approved-defaults.json'
PREFIX='com.jbj.sc-smart-deck.sdPlugin/'
EXPECTED_SHA='b4e3d4652e30ffc57c32ac5526a6e34cee651c929e09dfcb2db1c5f0a5f74778'

def run():
    assert hashlib.sha256(SOURCE.read_bytes()).hexdigest()==EXPECTED_SHA
    approved=json.loads(SOURCE.read_bytes())['project']
    assert len(approved['designs'])==373 and len(approved['rules'])==11 and len(approved['custom'])==3
    with tempfile.TemporaryDirectory() as tmp:
        out=pathlib.Path(tmp)
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            ctx=browser.new_context(accept_downloads=True,viewport={'width':1600,'height':1000})
            page=ctx.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto((ROOT/'button-studio/release/index.html').as_uri(),wait_until='load',timeout=120000)
            page.evaluate("document.fonts.ready")
            assert page.evaluate("APPROVED_DEFAULTS")==approved
            assert page.evaluate("Object.keys(project.designs).length")==0
            assert page.evaluate("project.custom")==approved['custom']
            assert page.evaluate("project.palettes")==approved['palettes']
            assert page.evaluate("project.legacy")==approved['legacy']
            invalid=page.evaluate("""()=>Object.entries(APPROVED_DEFAULTS.designs).filter(([key,d])=>{const [id,st]=key.split('::'),fn=getFunction(id);return !fn||!stateKeys(fn).includes(st)||JSON.stringify(cleanup(designFor(fn,st)))!==JSON.stringify(cleanup(fn.kind==='metric'&&st==='no_data'&&d.text.includes('{{value}}')?{...d,text:d.text.split('{{value}}').join('DATA').split('{{unit}}').join('')}:d))}).map(([k])=>k)""")
            assert not invalid,invalid
            assert page.evaluate("effectiveRules()")==approved['rules']
            assert page.evaluate("effectiveTemperatures()")==approved['temperatureUnits']
            # Changes and reset use the approved baseline, not the old source image.
            page.evaluate("selectState('cruise','on')")
            original=page.locator('#editText').input_value()
            assert original==approved['designs']['cruise::on']['text']
            page.locator('#editText').fill('TEST')
            page.locator('#saveDesign').click()
            page.reload(wait_until='load',timeout=120000)
            page.evaluate("selectState('cruise','on')")
            assert page.locator('#editText').input_value()=='TEST'
            page.locator('#resetState').click()
            assert page.locator('#editText').input_value()==original
            # Portable backup includes defaults plus current changes.
            with page.expect_download() as dl:
                page.locator('#exportProject').click()
            backup=out/'backup.json';dl.value.save_as(str(backup))
            snapshot=json.loads(backup.read_bytes())['project']
            assert set(snapshot['designs'])==set(approved['designs'])
            assert snapshot['rules']==approved['rules']
            # Build actual installer without any manually saved design.
            with page.expect_download(timeout=240000) as dl:
                page.locator('#exportBridge').click()
            package=out/'actual.streamDeckPlugin';dl.value.save_as(str(package))
            with page.expect_download(timeout=240000) as dl:
                page.evaluate("async()=>{const t=await createPluginTransfer();download(t.blob,'reference.zip')}")
            transfer=out/'reference.zip';dl.value.save_as(str(transfer))
            with page.expect_download(timeout=240000) as dl:
                page.locator('#exportProfile').click()
            standalone=out/'profile.streamDeckProfile';dl.value.save_as(str(standalone))
            assert dl.value.suggested_filename=='Star Citizen - Auto Pages.streamDeckProfile'
            assert not errors,errors
            browser.close()
        with zipfile.ZipFile(ROOT/'recovery/SC-Smart-Deck-v0.2.43-LIVE.zip') as archive:
            baseline=out/'original.streamDeckPlugin'
            baseline.write_bytes(archive.read('com.jbj.sc-smart-deck.streamDeckPlugin'))
        ref=out/'reference.streamDeckPlugin'
        subprocess.run([sys.executable,str(ROOT/'button-studio/bridge/apply_button_studio.py'),'--plugin',str(baseline),'--studio',str(transfer),'--out',str(ref)],check=True)
        with zipfile.ZipFile(package) as actual,zipfile.ZipFile(ref) as reference:
            assert actual.testzip() is None
            assert set(actual.namelist())==set(reference.namelist())
            path=PREFIX+'bin/studio-render-data.json'
            x=json.loads(actual.read(path));y=json.loads(reference.read(path))
            catalog={f['id'] for f in json.loads((ROOT/'button-studio/src/catalog.json').read_bytes())}
            required={k for k in approved['designs'] if k.split('::')[0] in catalog}
            assert len(required)==344 and required<=x['states'].keys(),required-x['states'].keys()
            profile_path=PREFIX+'profiles/SC-Auto-Pages-241-0.streamDeckProfile'
            for name in actual.namelist():
                if name==PREFIX+'manifest.json':
                    a=json.loads(actual.read(name));b=json.loads(reference.read(name))
                    av=a.pop('Version');bv=b.pop('Version')
                    assert a==b and tuple(map(int,av.split('.')))<tuple(map(int,bv.split('.')))
                elif name not in (path,profile_path):assert actual.read(name)==reference.read(name),name
            sys.path.insert(0,str(ROOT/'button-studio/bridge'))
            from auto_pages_profile import profile_template
            with zipfile.ZipFile(baseline) as old,zipfile.ZipFile(transfer) as bundle:
                original,mapping=profile_template(old)
                meta=json.loads(bundle.read('bridge.json'))
                expected={mapping[k['id']]:bundle.read(k['file']) for k in meta['profileImages']}
                assert len(expected)==26
                with zipfile.ZipFile(io.BytesIO(actual.read(profile_path))) as p,zipfile.ZipFile(io.BytesIO(reference.read(profile_path))) as r:
                    assert p.testzip() is None and set(p.namelist())==set(original)==set(r.namelist())
                    root,=[n for n in p.namelist() if n.endswith('.sdProfile/manifest.json')]
                    assert json.loads(p.read(root))['Name']=='Star Citizen - Auto Pages'
                    for n in p.namelist():
                        assert p.read(n)==r.read(n)==expected.get(n,original[n]),n
                assert standalone.read_bytes()==actual.read(profile_path)
                print('26 approved conventional images mapped exactly, profile renamed, separate profile export identical, navigation and hotkeys preserved.')
            for k in x:
                if k!='states':assert x[k]==y[k],k
            assert x['states'].keys()==y['states'].keys()
            for k,v in x['states'].items():
                w=y['states'][k]
                assert zlib.decompress(base64.b64decode(v['rgbaZ']))==zlib.decompress(base64.b64decode(w['rgbaZ'])),k
                assert {a:b for a,b in v.items() if a!='rgbaZ'}=={a:b for a,b in w.items() if a!='rgbaZ'},k
            print(f'All 373 approved presets restored; 344 approved plugin states included; {len(x["states"])} total states match reference installer.')
if __name__=='__main__':run()
