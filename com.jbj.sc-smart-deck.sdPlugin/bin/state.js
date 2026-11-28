import { nested, numberAt, stringAt } from './proto.js';

/**
 * LIVE-first catalog.  Default hotkeys come from the user's exported Star Citizen
 * Stream Deck profile (not presumed factory binds).  Empty hotkey = display-only
 * until explicitly configured.  No API action is sent on LIVE.
 *
 * 'on' and 'off' are technical states; associated default icons may depict the
 * *next action*, as in the owner's current icon library.
 */
export const FUNCTION_META = Object.freeze({
  gear:          { label: 'Landing gear', group: 'Flight', hotkey: 'N', on: 'DOWN', off: 'UP' },
  lights:        { label: 'Exterior lights', group: 'Flight', hotkey: 'L', on: 'ON', off: 'OFF' },
  vtol:          { label: 'VTOL configuration', group: 'Flight', hotkey: 'K', on: 'DEPLOYED', off: 'RETRACTED' },
  transform:     { label: 'Ship transformation / wings', group: 'Flight', hotkey: "'", on: 'DEPLOYED', off: 'RETRACTED' },
  master_nav:    { label: 'Master mode (NAV / SCM)', group: 'Flight', hotkey: 'B', holdMs: 550, on: 'NAV', off: 'SCM' },
  decoupled:     { label: 'Decoupled flight', group: 'IFCS', hotkey: 'C', on: 'DECOUPLED', off: 'COUPLED' },
  gsafe:         { label: 'G-Safe', group: 'IFCS', hotkey: '/', on: 'ON', off: 'OFF' },
  esp:           { label: 'ESP', group: 'IFCS', hotkey: '.', on: 'ON', off: 'OFF' },
  cruise:        { label: 'Cruise control', group: 'IFCS', hotkey: '', on: 'ON', off: 'OFF' },
  proximity:     { label: 'Proximity assist', group: 'IFCS', hotkey: '', on: 'ON', off: 'OFF' },
  advanced_hud:  { label: 'Advanced HUD', group: 'IFCS', hotkey: '', on: 'ON', off: 'OFF' },
  night_vision:  { label: 'Flight light amplification', group: 'IFCS', hotkey: '', on: 'ON', off: 'OFF' },
  doors_closed:  { label: 'All doors', group: 'Ship', hotkey: ';', on: 'CLOSED', off: 'OPEN' },
  doors_locked:  { label: 'Door locks', group: 'Ship', hotkey: 'Alt+[', on: 'LOCKED', off: 'UNLOCKED' },
  port_locks:    { label: 'Port locks (keyboard only)', group: 'Ship', hotkey: "Alt+'", on: 'LOCKED', off: 'UNLOCKED', readOnlyTelemetry: true },
  power_main:    { label: 'Ship main power', group: 'Power', hotkey: 'U', on: 'ON', off: 'OFF' },
  power_engines: { label: 'Engine power', group: 'Power', hotkey: 'I', on: 'ON', off: 'OFF' },
  power_shields: { label: 'Shield power', group: 'Power', hotkey: 'O', on: 'ON', off: 'OFF' },
  power_weapons: { label: 'Weapon power', group: 'Power', hotkey: 'P', on: 'ON', off: 'OFF' },
  power_coolers: { label: 'Cooler power (indicator)', group: 'Power', hotkey: '', on: 'ON', off: 'OFF' },
  power_life:    { label: 'Life support (indicator)', group: 'Power', hotkey: '', on: 'ON', off: 'OFF' },
  power_gravity: { label: 'Gravity generators (indicator)', group: 'Power', hotkey: '', on: 'ON', off: 'OFF' },
  power_sensors: { label: 'Radar (sensor power indicator)', group: 'Power', hotkey: '', on: 'ON', off: 'OFF' },
  speed_limiter: {"label":"Speed limiter","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  gravity_comp: {"label":"Gravity compensation","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  landing_proximity: {"label":"Landing proximity assist","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  stability: {"label":"Flight stability","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  ifcs_core: {"label":"IFCS core","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  wind_comp: {"label":"Wind compensation","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  command_behaviour: {"label":"IFCS command behaviour","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  spacebrake_boost: {"label":"Space brake enables boost","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  hud_scm: {"label":"Advanced HUD (SCM setting)","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  hud_nav: {"label":"Advanced HUD (NAV setting)","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  hud_labels: {"label":"Advanced HUD labels","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  course_prediction: {"label":"Course prediction","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  gsafe_boost: {"label":"G-Safe disabled by boost","group":"IFCS","hotkey":"","on":"ON","off":"OFF"},
  context: {"label":"Current gameplay context","group":"Context","hotkey":"","on":"ON","off":"OFF","displayOnly":true},
  ship_identity: {"label":"Current ship","group":"Context","hotkey":"","on":"ON","off":"OFF","displayOnly":true},
  context_switch: {"label":"Auto context test profile","group":"Context","hotkey":"","on":"ARMED","off":"PAUSED","displayOnly":true},
  metric: {"label":"Numeric telemetry display","group":"Instruments","hotkey":"","on":"LIVE","off":"NO DATA","displayOnly":true},
  annunciator: {"label":"Ship warning indicator","group":"Instruments","hotkey":"","on":"LIVE","off":"NO DATA","displayOnly":true},
  staggered_fire: {"label":"Staggered fire","group":"Weapons","hotkey":"","on":"ON","off":"OFF"},
  gimbals_locked: {"label":"Gimbals locked","group":"Weapons","hotkey":"","on":"LOCKED","off":"UNLOCKED"},
  precision_lines: {"label":"Precision lines","group":"Weapons","hotkey":"","on":"ON","off":"OFF"},
  magnified_ui: {"label":"Magnified weapons UI","group":"Weapons","hotkey":"","on":"ON","off":"OFF"},
  lag_pips: {"label":"Lag pips","group":"Weapons","hotkey":"","on":"ON","off":"OFF"},
  single_pips: {"label":"Single pips","group":"Weapons","hotkey":"","on":"ON","off":"OFF"},
  fading_pips: {"label":"Fading pips","group":"Weapons","hotkey":"","on":"ON","off":"OFF"},
  convergence: {"label":"Fallback convergence distance","group":"Weapons","hotkey":"","on":"ON","off":"OFF"},
  turret_light: {"label":"Turret light amplification","group":"Weapons","hotkey":"","on":"ON","off":"OFF"},
  power_emitters:{ label: 'Shield emitters (indicator)', group: 'Power', hotkey: '', on: 'ON', off: 'OFF' },
});

function deployment(value) {
  switch (value) {
    case 1: return 'off';
    case 2: return 'moving';
    case 3: return 'on';
    case 4: return 'moving';
    case undefined: return 'unavailable';
    default: return 'unknown';
  }
}
function boolean(value) {
  return value === undefined ? 'unknown' : value ? 'on' : 'off';
}
function availability(bytes, invert = false) {
  if (!bytes) return 'unavailable';
  const active = numberAt(bytes, 2, 0);
  if (active !== 0 && active !== 1) return 'unknown';
  return Boolean(active) !== invert ? 'on' : 'off';
}
/** Raw protobuf sections, respecting field indices from the 5.0 extracted schema. */
export function readState(id, vehicleFrame, actorFrame) {
  if (!vehicleFrame) return 'unknown';
  if (actorFrame) {
    const locomotion = numberAt(nested(actorFrame, 2), 1);
    if (locomotion !== undefined && locomotion !== 3) return 'unknown';
  }
  const vehicle = nested(vehicleFrame, 2);
  if (!vehicle) return 'unknown';
  const flight = nested(vehicle, 8);
  const flightState = nested(flight, 1);
  const flightSettings = nested(flight, 2);
  const master = nested(vehicle, 12);
  const doors = nested(vehicle, 6);
  const power = nested(vehicle, 9);
  const powerFields = {
    power_main: 1, power_engines: 2, power_weapons: 3, power_coolers: 4,
    power_life: 5, power_gravity: 6, power_sensors: 7, power_shields: 8,
    power_emitters: 9,
  };
  if (id in powerFields) return power ? boolean(numberAt(power, powerFields[id], 0)) : 'unavailable';
  switch (id) {
    case 'gear': return flightState ? deployment(numberAt(flightState, 2)) : 'unavailable';
    case 'vtol': return flightState ? deployment(numberAt(flightState, 3)) : 'unavailable';
    case 'transform': return flightState ? deployment(numberAt(flightState, 4)) : 'unavailable';
    case 'lights': return boolean(numberAt(vehicle, 5, 0));
    case 'master_nav': {
      if (!master) return 'unavailable';
      const mode = numberAt(master, 1, 0);
      return mode === 1 ? 'on' : mode === 2 ? 'off' : 'unknown';
    }
    case 'decoupled': {
      // LIVE may report enabled=false when coupling itself is switched off.
      // Only a PRESENT coupled message supports interpreting its proto3 active flag.
      const coupled = nested(flightSettings, 1);
      if (!coupled) return 'unavailable';
      const active = numberAt(coupled, 2, 0);
      return active === 0 ? 'on' : active === 1 ? 'off' : 'unknown';
    }
    case 'esp': return availability(nested(flightSettings, 2));
    case 'gsafe': return availability(nested(flightSettings, 4));
    case 'cruise': return availability(nested(flightSettings,5));
    case 'speed_limiter': return availability(nested(flightSettings,7));
    case 'gravity_comp': return availability(nested(flightSettings,3));
    case 'landing_proximity': return availability(nested(flightSettings,9));
    case 'stability': return availability(nested(flightSettings,10));
    case 'ifcs_core': return availability(nested(flightSettings,11));
    case 'wind_comp': return availability(nested(flightSettings,16));
    case 'command_behaviour': return availability(nested(flightSettings,18));
    case 'spacebrake_boost': return flightSettings ? boolean(numberAt(flightSettings,6,0)) : 'unavailable';
    case 'hud_scm': return flightSettings ? boolean(numberAt(flightSettings,12,0)) : 'unavailable';
    case 'hud_nav': return flightSettings ? boolean(numberAt(flightSettings,13,0)) : 'unavailable';
    case 'hud_labels': return flightSettings ? boolean(numberAt(flightSettings,14,0)) : 'unavailable';
    case 'course_prediction': return flightSettings ? boolean(numberAt(flightSettings,15,0)) : 'unavailable';
    case 'gsafe_boost': return flightSettings ? boolean(numberAt(flightSettings,17,0)) : 'unavailable';
    case 'proximity': return availability(nested(flightSettings, 8));
    case 'advanced_hud': {
      if (!flightSettings || !master) return 'unavailable';
      const mode = numberAt(master, 1, 0);
      if (mode !== 1 && mode !== 2) return 'unknown';
      return boolean(numberAt(flightSettings, mode === 1 ? 13 : 12, 0));
    }
    case 'night_vision': return flightSettings ? boolean(numberAt(flightSettings, 19, 0)) : 'unavailable';
    case 'doors_closed': {
      if (!doors) return 'unavailable';
      const value = numberAt(doors, 1, 0);
      return value === 2 ? 'on' : value === 1 ? 'off' : 'unknown';
    }
    case 'doors_locked': {
      if (!doors) return 'unavailable';
      const value = numberAt(doors, 2, 0);
      return value === 2 ? 'on' : value === 1 ? 'off' : 'unknown';
    }
    case 'port_locks': return 'unavailable'; // CIG has no distinct port-lock telemetry field.
    default: return 'unknown';
  }
}

/** When an actual 5.0 game action is eventually shipped in LIVE, add explicit
 * command support in a separate release. This LIVE-only version never calls one. */
export function defaultHotkey(id) { return FUNCTION_META[id]?.hotkey ?? ''; }

/** Hold actions like master-mode switching long enough for the game's long-press binding. */
export function defaultHoldMs(id) { return FUNCTION_META[id]?.holdMs ?? 60; }

export function actorContext(actorFrame) {
  const state = nested(actorFrame, 2);
  if (!state) return 'unknown';
  const loc = numberAt(state, 1, 0);
  if (loc === 1) return 'on-foot';
  if (loc === 2) return 'eva';
  if (loc === 3) {
    const role = numberAt(state, 2, 0);
    return role === 1 ? 'pilot' : role === 2 ? 'gunner' : role === 3 ? 'crew' : 'seated';
  }
  return 'unknown';
}

export function shipMode(vehicleFrame) {
  const mode = numberAt(nested(vehicleFrame, 2, 12), 1, 0);
  return mode === 1 ? 'NAV' : mode === 2 ? 'SCM' : 'UNKNOWN';
}

export function shipIdentity(vehicleFrame, actorFrame) {
  const context=actorContext(actorFrame);
  if(!['pilot','gunner','crew','seated'].includes(context))return null;
  const v=nested(vehicleFrame,2);if(!v)return null;
  const clean=s=>String(s||'').replace(/[\x00-\x1f\x7f]/g,'').slice(0,100);
  const name=clean(stringAt(v,1)),className=clean(stringAt(v,2)),manufacturer=clean(stringAt(v,3));
  if(!name&&!className)return null;
  const type=numberAt(v,4,0);
  return {name,className,manufacturer,type, key:className||name};
}
export function recommendedContext(context){
  return ({'on-foot':'On Foot',eva:'EVA',pilot:'Flight',gunner:'Turret',crew:'Crew',seated:'Seated'})[context]||null;
}
