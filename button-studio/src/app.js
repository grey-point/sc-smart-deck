'use strict';
const $=id=>document.getElementById(id);
const DATA=id=>JSON.parse($(id).textContent);
const CATALOG=DATA('dataCatalog'),MANIFEST=DATA('dataManifest'),ASSETS=DATA('dataAssets'),DEPLOYMENT=DATA('dataDeployment'),DEPLOYED_ART=DATA('dataDeploymentArtwork'),R5_AUDIT=DATA('dataR5Audit');
const BY_ID=new Map(CATALOG.map(x=>[x.id,x]));
const ORIGINALS=new Map(MANIFEST.map(x=>[x.id,x]));
const R5_PROFILE_BUTTONS=R5_AUDIT.actions.filter(x=>x.type!=='plugin'&&x.profile_image?.sha256).map(x=>({id:'r5-'+x.action_id.toLowerCase().replace(/-/g,''),name:(x.title||[]).find(v=>typeof v==='string'&&v.trim())||((x.type==='hotkey'?'Hotkey':x.type==='folder'?'Folder':'Navigation')+' · '+x.page+' / '+x.position),group:'Auto Pages profile buttons',kind:'profile',text:(x.title||[]).find(v=>typeof v==='string'&&v.trim())||'',states:['default'],page:x.page,position:x.position,profileActionId:x.action_id,r5ImageSha256:x.profile_image.sha256,telemetry:'profile-image',displayOnly:false}));
const R5_BY_ID=new Map(R5_PROFILE_BUTTONS.map(x=>[x.id,x]));
const GROUPS=['Flight instruments','Flight controls','Flight assistance','Ship systems','Weapons','Character','Environment','Warnings','Context','Navigation & folders','Auto Pages profile buttons'];
const DESCRIPTIONS={'Flight instruments':'Live cockpit values, warning bands, and no-data displays.','Flight controls':'Telemetry-backed controls, transition artwork, and honest unavailable states.','Flight assistance':'IFCS, safety controls, flight presentation and assistance.','Ship systems':'Power, doors, lights, locks, and onboard systems.','Weapons':'Weapon interface, targeting assistance, and countermeasure counts.','Character':'Personal status values such as health, nutrition, oxygen and hydration.','Environment':'Atmospheric, temperature, gravity and radiation readings.','Warnings':'Ship annunciators with nominal, minor, major and missing-data states.','Context':'Ship identity, gameplay mode and experimental context routing.','Navigation & folders':'Custom pages, folder-style keys, submenus, and Hollow Thick navigation buttons.','Auto Pages profile buttons':'The 167 exact PNGs stored on conventional hotkeys and navigation keys in your uploaded Auto Pages profile.  Original pixels are preserved.'};
const PALETTE=['#FFFFFF','#009EE2','#00FE00','#FE0000','#FE7E00','#FEFE00','#FE00FE'];
const K='sc-smart-deck-v2-config'; // Keep v2 saves and project backups compatible.
const clone=x=>JSON.parse(JSON.stringify(x));
const safely=(s,fallback)=>{try{return JSON.parse(s)??fallback}catch{return fallback}};
const local={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){notify('Browser storage unavailable. Export a backup to preserve changes.')}}};
const slug=x=>String(x||'').normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,60)||'none';
const idSafe=s=>typeof s==='string'&&/^[a-z0-9_-]{1,90}$/.test(s);
const isHex=x=>/^#[0-9a-fA-F]{6}$/.test(x||'');
const color=(x,def='#FFFFFF')=>isHex(x)?x.toUpperCase():def;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,Number(x)||0));
const escapeHtml=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&quot;'}[c]));
const asClass=x=>x.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const SOURCE_FOR={'gear':'landing gear toggle','lights':'light toggle','transform':'wing toggle','vtol':'flight movement vtol','master_nav':'master mode cycle','decoupled':'coupled mode toggle','power_main':'ship power','power_shields':'flight power shield icon','power_engines':'flight power engine icon','power_weapons':'flight power weapon icon','doors_closed':'door toggle','context_switch':'stealth','context':'head tracking recenter','ship_identity':'flight ready'};
// Audited labels visibly printed in the uploaded R5/plugin raster artwork.
// These are display transcriptions, not inferred action labels. A completely
// symbol-only source deliberately has an empty editable text transcription.
const VISIBLE_DEPLOYED_TEXT={
 gear:{on:'GEAR\nDOWN',off:'GEAR\nUP',updating:'GEAR\nUPDATING'},
 vtol:{on:'VTOL\nON',off:'VTOL\nOFF',unknown:'VTOL\nTOGL',unavailable:'VTOL\nTOGL',updating:'VTOL\nUPDATING'},
 transform:{on:'RTRCT',off:'EXPND',unknown:'WING\nTOGL',unavailable:'WING\nTOGL',updating:'WING\nUPDATING'},
 lights:{on:'LIGHTS\nON',off:'LIGHTS\nOFF',unknown:'LIGHTS\nTOGL',unavailable:'LIGHTS\nTOGL'},
 doors_closed:{on:'OPEN\nDOORS',off:'CLOSE\nDOORS',unknown:'DOOR\nTOGL',unavailable:'DOOR\nTOGL'},
 power_main:{on:'',off:'',unknown:'POWER',unavailable:'NO\nDATA'},
 power_engines:{on:'ENGIN',off:'ENGIN',unknown:'ENGINE',unavailable:'NO\nDATA'},
 power_shields:{on:'',off:'',unknown:'SHIELD',unavailable:'NO\nDATA'},
 power_weapons:{on:'',off:'',unknown:'WEAPON',unavailable:'NO\nDATA'},
 master_nav:{on:'NAV',off:'SCM',unknown:'MASTER\nMODE\nCYCLE',unavailable:'MASTER\nMODE\nCYCLE'},
 power_life:{on:'LIFE\nSUPRT',off:'LIFE\nSUPRT',minor:'LIFE\nSUPRT',minor_flash:'LIFE\nSUPRT',major:'LIFE\nSUPRT',major_flash:'LIFE\nSUPRT',flash_blank:'LIFE\nSUPRT'},
 power_gravity:{on:'GRAV\nGEN',off:'GRAV\nGEN',minor:'GRAV\nGEN',minor_flash:'GRAV\nGEN',major:'GRAV\nGEN',major_flash:'GRAV\nGEN',flash_blank:'GRAV\nGEN'},
 power_emitters:{on:'',off:'',minor:'SHIELD\nEMIT',minor_flash:'SHIELD\nEMIT',major:'SHIELD\nEMIT',major_flash:'SHIELD\nEMIT',flash_blank:'SHIELD\nEMIT'},
 power_sensors:{on:'',off:''},
 decoupled:{on:'CPLD\nON',off:'CPLD\nOFF',unknown:'CPLD\nTOGL',unavailable:'CPLD\nTOGL'},
 gsafe:{on:'GSAF\nON',off:'GSAF\nOFF',unknown:'GSAF\nTOGL',unavailable:'GSAF\nTOGL'},
 esp:{on:'ESP\nON',off:'ESP\nOFF',unknown:'ESP\nTOGL',unavailable:'ESP\nTOGL'},
};
const ART_FOR=new Map();
for(const [id,term] of Object.entries(SOURCE_FOR)){
 const found=MANIFEST.find(x=>x.category.toLowerCase()==='custom'&&x.name.toLowerCase()===term)||MANIFEST.find(x=>x.name.toLowerCase().includes(term));if(found)ART_FOR.set(id,found.id);
}
const CURATED_PATHS={
 'Rocket':'<path d="M5 18c-2 1-3 4-3 4s3-1 4-3M11 13l-3 3-4-4 3-3M11 13l6 6 3-3-6-6M10 14c-1-6 2-10 12-12 0 10-4 13-10 12M16 8h.01"/>',
 'Landing gear':'<path d="M12 3v11m-7 0h14M8 14l-3 7M16 14l3 7M3 21h6m6 0h6M6 8h12"/>',
 'Ship':'<path d="m12 2 4 8 6 4-2 3-8-2-8 2-2-3 6-4zM12 15v7"/>',
 'Power':'<path d="M18.4 6.6a9 9 0 1 1-12.8 0M12 2v11"/>',
 'Shield':'<path d="m12 2 9 4v6c0 6-4 9-9 11-5-2-9-5-9-11V6z"/>',
 'Weapons':'<path d="M3 21 21 3M5 3l4 4m8 10 4 4M14 3l7 7M3 14l7 7"/>',
 'Radar':'<path d="M12 12 21 3M3 12a9 9 0 1 0 9-9M3 12a9 9 0 0 1 9-9m0 9h9M12 12v9"/>',
 'Target':'<circle cx="12" cy="12" r="7"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
 'Crosshair':'<circle cx="12" cy="12" r="5"/><path d="M12 1v7m0 8v7M1 12h7m8 0h7"/>',
 'Fuel':'<path d="M5 3h10v18H5zM7 7h6M15 9l4 3v6a2 2 0 0 0 4 0V8l-3-3"/>',
 'Gauge':'<path d="M3 17a10 10 0 1 1 18 0M12 13l5-5m-7 9h4"/>',
 'Temperature':'<path d="M9 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0zm3-6v10"/>',
 'Heart':'<path d="M20 5c-3-3-6-1-8 1C10 4 7 2 4 5c-4 4 1 10 8 16 7-6 12-12 8-16z"/>',
 'Heartbeat':'<path d="M2 12h4l3-7 4 14 3-7h6"/>',
 'Oxygen':'<circle cx="8" cy="12" r="5"/><circle cx="18" cy="12" r="3"/><path d="M13 12h2"/>',
 'Water':'<path d="M12 2C8 8 5 12 5 16a7 7 0 0 0 14 0c0-4-3-8-7-14z"/>',
 'Food':'<path d="M5 3v8a3 3 0 0 0 6 0V3M8 3v18M18 3c-3 4-3 9 0 11v7"/>',
 'Radiation':'<circle cx="12" cy="12" r="2"/><path d="M10 7 8 3C3 4 2 8 4 11l5-1m6-3 2-4c5 1 6 5 4 8l-5-1m0 6 4 2c-2 5-6 6-9 4l1-5"/>',
 'Alert':'<path d="M12 3 2 21h20L12 3zM12 9v5m0 3v1"/>',
 'Missile':'<path d="m12 2 4 9-4 4-4-4zM8 11l-5 5m13-5 5 5M12 15v7"/>',
 'Altitude':'<path d="M4 20h16M12 3v14m-5-9 5-5 5 5"/>',
 'Speed':'<path d="M4 16a9 9 0 1 1 16 0M12 16l6-7M7 19h10"/>',
 'Heading':'<path d="m12 2 4 10-4-2-4 2zM12 10v12M2 12h4m12 0h4"/>',
 'Compass':'<circle cx="12" cy="12" r="9"/><path d="m15 9-3 6-3-6 6 0z"/>',
 'Sun':'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/>',
 'Moon':'<path d="M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11z"/>',
 'Doors':'<path d="M5 2h14v20H5zM12 2v20M9 12h.01m6 0h.01"/>',
 'Lock':'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v3"/>',
 'Unlock':'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0M12 15v3"/>',
 'Folder':'<path d="M2 6h8l2 3h10v12H2z"/>',
 'Layers':'<path d="m12 2 10 6-10 6L2 8zM2 12l10 6 10-6M2 16l10 6 10-6"/>',
 'Settings':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
 'Camera':'<rect x="2" y="6" width="20" height="15" rx="2"/><path d="M8 6l2-3h4l2 3"/><circle cx="12" cy="13" r="4"/>',
 'Eye':'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 'Satellite':'<path d="m8 8 8 8m-2-8 3-3 4 4-3 3m-10 2-3 3 4 4 3-3M5 5l3 3M16 16l3 3"/>',
 'Antenna':'<path d="M12 10v12m-5 0h10M8 10a6 6 0 0 1 8 0M5 7a10 10 0 0 1 14 0"/>',
 'Thermometer':'<path d="M12 3a3 3 0 0 0-3 3v9a5 5 0 1 0 6 0V6a3 3 0 0 0-3-3z"/>',
 'Cloud':'<path d="M7 18H5a4 4 0 0 1 0-8 7 7 0 0 1 14-1 4.5 4.5 0 0 1 0 9z"/>',
 'Lightning':'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
 'Gravity':'<path d="M12 2v18m-5-5 5 5 5-5M4 6h16"/>',
 'Flash':'<path d="M2 12h5m10 0h5M12 2v5m0 10v5M5 5l3 3m8 8 3 3M19 5l-3 3M8 16l-3 3"/>',
 'Battery':'<rect x="2" y="6" width="18" height="12" rx="2"/><path d="M22 10v4M5 12h11"/>',
 'Ship wheel':'<circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="9"/><path d="M12 3v5m0 8v5M3 12h5m8 0h5"/>',
 'Turret':'<path d="M12 3v7m-6-3 6 3 6-3M3 19h18M6 19v-6l6-3 6 3v6"/>',
 'No data':'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M6 18 18 6"/>',
 'Info':'<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-11v1"/>',
 'Arrow up':'<path d="M12 21V3m-7 7 7-7 7 7"/>',
 'Arrow down':'<path d="M12 3v18m-7-7 7 7 7-7"/>',
 'Expand':'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6M3 3l7 7m11-7-7 7M3 21l7-7m11 7-7-7"/>',
 'Circle':'<circle cx="12" cy="12" r="9"/>',
 'Triangle':'<path d="M12 3 22 21H2z"/>',
 'Star':'<path d="m12 2 3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
};
const CURATED=Object.entries(CURATED_PATHS).map(([name,shape])=>{const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="288" height="288"><g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55">${shape}</g></svg>`;return {id:'curated:'+slug(name),name,svg:'data:image/svg+xml;base64,'+btoa(svg)}});
const CURATED_BY_ID=new Map(CURATED.map(x=>[x.id,x]));
// Owner-approved exact backup is the source of factory defaults, not a local override.
const APPROVED_DEFAULTS=DATA('dataApprovedDefaults').project;
function effectiveDesigns(){return {...APPROVED_DEFAULTS.designs,...project.designs};}
function effectiveRules(){return {...APPROVED_DEFAULTS.rules,...project.rules};}
function effectiveTemperatures(){return {...APPROVED_DEFAULTS.temperatureUnits,...project.temperatureUnits};}
function paletteDefaults(type){return [...(APPROVED_DEFAULTS.palettes?.[type]??PALETTE)];}
const PALETTE_FIELDS=['border','hollowExterior','hollowInner','interior','stripe','folderForeground','folderBack'];
function normalizePalettes(source={},readLegacy=false){
 const out={};
 for(const type of PALETTE_FIELDS){
  const values=source?.[type]??(readLegacy&&['border','interior'].includes(type)?safely(local.get('sc-studio-palette-'+type+'-v1'),null):null);
  out[type]=Array.isArray(values)?[...new Set(values.filter(isHex).map(v=>v.toUpperCase()))].slice(0,32):paletteDefaults(type);
 }
 return out;
}
const INITIAL={version:2,designs:{},rules:{},custom:clone(APPROVED_DEFAULTS.custom||[]),legacy:clone(APPROVED_DEFAULTS.legacy||[]),uploads:clone(APPROVED_DEFAULTS.uploads||{}),palettes:clone(APPROVED_DEFAULTS.palettes||{}),legacyMigrated:APPROVED_DEFAULTS.legacyMigrated===true,numericLayout214:APPROVED_DEFAULTS.numericLayout214===true,fontBaseline218:APPROVED_DEFAULTS.fontBaseline218===true,temperatureUnits:{}};
let project=safely(local.get(K),clone(INITIAL));
if(!project||typeof project!=='object'||project.version!==2)project=clone(INITIAL);
for(const x of ['designs','rules','uploads','temperatureUnits'])if(!project[x]||typeof project[x]!=='object')project[x]={};
for(const x of ['custom','legacy'])if(!Array.isArray(project[x]))project[x]=[];
project.palettes=normalizePalettes(project.palettes,true);
const GROUP_CUSTOM='Navigation & folders';
let activeGroup='Flight instruments',activeFilter='all',search='',selectedFunction='metric_boost',selectedState='normal',draft=null,dirty=false,renderEpoch=0;
let simSample=48,simNoData=false;
let designClipboard=null, bandUndo=null;
let pickerMode='icons',pickerPage=0,pickerQuery='',showMixed=false;
const IMAGES=new Map(),BBox=new Map();
function assetSrc(id,part='icon'){
 if(!id)return null;
 if(id.startsWith('curated:'))return CURATED_BY_ID.get(id)?.svg||null;
 if(id.startsWith('upload:'))return project.uploads[id]||null;
 const key=id.startsWith('source:')?id.slice(7):id;
 return (part==='button'?ASSETS.buttons[key]:ASSETS.icons[key])||ASSETS.buttons[key]||null;
}
function loadImage(src){if(!src)return null;if(IMAGES.has(src))return IMAGES.get(src);const image=new Image();IMAGES.set(src,image);image.onload=()=>{BBox.delete(src);scheduleDraw();};image.onerror=()=>{};image.src=src;return image;}
function readyImage(src){const im=loadImage(src);return im?.complete&&im.naturalWidth?im:null;}
const frame=(name)=>readyImage(ASSETS.frames[name]?.full);
const caps={'left-cap':'border_left_cap','right-cap':'border_right_cap','top-cap':'border_top_cap','bottom-cap':'border_bottom_cap','horizontal-middle':'border_horizontal_middle','vertical-middle':'border_vertical_middle'};
const EDITABLE_LABEL_FONT_PX=34;
const defaultDesign={text:'',mode:'editable',symbolId:'',sourceId:'',fontSize:EDITABLE_LABEL_FONT_PX,textY:205,valueFontSize:55,valueY:181,lineSpacing:1.12,tracking:0,symbolScale:100,symbolX:0,symbolY:0,symbolCut:180,borderStyle:'thin',borderLayout:'standalone',borderColor:'#FFFFFF',hollowExteriorColor:'#FFFFFF',hollowInnerColor:'#FFFFFF',interiorColor:'#FFFFFF',backgroundTreatment:'black',stripeColor:'#FE0000',folderForegroundColor:'#FFFFFF',folderBackColor:'#363C43'};
const stateNames={normal:'Normal',caution:'Caution',warning:'Warning',critical:'Critical',on:'On',off:'Off',unknown:'Unknown',unavailable:'Unavailable',updating:'Updating',no_data:'No data',live:'Live',armed:'Armed',paused:'Paused',nominal:'Nominal',minor:'Minor',minor_flash:'Minor · flash',major:'Major',major_flash:'Major · flash',default:'Default'};
const SHOW_STATUSES={gear:{on:'Gear down',off:'Gear up'},master_nav:{on:'NAV',off:'SCM'},decoupled:{on:'Decoupled',off:'Coupled'},doors_closed:{on:'Closed',off:'Open'},context_switch:{armed:'Armed',paused:'Paused'}};
function labelFor(fn,state){if(fn.kind==='metric'){if(state==='no_data')return 'NO DATA';const rule=getRules(fn).find(x=>x.id===state);return rule?.label||stateNames[state]||state;}return SHOW_STATUSES[fn.id]?.[state]||({on:fn.on,off:fn.off}[state])||stateNames[state]||state;}
function getFunction(id){return BY_ID.get(id)||R5_BY_ID.get(id)||project.custom.find(x=>x.id===id)||null;}
function getRules(fn){return project.rules[fn.id]??APPROVED_DEFAULTS.rules?.[fn.id]??fn.thresholds??[];}
function stateKeys(fn){if(fn.kind==='metric')return ['normal',...getRules(fn).map(x=>x.id),'no_data'];return fn.states||['default'];}
function entryFor(id){if(!id)return null;return ORIGINALS.get(id.startsWith('source:')?id.slice(7):id)||null;}
function stateKey(fn,state){return `${fn.id}::${state}`;}
function stateColor(state){if(['critical','major','major_flash'].includes(state))return '#FE0000';if(['warning','minor','minor_flash'].includes(state))return '#FE7E00';if(state==='caution')return '#FEFE00';if(state==='on')return '#00FE00';return '#FFFFFF';}
function defaultFor(fn,state){
 const approved=APPROVED_DEFAULTS.designs?.[stateKey(fn,state)];if(approved)return cleanup(clone(approved));
 if(fn.kind==='profile'){
  const layer=ASSETS.editableTextLayers?.['r5-profile']?.[fn.r5ImageSha256];
  // Exact PNG remains untouched. Only verified text-only R5 sources get measured
  // editable metadata; a profile action title is not assumed to be image text.
  return {...clone(defaultDesign),mode:'bitmap',imageData:ASSETS.r5Exact[fn.r5ImageSha256],
   text:layer?.text??(fn.text||''),textY:layer?.textY??144,lineSpacing:layer?.lineSpacing??1.12,
   interiorColor:layer?.interiorColor??'#FFFFFF',r5ActionId:fn.profileActionId,
   r5OriginalSHA256:fn.r5ImageSha256,symbolId:'',sourceId:''};
 }
 if(fn.kind==='metric'&&state==='no_data'){
  const art=DEPLOYED_ART[fn.id]?.no_data;
  if(art?.runtimeShell){return cleanup({...clone(defaultDesign),mode:'deployed',deployedArtFunction:fn.id,deployedArtState:'no_data',text:(fn.text||fn.name)+'\nDATA',fontSize:EDITABLE_LABEL_FONT_PX,textY:98,valueFontSize:55,valueY:181,borderStyle:'thick',borderColor:'#363636',symbolId:'',sourceId:''});}
  const base=cleanup(designFor(fn,'normal'));
  return cleanup({...base,mode:'editable',imageData:null,sourceId:'',deployedArtState:'',text:base.text.split('\n').filter(line=>!line.includes('{{value}}')&&!line.includes('{{unit}}')).join('\n')+'\nDATA',borderStyle:'thick',borderColor:'#363636'});
 }
 const m={...clone(defaultDesign),text:fn.text||fn.name.toUpperCase(),symbolId:'',sourceId:''};
 // Defaults must not invent a symbol. Existing R5/plugin artwork is loaded below as an
 // exact complete bitmap; hand-selected symbols in saved projects are preserved.
 // The separate original library remains available from Browse.
 if(fn.id==='breathable'){
  m.mode='editable';m.sourceId='';m.symbolId='';m.text=state==='on'?'ATMO\nSAFE':state==='off'?'ATMO\nDNGR':'ATMO\nDATA';
  m.fontSize=EDITABLE_LABEL_FONT_PX;m.textY=98;m.valueFontSize=55;m.valueY=181;
  m.borderStyle=state==='on'?'thin':'thick';
  m.borderColor=state==='on'?'#00FE00':state==='off'?'#FE0000':'#FEFE00';
  m.interiorColor='#FFFFFF';if(DEPLOYED_ART.breathable?.[state]?.runtimeShell){m.mode='deployed';m.deployedArtFunction='breathable';m.deployedArtState=state;}return m;
 }
 // For user-supplied R5 buttons only, retain a corresponding isolated symbol
 // beneath the complete source PNG so changing color/text doesn't discard it.
 // Do not populate symbols for untouched catalog functions or new folders.
 if(DEPLOYED_ART[fn.id]?.[state]?.src){
  let source=ART_FOR.get(fn.id);
  if(fn.id==='gear'){
   const gearKey=state==='on'?'flight movement gear down icon':state==='off'?'flight movement gear up icon':'landing gear toggle';
   source=MANIFEST.find(x=>x.name.toLowerCase()===gearKey)?.id||source;
  }
  const meta=entryFor(source);
  if(meta?.hasSymbol&&ASSETS.icons[source]){
   m.sourceId=source;m.symbolId='source:'+source;
   m.symbolCut=288;m.fontSize=EDITABLE_LABEL_FONT_PX;m.textY=meta.textY||m.textY;
  }
 }
 if(fn.kind==='metric'){
  const valueToken='{{value}}';
  m.text=`${fn.text||fn.name.toUpperCase()}\n${valueToken}`;
  m.fontSize=EDITABLE_LABEL_FONT_PX;m.textY=98;m.valueFontSize=55;m.valueY=181;m.symbolCut=127;m.symbolId='';m.borderStyle='thin';m.interiorColor='#FFFFFF';
  if(['health','hunger','intoxication','oxygen','thirst','temp'].includes(fn.metric)){m.borderStyle='thick';m.borderColor='#FE7E00';}
  const rule=getRules(fn).find(x=>x.id===state);
  if(rule){m.borderStyle=rule.border||'thick';m.borderColor=rule.color||'#FEFE00';}
  if(state==='no_data'){m.interiorColor='#FFFFFF';m.borderStyle='thick';m.borderColor='#363636';}
 }else if(fn.kind==='warning'){
  m.text=state==='no_data'?`${fn.text}\nNO DATA`:`${fn.text}\n${labelFor(fn,state).toUpperCase().replace(' · ',' ')}`;m.textY=211;m.symbolCut=130;m.fontSize=EDITABLE_LABEL_FONT_PX;
  if(['minor','minor_flash'].includes(state)){m.borderStyle='thick';m.borderColor='#FEFE00';}
  if(['major','major_flash'].includes(state)){m.borderStyle='thick';m.borderColor='#FE0000';}
  if(state==='no_data'){m.borderStyle='thick';m.borderColor='#363636';}
 }else if(state==='updating'){m.text=(fn.text||fn.name).split('\n')[0]+'\nUPDATING';m.borderStyle='thin';}
 else if(['unknown','unavailable','no_data'].includes(state)){
   m.text=(fn.text||fn.name).split('\n')[0]+'\n'+(state==='unknown'?'UNKNOWN':'NO DATA');
   m.borderStyle='thick';m.borderColor=state==='unknown'?'#FEFE00':'#363636';m.interiorColor='#FFFFFF';
  }
 if(fn.id.startsWith('custom-')){m.borderStyle='folder';m.symbolId='';m.sourceId='';m.text=fn.text;m.folderForegroundColor='#FFFFFF';m.folderBackColor='#363C43';m.symbolY=0;m.textY=144;}
 // Import the actual shipped plugin/profile images as the default state designs.
 // These are complete flattened buttons, so default presentation stays pixel-exact.
 // The original editable composition is retained beneath for automatic conversion
 // whenever a control is edited. Shells remain live numeric templates.
 const deployed=DEPLOYED_ART[fn.id]?.[state];
 if(deployed?.src){m.mode='deployed';m.deployedArtState=state;
  // Source-derived geometry, not a generic reconstruction.  The untouched
  // image remains exact until the user edits it.
  const originalLayout=ASSETS.editableTextLayers?.[fn.id]?.[state];
  if(originalLayout){m.fontSize=EDITABLE_LABEL_FONT_PX;m.textY=originalLayout.textY;m.lineSpacing=originalLayout.lineSpacing;
   m.text=originalLayout.text;}

  if(fn.kind==='metric'&&state!=='no_data'){m.fontSize=EDITABLE_LABEL_FONT_PX;m.textY=98;m.valueFontSize=55;m.valueY=181;m.symbolId='';}
  if(fn.id==='doors_closed')m.text=state==='on'?'OPEN\nDOORS':state==='off'?'CLOSE\nDOORS':state==='unknown'?'DOOR\nTOGL':'DOOR\nTOGL';
  if(fn.id==='lights')m.text=state==='on'?'LIGHTS\nON':state==='off'?'LIGHTS\nOFF':'LIGHTS\nTOGL';
  if(Object.hasOwn(VISIBLE_DEPLOYED_TEXT[fn.id]||{},state))m.text=VISIBLE_DEPLOYED_TEXT[fn.id][state];
  // Audited source lettering is more authoritative than historical transcriptions.
  // It must be applied last, so the text field matches the exact R5 source.
  if(originalLayout)m.text=originalLayout.text;
 }
 return m;
}
function designFor(fn,state){const d=project.designs[stateKey(fn,state)]||defaultFor(fn,state);if(fn.kind==='metric'&&state==='no_data'&&typeof d.text==='string'&&d.text.includes('{{value}}'))return {...d,text:d.text.replace(/\{\{value\}\}/g,'DATA').replace(/\{\{unit\}\}/g,'')};return d;}
function cleanup(d){const c={...clone(defaultDesign),...d};
 for(const name of ['borderColor','hollowExteriorColor','hollowInnerColor','interiorColor','stripeColor','folderForegroundColor','folderBackColor'])c[name]=color(c[name]);
 c.fontSize=clamp(c.fontSize,15,70);c.textY=clamp(c.textY,75,255);c.valueFontSize=clamp(c.valueFontSize,24,70);c.valueY=clamp(c.valueY,135,240);c.lineSpacing=clamp(c.lineSpacing,1.12,1.5);c.tracking=clamp(c.tracking,-1,10);c.symbolScale=clamp(c.symbolScale,40,175);c.symbolCut=clamp(c.symbolCut,90,288);c.symbolX=clamp(c.symbolX,-65,65);c.symbolY=clamp(c.symbolY,-65,65);c.text=String(c.text||'').slice(0,160);if(c.mode==='bitmap'&&!(typeof c.imageData==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c.imageData)&&c.imageData.length<1500000)){c.mode='editable';delete c.imageData;}delete c.folderVariant;if(!['none','thin','thick','fade','hollow-thick','folder'].includes(c.borderStyle))c.borderStyle='thin';if(!['black','illuminated','striped'].includes(c.backgroundTreatment))c.backgroundTreatment='black';return c;
}
const isTemperature=fn=>fn.kind==='metric'&&(fn.unit==='°C'||fn.metric==='temp'||fn.metric==='external_temp');
const tempUnit=fn=>isTemperature(fn)?((project.temperatureUnits[fn.id]??APPROVED_DEFAULTS.temperatureUnits?.[fn.id])==='C'?'C':'F'):null;
const toDisplay=(fn,v)=>isTemperature(fn)&&tempUnit(fn)==='F'?Number(v)*9/5+32:Number(v);
const fromDisplay=(fn,v)=>isTemperature(fn)&&tempUnit(fn)==='F'?(Number(v)-32)*5/9:Number(v);
const displayUnitFor=fn=>isTemperature(fn)?'°'+tempUnit(fn):(fn.displayUnit??fn.unit??'');
function setTempUnit(unit){
 const fn=selectedFn();if(!isTemperature(fn)||!['F','C'].includes(unit))return;
 project.temperatureUnits[fn.id]=unit;saveProject();syncInspector();renderCatalog();scheduleDraw();notify('Temperature display: °'+unit+'. Threshold values remain consistent.');
}
function stateSample(fn,state){if(fn.kind!=='metric')return null;const r=getRules(fn).find(x=>x.id===state);if(r){const v=Number(r.value),delta=1/10**(fn.digits||0);return clamp(r.op==='lt'?v-delta:r.op==='gt'?v+delta:v,fn.min,fn.max);}const def=fn.id==='metric_boost'?80:fn.id==='metric_altitude'?5500:fn.id==='metric_g_force'?1.2:fn.unit==='%'?90:(fn.max+fn.min)/2;return clamp(def,fn.min,fn.max)}
function testRule(v,r){const t=Number(r.value);return r.op==='lte'?v<=t:r.op==='lt'?v<t:r.op==='gte'?v>=t:v>t;}
function activeNumericState(fn,v,noData=false){if(noData||v===null||!Number.isFinite(v)||(['decoys','noise'].includes(fn.metric)&&(!Number.isInteger(v)||v<0)))return 'no_data';const list=getRules(fn);for(let i=list.length-1;i>=0;i--)if(testRule(v,list[i]))return list[i].id;return 'normal';}
function labelNumber(fn,v){return Number(v).toFixed(fn.digits||0)}
function statePreviewValue(fn,state){return fn.kind==='metric'?state==='no_data'?null:stateSample(fn,state):null}
function tokenText(fn,design,value,state){let t=String(design.text||'');
 if(fn.kind==='metric'){
  const shown=value===null?'--':labelNumber(fn,toDisplay(fn,value));
  // Units remain in the card metadata and simulator, never on the button itself.
  t=t.replace(/\{\{value\}\}\s*(?:%|°[CF]|m\/s|m|g)?/g,shown).replace(/\{\{unit\}\}/g,'');
 }
 if(fn.kind==='context')t=t.replace(/\{\{value\}\}/g,'PILOT');
 return t;
}
const FOLDER_SHAPE=new Path2D('M48 57 H185 C201 57 208 51 217 40 L226 28 C231 22 237 20 244 20 H251 C269 20 282 34 282 52 V237 C282 263 263 282 237 282 H51 C25 282 6 263 6 237 V100 C6 75 23 57 48 57 Z');
const COLORS_CACHE=new WeakMap();
function coloredImage(image,tint){if(!image?.complete||!image.naturalWidth)return null;const h=color(tint);let data=COLORS_CACHE.get(image);if(!data){data=new Map();COLORS_CACHE.set(image,data)}if(data.has(h))return data.get(h);const c=document.createElement('canvas');c.width=c.height=288;const g=c.getContext('2d');g.drawImage(image,0,0,288,288);g.globalCompositeOperation='source-in';g.fillStyle=h;g.fillRect(0,0,288,288);data.set(h,c);return c;}
function boxFor(src,im,cut=288){if(!im?.naturalWidth)return null;const key=src+'::'+cut;if(BBox.has(key))return BBox.get(key);const temp=document.createElement('canvas');temp.width=temp.height=288;const q=temp.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0,288,288);let a=q.getImageData(0,0,288,288).data,x0=288,y0=288,x1=-1,y1=-1,total=0,weightedX=0;for(let y=0;y<cut;y++)for(let x=0;x<288;x++){const opacity=a[(y*288+x)*4+3];if(opacity>18){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);total+=opacity;weightedX+=x*opacity;}}const b=x1<0?null:{x:Math.max(0,x0-2),y:Math.max(0,y0-2),w:Math.min(287,x1+2)-Math.max(0,x0-2)+1,h:Math.min(287,y1+2)-Math.max(0,y0-2)+1,inkCenterX:total?weightedX/total:(x0+x1)/2};BBox.set(key,b);return b;}
function drawSymbol(g,fn,d){const src=assetSrc(d.symbolId);if(!src)return;const im=readyImage(src);if(!im)return;const limit=clamp(d.symbolCut,90,288);const b=boxFor(src,im,limit);if(!b)return;const at=d.borderStyle==='folder'?{x:65,y:72,w:158,h:91}:{x:65,y:39,w:158,h:104};const ratio=Math.min(at.w/b.w,at.h/b.h,2.6)*d.symbolScale/100;const w=b.w*ratio,h=b.h*ratio;const opticalX=clamp(((b.x+b.w/2)-b.inkCenterX)*ratio,-12,12);const x=at.x+(at.w-w)/2+d.symbolX+opticalX,y=at.y+(at.h-h)/2+d.symbolY;g.save();g.beginPath();g.rect(4,4,280,280);g.clip();if(b.y+b.h>limit){const cc=document.createElement('canvas');cc.width=cc.height=288;const c=cc.getContext('2d');c.drawImage(im,0,0,288,288);c.clearRect(0,limit,288,288-limit);const tinted=coloredImage(im,d.interiorColor);if(tinted)g.drawImage(tinted,b.x,b.y,b.w,b.h,x,y,w,h);}else{const tint=coloredImage(im,d.interiorColor);if(tint)g.drawImage(tint,b.x,b.y,b.w,b.h,x,y,w,h);}g.restore();}
function measureInkLine(g,line,tracking){
 let advance=0,left=Infinity,right=-Infinity,ascent=0,descent=0;
 const chars=[...line];
 for(let i=0;i<chars.length;i++){
  const m=g.measureText(chars[i]);
  if(m.actualBoundingBoxLeft+m.actualBoundingBoxRight>0){
   left=Math.min(left,advance-m.actualBoundingBoxLeft);
   right=Math.max(right,advance+m.actualBoundingBoxRight);
   ascent=Math.max(ascent,m.actualBoundingBoxAscent||0);
   descent=Math.max(descent,m.actualBoundingBoxDescent||0);
  }
  advance+=m.width+(i===chars.length-1?0:tracking);
 }
 if(!Number.isFinite(left)){left=0;right=Math.max(0,advance);}
 return {chars,advance,left,right,ascent,descent};
}
function drawLabel(g,fn,d,sample,st,issues){
 const txt=tokenText(fn,d,sample,st),lines=String(txt||'').replace(/\r/g,'').split('\n');
 if(lines.length>3)issues.push('More than three lines; text is never automatically reduced.');
 const size=d.fontSize,tracking=d.tracking,dy=size*d.lineSpacing;
 g.fillStyle=color(d.interiorColor);g.font=`${size}px 'UAV OSD Sans Mono Embedded'`;
 g.textBaseline='middle';g.textAlign='left';
 const limit=['thick','hollow-thick'].includes(d.borderStyle)?184:d.borderStyle==='folder'?211:d.borderStyle==='fade'?206:d.borderStyle==='thin'?220:250;
 const measured=lines.map(line=>measureInkLine(g,line,tracking));
 const y=measured.map((_,i)=>d.textY+(i-(lines.length-1)/2)*dy);
 let top=Infinity,bottom=-Infinity;
 for(let i=0;i<measured.length;i++){
  top=Math.min(top,y[i]-measured[i].ascent);bottom=Math.max(bottom,y[i]+measured[i].descent);
 }
 // Center the actual ink, not just nominal font advances/baselines.  Explicit
 // manual text offsets continue to behave exactly as requested by the slider.
 const autoCenter=!d.symbolId&&Math.abs(d.textY-144)<0.01;
 const yFix=autoCenter&&Number.isFinite(top)&&Number.isFinite(bottom)?144-(top+bottom)/2:0;
 for(let i=0;i<measured.length;i++){
  const m=measured[i],cy=y[i]+yFix,inkWidth=m.right-m.left;
  if(inkWidth>limit+1)issues.push('Text is wider than the selected border; font size has not changed.');
  if(cy-m.ascent<0||cy+m.descent>288)issues.push('Text exceeds the 288px canvas.');
  let cursor=144-(m.left+m.right)/2;
  for(let j=0;j<m.chars.length;j++){
   const ch=m.chars[j];g.fillText(ch,cursor,cy);
   cursor+=g.measureText(ch).width+(j===m.chars.length-1?0:tracking);
  }
 }
}

