import json,zipfile,base64,re,hashlib, pathlib, copy
R=pathlib.Path('/mnt/data/sc-icon-studio-v2'); L=R/'legacy/source'; O=R/'src'
original=json.load(open(L/'embedded-assets-v1.3.6.json'))
button_meta=json.load(open(L/'button-metadata.json')); icon_meta=json.load(open(L/'icon_mask_metadata.json'))
source_index=json.load(open(L/'source-index.json'))
archive=zipfile.ZipFile(L/'asset_archive_v132.zip')
colors={'white','blue','green','red','orange','yellow','purple'}
def norm(p):return '/'.join(s for i,s in enumerate(p.split('/')) if i<2 or s.lower() not in colors).lower()
canonical={}
for p in source_index:
 n=norm(p)
 if n not in canonical or '/white/' in p.lower():canonical[n]=p
buttons={};icons={};entries=[]
for key,source in canonical.items():
 try:
  raw=archive.read(source)
 except KeyError:
  # zip uses canonical selected entries, with exact capitalization maybe from metadata
  cand=[n for n in archive.namelist() if norm(n)==key and not n.startswith('__')]
  if not cand:continue
  source=cand[0];raw=archive.read(source)
 buttons[key]='data:image/png;base64,'+base64.b64encode(raw).decode()
 info=icon_meta.get(key,{})
 ico=info.get('iconPath')
 if ico:
  try:icons[key]='data:image/png;base64,'+base64.b64encode(archive.read(ico)).decode()
  except KeyError: pass
 meta=button_meta.get(key,{})
 name=re.sub(r'[-_.]+',' ',source.rsplit('/',1)[-1].removesuffix('.png')).strip()
 entries.append({'id':key,'name':name,'source':source,'category':source.split('/')[1] if len(source.split('/'))>1 else 'Other','text':meta.get('label',''),'confidence':meta.get('confidence','unknown'),'hasSymbol':meta.get('hasSymbol',False),'isolation':info.get('isolation','unclassified'),'buttonStyle':meta.get('borderStyle','thin'),'buttonColor':meta.get('borderColor','#FFFFFF'),'symbolColor':meta.get('interiorColor','#FFFFFF'),'textY':meta.get('textY',210),'fontSize':meta.get('size',34),'symbolCut':meta.get('symbolCut',155),'sourceEdgeTouching':info.get('sourceEdgeTouching',False)})
