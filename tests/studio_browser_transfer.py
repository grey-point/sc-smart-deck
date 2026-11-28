#!/usr/bin/env python3
"""Exercise the actual Studio browser export and existing bridge, locally in CI."""
import base64, hashlib, io, json, pathlib, subprocess, tempfile, zipfile, zlib, sys
import io
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'button-studio/bridge'))
from apply_button_studio import decode_png
def run():
    subprocess.run([sys.executable,str(ROOT/'button-studio/src/build.py')],check=True)
    with tempfile.TemporaryDirectory(prefix='sc-studio-audit-') as temp:
        out=pathlib.Path(temp)
        transfer=out/'transfer.zip'
        # Preserve historical exact-source regression cases without changing the release build.
        import re
        historical_html=out/'historical.html'
        release_html=(ROOT/'button-studio/release/index.html').read_text(encoding='utf8')
        fixture={'project':{'designs':{},'rules':{},'custom':[],'legacy':[],'uploads':{},'palettes':{},'temperatureUnits':{}}}
        historical_html.write_text(re.sub(r'(<script id="dataApprovedDefaults" type="application/json">).*?(</script>)',lambda m:m[1]+json.dumps(fixture)+m[2],release_html,count=1,flags=re.S),encoding='utf8')
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            ctx=browser.new_context(accept_downloads=True,viewport={'width':1600,'height':1000})
            page=ctx.new_page()
            errors=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.goto(historical_html.as_uri(),wait_until='load',timeout=120000)
            page.wait_for_function("typeof CATALOG !== 'undefined' && CATALOG.length === 83")
            page.evaluate("document.fonts.ready")
            # Verify exact source PNG bytes for conventional profile keys.
            original=page.evaluate("""() => Object.entries(ASSETS.r5Exact).map(([hash,src])=>[hash,src])""")
            assert original, 'No exact profile artwork'
            for digest,src in original:
                assert hashlib.sha256(base64.b64decode(src.split(',',1)[1])).hexdigest()==digest, digest
            print(f'{len(original)} unique profile artwork hashes verified in built HTML.')
            # Hashes independently extracted from the owner-supplied v2.1.8 ZIP.
            expected_frames={
                'border_thick':'c7664d35560d98e439c79a21c2c1aaf467cfdced5d27c23cea35003079aa64df',
                'border_thin':'198d1294c1575ef8543e73cd61e35d2fc5492fc15e57a15a7a0c730fa5c7f625',
                'border_hollow_inner':'09574399b40d95fcb367db591bb90fb99f9e3b7fe34d8e7e8fb20b76eab34a94',
                'border_folder_foreground':'9a2e807e26d8343f93d821a162db4d48768a1b9025555a7a982020522a5f07c3',
                'border_folder_back':'5f6de6f3c8e02db0454f75666eeff965ec7affe0b5f0c8514f4df9b5549f8ea8',
            }
            frames=page.evaluate("(keys)=>Object.fromEntries(keys.map(k=>[k,ASSETS.frames[k].full]))",list(expected_frames))
            actual_frames={k:hashlib.sha256(base64.b64decode(v.split(',',1)[1])).hexdigest() for k,v in frames.items()}
            assert actual_frames==expected_frames,(actual_frames,expected_frames)
            print('Five historical border source PNGs match v2.1.8 byte-for-byte.')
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
            page.locator('#editText').fill('GEAR\nTEST')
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
            assert page.locator('#editText').input_value()=='GEAR\nTEST'
            assert page.locator('#hollowExteriorHex').input_value()=='#00FE00'
            assert page.locator('#hollowInnerHex').input_value()=='#FE0000'
            # Exercise actual independent palette controls, persistence, and backup import.
            page.locator('#hollowExteriorHex').fill('#123456')
            page.locator('#hollowExteriorHex').press('Tab')
            page.locator('#hollowExteriorAddColor').click()
            assert page.locator('#hollowExteriorColors [data-color="#123456"]').count()==1
            assert page.locator('#hollowInnerColors [data-color="#123456"]').count()==0
            assert page.locator('#interiorColors [data-color="#123456"]').count()==0
            page.locator('#hollowExteriorEditPalette').click()
            page.locator('#hollowExteriorColors [data-color="#FFFFFF"]').click()
            assert page.locator('#hollowExteriorColors [data-color="#FFFFFF"]').count()==0
            assert page.locator('#hollowExteriorHex').input_value()=='#123456'
            page.locator('#hollowExteriorEditPalette').click()
            page.locator('#saveDesign').click()
            page.reload(wait_until='load',timeout=120000)
            page.evaluate("selectState('gear','on')")
            assert page.locator('#hollowExteriorColors [data-color="#123456"]').count()==1
            assert page.locator('#hollowExteriorColors [data-color="#FFFFFF"]').count()==0
            with page.expect_download() as backup_dl:
                page.locator('#exportProject').click()
            backup=out/'project-backup.json'
            backup_dl.value.save_as(str(backup))
            page.locator('#hollowExteriorResetPalette').click()
            assert page.locator('#hollowExteriorColors [data-color="#FFFFFF"]').count()==1
            assert page.locator('#hollowExteriorColors [data-color="#123456"]').count()==0
            page.once('dialog',lambda d:d.accept())
            page.locator('#fileProject').set_input_files(str(backup))
            page.wait_for_function("project.palettes.hollowExterior.includes('#123456')")
            page.evaluate("selectState('gear','on')")
            assert page.locator('#hollowExteriorColors [data-color="#123456"]').count()==1
            assert page.locator('#hollowInnerHex').input_value()=='#FE0000'
            # The library remains searchable and all original complete buttons accessible.
            page.locator('#chooseSymbol').click()
            page.locator('[data-pick="buttons"]').click()
            assert page.evaluate("pickerItems().length")>=823
            page.locator('#pickerSearch').fill('landing gear')
            assert page.evaluate("pickerItems().length")>0
            page.locator('#closePicker').click()
            page.locator('[data-filter="in-use"]').click()
            assert page.evaluate("fnList().some(f=>f.id==='gear')")
            page.evaluate("selectGroupAndFn('gear','on')")
            assert page.locator('#preview').is_visible()
            print('Palette add/remove/reset, independent fields, reload, backup/import, gallery search and Auto Pages filter passed.')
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
            custom_previews=page.evaluate("""async () => {
              const out=[];
              for(const [id,size,y,color,values] of [
                ['metric_vertical_speed',37,164,'#00FE00',[-150,-25,0,42,150,null]],
                ['metric_pressure',70,201,'#FE7E00',[0,0.12,1.5,9.99,null]],
                ['metric_health',55,190,'#FFFFFF',[100,65,50,35,0,null]],
                ['metric_temp',24,178,'#009EE2',[30,33,34,35,37,37.6,38.5,39.5,44,null]]
              ]){
                const fn=getFunction(id);
                for(const st of stateKeys(fn)){
                  const d=cleanup({...designFor(fn,st),mode:'editable',text:fn.text,borderStyle:'thin',borderColor:'#FFFFFF',valueFontSize:size,valueY:y,interiorColor:color,symbolId:'',sourceId:''});
                  project.designs[stateKey(fn,st)]=d;
                }
                project.rules[id]=clone(getRules(fn));saveProject();
                for(const v of values){
                  const st=activeNumericState(fn,v,v===null),d=cleanup(designFor(fn,st));
                  await prepareExportImages(fn,d,st);
                  const c=document.createElement('canvas');drawDesign(c,fn,d,st,v);
                  out.push({id:fn.metric,value:v,state:st,png:c.toDataURL('image/png')});
                }
              }
              return out;
            }""")
            assert len(custom_previews)==27
            previews.extend(custom_previews)

            # The shipped transfer includes quantum, atmosphere and shared missing states.
            # Generate the same internal transfer for the independent reference bridge.
            with page.expect_download(timeout=180000) as dl:
                page.evaluate("async()=>{const t=await createPluginTransfer();download(t.blob,'reference.zip')}")
            dl.value.save_as(str(transfer))
            # Actual user workflow: no local service or manual transfer.
            with page.expect_download(timeout=240000) as dl:
                page.locator('#exportBridge').click()
            browser_package=out/dl.value.suggested_filename
            dl.value.save_as(str(browser_package))
            assert browser_package.suffix=='.streamDeckPlugin'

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
            assert [(r['op'],r['value']) for r in funcs['metric_g_force']['rules']]==[('gt',3.5),('gt',5)]
            assert all(('metric_g_force',s) in states for s in ['normal','caution','critical','no_data'])
            for f in funcs.values():
                if f['kind']=='metric':
                    assert all((f['id'],s) in states for s in ['normal','no_data']+[r['id'] for r in f['rules']]),f['id']
            assert next(x['state'] for x in previews if x['id']=='g_force' and x['value']==5)=='caution'
            assert next(x['state'] for x in previews if x['id']=='g_force' and x['value']==5.1)=='critical'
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
            assert changed=={prefix+'manifest.json',prefix+'bin/plugin.js',prefix+'profiles/SC-Auto-Pages-241-0.streamDeckProfile'},changed
            assert added=={prefix+'bin/studio-runtime.js',prefix+'bin/studio-render-data.json'},added
            assert set(old.namelist())<=set(new.namelist())
            assert json.loads(new.read(prefix+'manifest.json'))['Version']==json.loads(zipfile.ZipFile(transfer).read('bridge.json'))['installerVersion']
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
            print(f'{len(previews)} native and custom-sized numeric previews matched derived runtime pixel-for-pixel.')
        # Independent equivalence proof: every runtime/profile file is identical;
        # compiled state metadata and decompressed raw pixel buffers agree.
        with zipfile.ZipFile(browser_package) as actual, zipfile.ZipFile(result) as reference:
            assert actual.testzip() is None
            assert set(actual.namelist())==set(reference.namelist())
            compiled_path=prefix+'bin/studio-render-data.json'
            for name in reference.namelist():
                if name!=compiled_path:
                    if name.endswith('/SC-Auto-Pages-241-0.streamDeckProfile'):
                        with zipfile.ZipFile(io.BytesIO(actual.read(name))) as ap,zipfile.ZipFile(io.BytesIO(reference.read(name))) as rp:
                            assert set(ap.namelist())==set(rp.namelist())
                            assert all(ap.read(n)==rp.read(n) for n in ap.namelist())
                    elif name==prefix+'manifest.json':
                        a=json.loads(actual.read(name));b=json.loads(reference.read(name))
                        av=a.pop('Version');bv=b.pop('Version')
                        assert a==b and tuple(map(int,av.split('.')))>tuple(map(int,bv.split('.')))
                        assert av in browser_package.name
                    else:assert actual.read(name)==reference.read(name),name
            x=json.loads(actual.read(compiled_path));y=json.loads(reference.read(compiled_path))
            assert x.keys()==y.keys()
            for k in x:
                if k!='states':assert x[k]==y[k],k
            assert x['states'].keys()==y['states'].keys()
            for k,v in x['states'].items():
                w=y['states'][k]
                assert zlib.decompress(base64.b64decode(v['rgbaZ']))==zlib.decompress(base64.b64decode(w['rgbaZ'])),k
                assert {a:b for a,b in v.items() if a!='rgbaZ'}=={a:b for a,b in w.items() if a!='rgbaZ'},k
        print('Browser one-click installer matches independent Python bridge: all runtime files, metadata, artwork and raw pixels.')
        print('Bridge generated an isolated package; original source bytes preserved; derived Auto Pages profile renamed.')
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