// Numeric glyphs and their 55px-high raster geometry are extracted from the
// actual v0.2.43 plugin. This keeps simulated numbers consistent with LIVE.
const NATIVE_GLYPH_CANVAS=new Map();
function nativeGlyph(ch,tint){
 const data=ASSETS.metricGlyphs?.glyphs?.[ch];if(!data)return null;
 const key=ch+':'+color(tint);if(NATIVE_GLYPH_CANVAS.has(key))return NATIVE_GLYPH_CANVAS.get(key);
 const bytes=atob(data.alpha),h=ASSETS.metricGlyphs.height,w=data.w;
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d'),pixels=g.createImageData(w,h),hex=color(tint);
 const rgb=[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16));
 for(let i=0;i<bytes.length;i++){pixels.data[i*4]=rgb[0];pixels.data[i*4+1]=rgb[1];pixels.data[i*4+2]=rgb[2];pixels.data[i*4+3]=bytes.charCodeAt(i);}
 g.putImageData(pixels,0,0);NATIVE_GLYPH_CANVAS.set(key,c);return c;
}
const PLUGIN_METRIC_PRECISION={atmo_density:2,g_force:1,heading:1,pressure:2,gravity:2,temp:0};
const PLUGIN_FLIGHT_METRICS=new Set(['atmo_density','g_force','heading','hydrogen','quantum','radar_altitude','speed','vertical_speed','altitude','boost']);
function pluginMetricText(fn,value){
 const id=fn.metric,shown=toDisplay(fn,value),precision=PLUGIN_METRIC_PRECISION[id]??0;
 if(!Number.isFinite(shown))return null;
 if(['decoys','noise'].includes(id)&&(!Number.isInteger(value)||value<0))return null;
 const str=precision?Number(shown.toFixed(precision)).toFixed(precision):String(Math.round(shown));
 if(!/^-?\d+(?:\.\d+)?$/.test(str)||str.length>6||(!PLUGIN_FLIGHT_METRICS.has(id)&&str.length>5))return null;
 return str;
}
function drawNativeMetric(g,fn,d,st,sample,issues,templateOnly=false){
 const sourceFn=d.deployedArtFunction||fn.id,metric=sourceFn.startsWith('metric_')?sourceFn.slice(7):fn.metric;
 const stateId=d.deployedArtState||st;
 const nativeShell=ASSETS.metricRuntimeShells?.[metric];
 if(!nativeShell)return false;
 const rule=getRules(getFunction(sourceFn)||fn).find(r=>r.id===stateId);
 const ruleLevel=rule?({'#FEFE00':'caution','#FE7E00':'orange','#FE0000':'critical'})[String(rule.color||'').toUpperCase()]:null;
 const level=({normal:'normal',caution:'caution',warning:'orange',critical:'critical',no_data:'unknown'})[stateId]||ruleLevel||'normal';
 const text=sample===null?'DATA':pluginMetricText(fn,sample);
 const useUnknown=!templateOnly&&(sample===null||text===null);
 const src=nativeShell[useUnknown?'unknown':level]||nativeShell[level]||nativeShell.unknown;
 const im=readyImage(src);if(!im)return false;
 g.drawImage(im,0,0,288,288);
 if(useUnknown||templateOnly)return true;
 const atlas=ASSETS.metricGlyphs;
 const adv=[...text].map(c=>c==='.'?14:atlas.advance);
 const width=adv.reduce((sum,a)=>sum+a,0);
 if(width>(PLUGIN_FLIGHT_METRICS.has(metric)&&level==='normal'&&!['hydrogen','boost','altitude','g_force','external_temp','radiation','intoxication','temp','health','hunger','oxygen','thirst'].includes(metric)?250:210)){
  const fallback=readyImage(nativeShell.unknown);if(fallback)g.drawImage(fallback,0,0,288,288);return true;
 }
 const rgba=g.getImageData(0,0,288,288),pixels=rgba.data;
 let cursor=Math.round((288-width)/2);
 for(let i=0;i<text.length;i++){
  const ch=text[i],glyph=atlas.glyphs[ch];if(!glyph){cursor+=adv[i];continue;}
  const mask=atob(glyph.alpha),left=cursor+Math.floor((adv[i]-glyph.w)/2);cursor+=adv[i];
  for(let y=0;y<55;y++)for(let x=0;x<glyph.w;x++){
   const alpha=mask.charCodeAt(y*glyph.w+x);if(!alpha)continue;
   const px=left+x,py=154+y;if(px<0||px>=288||py<0||py>=288)continue;
   const index=(py*288+px)*4;
   for(let channel=0;channel<3;channel++)pixels[index+channel]=Math.round((pixels[index+channel]*(255-alpha)+255*alpha)/255);
   pixels[index+3]=255;
  }
 }
 g.putImageData(rgba,0,0);return true;
}
function drawMetricNumber(g,fn,d,sample,issues){
 if(sample===null||!Number.isFinite(sample))return;
 const number=labelNumber(fn,toDisplay(fn,sample)),glyphs=ASSETS.metricGlyphs;
 const width=[...number].reduce((sum,ch)=>sum+(ch==='.'?14:glyphs.advance),0)*d.valueFontSize/55;
 if(width>210)issues.push('The live value exceeds the warning frame width. Adjust number size without changing the stored value.');
 const rgba=g.getImageData(0,0,288,288);
 if(compositeScaledMetric(rgba.data,number,glyphs.glyphs,glyphs.advance,d.valueFontSize,d.valueY,color(d.interiorColor),s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))))g.putImageData(rgba,0,0);
 else issues.push('The live value contains an unsupported numeric glyph.');
}
function drawMetricData(g,fn,d,issues,valueWord='DATA'){
 // Keep the same numeric baseline; DATA is a deliberate reduced-size value,
 // never a second title line or a crowded NO DATA overlay.
 const fontSize=Math.min(47,Math.max(24,Math.round(d.valueFontSize*0.80)));
 const text=String(valueWord||'DATA').slice(0,24).toUpperCase();g.fillStyle=color(d.interiorColor);g.font=`${fontSize}px 'UAV OSD Sans Mono Embedded'`;
 g.textAlign='left';g.textBaseline='middle';const m=measureInkLine(g,text,0);
 const x=144-(m.left+m.right)/2,y=d.valueY+(m.ascent-m.descent)/2;
 let cursor=x;for(const ch of text){g.fillText(ch,cursor,y);cursor+=g.measureText(ch).width;}
 if(m.right-m.left>170)issues.push('Status word exceeds the available inset width.');
}
function drawMetricTitle(g,fn,d,issues){
 const lines=String(d.text||'').replace(/\r/g,'').split('\n').filter(t=>!t.includes('{{value}}')&&!t.includes('{{unit}}')&&!/^\s*(?:NO\s*DATA|DATA)\s*$/i.test(t));
 if(lines.length>2)issues.push('Live readout titles are limited to two lines; reduce or edit the text manually.');
 g.fillStyle=d.interiorColor;g.font=`${d.fontSize}px 'UAV OSD Sans Mono Embedded'`;g.textBaseline='middle';g.textAlign='left';
 for(let i=0;i<lines.length;i++){
  const m=measureInkLine(g,lines[i],d.tracking),y=d.textY+(i-(lines.length-1)/2)*d.fontSize*d.lineSpacing;
  if(m.right-m.left>226)issues.push('Metric title exceeds its available width; no automatic font scaling was applied.');
  let x=144-(m.left+m.right)/2;
  for(let j=0;j<m.chars.length;j++){const ch=m.chars[j];g.fillText(ch,x,y);x+=g.measureText(ch).width+(j===m.chars.length-1?0:d.tracking);}
 }
}
function drawDesign(canvas,fn,d,st,sample=null,templateOnly=false){if(!canvas||!fn||!d)return[];const g=canvas.getContext('2d',{willReadFrequently:true}),issues=[];canvas.width=canvas.height=288;g.clearRect(0,0,288,288);g.fillStyle='#000';g.fillRect(0,0,288,288);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(d.mode==='layered'){
  const layer=ASSETS.editableTextLayers?.[d.layerFunction]?.[d.layerState];
  const source=readyImage(layer?.base);
  if(!source){issues.push('Source-derived editable layer is loading.');return issues;}
  g.drawImage(source,0,0,288,288);
  // The source base already contains its verified frame and any baked symbol.
  // Only its text is re-rendered.  This avoids double-drawing a source glyph
  // and preserves precise symbol placement on the first lettering edit.
  drawLabel(g,fn,d,sample,st,issues);return issues;
 }
 if(d.mode==='bitmap'){const image=readyImage(d.imageData);if(image){g.drawImage(image,0,0,288,288);return issues;}issues.push('Copied source bitmap is loading.');return issues;}
 if(d.mode==='deployed'){
  if(fn.kind==='metric'&&d.valueFontSize===55&&d.valueY===181&&drawNativeMetric(g,fn,d,st,sample,issues,templateOnly))return issues;
  const source=readyImage(DEPLOYED_ART[d.deployedArtFunction||fn.id]?.[d.deployedArtState||st]?.src);
  if(source){g.drawImage(source,0,0,288,288);
   if(fn.kind==='metric'&&sample!==null&&Number.isFinite(sample))drawMetricNumber(g,fn,d,sample,issues);
   return issues;
  }
  issues.push('Original deployed artwork is loading.');return issues;
 }
 if(d.mode==='original'&&d.sourceId){const source=readyImage(assetSrc(d.sourceId,'button'));if(source){g.drawImage(source,0,0,288,288);return issues;}issues.push('Original button artwork is loading.');return issues;}
 if(d.borderStyle==='folder'){
  const rear=coloredImage(frame('border_folder_back'),d.folderBackColor);if(rear)g.drawImage(rear,0,0);
  g.fillStyle='#000';g.fill(FOLDER_SHAPE);
  if(d.backgroundTreatment!=='black'){g.save();g.clip(FOLDER_SHAPE);
   if(d.backgroundTreatment==='striped'){const layer=coloredImage(frame('background_stripes'),d.stripeColor);if(layer)g.drawImage(layer,0,0);}
   if(d.backgroundTreatment==='illuminated'){const layer=coloredImage(frame('illum_panel'),'#232323');if(layer)g.drawImage(layer,0,0);}
   g.restore();}
  const face=coloredImage(frame('border_folder_foreground'),d.folderForegroundColor);if(face)g.drawImage(face,0,0);
 }else{
 if(d.backgroundTreatment==='striped'){const strip=frame('background_stripes');const layer=coloredImage(strip,d.stripeColor);if(layer){g.save();if(d.borderStyle==='hollow-thick'){g.beginPath();g.rect(44,37,200,214);g.clip();}g.drawImage(layer,0,0);g.restore();}}
 if(d.backgroundTreatment==='illuminated'){const panel=coloredImage(frame('illum_panel'),'#232323');if(panel){g.save();if(['thick','hollow-thick'].includes(d.borderStyle)){g.beginPath();g.rect(44,37,200,214);g.clip();}g.drawImage(panel,0,0);g.restore();}}
 if(d.borderStyle!=='none'){const outline=frame(d.borderStyle==='hollow-thick'?'border_thin':'border_'+d.borderStyle.replaceAll('-','_'));const tint=coloredImage(outline,d.borderStyle==='hollow-thick'?d.hollowExteriorColor:d.borderColor);if(tint)g.drawImage(tint,0,0);if(d.borderStyle==='hollow-thick'){const inner=coloredImage(frame('border_hollow_inner'),d.hollowInnerColor);if(inner)g.drawImage(inner,0,0);}}
 }
 if(d.symbolId)drawSymbol(g,fn,d);
 if(fn.kind==='metric'){drawMetricTitle(g,fn,d,issues);if(st==='no_data')drawMetricData(g,fn,d,issues);else drawMetricNumber(g,fn,d,sample,issues);}else if(fn.id==='breathable'){const lines=String(d.text||'').split('\n');const word=lines.length>1?lines.pop():'DATA';drawMetricTitle(g,fn,{...d,text:lines.join('\n')||'ATMO'},issues);drawMetricData(g,fn,d,issues,word);}else drawLabel(g,fn,d,sample,st,issues);
 return issues;
}
function selectedFn(){return getFunction(selectedFunction)};
function saveProject(){local.set(K,JSON.stringify(project));updateCounts()}
function setSavedFlag(message='Saved'){const e=$('saveFlag');e.textContent=message;e.style.color=message==='Unsaved'?'#ebbf66':'#9fd3b4';$('saveStatus').textContent=message==='Unsaved'?'Unsaved changes':'Saved in this browser'}
function notify(s){const el=$('toast');el.textContent=s;el.classList.add('on');clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.classList.remove('on'),3000)}
let drawQueued=false;
function scheduleDraw(){if(drawQueued)return;drawQueued=true;requestAnimationFrame(()=>{drawQueued=false;drawActive();drawCards()})}
function drawActive(){const fn=selectedFn();if(!fn||!draft)return;const state=fn.kind==='metric'?activeNumericState(fn,simSample,simNoData):selectedState;const design=fn.kind==='metric'&&state!==selectedState?designFor(fn,state):draft;const effective=fn.kind==='metric'&&state!==selectedState?state===selectedState?draft:design:design;
 const reading=fn.kind==='metric'&&!simNoData?simSample:null;const warnings=drawDesign($('preview'),fn,effective,state,reading);
 $('previewMeta').textContent=`288 × 288 px · ${fn.kind==='metric'?'Preview '+labelFor(fn,state)+' · ':''}UAV OSD Sans Mono`;
 $('editWarnings').textContent=warnings.join('  ')||'Exact text size · black canvas · offline artwork.';
 if(fn.kind==='metric'){$('simValue').textContent=simNoData?'NO DATA':labelNumber(fn,toDisplay(fn,simSample))+displayUnitFor(fn);$('simMatched').textContent='Rendering: '+labelFor(fn,state);}
}
function drawCards(){for(const c of document.querySelectorAll('.state-tile canvas')){const fn=getFunction(c.dataset.fn),st=c.dataset.state;if(!fn)continue;const d=selectedFunction===fn.id&&selectedState===st&&draft?draft:designFor(fn,st);drawDesign(c,fn,d,st,statePreviewValue(fn,st));}}
function updateTransferControls(){
 $('pasteDesign').disabled=!designClipboard;
 $('transferHint').textContent=designClipboard
  ?`Copied ${designClipboard.functionName} / ${designClipboard.stateName}. Paste replaces the entire destination button.`
  :'Copy a complete button, select any other state, then paste to replace it exactly.';
}
function copyCurrentDesign(){
 const fn=selectedFn();if(!fn||!draft)return;
 const d=clone(draft);
 if(d.mode==='deployed'){
  const artFn=d.deployedArtFunction||fn.id,artState=d.deployedArtState||selectedState;
  const original=DEPLOYED_ART[artFn]?.[artState]?.src;
  if(!original){notify('The source artwork is missing; copy was not performed.');return;}
  if(fn.kind==='metric'&&selectedState!=='no_data'&&d.text.includes('{{value}}')){
   // This is a live template, not a completed value PNG.  Carry its source
   // shell and numeric geometry intact while keeping the live placeholder.
   d.deployedArtFunction=artFn;d.deployedArtState=artState;
  }else{d.mode='bitmap';d.imageData=original;delete d.deployedArtState;delete d.deployedArtFunction;}
 }else if(d.mode==='original'){
  const original=assetSrc(d.sourceId,'button');
  if(!original){notify('Original source artwork is missing; copy was not performed.');return;}
  d.mode='bitmap';d.imageData=original;
 }
 designClipboard={design:clone(d),functionId:fn.id,functionName:fn.name,state:selectedState,stateName:labelFor(fn,selectedState)};
 updateTransferControls();notify('Complete button copied. Select a destination and paste.');
}
function pasteCurrentDesign(){
 const fn=selectedFn();if(!fn||!draft||!designClipboard)return;
 // Literal replacement: no destination-preserving substitutions or mode conversion.
 draft=cleanup(clone(designClipboard.design));
 dirty=true;setSavedFlag('Unsaved');syncInspector();scheduleDraw();commitDesign(false);renderCatalog();
 notify('Complete button replaced with the copied design.');
}
function edited(field,value){if(!draft)return;
 const resetTextY=field==='symbolId'&&!value;
 const old=draft;
 const r5Sha=old.r5OriginalSHA256||getFunction(selectedFunction)?.r5ImageSha256;
 const profileLayer=old.mode==='bitmap'&&r5Sha?ASSETS.editableTextLayers?.['r5-profile']?.[r5Sha]:null;
 const originalFn=profileLayer?'r5-profile':old.deployedArtFunction||selectedFunction;
 const originalState=profileLayer?r5Sha:old.deployedArtState||selectedState;
 const originalLayer=profileLayer||(old.mode==='deployed'?ASSETS.editableTextLayers?.[originalFn]?.[originalState]:null);
 const textEdit=new Set(['text','fontSize','textY','lineSpacing','tracking']);
 if(old.mode==='layered'&&textEdit.has(field)){
  draft=cleanup({...old,[field]:value});
 }else if(originalLayer&&textEdit.has(field)){
  // An edited label is rebuilt on a clean, exact source frame, preserving
  // existing symbol and border pixels.  Derive x/y/spacing from the original
  // raster, not the old generic 205px text fallback.
  const placement={textY:originalLayer.textY,lineSpacing:originalLayer.lineSpacing,fontSize:EDITABLE_LABEL_FONT_PX,...(profileLayer?{interiorColor:profileLayer.interiorColor}:{})};
  draft=cleanup({...old,...placement,[field]:value,mode:'layered',layerFunction:originalFn,layerState:originalState});
 }else{
  draft=cleanup({...old,[field]:value,...(resetTextY?{textY:144,symbolX:0,symbolY:0}:{})});
  if(['original','deployed','bitmap','layered'].includes(draft.mode)&&field!=='mode'){
   // Non-label transformations still use the editable compositor.  The
   // original exact PNG is always recoverable with Reset state.
   draft.mode='editable';delete draft.imageData;delete draft.deployedArtFunction;delete draft.deployedArtState;
   delete draft.layerFunction;delete draft.layerState;
  }
 }
 dirty=true;setSavedFlag('Unsaved');syncEditorValues(false);scheduleDraw();clearTimeout(edited.timer);edited.timer=setTimeout(()=>commitDesign(false),600)}
