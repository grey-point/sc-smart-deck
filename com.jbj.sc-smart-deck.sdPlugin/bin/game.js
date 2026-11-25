import http2 from 'node:http2';
import {StableContext,humanShipName,METRICS,numericReading,annunciatorReading,WEAPON_FIELDS,weaponState,atmosphereState} from './features.js';
import {SchemaCache} from './schema-cache.js';
import { GrpcDecoder, grpcFrame, nested, numberAt, fields } from './proto.js';
import { readState, FUNCTION_META, actorContext, shipIdentity, recommendedContext } from './state.js';

import { BASELINE, inspectSection, schemaCapabilities, readInstalledSchema } from './live-schema.js';

const ENDPOINT = 'http://127.0.0.1:2942';
const SERVICE = '/sc.game.telemetry.v1.GameTelemetryService/';
const FRESH_MS = 3000;
const SILENCE_MS = 10000;

function requestHeaders(method) {
  return { ':method': 'POST', ':path': SERVICE + method, 'content-type': 'application/grpc', 'te': 'trailers' };
}

/** Stream only listens on loopback. A missing game or 4.x API never crashes the plugin. */
export class GameTelemetry {
  constructor(onUpdate, log = () => {}, endpoint = ENDPOINT) {
    this.endpoint = endpoint;
    this.onUpdate = onUpdate;
    this.log = log;
    this.sections = new Map();
    this.schema=BASELINE;
    this.schemaStatus='Reference schema; installed executable not inspected';
    this.schemaBusy=false;
    this.contextFilter=new StableContext();
    this.schemaCache=new SchemaCache();
    this.schemaCheckAt=0;
    if(process.env.NODE_ENV!=='test')void this.restoreSchema();
    this.history = [];
    this.lastSample = null;
    this.active = true;
    this.session = null;
    this.req = null;
    this.retryTimer = null;
    this.lastFrameAt = 0;
    this.watchdog = setInterval(() => this.checkFreshness(), 500);
    this.open();
  }

  section(name) {
    const value = this.sections.get(name);
    return value && Date.now() - value.at < FRESH_MS ? value.bytes : undefined;
  }

  rawContext(){return actorContext(this.section('actor'));}
  context(){return this.contextFilter.update(this.rawContext());}
  ship(){const ship=shipIdentity(this.section('vehicle'),this.section('actor'));return ship?{...ship,displayName:humanShipName(ship),name:humanShipName(ship)}:null;}
  metric(id){const m=METRICS[id];if(!m)return null;if(m.section!=='actor'&&!['pilot','gunner','crew','seated'].includes(this.rawContext()))return null;return numericReading(id,this.section(m.section));}
  warning(id){return this.ship()?annunciatorReading(id,this.section('vehicle')):null;}
  state(id) {
    if(id==='breathable')return atmosphereState(this.section('actor'));
    if(id==='context')return this.context()==='unknown'?'unknown':'on';
    if(id==='ship_identity')return this.ship()?'on':'unknown';
    if(Object.hasOwn(WEAPON_FIELDS,id))return ['pilot','gunner'].includes(this.rawContext())?weaponState(id,this.section('weapons')):'unknown';
    if(id==='turret_light'){const b=this.section('turret');return this.rawContext()==='gunner'&&b?numberAt(b,1,0)===1?'on':'off':'unknown';}
    return readState(id, this.section('vehicle'), this.section('actor'));
  }
  async restoreSchema(){
    if(this.schemaBusy)return;
    this.schemaBusy=true;
    try{const cached=await this.schemaCache.restore();if(cached){this.schema=cached;this.schemaStatus='Installed LIVE schema restored from cache';}}
    catch{}finally{this.schemaBusy=false;this.onUpdate();}
  }
  async inspectInstalled(exe){
    if(this.schemaBusy)return;
    this.schemaBusy=true;this.schemaStatus='Inspecting installed LIVE schema';
    try{this.schema=await this.schemaCache.inspect(exe);this.schemaStatus='Installed LIVE schema validated against runtime field mappings';}
    catch(e){this.schema=BASELINE;this.schemaStatus='Installed schema not loaded: '+(e.code?'File access failed ('+e.code+')':String(e.message).replace(/[\r\n]/g,' ').slice(0,180));}
    finally{this.schemaBusy=false;this.onUpdate();}
  }

