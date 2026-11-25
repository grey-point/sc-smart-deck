import fs from 'node:fs';
import {CONTROLS,GROUPS} from '../com.jbj.sc-smart-deck.sdPlugin/bin/catalog.js';
fs.writeFileSync(new URL('../com.jbj.sc-smart-deck.sdPlugin/ui/catalog.js',import.meta.url),'window.SC_CATALOG='+JSON.stringify({controls:CONTROLS,groups:GROUPS})+';\n');