print('assets',len(entries),len(buttons),len(icons));assert len(entries)==823
# Actual plugin v0.2.8 catalog: FUNCTION_META, METRICS, WARNINGS, and breathable, preserving runtime IDs.
functions='''gear|Landing gear|Flight controls|N|DOWN|UP
lights|Exterior lights|Ship systems|L|ON|OFF
vtol|VTOL configuration|Flight controls|K|DEPLOYED|RETRACTED
transform|Ship transformation / wings|Flight controls|'|DEPLOYED|RETRACTED
master_nav|Master mode (NAV / SCM)|Flight controls|B|NAV|SCM
decoupled|Decoupled flight|Flight assistance|C|DECOUPLED|COUPLED
gsafe|G-Safe|Flight assistance|/|ON|OFF
esp|ESP|Flight assistance|.|ON|OFF
cruise|Cruise control|Flight assistance||ON|OFF
proximity|Proximity assist|Flight assistance||ON|OFF
advanced_hud|Advanced HUD|Flight assistance||ON|OFF
night_vision|Flight light amplification|Flight assistance||ON|OFF
doors_closed|All doors|Ship systems|;|CLOSED|OPEN
doors_locked|Door locks|Ship systems|Alt+[|LOCKED|UNLOCKED
port_locks|Port locks (keyboard only)|Ship systems|Alt+'|LOCKED|UNLOCKED
power_main|Ship main power|Ship systems|U|ON|OFF
power_engines|Engine power|Ship systems|I|ON|OFF
power_shields|Shield power|Ship systems|O|ON|OFF
power_weapons|Weapon power|Ship systems|P|ON|OFF
power_coolers|Cooler power|Ship systems||ON|OFF
power_life|Life support|Ship systems||ON|OFF
power_gravity|Gravity generators|Ship systems||ON|OFF
power_sensors|Sensors|Ship systems||ON|OFF
speed_limiter|Speed limiter|Flight assistance||ON|OFF
gravity_comp|Gravity compensation|Flight assistance||ON|OFF
landing_proximity|Landing proximity assist|Flight assistance||ON|OFF
stability|Flight stability|Flight assistance||ON|OFF
ifcs_core|IFCS core|Flight assistance||ON|OFF
wind_comp|Wind compensation|Flight assistance||ON|OFF
command_behaviour|IFCS command behaviour|Flight assistance||ON|OFF
spacebrake_boost|Space brake enables boost|Flight assistance||ON|OFF
hud_scm|Advanced HUD (SCM setting)|Flight assistance||ON|OFF
hud_nav|Advanced HUD (NAV setting)|Flight assistance||ON|OFF
hud_labels|Advanced HUD labels|Flight assistance||ON|OFF
course_prediction|Course prediction|Flight assistance||ON|OFF
gsafe_boost|G-Safe disabled by boost|Flight assistance||ON|OFF
context|Current gameplay context|Context||LIVE|NO DATA
ship_identity|Current ship|Context||LIVE|NO DATA
context_switch|Auto context test profile|Context||ARMED|PAUSED
staggered_fire|Staggered fire|Weapons||ON|OFF
gimbals_locked|Gimbals locked|Weapons||LOCKED|UNLOCKED
precision_lines|Precision lines|Weapons||ON|OFF
magnified_ui|Magnified weapons UI|Weapons||ON|OFF
lag_pips|Lag pips|Weapons||ON|OFF
single_pips|Single pips|Weapons||ON|OFF
fading_pips|Fading pips|Weapons||ON|OFF
convergence|Fallback convergence distance|Weapons||ON|OFF
turret_light|Turret light amplification|Weapons||ON|OFF
power_emitters|Shield emitters|Ship systems||ON|OFF'''
def short_label(s):
 s=s.replace(' (keyboard only)','').replace(' / ',' ').replace(' (SCM setting)','').replace(' (NAV setting)','')
 shorts={'gear':'GEAR','lights':'LIGHTS','vtol':'VTOL','transform':'WINGS','master_nav':'MODE','decoupled':'CPLD','gsafe':'G-SAFE','esp':'ESP','doors_closed':'DOORS','doors_locked':'LOCKS','port_locks':'PORTS','power_main':'POWER','power_engines':'ENGINES','power_shields':'SHIELDS','power_weapons':'WEAPONS','context':'CONTEXT','ship_identity':'SHIP','context_switch':'AUTO CTX'}
 return s.upper().replace(' ','\n',1) if len(s)>9 else s.upper()
catalog=[]
for line in functions.splitlines():
 id,label,group,key,on,off=line.split('|')
 kind='context' if id in ['context','ship_identity'] else 'routing' if id=='context_switch' else 'control'
 catalog.append({'id':id,'name':label,'group':group,'kind':kind,'hotkey':key,'on':on,'off':off,'displayOnly':kind in ['context','routing'],'telemetry':'keyboard-only' if id=='port_locks' else 'conditional','text':{'gear':'GEAR\nTOGL','lights':'LIGHTS','master_nav':'MASTER\nMODE','transform':'WINGS','power_main':'POWER','context':'CONTEXT','ship_identity':'SHIP','context_switch':'AUTO\nCONTEXT'}.get(id,short_label(label)),'states':['on','off','updating','unknown','unavailable'] if id in ['gear','vtol','transform'] else ['live','no_data'] if kind=='context' else ['armed','paused','unknown'] if kind=='routing' else ['on','off','unknown','unavailable']})