function commitDesign(announce=true){clearTimeout(edited.timer);const fn=selectedFn();if(!fn||!draft)return;project.designs[stateKey(fn,selectedState)]=clone(draft);saveProject();dirty=false;setSavedFlag('Saved');scheduleDraw();if(announce)notify('Saved '+fn.name+' / '+labelFor(fn,selectedState));}
function selectState(fnId,state){clearTimeout(edited.timer);if(dirty)commitDesign(false);const fn=getFunction(fnId);if(!fn)return;selectedFunction=fnId;const states=stateKeys(fn);selectedState=states.includes(state)?state:states[0];draft=cleanup(designFor(fn,selectedState));dirty=false;setSavedFlag();simNoData=selectedState==='no_data';if(fn.kind==='metric')simSample=stateSample(fn,selectedState)??fn.min;syncInspector();renderCatalog();scheduleDraw();}
function resetCurrentState(){const fn=selectedFn();if(!fn)return;clearTimeout(edited.timer);const k=stateKey(fn,selectedState);delete project.designs[k];draft=cleanup(defaultFor(fn,selectedState));saveProject();dirty=false;setSavedFlag();syncInspector();renderCatalog();scheduleDraw();notify('State reset to its approved default.');}
const paletteRemoval=new Set();
function renderPalette(type){
 const grid=$(type+'Colors'),colors=project.palettes[type],removing=paletteRemoval.has(type);
 grid.replaceChildren();
 for(const hexValue of colors){
  const b=document.createElement('button');b.type='button';b.className='swatch';
  b.title=(removing?'Remove ':'Select ')+hexValue;b.setAttribute('aria-label',b.title);b.dataset.color=hexValue;
  b.style.setProperty('--color',hexValue);
  b.classList.toggle('selected',draft?.[type+'Color']===hexValue);
  b.classList.toggle('removing',removing);
  b.onclick=()=>{
   if(removing){project.palettes[type]=colors.filter(v=>v!==hexValue);saveProject();renderPalette(type);notify(hexValue+' removed from palette. Button color unchanged.');}
   else edited(type+'Color',hexValue);
  };
  grid.append(b);
 }
 $(type+'EditPalette').textContent=removing?'Done':'Remove';
 $(type+'EditPalette').setAttribute('aria-pressed',String(removing));
}
function wirePalette(type){
 const grid=$(type+'Colors'),controls=document.createElement('div');
 controls.className='palette-actions';
 for(const [suffix,label,handler] of [
  ['AddColor','Add color',()=>{const value=color(draft?.[type+'Color']);const colors=project.palettes[type];if(colors.includes(value))return notify('Color already saved.');if(colors.length>=32)return notify('Maximum 32 colors per palette.');colors.push(value);saveProject();renderPalette(type);notify(value+' added to palette.');}],
  ['EditPalette','Remove',()=>{if(paletteRemoval.has(type))paletteRemoval.delete(type);else paletteRemoval.add(type);renderPalette(type);}],
  ['ResetPalette','Reset',()=>{project.palettes[type]=paletteDefaults(type);paletteRemoval.delete(type);saveProject();renderPalette(type);notify('Default palette restored. Button color unchanged.');}]
 ]){
  const b=document.createElement('button');b.type='button';b.id=type+suffix;b.className='btn btn-quiet btn-small';b.textContent=label;b.onclick=handler;controls.append(b);
 }
 grid.parentElement.querySelector('.color-custom').insertAdjacentElement('afterend',controls);
 renderPalette(type);
}
function syncEditorValues(heavy=true){if(!draft)return;const d=draft;const active=document.activeElement;
 if(heavy||active!==$('editText'))$('editText').value=d.text;
 for(const f of ['fontSize','textY','valueFontSize','valueY','lineSpacing','tracking','symbolScale','symbolX','symbolY','symbolCut']){const e=$(f);if(heavy||active!==e)e.value=d[f];$(f+'Out').textContent=Number(d[f]).toFixed(f==='lineSpacing'?2:f==='tracking'?2:0)+(f==='fontSize'||f==='textY'||f==='valueFontSize'||f==='valueY'||f==='symbolX'||f==='symbolY'?'px':f==='symbolScale'?'%':'')}
 $('metricValueControls').hidden=selectedFn()?.kind!=='metric'&&selectedFn()?.id!=='breathable';$('borderStyle').value=d.borderStyle;$('backgroundTreatment').value=d.backgroundTreatment;
 $('normalBorderColors').hidden=['hollow-thick','folder'].includes(d.borderStyle);$('hollowColors').hidden=d.borderStyle!=='hollow-thick';$('folderColors').hidden=d.borderStyle!=='folder';$('stripeConfig').hidden=d.backgroundTreatment!=='striped';
 for(const f of ['border','hollowExterior','hollowInner','interior','stripe','folderForeground','folderBack']){const k=f+'Color';$(k).value=d[k];if(heavy||active!==$(f+'Hex'))$(f+'Hex').value=d[k];for(const button of $(f+'Colors').children)button.classList.toggle('selected',button.dataset.color.toUpperCase()===d[k]);}
 const src=assetSrc(d.symbolId);$('symbolThumb').replaceChildren();if(src){const im=new Image();im.src=src;$('symbolThumb').append(im)}else $('symbolThumb').textContent='◇';$('symbolName').textContent=d.symbolId?d.symbolId.startsWith('curated:')?CURATED_BY_ID.get(d.symbolId)?.name||'Curated icon':d.symbolId.startsWith('upload:')?'Imported symbol':entryFor(d.symbolId)?.name||'Original symbol':'No symbol';
}
function syncInspector(){const fn=selectedFn();if(!fn||!draft)return;
 $('customNameRow').hidden=fn.kind!=='custom';if(fn.kind==='custom')$('customName').value=fn.name;
 $('selectedFunction').textContent=fn.name;$('stateContext').textContent='Editing '+labelFor(fn,selectedState)+(project.designs[stateKey(fn,selectedState)]?' · customized':' · default');
 $('simulator').hidden=fn.kind!=='metric';$('temperatureControl').hidden=!isTemperature(fn);if(isTemperature(fn))$('tempUnit').value=tempUnit(fn);
 $('bandManagement').hidden=fn.kind!=='metric';$('restoreDefaultBands').disabled=!Object.hasOwn(project.rules,fn.id);
 $('undoRemoveBand').hidden=!bandUndo||bandUndo.id!==fn.id;
 if(fn.kind==='metric'){$('sampleValue').min=toDisplay(fn,fn.min);$('sampleValue').max=toDisplay(fn,fn.max);$('sampleValue').step=isTemperature(fn)?0.1:1/10**Math.min(3,Math.max(fn.digits||0,...getRules(fn).map(r=>(String(r.value).split('.')[1]||'').length)));$('sampleValue').value=toDisplay(fn,simSample);$('simMin').textContent=labelNumber(fn,toDisplay(fn,fn.min))+displayUnitFor(fn);$('simMax').textContent=labelNumber(fn,toDisplay(fn,fn.max))+displayUnitFor(fn);$('simulateNoData').checked=simNoData;$('textTokens').textContent='Live values use the dedicated value size and position controls. Units are shown in the simulator, not on the button.';}else {const source=entryFor(draft.sourceId);$('textTokens').textContent=source&&source.confidence!=='verified'?'Original text transcription is '+source.confidence+'; review against the complete button before editing. Exact font and line breaks are preserved.':'Exact UAV OSD Sans Mono; no automatic text fitting. Explicit line breaks are preserved.';}
 const usage=DEPLOYMENT.functions[fn.id];$('activeUsage').hidden=!usage&&fn.kind!=='profile';
 const origin=draft.mode==='deployed'?DEPLOYED_ART[draft.deployedArtFunction||fn.id]?.[draft.deployedArtState||selectedState]?.origin:null;
 $('activeUsage').textContent=fn.kind==='profile'?`EXACT AUTO PAGES PROFILE PNG · ${fn.page} · ${fn.position} · ${fn.profileActionId}`:usage?`IN AUTO PAGES · ${usage.instances} button${usage.instances===1?'':'s'} · ${usage.pages.join(', ')}${usage.implicitFallback?' · '+usage.implicitFallback+' plugin-default assignment(s)':''}${origin?' · Current image: '+origin:''}`:'';
 $('textTokens').textContent=fn.kind==='profile'&&draft.mode==='bitmap'?(ASSETS.editableTextLayers?.['r5-profile']?.[draft.r5OriginalSHA256||fn.r5ImageSha256]?'Exact original profile image. Verified text-only source: editing preserves its ink color and measured position.':'Exact original profile image. Source lettering is not verified as independently editable. The displayed action title may differ from baked-in artwork.'):['deployed','original','bitmap'].includes(draft.mode)?(ASSETS.editableTextLayers?.[draft.deployedArtFunction||fn.id]?.[draft.deployedArtState||selectedState]?'Verified editable text layer available. Editing the lettering preserves the original frame and symbol, using the measured source position.':'Complete source image. No verified text extraction for this state; editing may reconstruct its layout.'):$('textTokens').textContent;
 const rule=fn.kind==='metric'&&getRules(fn).find(r=>r.id===selectedState);$('thresholdEditor').hidden=!rule;
 if(rule){$('thresholdOp').value=rule.op;$('thresholdValue').value=isTemperature(fn)?Number(toDisplay(fn,rule.value).toFixed(2)):rule.value;$('thresholdName').value=rule.label;$('thresholdUnit').textContent=displayUnitFor(fn)?'Threshold measured in '+displayUnitFor(fn)+' (stored in Celsius internally for temperature)':'Raw numeric threshold';$('removeBand').disabled=false;}
 syncEditorValues(true);
}
function fnList(){const all=[...CATALOG,...R5_PROFILE_BUTTONS,...project.custom];const q=search.trim().toLowerCase();return all.filter(fn=>(q?`${fn.name} ${fn.id} ${fn.group} ${stateKeys(fn).join(' ')} ${(fn.text||'')}`.toLowerCase().includes(q):activeGroup==='All functions'||fn.group===activeGroup)&& (activeFilter==='all'||activeFilter==='customized'&&stateKeys(fn).some(s=>Boolean(project.designs[stateKey(fn,s)]))||activeFilter==='readouts'&&fn.kind==='metric'||activeFilter==='in-use'&&(Boolean(DEPLOYMENT.functions[fn.id])||fn.kind==='profile')));}
function updateCounts(){const names=new Set(CATALOG.map(x=>x.id));const customized=new Set(Object.keys(project.designs).map(x=>x.split('::')[0]));$('configuredTotal').textContent=`${Object.keys(project.designs).length} customized states · ${[...customized].filter(x=>names.has(x)).length} functions`;$('catalogTotal').textContent=`${CATALOG.length} plugin functions · ${R5_PROFILE_BUTTONS.length} exact profile keys`;$('legacyCount').textContent=project.legacy.length;}
function groupNav(){const nav=$('groupNav');nav.replaceChildren();const all=[...CATALOG,...R5_PROFILE_BUTTONS,...project.custom];const list=['All functions',...GROUPS];for(const g of list){const count=g==='All functions'?all.length:all.filter(x=>x.group===g).length;const b=document.createElement('button');b.type='button';b.className='group-item'+(activeGroup===g?' active':'');b.innerHTML=`<span>${escapeHtml(g)}</span><span class="group-count">${count}</span>`;b.onclick=()=>{activeGroup=g;search='';$('search').value='';renderCatalog()};nav.append(b)}}
function stateTile(fn,state){const tile=document.createElement('button');tile.className='state-tile'+(fn.id===selectedFunction&&state===selectedState?' chosen':'');tile.dataset.fn=fn.id;tile.dataset.state=state;tile.type='button';const canv=document.createElement('canvas');canv.width=canv.height=288;canv.dataset.fn=fn.id;canv.dataset.state=state;const label=document.createElement('span');label.className='state-name';label.textContent=labelFor(fn,state);tile.title=fn.name+' · '+label.textContent;const detail=document.createElement('span');detail.className='state-extra';if(fn.kind==='metric'){const r=getRules(fn).find(x=>x.id===state);detail.textContent=r?`${({lte:'≤',lt:'<',gte:'≥',gt:'>'})[r.op]||'≤'} ${isTemperature(fn)?Number(toDisplay(fn,r.value).toFixed(1)):r.value} ${displayUnitFor(fn)}`:state==='no_data'?'Missing / invalid':`Sample ${labelNumber(fn,toDisplay(fn,stateSample(fn,state)))}${displayUnitFor(fn)}`;}else if(fn.kind==='profile')detail.textContent='Exact profile PNG';else detail.textContent=state==='unknown'?'Connected · no state':state==='unavailable'?'No applicable telemetry':state==='updating'?'Transition':'State';tile.append(canv,label,detail);if(project.designs[stateKey(fn,state)]){const dot=document.createElement('span');dot.className='state-dot';dot.title='Customized';tile.append(dot);}tile.onclick=()=>selectState(fn.id,state);return tile;}
function supportsBands(fn){return fn.kind==='metric'&&Array.isArray(fn.thresholds)&&fn.thresholds.length>0;}
function nextBandId(rules){let n=1;const taken=new Set(rules.map(r=>r.id));while(taken.has('custom'+n))n++;return 'custom'+n;}
function validateRuleOrdering(rules){
 let previousLow=null,previousHigh=null;
 for(const r of rules){const low=['lte','lt'].includes(r.op),high=['gte','gt'].includes(r.op),value=Number(r.value);
  if(!Number.isFinite(value))return false;
  if(low){if(previousLow!==null&&value>=previousLow)return false;previousLow=value;}
  if(high){if(previousHigh!==null&&value<=previousHigh)return false;previousHigh=value;}
 }
 return true;
}
function addThreshold(fn){
 if(!supportsBands(fn))return;
 const rules=clone(getRules(fn));if(rules.length>=12){notify('A function supports up to twelve threshold bands.');return;}
 const id=nextBandId(rules),last=rules.at(-1);
 const highSide=!!last&&['gt','gte'].includes(last.op);
 const sideRules=rules.map((r,i)=>({...r,index:i})).filter(r=>highSide===['gt','gte'].includes(r.op));
 const lastSide=sideRules.at(-1),prevSide=sideRules.at(-2);
 const decimals=n=>{const m=String(n).split('.')[1];return m?m.length:0;};
 const precision=Math.min(3,Math.max(fn.digits||0,...rules.map(r=>decimals(r.value))));
 const resolution=10**-precision;let value;
 if(lastSide&&prevSide)value=Number(((Number(lastSide.value)+Number(prevSide.value))/2).toFixed(precision));
 else if(lastSide)value=Number((Number(lastSide.value)+(highSide?resolution:-resolution)).toFixed(precision));
 else value=Number(((fn.min+fn.max)/2).toFixed(precision));
 if(rules.some(r=>Number(r.value)===value))value=Number((value+(highSide?resolution:-resolution)).toFixed(precision));
 if(value<fn.min||value>fn.max){notify('No distinct threshold is available inside this function’s supported range.');return;}
 const rule={id,label:'Custom band '+id.replace('custom',''),op:last?.op||'lte',value,color:'#FE7E00',border:'thick'};
 const insertAt=lastSide?lastSide.index:rules.length;rules.splice(insertAt,0,rule);
 if(!validateRuleOrdering(rules)){notify('No nonoverlapping threshold fits between the existing severity bands. Adjust a neighboring threshold first.');return;}
 bandUndo=null;project.rules[fn.id]=rules;saveProject();selectState(fn.id,id);
 notify('New band created with a distinct initial threshold. Edit or remove it in the inspector.');
}
function addBandTile(fn){
 const b=document.createElement('button');b.type='button';b.className='state-tile add-band-tile';b.dataset.addBand=fn.id;b.title='Add another live-value threshold band';
 const sign=document.createElement('span');sign.className='add-band-plus';sign.textContent='+';
 const label=document.createElement('span');label.className='state-name';label.textContent='Add band';
 const help=document.createElement('span');help.className='state-extra';help.textContent='New threshold';
 b.append(sign,label,help);b.onclick=()=>addThreshold(fn);return b;
}
function removeThreshold(){
 const fn=selectedFn(),id=selectedState;if(fn?.kind!=='metric')return;
 const rules=clone(getRules(fn));if(!rules.some(r=>r.id===id))return;
 const had=Object.hasOwn(project.designs,stateKey(fn,id));
 if(!confirm('Remove this threshold band? Its saved design will be removed from the active family. You can undo the removal.'))return;
 bandUndo={id:fn.id,rules:clone(rules),state:id,design:had?clone(project.designs[stateKey(fn,id)]):null,had};
 project.rules[fn.id]=rules.filter(r=>r.id!==id);delete project.designs[stateKey(fn,id)];saveProject();
 selectState(fn.id,'normal');$('undoRemoveBand').hidden=false;notify('Band removed. Undo removal is available.');
}
function undoRemoveBand(){
 if(!bandUndo)return;
 const previous=bandUndo;project.rules[previous.id]=previous.rules;
 if(previous.had)project.designs[previous.id+'::'+previous.state]=previous.design;
 bandUndo=null;saveProject();selectState(previous.id,previous.state);$('undoRemoveBand').hidden=true;notify('Threshold band restored.');
}
function restoreDefaultBands(){
 const fn=selectedFn();if(fn?.kind!=='metric'||!Object.hasOwn(project.rules,fn.id))return;
 if(!confirm('Restore the approved default threshold rules for this function? Existing saved state designs will be retained.'))return;
 delete project.rules[fn.id];saveProject();selectState(fn.id,'normal');notify('Approved default thresholds restored.');
}
function renderCatalog(){groupNav();const list=fnList();const allSearch=Boolean(search.trim());$('sectionTitle').textContent=allSearch?'Search results':activeGroup;$('sectionKicker').textContent=allSearch?'GLOBAL SEARCH':'FUNCTION CATALOG';$('sectionDescription').textContent=allSearch?`Results across all ${CATALOG.length} plugin functions, ${R5_PROFILE_BUTTONS.length} exact profile keys and custom buttons.`:DESCRIPTIONS[activeGroup]||'All supported plugin functions and your custom buttons.';$('catalogList').replaceChildren();$('emptyState').hidden=list.length>0;
 for(const fn of list){const card=document.createElement('article');card.className='function-card'+(selectedFunction===fn.id?' selected':'');const head=document.createElement('div');head.className='function-head';const icon=document.createElement('div');icon.className='function-icon';icon.textContent=fn.kind==='metric'?'123':fn.kind==='warning'?'!':fn.kind==='control'?'I/O':fn.kind==='routing'?'↔':fn.kind==='custom'?'▣':fn.kind==='profile'?'AP':'CTX';const info=document.createElement('div');info.innerHTML=`<div class="function-name">${escapeHtml(fn.name)}</div><div class="function-sub">${escapeHtml(fn.id)}${fn.kind==='profile'?' · Original PNG from profile':fn.hotkey?' · Key '+escapeHtml(fn.hotkey):fn.displayOnly?' · Display only':' · Hotkey unassigned'}${fn.telemetry==='keyboard-only'?' · No telemetry field':''}${fn.kind==='profile'?' · '+escapeHtml(fn.page)+' · '+escapeHtml(fn.position):''}${DEPLOYMENT.functions[fn.id]?' · <span class="inuse">In Auto Pages</span>':''}</div>`;
 const customized=stateKeys(fn).some(s=>project.designs[stateKey(fn,s)]);const badge=document.createElement('span');badge.className='function-badge'+(customized?' customized':'')+(DEPLOYMENT.functions[fn.id]?' deployed':'');badge.textContent=customized?'Customized':DEPLOYMENT.functions[fn.id]?`AP ×${DEPLOYMENT.functions[fn.id].instances}${DEPLOYMENT.functions[fn.id].implicitFallback?' · defaulted':''}`:fn.kind==='metric'?'Live readout':fn.kind==='warning'?'Annunciator':fn.kind==='custom'?'Manual':fn.kind==='profile'?'Exact profile image':'Telemetry';head.append(icon,info,badge);
 
 const strip=document.createElement('div');strip.className='state-strip';for(const state of stateKeys(fn)){if(supportsBands(fn)&&state==='no_data')strip.append(addBandTile(fn));strip.append(stateTile(fn,state));}card.append(head,strip);$('catalogList').append(card)}
 $('catalogFoot').textContent=`${list.length} function${list.length===1?'':'s'} · ${list.reduce((n,fn)=>n+stateKeys(fn).length,0)} configurable states · Select any state to edit it at right.`;
 scheduleDraw();}
