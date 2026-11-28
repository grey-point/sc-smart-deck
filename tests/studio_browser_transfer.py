#!/usr/bin/env python3
"""Exercise the actual Studio browser export and existing bridge, locally in CI."""
import base64, hashlib, io, json, pathlib, subprocess, tempfile, zipfile, zlib, sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'button-studio/bridge'))
from apply_button_studio import decode_png
def run():
    subprocess.run([sys.executable,str(ROOT/'button-studio/src/build.py')],check=True)
    with tempfile.TemporaryDirectory(prefix='sc-studio-audit-') as temp:
        out=pathlib.Path(temp)
        transfer=out/'transfer.zip'
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            ctx=browser.new_context(accept_downloads=True,viewport={'width':1600,'height':1000})
            page=ctx.new_page()
            errors=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.goto((ROOT/'button-studio/release/index.html').as_uri(),wait_until='load',timeout=120000)
            page.wait_for_function("typeof CATALOG !== 'undefined' && CATALOG.length === 83")
            page.evaluate("document.fonts.ready")
            # Verify exact source PNG bytes for conventional profile keys.
            original=page.evaluate("""() => Object.entries(ASSETS.r5Exact).map(([hash,src])=>[hash,src])""")
            assert original, 'No exact profile artwork'
            for digest,src in original:
                assert hashlib.sha256(base64.b64decode(src.split(',',1)[1])).hexdigest()==digest, digest
            print(f'{len(original)} unique profile artwork hashes verified in built HTML.')
            # Audit actual border compositing independently of title/symbol art.
            border=page.evaluate("""async () => {
              const fn=getFunction('gear'),c=document.createElement('canvas');
              const d={...defaultDesign,mode:'editable',text:'',symbolId:'',sourceId:'',backgroundTreatment:'black',borderColor:'#FFFFFF',hollowExteriorColor:'#00FE00',hollowInnerColor:'#FE0000'};
              const canvas=()=>{const x=document.createElement('canvas');x.width=x.height=288;return x;};
              const render=async style=>{const x={...d,borderStyle:style};await prepareExportImages(fn,x,'on');drawDesign(c,fn,x,'on',null);return c.getContext('2d').getImageData(0,0,288,288).data;};
              const mask=async name=>{const src=ASSETS.frames[name].full,im=loadImage(src);await im.decode();const x=canvas(),g=x.getContext('2d');g.drawImage(im,0,0,288,288);return g.getImageData(0,0,288,288).data;};
              const thin=await render('thin'),thick=await render('thick'),hollow=await render('hollow-thick');
              const outer=await mask('border_thin'),inner=await mask('border_hollow_inner'),striped=await mask('border_thick');
              let outerPixels=0,innerPixels=0,overlap=0,blackGapPixels=0,innerOutsideThick=0,unexpected=0;
              for(let k=0;k<hollow.length;k+=4){
                const o=outer[k+3],i=inner[k+3],t=striped[k+3];
                if(o)outerPixels++;if(i)innerPixels++;if(o&&i)overlap++;
                if(i&&!t)innerOutsideThick++;
                if(!o&&!i){if(hollow[k]||hollow[k+1]||hollow[k+2])unexpected++;else if(t)blackGapPixels++;}
                if(o===255&&!i&&(hollow[k]!==0||hollow[k+1]!==254||hollow[k+2]!==0))unexpected++;
                if(i===255&&(hollow[k]!==254||hollow[k+1]!==0||hollow[k+2]!==0))unexpected++;
                if(thin[k]!==o||thick[k]!==t)unexpected++;
              }
              return {outerPixels,innerPixels,overlap,blackGapPixels,innerOutsideThick,unexpected};
            }""")
            assert border['outerPixels']>0 and border['innerPixels']>0 and border['blackGapPixels']>0,border
            assert border['unexpected']==0,border
            print('Border mask audit:',json.dumps(border,sort_keys=True))
            # Edit a disposable project via the actual UI, then reload to test persistence.
            page.evaluate("selectState('gear','on')")
            page.locator('#editText').fill('GEAR\\nTEST')
            page.locator('#borderStyle').select_option('hollow-thick')
            for field,value in [('hollowExteriorHex','#00FE00'),('hollowInnerHex','#FE0000'),('interiorHex','#FFFFFF')]:
                page.locator('#'+field).fill(value)
                page.locator('#'+field).press('Tab')
            page.locator('#saveDesign').click()
            saved=page.evaluate("JSON.parse(localStorage.getItem('sc-smart-deck-v2-config')).designs['gear::on']")
            assert saved['borderStyle']=='hollow-thick'
            assert saved['hollowExteriorColor']=='#00FE00' and saved['hollowInnerColor']=='#FE0000'
            page.reload(wait_until='load',timeout=120000)
            page.evaluate("document.fonts.ready")
            page.evaluate("selectState('gear','on')")
            assert page.locator('#editText').input_value()=='GEAR\\nTEST'
            assert page.locator('#hollowExteriorHex').input_value()=='#00FE00'
            assert page.locator('#hollowInnerHex').input_value()=='#FE0000'
            # Include an untouched deployed metric family in the real export and
            # capture exact browser previews before creating the derived runtime.
            previews=page.evaluate("""async () => {
              const pairs=[['metric_boost',[100,50,25,0,null]],['metric_hydrogen',[100,75,50,25,0,null]],['metric_quantum',[100,76,75,51,50,26,25,0,null]],['metric_g_force',[0,3.5,3.6,5,5.1,null]]];
              const out=[];
              for(const [id,values] of pairs){
                const fn=getFunction(id);
                if(id!=='metric_quantum'){project.rules[id]=clone(getRules(fn));saveProject();}
                for(const v of values){
                  const st=activeNumericState(fn,v,v===null),d=cleanup(designFor(fn,st));
                  if(d.mode!=='deployed'||(v!==null&&!nativeTransferMeta(fn,d,st)))continue;
                  await prepareExportImages(fn,d,st);
                  const c=document.createElement('canvas');drawDesign(c,fn,d,st,v);
                  out.push({id:fn.metric,value:v,state:st,png:c.toDataURL('image/png')});
                }
              }
              return out;
            }""")
            assert len(previews)>=10,previews
            # The shipped transfer includes quantum, atmosphere and shared missing states.
            with page.expect_download(timeout=180000) as dl:
                page.locator('#exportBridge').click()
            dl.value.save_as(str(transfer))
            assert not errors, errors
            browser.close()
        with zipfile.ZipFile(transfer) as z:
            assert z.testzip() is None
            m=json.loads(z.read('bridge.json'))
            assert (m['format'],m['version'],m['pluginVersion'])==('SC-BUTTON-STUDIO-PLUGIN-BRIDGE',1,'0.2.43')
            funcs={f['id']:f for f in m['functions']}
            states={(s['functionId'],s['state']):s for s in m['states']}
            assert len(states)==len(m['states']) and len(funcs)==len(m['functions'])
            assert ('gear','on') in states
            assert all(('metric_quantum',s) in states for s in ['normal','caution','warning','critical','no_data'])
            assert [(r['op'],r['value']) for r in funcs['metric_quantum']['rules']]==[('lte',75),('lte',50),('lte',25)]
            assert all(('breathable',s) in states for s in ['on','off','unknown'])
            assert all(('gear',s) in states for s in ['unknown','unavailable','updating'])
            for item in states.values():
                pixels=decode_png(z.read(item['file']))
                if item.get('rgbaFile'):
                    assert pixels==zlib.decompress(z.read(item['rgbaFile'])),item['file']
            print(f'Actual Studio transfer: {len(funcs)} functions, {len(states)} unique PNG templates; PNG/raw sidecars match.')
        original_archive=ROOT/'recovery/SC-Smart-Deck-v0.2.43-LIVE.zip'
        with zipfile.ZipFile(original_archive) as outer:
            baseline=out/'baseline.streamDeckPlugin'
            baseline.write_bytes(outer.read('com.jbj.sc-smart-deck.streamDeckPlugin'))
        original_hash=hashlib.sha256(baseline.read_bytes()).hexdigest()
        result=out/'custom.streamDeckPlugin'
        subprocess.run([sys.executable,str(ROOT/'button-studio/bridge/apply_button_studio.py'),'--plugin',str(baseline),'--studio',str(transfer),'--out',str(result)],check=True)
        assert hashlib.sha256(baseline.read_bytes()).hexdigest()==original_hash
        with zipfile.ZipFile(baseline) as old,zipfile.ZipFile(result) as new:
            assert new.testzip() is None
            prefix='com.jbj.sc-smart-deck.sdPlugin/'
            compiled=json.loads(new.read(prefix+'bin/studio-render-data.json'))
            assert len(compiled['states'])==len(states)
            changed={name for name in old.namelist() if old.read(name)!=new.read(name)}
            added=set(new.namelist())-set(old.namelist())
            assert changed=={prefix+'manifest.json',prefix+'bin/plugin.js'},changed
            assert added=={prefix+'bin/studio-runtime.js',prefix+'bin/studio-render-data.json'},added
            assert set(old.namelist())<=set(new.namelist())
            assert json.loads(new.read(prefix+'manifest.json'))['Version']=='0.2.43.5'
            for filename in [prefix+'bin/plugin.js',prefix+'bin/studio-runtime.js']:
                f=out/pathlib.Path(filename).name
                f.write_bytes(new.read(filename))
                subprocess.run(['node','--input-type=module','--check'],input=f.read_bytes(),check=True)
            for name in ['studio-runtime.js','studio-render-data.json']:
                (out/name).write_bytes(new.read(prefix+'bin/'+name))
            (out/'package.json').write_text('{"type":"module"}')
            probe=out/'compare.mjs'
            probe.write_text("""import {studioMetric} from './studio-runtime.js';import fs from 'node:fs';
const cases=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
console.log(JSON.stringify(cases.map(c=>studioMetric(c.id,c.value,'normal'))));""")
            cases=out/'cases.json'
            cases.write_text(json.dumps([{'id':x['id'],'value':x['value']} for x in previews]))
            actual=json.loads(subprocess.check_output(['node',str(probe),str(cases)],text=True))
            for case,result_png in zip(previews,actual):
                assert result_png,case['id']
                expected_pixels=decode_png(base64.b64decode(case['png'].split(',',1)[1]))
                actual_pixels=decode_png(base64.b64decode(result_png.split(',',1)[1]))
                assert expected_pixels==actual_pixels,(case['id'],case['value'],case['state'],sum(a!=b for a,b in zip(expected_pixels,actual_pixels)))
            print(f'{len(previews)} deployed numeric previews matched derived runtime pixel-for-pixel.')
        print('Bridge generated an isolated package; original bytes and all bundled profiles preserved.')
        # Check that the bridge refuses a changed plugin with the same declared version,
        # and rejects duplicate state IDs or inconsistent raw buffers from transfers.
        def reject(plugin, bundle, reason):
            target=out/'rejected.streamDeckPlugin'
            proc=subprocess.run([sys.executable,str(ROOT/'button-studio/bridge/apply_button_studio.py'),'--plugin',str(plugin),'--studio',str(bundle),'--out',str(target)],capture_output=True,text=True)
            assert proc.returncode!=0 and reason in proc.stderr,proc.stderr
            assert not target.exists()
        def variant(source,dest,replacements):
            with zipfile.ZipFile(source) as src,zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_DEFLATED) as dst:
                for info in src.infolist():
                    dst.writestr(info.filename,replacements.get(info.filename,src.read(info.filename)))
        altered=out/'altered.streamDeckPlugin'
        with zipfile.ZipFile(baseline) as src:
            name='com.jbj.sc-smart-deck.sdPlugin/bin/plugin.js'
            changed=src.read(name)+b'\\n// changed baseline\\n'
        variant(baseline,altered,{name:changed})
        reject(altered,transfer,'Plugin source bytes do not match')
        dup=out/'duplicate.zip'
        bad_meta={**m,'states':[m['states'][0],m['states'][0]]}
        variant(transfer,dup,{'bridge.json':json.dumps(bad_meta).encode()})
        reject(baseline,dup,'Duplicate function/state ID')
        side=next((x for x in m['states'] if x.get('rgbaFile')),None)
        assert side is not None
        wrong=out/'wrong-raw.zip'
        with zipfile.ZipFile(transfer) as src:
            raw=bytearray(zlib.decompress(src.read(side['rgbaFile'])))
        raw[0]^=1
        variant(transfer,wrong,{side['rgbaFile']:zlib.compress(raw)})
        reject(baseline,wrong,'Template PNG and raw pixel sidecar differ')
        print('Bridge rejects modified baselines, duplicate state IDs and inconsistent raw pixels.')

if __name__=='__main__':run()
