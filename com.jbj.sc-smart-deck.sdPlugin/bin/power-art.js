// Only map subsystem warnings that are relevant to the power group.
export const POWER_WARNING=Object.freeze({power_main:'pwr',power_engines:'thr',power_weapons:'wpn',power_shields:'shld',power_coolers:'cool',power_life:null,power_sensors:null,power_gravity:null,power_emitters:'shld'});
export const isPower=id=>Object.hasOwn(POWER_WARNING,id);
export function powerVisual(state,warning){
 if(state!=='on'&&state!=='off')return 'unknown';
 if(warning==='MINOR FLASH')return 'minor_flash';
 if(warning==='MAJOR FLASH')return 'major_flash';
 if(warning==='MINOR')return 'minor';
 if(warning==='MAJOR')return 'major';
 return state;
}
export function powerFrame(visual,now=Date.now()){
 if(visual==='minor_flash')return Math.floor(now/500)%2?'flash_blank':'minor_flash';
 if(visual==='major_flash')return Math.floor(now/250)%2?'flash_blank':'major';
 return visual;
}