function selectGroupAndFn(fnId,state){const fn=getFunction(fnId);if(!fn)return;activeGroup=fn.group;activeFilter='all';for(const b of document.querySelectorAll('[data-filter]'))b.classList.toggle('active',b.dataset.filter==='all');$('search').value='';search='';selectState(fnId,state);}
function addCustomButton(){let number=1;while([...project.custom,...(APPROVED_DEFAULTS.custom||[])].some(x=>x.id==='custom-'+number))number++;const id='custom-'+number;const fn={id,name:'New folder '+number,group:GROUP_CUSTOM,kind:'custom',text:'FOLDER\n'+number,hotkey:'',states:['default'],telemetry:'manual'};project.custom.push(fn);saveProject();selectGroupAndFn(id,'default');setTimeout(()=>{$('editText').focus();$('editText').select();},50);notify('New custom button added with the Folder border. Both folder colors can be edited independently.');}
const PICK_PAGE=48;
function setPickerMode(mode){pickerMode=mode;pickerPage=0;for(const b of document.querySelectorAll('[data-pick]'))b.classList.toggle('active',b.dataset.pick===mode);renderPicker();}
function pickerItems(){const q=pickerQuery.toLowerCase();if(pickerMode==='curated')return CURATED.filter(x=>x.name.toLowerCase().includes(q)).map(x=>({...x,type:'curated',src:x.svg}));if(pickerMode==='uploads')return Object.keys(project.uploads).filter(x=>x.includes(q)).map(x=>({id:x,name:x.replace('upload:','').replace(/-/g,' '),src:project.uploads[x],type:'upload'}));
 return MANIFEST.filter(x=>(pickerMode==='buttons'||showMixed||x.isolation==='pictogram')&&(`${x.name} ${x.source} ${x.text}`).toLowerCase().includes(q)).map(x=>({id:x.id,name:x.name,src:pickerMode==='buttons'?ASSETS.buttons[x.id]:ASSETS.icons[x.id]||ASSETS.buttons[x.id],type:pickerMode,quality:x.isolation,text:x.text}));}