  /** Small, read-only LIVE diagnostic snapshot.  Never guesses missing state.
   * This deliberately excludes player identity and all other game telemetry.
   * Values are raw protobuf enum numbers, not UI state interpretations. */
  diagnostics() {
    const now = Date.now();
    const vehicleSection = this.sections.get('vehicle');
    const actorSection = this.sections.get('actor');
    const fresh = record => !!record && now - record.at < FRESH_MS;
    const vehicleFrame = fresh(vehicleSection) ? vehicleSection.bytes : undefined;
    const vehicle = nested(vehicleFrame, 2);
    const flightState = nested(vehicle, 8, 1);
    const master = nested(vehicle, 12);
    const settings = nested(vehicle, 8, 2);
    const coupled = nested(settings, 1);
    const power = nested(vehicle, 9);
    const doors = nested(vehicle, 6);
    const actorState = nested(this.section('actor'), 2);
    // Inspect the actual wire layout without exposing strings, identity, coordinates or raw bytes.
    const layout = buffer => buffer ? Object.fromEntries([...fields(buffer)].slice(0, 64).map(([id, entries]) => [id, entries.slice(0, 4).map(e => e.wire === 0 ? {wire:0, value:e.value.toString()} : {wire:e.wire, bytes:e.value.length})])) : null;
    const numeric = (buffer, field) => numberAt(buffer, field) ?? null;
    return {
      vehicle: fresh(vehicleSection) ? 'fresh' : vehicleSection ? 'stale' : 'absent',
      actor: fresh(actorSection) ? 'fresh' : actorSection ? 'stale' : 'absent',
      flightStatePresent: !!flightState,
      masterModePresent: !!master,
      landingGearRaw: numeric(flightState, 2),
      vtolRaw: numeric(flightState, 3),
      transformationRaw: numeric(flightState, 4),
      masterModeRaw: numeric(master, 1),
      // Include selected interpreted results for quick comparison with the UI.
      transformationState: this.state('transform'),
      masterModeState: this.state('master_nav'),
      coupledPresent: !!coupled,
      coupledEnabledRaw: numeric(coupled, 1),
      coupledActiveRaw: numeric(coupled, 2),
      decoupledState: this.state('decoupled'),
      actorLocomotionRaw: numeric(actorState, 1),
      states: {...Object.fromEntries(Object.keys(FUNCTION_META).map(id => [id, this.state(id)])),breathable:this.state('breathable')},
      wireLayout: { vehicle: layout(vehicle), flight: layout(nested(vehicle,8)), flightState: layout(flightState), flightSettings: layout(settings), coupled: layout(coupled), masterMode: layout(master), doors: layout(doors), power: layout(power) },
      recentChanges: this.history.slice(),
      rawContext:this.rawContext(), context: this.context(), recommendedContext: recommendedContext(this.context()), ship: this.ship(),
      actorCrewRoleRaw: numeric(actorState,2),
      schema: {source:this.schema.source,status:this.schemaStatus,busy:this.schemaBusy,capabilities:schemaCapabilities(this.schema)},
      explorer: ['vehicle','actor','weapons','turret','events','force_feedback'].flatMap(name=>inspectSection(this.schema,name,this.section(name))),
    };
  }

  recordDiagnosticChange() {
    const vehicle = nested(this.section('vehicle'), 2);
    if (!vehicle && !this.section('actor')) return;
    const flight = nested(vehicle, 8, 1);
    const coupled = nested(vehicle, 8, 2, 1);
    const master = nested(vehicle, 12);
    const raw = (b,f) => numberAt(b,f) ?? null;
    const sample = { rawContext:this.rawContext(), context:this.context(), ship:this.ship()?.key??null, states:{...Object.fromEntries(Object.keys(FUNCTION_META).map(id=>[id,this.state(id)])),breathable:this.state('breathable')}, masterPresent: !!master, masterRaw: raw(master,1), masterState: this.state('master_nav'),
      transformRaw: raw(flight,4), transformState: this.state('transform'),
      coupledPresent: !!coupled, coupledEnabled: raw(coupled,1), coupledActive: raw(coupled,2), decoupledState: this.state('decoupled') };
    const signature = JSON.stringify(sample);
    if (signature === this.lastSample) return;
    this.lastSample = signature;
    this.history.push({ at: new Date().toISOString(), ...sample });
    if (this.history.length > 32) this.history.shift();
  }

  checkFreshness() {
    if(Date.now()-this.schemaCheckAt>60000&&!this.schemaBusy&&this.schemaCache.current){this.schemaCheckAt=Date.now();void this.schemaCache.isCurrent().then(ok=>{if(!ok){this.schema=BASELINE;this.schemaStatus='LIVE executable changed; inspect installed protocol again';this.schemaCache.current=null;this.onUpdate();}}).catch(()=>{});}
    this.recordDiagnosticChange();
    this.onUpdate();
    if (this.session && Date.now() - this.lastFrameAt > SILENCE_MS) this.restart();
  }

  open() {
    if (!this.active) return;
    this.lastFrameAt = Date.now();
    let ended = false;
    const done = () => {
      if (ended) return;
      ended = true;
      this.session?.destroy();
      this.sections.clear();
      this.onUpdate();
      this.session = null;
      this.req = null;
      if (this.active && !this.retryTimer) {
        this.retryTimer = setTimeout(() => { this.retryTimer = null; this.open(); }, 2500);
      }
    };
    try {
      const session = http2.connect(this.endpoint);
      this.session = session;
      session.on('error', () => done());
      session.on('close', done);
      const req = session.request(requestHeaders('TelemetryStream'));
      this.req = req;
      const decoder = new GrpcDecoder((bytes) => {
        try {
          this.lastFrameAt = Date.now();
          // The game sends sections separately, so retain each section until stale.
          for (const [field, name] of [[3, 'vehicle'], [4,'weapons'], [5,'events'], [6, 'actor'], [7,'force_feedback'], [8,'turret']]) {
            const section = nested(bytes, field);
            if (section) this.sections.set(name, { bytes: section, at: Date.now() });
          }
          this.recordDiagnosticChange();
          this.onUpdate();
        } catch (err) { this.log(`Malformed telemetry frame: ${err.message}`); }
      });
      req.on('data', (data) => { try { decoder.push(data); } catch (err) { this.log(err.message); done(); } });
      req.on('error', done);
      req.on('end', done);
      req.on('close', done);
      req.end(grpcFrame());
    } catch (err) { this.log(`Telemetry connection: ${err.message}`); done(); }
  }

  restart() { this.session?.destroy(); }

  close() {
    this.active = false;
    clearInterval(this.watchdog);
    clearTimeout(this.retryTimer);
    this.req?.close();
    this.session?.destroy();
  }
}
