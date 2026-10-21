import fs from 'node:fs';
import path from 'node:path';
const env = Object.fromEntries(fs.readFileSync('.env','utf8').split(/\r?\n/).filter(line=>line.includes('=')).map(line=>{const i=line.indexOf('=');return[line.slice(0,i),line.slice(i+1).trim()]}));
const secret = env.SUPABASE_SERVICE_ROLE_KEY;
if(!secret)throw new Error('service key missing for leakage check');
function files(directory){if(!fs.existsSync(directory))return[];return fs.readdirSync(directory,{withFileTypes:true}).flatMap(item=>item.isDirectory()?files(path.join(directory,item.name)):[path.join(directory,item.name)]);}
const targets=[...files('mobile/dist'),...files('mobile/android/app/build/generated/assets')].filter(file=>/\.(js|bundle)$/.test(file));
if(!targets.length)throw new Error('no client bundles to inspect');
for(const file of targets)if(fs.readFileSync(file).includes(Buffer.from(secret)))throw new Error(`private service key found in ${file}`);
console.log(`PASS: service key absent from ${targets.length} exported client bundles`);