function renderPicker(){const items=pickerItems(),pages=Math.max(1,Math.ceil(items.length/PICK_PAGE));pickerPage=Math.min(pickerPage,pages-1);const visible=items.slice(pickerPage*PICK_PAGE,(pickerPage+1)*PICK_PAGE);$('pickerResults').replaceChildren();for(const item of visible){const b=document.createElement('button');b.className='art-tile';const img=document.createElement('img');img.loading='lazy';img.src=item.src;img.alt='';const name=document.createElement('strong');name.textContent=item.name;const sub=document.createElement('small');sub.textContent=item.type==='buttons'?'Complete button':item.type==='curated'?'Extra symbol':item.type==='upload'?'My upload':item.quality==='pictogram'?'Extracted pictogram':'Source (review)';b.append(img,name,sub);b.onclick=()=>choosePickerItem(item);$('pickerResults').append(b)}$('pickerCount').textContent=`${items.length} items · ${visible.length} shown`;$('pickerPage').textContent=`${pickerPage+1} / ${pages}`;$('pickerPrev').disabled=pickerPage<=0;$('pickerNext').disabled=pickerPage>=pages-1;}
function openPicker(){pickerMode='icons';pickerPage=0;pickerQuery='';showMixed=false;$('pickerSearch').value='';$('showMixed').checked=false;$('pickerBackdrop').hidden=false;setPickerMode('icons');}
function closePicker(){$('pickerBackdrop').hidden=true}
function choosePickerItem(item){const meta=entryFor(item.id);if(item.type==='buttons'&&meta){draft={...draft,sourceId:item.id,symbolId:'source:'+item.id,text:meta.text||'',fontSize:EDITABLE_LABEL_FONT_PX,textY:meta.textY||210,symbolCut:ASSETS.icons[item.id]?288:meta.symbolCut||165,borderStyle:['thin','thick','fade'].includes(meta.buttonStyle)?meta.buttonStyle:'thin',borderColor:meta.buttonColor,interiorColor:meta.symbolColor,mode:'original'};}
 else{draft={...draft,symbolId:item.type==='curated'||item.type==='upload'?item.id:'source:'+item.id,mode:'editable'};if(meta&&meta.symbolCut)draft.symbolCut=ASSETS.icons[item.id]?288:meta.symbolCut;}
 dirty=true;closePicker();setSavedFlag('Unsaved');syncInspector();scheduleDraw();commitDesign(false);notify(item.type==='buttons'?'Original button and its text loaded.':'Symbol replaced without changing the button text.');}
