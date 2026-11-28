#!/usr/bin/env python3
"""Test actual one-click installer download through the local Studio launcher."""
import hashlib, http.client, io, json, pathlib, subprocess, sys, tempfile, urllib.parse, zipfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / 'recovery' / 'SC-Smart-Deck-v0.2.43-LIVE.zip'
PREFIX = 'com.jbj.sc-smart-deck.sdPlugin/'

def run():
    original_hash = hashlib.sha256(ARCHIVE.read_bytes()).hexdigest()
    with tempfile.TemporaryDirectory() as temp:
        out = pathlib.Path(temp)
        server = subprocess.Popen([sys.executable, str(ROOT/'button-studio/launch_studio.py'), '--port', '0', '--no-browser'], stdout=subprocess.PIPE, text=True)
        try:
            origin = None
            for line in server.stdout:
                if line.startswith('Studio ready: '):
                    origin = line.strip().split('Studio ready: ', 1)[1]
                    break
            assert origin, 'Launcher did not start'
            url = urllib.parse.urlsplit(origin)
            def rejected(headers, status):
                conn=http.client.HTTPConnection(url.hostname,url.port,timeout=30)
                conn.request('POST','/generate-plugin',body=b'bad',headers={'Content-Type':'application/zip',**headers})
                res=conn.getresponse()
                assert res.status==status,(res.status,status)
                res.read();conn.close()
            rejected({'Origin':'https://example.com'},403)
            with sync_playwright() as p:
                browser=p.chromium.launch(headless=True)
                ctx=browser.new_context(accept_downloads=True,viewport={'width':1600,'height':1000})
                page=ctx.new_page()
                errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(origin,wait_until='load',timeout=120000)
                page.evaluate("document.fonts.ready")
                assert page.locator('#exportBridge').inner_text()=='Generate plugin'
                page.evaluate("selectState('gear','on')")
                page.locator('#editText').fill('GEAR\\nLOCAL')
                page.locator('#saveDesign').click()
                token=page.locator('meta[name="sc-local-generator"]').get_attribute('content')
                rejected({'Origin':'https://example.com','X-SC-Generator-Token':token},403)
                rejected({'Origin':origin},403)
                rejected({'Origin':origin,'X-SC-Generator-Token':token},400)
                with page.expect_download(timeout=240000) as dl:
                    page.locator('#exportBridge').click()
                package=out/dl.value.suggested_filename
                dl.value.save_as(str(package))
                assert package.suffix=='.streamDeckPlugin'
                assert not errors,errors
                page.reload(wait_until='load',timeout=120000)
                page.evaluate("selectState('gear','on')")
                assert page.locator('#editText').input_value()=='GEAR\\nLOCAL'
                browser.close()
            with zipfile.ZipFile(ARCHIVE) as outer:
                with zipfile.ZipFile(io.BytesIO(outer.read('com.jbj.sc-smart-deck.streamDeckPlugin'))) as old, zipfile.ZipFile(package) as new:
                    assert new.testzip() is None
                    assert json.loads(new.read(PREFIX+'manifest.json'))['Version']=='0.2.43.5'
                    data=json.loads(new.read(PREFIX+'bin/studio-render-data.json'))
                    assert 'gear::on' in data['states']
                    assert all('metric_g_force::'+st in data['states'] for st in ['normal','caution','critical','no_data'])
                    assert {name for name in old.namelist() if old.read(name)!=new.read(name)}=={PREFIX+'manifest.json',PREFIX+'bin/plugin.js'}
                    assert set(new.namelist())-set(old.namelist())=={PREFIX+'bin/studio-runtime.js',PREFIX+'bin/studio-render-data.json'}
                    assert set(old.namelist())<=set(new.namelist())
            assert hashlib.sha256(ARCHIVE.read_bytes()).hexdigest()==original_hash
            print('One-click local Studio generated an actual installer; saved design retained, original runtime/profile bytes preserved; invalid origins/archives rejected.')
        finally:
            server.terminate()
            server.wait(timeout=15)

if __name__=='__main__':
    run()
