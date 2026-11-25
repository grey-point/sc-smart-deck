import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const html=readFileSync(join(root,'tools/icon-builder/index.html'),'utf8');
const app=readFileSync(join(root,'tools/icon-builder/source/app.js'),'utf8');
const m=/const FILE_INDEX=(\[[\s\S]*?\]);\s*<\/script>/.exec(html);
const fileIndex=m?JSON.parse(m[1]):[];
const PALETTE=new Set(['white','blue','green','red','orange','yellow','purple']);
function canonical(p){return p.split('/').filter((v,i)=>i<2||!PALETTE.has(v.toLowerCase())).join('/').toLowerCase()}
test('original gallery is canonical and white-only',()=>{
 assert.equal(fileIndex.length,5205);
 assert.equal(new Set(fileIndex.map(canonical)).size,823);
 assert.match(app,/const white=variants\.find\(x=>x\.shade==='White'/);
 assert.doesNotMatch(app,/colorFilter\)\.value/);
});
test('editable typography never autoscales and requires exact named UAV font',()=>{
 assert.match(app,/fontSizePx:m\.size/);
 assert.match(app,/const size=clamp\(model\.size,15,70\)/);
 assert.match(app,/if\(!fontFaceName\).*warnings\.push/);
 assert.match(app,/readFontNames\(buffer\)/);
 assert.doesNotMatch(app,/fontString\([^\n]*Arial|fontString\([^\n]*Consolas/);
 assert.doesNotMatch(app,/size=Math\.max\(12,size-1\)/);
});
test('new border, background, pair and recipe controls are present',()=>{
 for(const id of ['backgroundTreatment','borderLayout','fontStatus','fontSizeNumber','pairSource','pairLabel','pairPreview','exportPair'])assert.match(html,new RegExp(`id="${id}"`));
 for(const name of ['border_fade','border_left_cap','border_right_cap','border_top_cap','border_bottom_cap','border_horizontal_middle','border_vertical_middle','illum_panel'])assert.match(html,new RegExp(`"${name}":`));
 assert.match(app,/version:3/);
 assert.match(app,/border:\{style:m\.borderStyle,color:m\.borderColor,layout:m\.borderLayout/);
});