function safeSVG(text){if(text.length>200000)throw Error('SVG file too large.');const parser=new DOMParser();const xml=parser.parseFromString(text,'image/svg+xml');if(xml.querySelector('parsererror'))throw Error('Invalid SVG.');const allowed=new Set(['svg','g','path','circle','rect','line','ellipse','polyline','polygon']);const attrs=new Set(['xmlns','viewBox','width','height','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','d','cx','cy','r','rx','ry','x','y','x1','x2','y1','y2','points','transform','opacity','fill-opacity','stroke-opacity']);for(const n of Array.from(xml.getElementsByTagName('*'))){if(!allowed.has(n.localName))throw Error('SVG contains unsupported elements.');for(const a of Array.from(n.attributes))if(!attrs.has(a.name)||/url\(|javascript:|http/i.test(a.value))throw Error('SVG contains unsupported attributes.');}return new XMLSerializer().serializeToString(xml.documentElement);}
async function importSymbolFile(file){if(!file)return;if(file.size>2e6)throw Error('Image must be under 2 MB.');let src;if(/svg/i.test(file.type)||/\.svg$/i.test(file.name)){const raw=await file.text();src='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(safeSVG(raw))));}else if(file.type==='image/png'||/\.png$/i.test(file.name))src=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(Error('File could not be read.'));r.readAsDataURL(file)});else throw Error('Choose PNG or SVG artwork.');const im=await new Promise((res,rej)=>{const x=new Image();x.onload=()=>res(x);x.onerror=()=>rej(Error('Image cannot be decoded.'));x.src=src});const c=document.createElement('canvas');c.width=c.height=288;const g=c.getContext('2d');const scale=Math.min(270/im.width,270/im.height);g.drawImage(im,(288-im.width*scale)/2,(288-im.height*scale)/2,im.width*scale,im.height*scale);const id='upload:'+slug(file.name.replace(/\.(png|svg)$/i,''))+'-'+Date.now().toString(36);project.uploads[id]=c.toDataURL('image/png');saveProject();if(pickerMode==='uploads')renderPicker();else setPickerMode('uploads');notify('Artwork imported and saved to this project.');}
function zipPack(files){const enc=new TextEncoder(),parts=[],central=[];let offset=0;for(const f of files){const name=enc.encode(f.name),data=f.data instanceof Uint8Array?f.data:enc.encode(f.data),crc=crc32(data),h=new Uint8Array(30+name.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(6,0,true);v.setUint32(8,0,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);parts.push(h,data);const c=new Uint8Array(46+name.length),cv=new DataView(c.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);c.set(name,46);central.push(c);offset+=h.length+data.length;}const size=central.reduce((s,c)=>s+c.length,0),end=new Uint8Array(22),view=new DataView(end.buffer);view.setUint32(0,0x06054b50,true);view.setUint16(8,files.length,true);view.setUint16(10,files.length,true);view.setUint32(12,size,true);view.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'});}
const crcT=(()=>{const a=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let n=0;n<8;n++)c=c&1?0xedb88320^(c>>>1):c>>>1;a[i]=c>>>0;}return a})();
function crc32(a){let c=0xffffffff;for(const x of a)c=crcT[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function download(data,name){const blob=data instanceof Blob?data:new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),12000);}
async function blobForCanvas(canvas){return new Promise((resolve,reject)=>canvas.toBlob(x=>x?resolve(x):reject(Error('Could not export PNG.')),'image/png'));}
async function pngFor(fn,state,design=null){await document.fonts.load('32px "UAV OSD Sans Mono Embedded"');const c=document.createElement('canvas');drawDesign(c,fn,design||designFor(fn,state),state,statePreviewValue(fn,state));await new Promise(done=>setTimeout(done,30));drawDesign(c,fn,design||designFor(fn,state),state,statePreviewValue(fn,state));return new Uint8Array(await(await blobForCanvas(c)).arrayBuffer());}
function filenameFor(fn,state,design=null){const d=design||designFor(fn,state),sample=statePreviewValue(fn,state);const shown=tokenText(fn,d,sample,state).replace(/%/g,'pct').replace(/\n/g,' '),rule=fn.kind==='metric'?getRules(fn).find(r=>r.id===state):null;const thresh=rule?`-${({lte:'le',lt:'lt',gt:'gt',gte:'ge'})[rule.op]}${String(rule.value).replace('.','p')}`:'';return `SC__${slug(fn.group)}__${slug(fn.id)}__${slug(state)}${thresh}__${slug(shown)}.png`;}
function imageRefs(d){if(!d)return[];return [d.symbolId,d.sourceId].filter(Boolean);}
function designPack(fn){return {temperatureUnit:tempUnit(fn),id:fn.id,name:fn.name,group:fn.group,kind:fn.kind,runtime:fn.runtime||fn.id,metric:fn.metric||null,warning:fn.warning||null,unit:fn.unit||'',digits:fn.digits||0,displayOnly:!!fn.displayOnly,hotkey:fn.hotkey||'',states:Object.fromEntries(stateKeys(fn).map(s=>[s,clone(designFor(fn,s))])),thresholds:fn.kind==='metric'?clone(getRules(fn)):[],source:'sc-smart-deck-v'+DEPLOYMENT.pluginVersion+'-plugin-audited'};}
function compiledPack(functions){const manifests=functions.map(designPack),needed=new Set();for(const f of manifests)for(const s of Object.values(f.states))for(const id of imageRefs(s))needed.add(id);const artwork={};for(const id of needed){const src=assetSrc(id,id.startsWith('source:')?'icon':'button');if(src)artwork[id]=src;}return {format:'SC-SMART-DECK-BUTTON-STUDIO',version:2,created:new Date().toISOString(),pluginCatalogVersion:DEPLOYMENT.pluginVersion,functions:manifests,artwork,description:'Editable state-specific designs and threshold rules. The current Stream Deck v0.2.43 plugin does NOT load this manifest automatically; static PNGs can be manually assigned. Dynamic metrics require a compatible plugin renderer.'};}
async function exportFunction(){const fn=selectedFn();if(!fn)return;commitDesign(false);notify('Preparing function artwork…');const files=[];for(const st of stateKeys(fn)){const d=designFor(fn,st),bytes=await pngFor(fn,st,d);files.push({name:`png/${filenameFor(fn,st,d)}`,data:bytes});}files.push({name:'manifest.json',data:JSON.stringify(compiledPack([fn]),null,2)});files.push({name:'README.txt',data:'The PNGs are samples for each state.  Numeric telemetry is dynamic: use manifest.json with a future compatible Smart Deck renderer.  The original v0.2.43 plugin does not read this design pack.\n'});download(zipPack(files),`SC-Button-Studio__${slug(fn.id)}__states.zip`);notify('Function artwork exported.');}
async function exportAll(){commitDesign(false);const all=[...CATALOG,...R5_PROFILE_BUTTONS,...project.custom],modified=Object.keys(effectiveDesigns());const files=[];for(const pair of modified){const [id,state]=pair.split('::'),fn=getFunction(id);if(!fn||!stateKeys(fn).includes(state))continue;const d=designFor(fn,state);files.push({name:`png/${filenameFor(fn,state,d)}`,data:await pngFor(fn,state,d)});}if(files.length===0){const fn=selectedFn();if(fn)for(const st of stateKeys(fn))files.push({name:`png/${filenameFor(fn,st)}`,data:await pngFor(fn,st)});}files.push({name:'manifest.json',data:JSON.stringify(compiledPack(all),null,2)});files.push({name:'project-backup.json',data:JSON.stringify({format:'SC-BUTTON-STUDIO-PROJECT',version:2,project},null,2)});files.push({name:'README.txt',data:'Static PNG exports are generated from customized state designs, or from the currently selected function if none were customized.  Numeric telemetry requires the exported manifest and a compatible runtime renderer; the existing Stream Deck plugin v0.2.43 does not yet import this manifest.  Keep project-backup.json to edit designs later.\n'});download(zipPack(files),'SC-Button-Studio-v2.1-Artwork.zip');notify(`${files.length-3} PNG files plus project backup exported.`);}
function exportProject(){if(dirty)commitDesign(false);const savedAt=new Date().toISOString();const snapshot={...project,designs:Object.fromEntries(Object.entries(effectiveDesigns()).filter(([key])=>{const [id,state]=key.split('::'),fn=getFunction(id);return fn&&stateKeys(fn).includes(state)})),rules:effectiveRules(),temperatureUnits:effectiveTemperatures()};download(JSON.stringify({format:'SC-BUTTON-STUDIO-PROJECT',version:2,savedAt,project:snapshot},null,2),'SC-Button-Studio-v2.2.2-Backup-'+savedAt.replace(/[:.]/g,'-')+'.json');notify('Project backup exported.');}
function validateProject(input){if(input?.format!=='SC-BUTTON-STUDIO-PROJECT'||input.version!==2||!input.project||typeof input.project!=='object')throw Error('Not a Button Studio v2 project backup.');const p=input.project;if(typeof p.designs!=='object'||!p.designs||typeof p.rules!=='object'||!p.rules)throw Error('Missing design or threshold configuration.');if(Object.keys(p.designs).length>2000)throw Error('Project has too many state designs.');if(JSON.stringify(p).length>9000000)throw Error('Project exceeds import limit.');return {version:2,designs:Object.fromEntries(Object.entries(p.designs).filter(([k,v])=>k.includes('::')&&typeof v==='object'&&v).map(([k,v])=>[k,cleanup(v)])),rules:p.rules||{},temperatureUnits:Object.fromEntries(Object.entries(p.temperatureUnits||{}).filter(([k,v])=>/^metric_[a-z_]+$/.test(k)&&['F','C'].includes(v))),custom:Array.isArray(p.custom)?p.custom.filter(x=>idSafe(x.id)&&String(x.id).startsWith('custom-')).slice(0,200):[],uploads:Object.fromEntries(Object.entries(p.uploads||{}).filter(([k,v])=>k.startsWith('upload:')&&typeof v==='string'&&v.length<1500000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v))),legacy:Array.isArray(p.legacy)?p.legacy.slice(0,300):[],fontBaseline218:p.fontBaseline218===true,numericLayout214:p.numericLayout214===true,legacyMigrated:p.legacyMigrated===true,palettes:normalizePalettes(p.palettes)};}
function legacyDesign(recipe){const x=recipe.recipe||recipe;if(!x||typeof x!=='object')throw Error('Invalid old recipe.');const model=x.version===2?x.recipe:x;
 if(!model||!model.interior&&!model.artwork)throw Error('No artwork in old recipe.');const art=model.interior?.assetId||model.artwork||'',src=String(art).replace(/^archive:/,'').toLowerCase(),matched=MANIFEST.find(x=>x.id===src||x.source.toLowerCase()===src);return cleanup({text:model.text?.value||model.label||'',mode:model.interior?.composition==='original'?'original':'editable',sourceId:matched?.id||'',symbolId:matched?'source:'+matched.id:'',fontSize:EDITABLE_LABEL_FONT_PX,textY:model.text?.y||model.textY||210,lineSpacing:model.text?.lineSpacing||model.lineSpacing||1.12,tracking:model.text?.trackingPx||model.spacing||0,symbolScale:model.rendering?.glyphScale||model.glyphScale||100,symbolX:model.rendering?.glyphX||model.glyphX||0,symbolY:model.rendering?.glyphY||model.glyphY||0,symbolCut:model.rendering?.symbolCut||model.symbolCut||175,borderStyle:model.border?.style==='extra-thick'?'thick':model.border?.style||model.borderStyle||'thin',borderColor:model.border?.color||model.borderColor||'#FFFFFF',hollowExteriorColor:model.border?.exteriorColor||model.hollowExteriorColor||'#FFFFFF',hollowInnerColor:model.border?.innerColor||model.hollowInnerColor||'#FFFFFF',folderForegroundColor:model.border?.folderForegroundColor||model.folderForegroundColor||'#FFFFFF',folderBackColor:model.border?.folderBackColor||model.folderBackColor||'#363C43',interiorColor:model.interior?.color||model.interiorColor||'#FFFFFF',backgroundTreatment:model.background?.treatment||model.backgroundTreatment||'black',stripeColor:model.background?.stripeColor||model.stripeColor||'#FE0000'});}
function importLegacyObject(input){if(input?.format!=='SC-SMART-DECK-ICON-RECIPE')throw Error('This is not a v1.x recipe.');if(![2,3,4,5].includes(input.version))throw Error('Unsupported old recipe version.');const design=legacyDesign(input);const item={id:'legacy-'+Date.now()+'-'+Math.round(Math.random()*1000),name:design.text.split('\n').join(' ')||'Imported design',origin:'Imported JSON',design};project.legacy.push(item);saveProject();renderLegacy();notify('Legacy recipe preserved. Assign it to the selected state when ready.');}
function migrateSavedLegacy(){if(project.legacyMigrated)return;const items=safely(local.get('sc-studio-recipes-v1'),[]);if(Array.isArray(items))for(const old of items.slice(0,100)){try{project.legacy.push({id:'legacy-'+old.id,name:old.name||'Legacy design',origin:'v1.x saved recipe',design:legacyDesign(old.recipe)});}catch{}}project.legacyMigrated=true;saveProject();}
function renderLegacy(){$('legacyItems').replaceChildren();$('legacyCount').textContent=project.legacy.length;const fn=selectedFn();if(project.legacy.length===0){const text=document.createElement('div');text.className='empty-state';text.textContent='No unassigned designs. You can import a v1.x recipe JSON here.';$('legacyItems').append(text);return;}for(const item of project.legacy){const row=document.createElement('div');row.className='legacy-row';const info=document.createElement('div');const a=document.createElement('strong');a.textContent=item.name;const b=document.createElement('small');b.textContent=item.origin||'Previous Icon Studio';info.append(a,b);const button=document.createElement('button');button.className='btn btn-subtle btn-small';button.textContent=`Use for ${fn?fn.name+' / '+labelFor(fn,selectedState):'selected state'}`;button.onclick=()=>{if(!fn)return;draft=cleanup(item.design);commitDesign(false);project.legacy=project.legacy.filter(x=>x.id!==item.id);saveProject();$('legacyBackdrop').hidden=true;syncInspector();renderCatalog();notify('Legacy design assigned to '+fn.name+' / '+labelFor(fn,selectedState));};const del=document.createElement('button');del.className='btn btn-quiet btn-small';del.textContent='Discard';del.onclick=()=>{project.legacy=project.legacy.filter(x=>x.id!==item.id);saveProject();renderLegacy()};row.append(info,button,del);$('legacyItems').append(row);}}
function wire(){
 $('editor').insertBefore($('thresholdEditor'),$('editor').firstElementChild);
 const manage=document.createElement('div');manage.id='bandManagement';manage.className='threshold-actions band-management';
 manage.append($('restoreDefaultBands'),$('undoRemoveBand'));
 $('thresholdEditor').insertAdjacentElement('afterend',manage);
 $('search').addEventListener('input',e=>{search=e.target.value;renderCatalog()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('pickerBackdrop').hidden=true;$('legacyBackdrop').hidden=true}if(e.key==='/'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)){e.preventDefault();$('search').focus()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();commitDesign();}});
 for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{activeFilter=b.dataset.filter;if(activeFilter==='in-use'){activeGroup='All functions';search='';$('search').value='';groupNav();}for(const other of document.querySelectorAll('[data-filter]'))other.classList.toggle('active',other===b);renderCatalog();};
 $('newCustom').onclick=addCustomButton;
 $('showLegacy').onclick=()=>{$('legacyBackdrop').hidden=false;renderLegacy()};$('closeLegacy').onclick=$('closeLegacyBottom').onclick=()=>{$('legacyBackdrop').hidden=true};$('importLegacy').onclick=()=>$('fileLegacy').click();
 $('customName').addEventListener('change',()=>{const fn=selectedFn();if(fn?.kind!=='custom')return;fn.name=String($('customName').value).trim()||fn.name;project.custom=project.custom.map(x=>x.id===fn.id?fn:x);saveProject();syncInspector();renderCatalog()});
 $('deleteCustom').onclick=()=>{const fn=selectedFn();if(fn?.kind!=='custom')return;if(!confirm('Delete this custom button and its saved design?'))return;project.custom=project.custom.filter(x=>x.id!==fn.id);for(const k of Object.keys(project.designs))if(k.startsWith(fn.id+'::'))delete project.designs[k];saveProject();selectGroupAndFn('metric_boost','normal');notify('Custom button deleted.')};
 $('editText').addEventListener('input',e=>edited('text',e.target.value));
 for(const field of ['fontSize','textY','valueFontSize','valueY','lineSpacing','tracking','symbolScale','symbolX','symbolY','symbolCut']){
  $(field).addEventListener('input',e=>edited(field,parseFloat(e.target.value)));
  const b=document.querySelector(`[data-reset="${field}"]`);b.onclick=()=>{const fn=selectedFn();if(!fn)return;edited(field,defaultFor(fn,selectedState)[field]);};
 }
 $('borderStyle').addEventListener('change',e=>{edited('borderStyle',e.target.value);});$('backgroundTreatment').addEventListener('change',e=>edited('backgroundTreatment',e.target.value));
 for(const type of ['border','hollowExterior','hollowInner','interior','stripe','folderForeground','folderBack']){
  const k=type+'Color';wirePalette(type);
  $(k).addEventListener('input',e=>edited(k,e.target.value));$(type+'Hex').addEventListener('change',e=>{if(isHex(e.target.value))edited(k,e.target.value.toUpperCase());else{notify('Use a six-digit hex color, such as #FE0000.');e.target.value=draft[k]}});
 }
 $('clearSymbol').onclick=()=>{edited('symbolId','');};$('chooseSymbol').onclick=openPicker;
 $('copyDesign').onclick=copyCurrentDesign;$('pasteDesign').onclick=pasteCurrentDesign;updateTransferControls();
 $('saveDesign').onclick=()=>commitDesign();$('resetState').onclick=resetCurrentState;
 $('sampleValue').addEventListener('input',e=>{simSample=fromDisplay(selectedFn(),Number(e.target.value));simNoData=false;$('simulateNoData').checked=false;scheduleDraw()});$('simulateNoData').addEventListener('change',e=>{simNoData=e.target.checked;scheduleDraw()});
 $('thresholdValue').addEventListener('change',e=>changeThreshold('value',Number(fromDisplay(selectedFn(),Number(e.target.value)).toFixed(5))));
 $('thresholdOp').addEventListener('change',e=>changeThreshold('op',e.target.value));$('thresholdName').addEventListener('change',e=>changeThreshold('label',e.target.value.trim()));
 $('tempUnit').addEventListener('change',e=>setTempUnit(e.target.value));$('removeBand').onclick=removeThreshold;$('undoRemoveBand').onclick=undoRemoveBand;$('restoreDefaultBands').onclick=restoreDefaultBands;
 $('pickerSearch').addEventListener('input',e=>{pickerQuery=e.target.value;pickerPage=0;renderPicker()});$('showMixed').addEventListener('change',e=>{showMixed=e.target.checked;pickerPage=0;renderPicker()});
 for(const b of document.querySelectorAll('[data-pick]'))b.onclick=()=>setPickerMode(b.dataset.pick);
 $('pickerPrev').onclick=()=>{pickerPage=Math.max(0,pickerPage-1);renderPicker()};$('pickerNext').onclick=()=>{pickerPage++;renderPicker()};
 $('closePicker').onclick=closePicker;$('pickerBackdrop').addEventListener('click',e=>{if(e.target===$('pickerBackdrop'))closePicker()});$('legacyBackdrop').addEventListener('click',e=>{if(e.target===$('legacyBackdrop'))$('legacyBackdrop').hidden=true});
 $('importSymbol').onclick=()=>$('fileSymbol').click();$('fileSymbol').addEventListener('change',async e=>{try{await importSymbolFile(e.target.files[0]);}catch(err){notify(err.message)}e.target.value=''});
 $('downloadPNG').onclick=async()=>{try{commitDesign(false);const fn=selectedFn(),img=await pngFor(fn,selectedState);download(new Blob([img],{type:'image/png'}),filenameFor(fn,selectedState));notify('288 × 288 PNG exported, with the visible label in its filename.')}catch(e){notify('Export failed: '+e.message)}};
 $('exportBridge').onclick=()=>exportPluginBridge().catch(e=>notify('Plugin export failed: '+e.message));$('exportProfile').onclick=()=>exportCurrentProfile().catch(e=>notify('Profile export failed: '+e.message));$('deploymentDetails').onclick=showDeployment;$('closeDeployment').onclick=()=>$('deploymentBackdrop').hidden=true;$('deploymentBackdrop').addEventListener('click',e=>{if(e.target===$('deploymentBackdrop'))$('deploymentBackdrop').hidden=true});$('exportFunction').onclick=()=>exportFunction().catch(e=>notify('Export failed: '+e.message));$('exportAll').onclick=()=>exportAll().catch(e=>notify('Export failed: '+e.message));$('exportProject').onclick=exportProject;$('importProject').onclick=()=>$('fileProject').click();
 $('fileProject').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(data.format==='SC-SMART-DECK-ICON-RECIPE')importLegacyObject(data);else{const result=validateProject(data);if(!confirm('Replace the current Button Studio project with this backup? Export a backup first if you need it.'))return;project=result;paletteRemoval.clear();for(const type of PALETTE_FIELDS)renderPalette(type);migrateNumericLayouts();enforceFontBaseline218();saveProject();selectGroupAndFn('metric_boost','normal');notify('Project restored.')}}catch(e){notify('Import failed: '+e.message)}finally{e.target.value=''}});
 $('fileLegacy').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{importLegacyObject(JSON.parse(await f.text()))}catch(err){notify(err.message)}e.target.value=''});
}
function changeThreshold(field,val){
 const fn=selectedFn();if(fn?.kind!=='metric'||selectedState==='normal'||selectedState==='no_data')return;
 const rules=clone(getRules(fn)),rule=rules.find(x=>x.id===selectedState);if(!rule)return;
 if(field==='value'&&(!Number.isFinite(val)||val<fn.min||val>fn.max)){notify(`Threshold must be a number between ${fn.min} and ${fn.max}.`);syncInspector();return;}
 if(field==='op'&&!['lte','lt','gte','gt'].includes(val))return;
 if(field==='value'&&rules.some(r=>r.id!==rule.id&&r.op===rule.op&&Number(r.value)===val)){notify('This exact comparator and threshold already belong to another band.');syncInspector();return;}
 if(field==='label'&&!String(val).trim()){notify('Band name cannot be blank.');syncInspector();return;}
 rule[field]=val;
 if(!validateRuleOrdering(rules)){notify('Thresholds must progress toward more severe values without overlapping other bands.');syncInspector();return;}
 project.rules[fn.id]=rules;saveProject();
 if(field!=='label'){simSample=stateSample(fn,selectedState);simNoData=false;}
 syncInspector();renderCatalog();notify('Threshold rule saved.');
}
// v2.1 - audited profile footprint and file-based Stream Deck plugin bridge.
function renderDeploymentSummary(){const c=DEPLOYMENT.counts;$('deploymentNote').textContent=`Plugin ${DEPLOYMENT.pluginVersion} · ${c.totalPages} pages · ${c.pluginKeys} Smart Deck keys · ${c.uniqueFunctions} effective functions · ${c.hotkeys} conventional hotkeys`;}
let r5PageFilter='all',r5TypeFilter='all',r5Search='',r5SelectedActionId=null;
function r5ActionPreview(action){
 if(action.profile_image?.sha256)return {image:action.profile_image,description:'Profile-saved PNG'};
 const available=action.effective_state_artwork||{};
 const best=['on','normal','off','unknown','unavailable','no_data',...Object.keys(available)].map(state=>({state,info:available[state]})).find(v=>v.info?.image?.sha256);
 return best?{image:best.info.image,description:'Runtime '+best.state}: {image:null,description:'Generated dynamically'};
}
function r5Image(img,cls){const image=document.createElement('img');image.alt='Original profile image';image.className=cls||'r5-thumb';image.loading='lazy';image.src=ASSETS.r5Exact[img?.sha256]||'';return image;}
function showDeployment(){
 $('deploymentBackdrop').hidden=false;r5SelectedActionId=null;r5PageFilter='all';r5TypeFilter='all';r5Search='';
 const area=$('deploymentContent');area.replaceChildren();
 const summary=document.createElement('p');summary.textContent=`224 audited actions on 22 page manifests: 57 Smart Deck plugin keys, 119 hotkeys, 13 folder entries, and 35 other navigation keys.  All 167 profile-saved PNGs are imported exactly. Plugin-generated images are shown separately from profile artwork.`;
 const controls=document.createElement('div');controls.className='r5-controls';const q=document.createElement('input');q.type='search';q.placeholder='Search page, key, function, or action ID';q.id='r5AuditSearch';
 const page=document.createElement('select');page.id='r5Page';const pages=['all',...new Set(R5_AUDIT.actions.map(x=>x.page))];for(const name of pages){const opt=document.createElement('option');opt.value=name;opt.textContent=name==='all'?'All 22 pages':name;page.append(opt)}
 const kind=document.createElement('select');kind.id='r5Type';for(const [value,label] of [['all','All action types'],['plugin','Smart Deck'],['hotkey','Hotkeys'],['folder','Folders'],['navigation','Navigation']]){const opt=document.createElement('option');opt.value=value;opt.textContent=label;kind.append(opt)}
 controls.append(q,page,kind);const results=document.createElement('div');results.className='r5-results';results.id='r5AuditResults';const detail=document.createElement('section');detail.className='r5-detail';detail.id='r5AuditDetail';
 area.append(summary,controls,results,detail);
 const render=()=>{results.replaceChildren();const filtered=R5_AUDIT.actions.filter(a=>(r5PageFilter==='all'||a.page===r5PageFilter)&&(r5TypeFilter==='all'||a.type===r5TypeFilter)&&(`${a.page} ${a.position} ${a.effective_function||''} ${a.action_id} ${a.name||''} ${(a.title||[]).join(' ')}`).toLowerCase().includes(r5Search));
 const count=document.createElement('p');count.className='r5-result-count';count.textContent=`${filtered.length} of ${R5_AUDIT.actions.length} exact action records`;results.append(count);
 const grid=document.createElement('div');grid.className='r5-grid';for(const a of filtered){const thumb=r5ActionPreview(a),button=document.createElement('button');button.type='button';button.className='r5-key';button.title=a.page+' / '+a.position+' / '+a.action_id;
 if(thumb.image)button.append(r5Image(thumb.image,'r5-thumb'));else{const empty=document.createElement('span');empty.className='r5-empty';empty.textContent='LIVE';button.append(empty)}
 const name=document.createElement('strong');name.textContent=a.type==='plugin'?(a.effective_function||'Unassigned'):((a.title||[]).find(t=>t&&t.trim())||a.name||a.type);
 const line=document.createElement('small');line.textContent=a.page+' · '+a.position+' · '+a.type;
 button.append(name,line);button.onclick=()=>renderR5Action(a);grid.append(button);}results.append(grid);};
 q.oninput=()=>{r5Search=q.value.toLowerCase();render()};page.onchange=()=>{r5PageFilter=page.value;render()};kind.onchange=()=>{r5TypeFilter=kind.value;render()};render();
}
function renderR5Action(a){
 const area=$('r5AuditDetail');area.replaceChildren();
 const head=document.createElement('h3');head.textContent=`${a.page} · key ${a.position} · ${a.type==='plugin'?(a.effective_function||'Plugin action'):(a.title||[]).find(x=>x)||a.name||'Button'}`;area.append(head);
 const metadata=document.createElement('p');metadata.textContent=`Action ID: ${a.action_id}. ${a.type==='plugin'?'The plugin determines the displayed state from live telemetry.':'This image is saved directly in the Auto Pages profile.'}`;area.append(metadata);
 const entries=a.type==='plugin'?Object.entries(a.effective_state_artwork||{}).map(([state,d])=>({state,info:d.image,source:d.source_type})):Object.entries(a.image_states||{}).map(([state,info])=>({state,info,source:'Exact PNG embedded in Stream Deck profile'}));
 const list=document.createElement('div');list.className='r5-state-grid';for(const entry of entries){const item=document.createElement('div');item.className='r5-state-entry';if(entry.info?.sha256)item.append(r5Image(entry.info,'r5-state-preview'));else{const blank=document.createElement('div');blank.className='r5-empty';blank.textContent='Generated live';item.append(blank)}
 const title=document.createElement('strong');title.textContent=entry.state;const note=document.createElement('small');note.textContent=entry.source;item.append(title,note);
 if(entry.info?.sha256){const sha=document.createElement('small');sha.title=entry.info.sha256;sha.textContent='SHA-256: '+entry.info.sha256.slice(0,20)+'…';item.append(sha);
 const use=document.createElement('button');use.type='button';use.className='btn btn-subtle btn-small';use.textContent='Copy exact PNG to editor';use.onclick=()=>{
  const fn=selectedFn();if(fn?.kind==='metric'||fn?.id==='breathable'){notify('Live-readout designs cannot be replaced by a flattened image without losing their data binding. Open the function state in the catalog instead.');return;}
  if(!fn){notify('Select a Studio button state first.');return;}
  draft=cleanup({...draft,mode:'bitmap',imageData:ASSETS.r5Exact[entry.info.sha256],sourceId:'',symbolId:'',r5ActionId:a.action_id,r5OriginalSHA256:entry.info.sha256});dirty=true;commitDesign(false);syncInspector();renderCatalog();scheduleDraw();$('deploymentBackdrop').hidden=true;notify('Original profile PNG copied exactly.  Existing profile and plugin are unchanged.');
 };item.append(use)}list.append(item)}area.append(list);
 const note=document.createElement('p');note.className='microhint';note.textContent='Original image bytes are preserved by SHA-256. Dynamic telemetry values and generated SVGs cannot be proven as one static screenshot without a live reading.';area.append(note);
}
function glyphFor(ch,size){const c=document.createElement('canvas');c.width=256;c.height=160;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#FFF';g.font=`${size}px 'UAV OSD Sans Mono Embedded'`;g.textBaseline='middle';g.textAlign='left';const ax=48,ay=78;g.fillText(ch,ax,ay);const pixels=g.getImageData(0,0,c.width,c.height).data;let x0=256,x1=-1,y0=160,y1=-1;for(let y=0;y<160;y++)for(let x=0;x<256;x++){if(pixels[(y*256+x)*4+3]>0){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}const adv=g.measureText(ch).width;if(x1<0)return {w:0,h:0,dx:0,dy:0,advance:adv,alpha:''};const arr=new Uint8Array((x1-x0+1)*(y1-y0+1));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)arr[(y-y0)*(x1-x0+1)+x-x0]=pixels[(y*256+x)*4+3];let str='';for(let i=0;i<arr.length;i+=8192)str+=String.fromCharCode(...arr.subarray(i,i+8192));return {w:x1-x0+1,h:y1-y0+1,dx:x0-ax,dy:y0-ay,advance:adv,alpha:btoa(str)};}
// Resolve every source used by this particular design before drawing an export.
async function prepareExportImages(fn,d,state){
 const sources=new Set(),add=src=>{if(src)sources.add(src);};
 if(d.mode==='layered')add(ASSETS.editableTextLayers?.[d.layerFunction]?.[d.layerState]?.base);
 else if(d.mode==='bitmap')add(d.imageData);
 else if(d.mode==='original')add(assetSrc(d.sourceId,'button'));
 else if(d.mode==='deployed'){
  add(DEPLOYED_ART[d.deployedArtFunction||fn.id]?.[d.deployedArtState||state]?.src);
  if(fn.kind==='metric')for(const src of Object.values(ASSETS.metricRuntimeShells?.[(d.deployedArtFunction||fn.id).replace(/^metric_/,'')]||{}))add(src);
 }else{
  add(assetSrc(d.symbolId));
  const names=d.borderStyle==='folder'?['border_folder_back','border_folder_foreground']:d.borderStyle==='hollow-thick'?['border_thin','border_hollow_inner']:d.borderStyle==='none'?[]:['border_'+d.borderStyle.replaceAll('-','_')];
  if(d.backgroundTreatment==='striped')names.push('background_stripes');
  if(d.backgroundTreatment==='illuminated')names.push('illum_panel');
  for(const name of names)add(ASSETS.frames[name]?.full);
 }
 await Promise.all([...sources].map(async src=>{const img=loadImage(src);await img.decode();if(!img.naturalWidth)throw Error('Artwork failed: '+fn.id+' / '+state);}));
}
function nativeTransferMeta(fn,d,state){
 const source=d.deployedArtFunction||fn.id,metric=source.replace(/^metric_/,'');
 if(d.mode!=='deployed'||d.valueFontSize!==55||d.valueY!==181||!ASSETS.metricRuntimeShells?.[metric])return null;
 const st=d.deployedArtState||state,rule=getRules(getFunction(source)||fn).find(r=>r.id===st);
 const level=({normal:'normal',caution:'caution',warning:'orange',critical:'critical'})[st]||({'#FEFE00':'caution','#FE7E00':'orange','#FE0000':'critical'})[String(rule?.color||'').toUpperCase()]||'normal';
 const flight=PLUGIN_FLIGHT_METRICS.has(metric);
 return {layout:'native-55',precision:PLUGIN_METRIC_PRECISION[fn.metric]??0,maxLength:flight?6:5,maxWidth:flight&&level==='normal'&&!['hydrogen','boost','altitude','g_force','external_temp','radiation','intoxication','temp','health','hunger','oxygen','thirst'].includes(metric)?250:210};
}
// Four-part Stream Deck version, monotonically increasing across generations in this browser.
// UTC two-second ticks split into day and sub-day components, each within 16-bit bounds.
function nextInstallerVersion(){
 const key='sc-smart-deck-installer-build-v1',epoch=Date.UTC(2026,0,1);
 const last=Math.max(Number(local.get(key))||0,nextInstallerVersion.last||0);
 const tick=Math.max(1,Math.floor((Date.now()-epoch)/2000),last+1);
 if(Math.floor(tick/43200)>65535)throw Error('Installer version range exhausted');
 nextInstallerVersion.last=tick;local.set(key,String(tick));
 return '0.3.'+Math.floor(tick/43200)+'.'+(tick%43200);
}
async function createPluginTransfer(){if(dirty)commitDesign(false);const configured=new Map();for(const [key,d] of Object.entries(effectiveDesigns())){const split=key.lastIndexOf('::');if(split<0)continue;const id=key.slice(0,split),st=key.slice(split+2),fn=getFunction(id);if(!fn||!stateKeys(fn).includes(st)||!CATALOG.some(f=>f.id===id))continue;if(!configured.has(id))configured.set(id,{fn,states:{}});configured.get(id).states[st]=clone(designFor(fn,st));}
 for(const id of [...new Set([...Object.keys(effectiveRules()),...Object.keys(effectiveTemperatures())])]){const fn=getFunction(id);if(fn?.kind==='metric'&&CATALOG.some(x=>x.id===id)){if(!configured.has(id))configured.set(id,{fn,states:{}});const target=configured.get(id);for(const st of stateKeys(fn))if(!target.states[st])target.states[st]=clone(designFor(fn,st));}}
 // Approved atmospheric readout policy is a complete function-family update.
 // Ship it when exporting, even when the user has not individually saved each
 // state. Never override a deliberately customized state in the same function.
 const atmosphere=getFunction('breathable');
 if(atmosphere){if(!configured.has('breathable'))configured.set('breathable',{fn:atmosphere,states:{}});
  const target=configured.get('breathable');
  for(const st of ['on','off','unknown'])if(!target.states[st])target.states[st]=clone(designFor(atmosphere,st));
 }
 if(!configured.size){notify('Plugin transfer needs a saved plugin function/state. Unassigned custom keys can be exported as PNGs, then assigned to your Stream Deck profile.');return;}
 // One global, explicit visual policy for telemetry loss. The whole transferred
 // plugin needs this mapping, not only the function whose art was customized.
 // ON/OFF and thresholds remain selective, but both status defaults are included
 // for all controls so unsaved functions receive the same user-approved semantics.
 for(const fn of CATALOG.filter(fn=>fn.kind==='control')){
  if(!configured.has(fn.id))configured.set(fn.id,{fn,states:{}});
  const entry=configured.get(fn.id);
  for(const status of ['unknown','unavailable'])if(stateKeys(fn).includes(status)&&!entry.states[status])entry.states[status]=clone(designFor(fn,status));
 }
 // Ship-specific transition visuals replace the original generic UPDATE PENDNG
 // bitmap; they use its exact caution-frame geometry with function labels.
 for(const id of ['gear','vtol','transform']){const fn=getFunction(id);if(!fn)continue;if(!configured.has(id))configured.set(id,{fn,states:{}});const item=configured.get(id);if(!item.states.updating)item.states.updating=clone(designFor(fn,'updating'));}

 // Quantum now intentionally uses Hydrogen's five-state severity family.
 // Export these defaults even when the user has not manually saved QT states,
 // so Studio and the rebuilt plugin are never out of sync.
 // Complete metric families are required: no stale runtime fallback can
 // select different threshold artwork from the Studio. In particular, the
 // approved G-force >5 rule differs from the immutable baseline's >=5.
 for(const id of ['metric_quantum','metric_g_force']){
  const fn=getFunction(id);
  if(fn&&!configured.has(id))configured.set(id,{fn,states:{}});
 }
 for(const {fn,states} of configured.values()){
  if(fn.kind==='metric')for(const st of stateKeys(fn))if(!states[st])states[st]=clone(designFor(fn,st));
 }
 await document.fonts.load('34px "UAV OSD Sans Mono Embedded"');const files=[],metadata={format:'SC-BUTTON-STUDIO-PLUGIN-BRIDGE',version:1,studioVersion:'2.2.2',installerVersion:nextInstallerVersion(),pluginVersion:DEPLOYMENT.pluginVersion,sourceProfile:DEPLOYMENT.profileName,created:new Date().toISOString(),functions:[],states:[],profileImages:[]},fonts=new Map();
 for(const [id,{fn,states}] of configured){metadata.functions.push({id,kind:fn.kind,runtime:fn.runtime||id,metric:fn.metric||null,warning:fn.warning||null,digits:fn.digits||0,unit:fn.unit||'',displayUnit:displayUnitFor(fn),displayTransform:isTemperature(fn)?(tempUnit(fn)==='F'?'c_to_f':'identity'):(fn.pluginDisplayTransform||'identity'),rules:fn.kind==='metric'?clone(getRules(fn)):[],rulesCustomized:Object.hasOwn(effectiveRules(),id)});
  for(const [state,d0] of Object.entries(states)){const d=cleanup(d0),dynamic=fn.kind==='metric'&&state!=='no_data'&&['editable','deployed'].includes(d.mode);const copy=clone(d);await prepareExportImages(fn,copy,state);const native=dynamic?nativeTransferMeta(fn,d,state):null;const c=document.createElement('canvas');drawDesign(c,fn,copy,state,null,!!native);const bytes=new Uint8Array(await(await blobForCanvas(c)).arrayBuffer());const filename=`templates/${slug(id)}__${slug(state)}.png`;files.push({name:filename,data:bytes});const record={functionId:id,state,file:filename,dynamic:null};
   // Transfer also carries the exact raw canvas buffer, deflate-compressed by
   // the browser. The local Python bridge can use it directly instead of
   // unfiltering 94 PNGs pixel-by-pixel. Older transfers still use PNG fallback.
   if(typeof CompressionStream==='function'){
    const rgba=c.getContext('2d').getImageData(0,0,288,288).data;
    const deflated=new Uint8Array(await new Response(new Blob([rgba]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    record.rgbaFile=`raw/${slug(id)}__${slug(state)}.z`;
    files.push({name:record.rgbaFile,data:deflated});
   }
   if(dynamic){const pattern='{{value}}';record.dynamic={pattern,lineIndex:0,lineCount:1,textY:d.valueY,fontSize:d.valueFontSize,lineSpacing:1,tracking:0,color:d.interiorColor,...(native||{layout:'scaled-mask-v1',advance:ASSETS.metricGlyphs.advance})};if(!fonts.has(d.valueFontSize))fonts.set(d.valueFontSize,new Set());const chars=fonts.get(d.valueFontSize);for(const ch of '0123456789.-+%° Fm/s')chars.add(ch);for(const ch of pattern.replace(/\{\{value\}\}|\{\{unit\}\}/g,''))chars.add(ch);// No unit symbols are baked into live button typography.
   }metadata.states.push(record);
  }
 }
 // Apply conventional artwork to the exact mapped slots in a new bundled profile.
 for(const [key] of Object.entries(effectiveDesigns())){
  const [id,state]=key.split('::'),fn=getFunction(id);
  if(fn?.kind!=='profile'||state!=='default')continue;
  const d=cleanup(designFor(fn,state));await prepareExportImages(fn,d,state);
  const c=document.createElement('canvas');drawDesign(c,fn,d,state,null);
  const file='profile-images/'+id+'.png';
  files.push({name:file,data:new Uint8Array(await(await blobForCanvas(c)).arrayBuffer())});
  metadata.profileImages.push({id,file});
 }
 const atlas={};for(const [size] of fonts){atlas[String(size)]={};for(const [ch,g] of Object.entries(ASSETS.metricGlyphs.glyphs)){const advance=ch==='.'?14:ASSETS.metricGlyphs.advance;atlas[String(size)][ch]={w:g.w,h:55,dx:(advance-g.w)/2,dy:-27.5,advance,alpha:g.alpha};}}
 files.push({name:'bridge.json',data:JSON.stringify(metadata,null,2)},{name:'glyph-atlas.json',data:JSON.stringify(atlas)},{name:'README.txt',data:`SC Button Studio 2.2.2 -> Smart Deck plugin v${DEPLOYMENT.pluginVersion}\n\nThis transfer bundle is read by the v2.1 Python bridge (standard library only). It contains explicitly saved state designs plus the shared UNKNOWN/UNAVAILABLE visual defaults for all telemetry controls, user-modified threshold rules, static PNGs and font-derived numeric glyph masks. All ON/OFF artwork and game hotkeys are unchanged.\n\nUse: python apply_button_studio.py --plugin com.jbj.sc-smart-deck.streamDeckPlugin --studio <this-transfer.zip> --out SC-Smart-Deck-Custom.streamDeckPlugin\n\nThe output is a new installation package, not an in-place mutation of Stream Deck or your profile. Back up the installed plugin before replacing it.\n`});return {blob:zipPack(files),files,metadata,atlas,states:metadata.states.length,functions:metadata.functions.length};
}
// No server, manual transfer or Python installation on the user's machine.
async function exportPluginBridge(){
 const button=$('exportBridge');
 if(button.disabled||$('exportProfile').disabled)return;
 const label=button.textContent;
 button.disabled=true;button.textContent='Generating…';
 notify('Generating plugin…');
 try{
  const transfer=await createPluginTransfer();
  if(!transfer)return;
  const installer=await generateBrowserInstaller(transfer);
  download(installer,'SC-Smart-Deck-v'+transfer.metadata.installerVersion+'-Button-Studio.streamDeckPlugin');
  notify(`Plugin generated: ${transfer.states} states across ${transfer.functions} functions; ${transfer.metadata.profileImages.length} profile images.`);
 }finally{button.disabled=false;button.textContent=label;}
}
async function exportCurrentProfile(){
 const button=$('exportProfile');if(button.disabled||$('exportBridge').disabled)return;
 const label=button.textContent;button.disabled=true;button.textContent='Generating…';
 try{
  if(dirty)commitDesign(false);
  const files=[],metadata={profileImages:[]};
  await document.fonts.load('34px "UAV OSD Sans Mono Embedded"');
  for(const [key] of Object.entries(effectiveDesigns())){
   const [id,state]=key.split('::'),fn=getFunction(id);
   if(fn?.kind!=='profile'||state!=='default')continue;
   const d=cleanup(designFor(fn,state));await prepareExportImages(fn,d,state);
   const c=document.createElement('canvas');drawDesign(c,fn,d,state,null);
   const file='profile-images/'+id+'.png';
   files.push({name:file,data:new Uint8Array(await(await blobForCanvas(c)).arrayBuffer())});
   metadata.profileImages.push({id,file});
  }
  const base=JSON.parse(document.getElementById('dataPluginBase').textContent);
  const data=await buildBrowserProfile(base.profile,metadata,new Map(files.map(x=>[x.name,x.data])));
  download(data,'Star Citizen - Auto Pages.streamDeckProfile');
  notify('Profile exported. Back up your installed profile before importing.');
 }finally{button.disabled=false;button.textContent=label;}
}
function migrateNumericLayouts(){
 // Earlier versions rendered the numeric value as a second title line at the
 // wrong baseline (42px at y=170). Only migrate that exact known-bad preset;
 // keep genuinely customized title coordinates intact.
 if(project.numericLayout214)return;
 for(const [key,d] of Object.entries(project.designs)){
  const fn=getFunction(key.split('::')[0]);if(fn?.kind!=='metric'||!d||typeof d!=='object')continue;
  d.valueFontSize=d.valueFontSize??55;d.valueY=d.valueY??181;
  if(typeof d.text==='string')d.text=d.text.replace(/\{\{value\}\}\s*(?:%|°[CF]|m\/s|m|g)/g,'{{value}}').replace(/\{\{unit\}\}/g,'');
  if(Number(d.fontSize)===42&&Number(d.textY)===170){d.fontSize=EDITABLE_LABEL_FONT_PX;d.textY=98;}
 }
 project.numericLayout214=true;saveProject();
}
function enforceFontBaseline218(){
 // Saved v2.1.7 settings intentionally migrate to 34px once.
 // Original flattened PNG artwork cannot have its baked-in letters resized.
 if(project.fontBaseline218)return;
 for(const d of Object.values(project.designs||{}))if(d&&typeof d==='object')d.fontSize=EDITABLE_LABEL_FONT_PX;
 for(const item of project.legacy||[])if(item?.design)item.design.fontSize=EDITABLE_LABEL_FONT_PX;
 project.fontBaseline218=true;saveProject();
}
function initial(){$('exportBridge').title='Generate a new Stream Deck installer directly in your browser; does not install it.';renderDeploymentSummary();migrateNumericLayouts();migrateSavedLegacy();enforceFontBaseline218();updateCounts();wire();const fn=getFunction(selectedFunction);if(fn?.kind==='metric')selectState(selectedFunction,'caution');else selectState('gear','on');document.fonts.load('34px "UAV OSD Sans Mono Embedded"').then(scheduleDraw).catch(()=>notify('Exact UAV OSD Sans Mono font could not load.'));}
initial();