metric_list='''pressure|Atmospheric pressure (raw)|Environment|raw|2|0|100
external_temp|External temperature|Environment|°C|1|-100|150
radiation|Radiation (raw)|Environment|raw|2|0|100
gravity|Gravity (raw)|Environment|raw|2|0|30
intoxication|Intoxication (raw)|Character|raw|0|0|100
g_force|G-force (raw)|Flight instruments|raw|1|0|12
atmo_density|Atmospheric density (raw)|Flight instruments|raw|2|0|5
speed|Speed|Flight instruments|m/s|0|0|1500
hydrogen|Hydrogen fuel|Flight instruments|%|0|0|100
quantum|Quantum fuel|Flight instruments|%|0|0|100
boost|Boost reserves|Flight instruments|%|0|0|100
altitude|Altitude|Flight instruments|m|0|0|25000
radar_altitude|Radar altitude|Flight instruments|m|0|0|5000
vertical_speed|Vertical speed|Flight instruments|m/s|1|-150|150
heading|Heading (raw)|Flight instruments|raw|1|0|360
health|Health|Character|%|0|0|100
oxygen|Oxygen|Character|%|0|0|100
hunger|Nutrition|Character|%|0|0|100
thirst|Hydration|Character|%|0|0|100
heart|Heart rate|Character|BPM|0|20|200
temp|Body temperature|Character|°C|1|30|44
decoys|Decoy count|Weapons||0|0|64
noise|Noise count|Weapons||0|0|64'''
thresholds={
 'boost':[{'id':'caution','label':'Caution','op':'lte','value':50,'color':'#FEFE00','border':'thick'},{'id':'critical','label':'Critical','op':'lte','value':25,'color':'#FE0000','border':'thick'}],
 'altitude':[{'id':'caution','label':'Low altitude','op':'lte','value':2500,'color':'#FEFE00','border':'thick'},{'id':'critical','label':'Critical altitude','op':'lte','value':1000,'color':'#FE0000','border':'thick'}],
 'g_force':[{'id':'caution','label':'High G','op':'gt','value':3.5,'color':'#FEFE00','border':'thick'},{'id':'critical','label':'Critical G','op':'gt','value':5,'color':'#FE0000','border':'thick'}],
 'hydrogen':[{'id':'caution','label':'Low fuel','op':'lte','value':75,'color':'#FEFE00','border':'thick'},{'id':'warning','label':'Very low fuel','op':'lte','value':50,'color':'#FE7E00','border':'thick'},{'id':'critical','label':'Critical fuel','op':'lte','value':25,'color':'#FE0000','border':'thick'}]
}
thresholds['quantum']=copy.deepcopy(thresholds['hydrogen'])
metric_titles={'g_force':'G FORC','atmo_density':'DENSITY','hydrogen':'H2 FUEL','quantum':'QT FUEL','boost':'BOOST','altitude':'ALT','radar_altitude':'RAD ALT','vertical_speed':'VERT SPD','heading':'HEADING','health':'HEALTH','oxygen':'O2','hunger':'FOOD','thirst':'H2O','heart':'HEART','temp':'TEMP','decoys':'DECOYS','noise':'NOISE','intoxication':'DRUGS','radiation':'RAD','pressure':'PRESS','external_temp':'EXT TEMP','gravity':'GRAVITY','speed':'SPEED'}
for line in metric_list.splitlines():
 id,label,group,unit,digits,minv,maxv=line.split('|');t=metric_titles[id]
 catalog.append({'id':'metric_'+id,'runtime':'metric','metric':id,'name':label,'group':group,'kind':'metric','unit':unit,'digits':int(digits),'min':float(minv),'max':float(maxv),'hotkey':'','displayOnly':True,'text':t,'states':['normal']+[a['id'] for a in thresholds.get(id,[])]+['no_data'],'thresholds':thresholds.get(id,[]),'telemetry':'conditional'})
warning_names={'pwr':'Power warning','wpn':'Weapons warning','thr':'Thruster warning','shld':'Shield warning','cool':'Cooling warning','qdrv':'Quantum drive status','radr':'Radar warning','prox':'Proximity warning','hit':'Hit indicator','misl':'Missile warning'}
for id,label in warning_names.items():
 catalog.append({'id':'warning_'+id,'runtime':'annunciator','warning':id,'name':label,'group':'Warnings','kind':'warning','hotkey':'','displayOnly':True,'text':label.split()[0].upper(),'states':['nominal','off','minor_flash','minor','major_flash','major','no_data'],'telemetry':'conditional'})
catalog.append({'id':'breathable','name':'Breathable atmosphere','group':'Environment','kind':'control','hotkey':'','displayOnly':True,'text':'ATMOS','on':'BREATHABLE','off':'UNBREATHABLE','states':['on','off','unknown'],'telemetry':'conditional'})
assert len(catalog)==83,len(catalog)
# Stable identities are runtime IDs and not tile/recipe filenames.
(O/'catalog.json').write_text(json.dumps(catalog,separators=(',',':'),ensure_ascii=False))
(O/'artwork-manifest.json').write_text(json.dumps(entries,separators=(',',':'),ensure_ascii=False))
(O/'assets.json').write_text(json.dumps({'frames':original,'buttons':buttons,'icons':icons},separators=(',',':')))
print('catalog',len(catalog),'data size',[(f.name,f.stat().st_size) for f in O.glob('*.json')])
