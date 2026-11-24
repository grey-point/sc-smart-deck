import http2 from 'node:http2';
import { GrpcDecoder, grpcFrame, nested, numberAt } from './proto.js';
import { readState } from './state.js';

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

  state(id) { return readState(id, this.section('vehicle'), this.section('actor')); }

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
    };
  }

  checkFreshness() {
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
          for (const [field, name] of [[3, 'vehicle'], [6, 'actor']]) {
            const section = nested(bytes, field);
            if (section) this.sections.set(name, { bytes: section, at: Date.now() });
          }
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
