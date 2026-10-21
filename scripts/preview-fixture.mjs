import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
const env = Object.fromEntries(fs.readFileSync('.env','utf8').split(/\r?\n/).filter(s => s.includes('=')).map(s => { const i=s.indexOf('='); return [s.slice(0,i), s.slice(i+1).trim()]; }));
if (new URL(env.EXPO_PUBLIC_SUPABASE_URL).hostname !== 'brcwbinkffupgsebwbpl.supabase.co') throw new Error('wrong project');
const client = createClient(env.EXPO_PUBLIC_SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const fixtureFile = 'mobile/.preview-fixture.json';
if (process.argv.includes('--cleanup')) {
  const fixture=JSON.parse(fs.readFileSync(fixtureFile,'utf8'));
  const current=await client.auth.admin.getUserById(fixture.id);
  if(current.error || current.data.user.user_metadata.name!=='browser verification fixture')throw new Error('not the disposable browser fixture');
  const {error}=await client.auth.admin.deleteUser(fixture.id); if(error) throw error;
  fs.unlinkSync(fixtureFile); console.log('preview fixture removed');
} else {
  const {data,error}=await client.auth.admin.createUser({email:'brief-browser-preview@example.com',password:'Brief-fixture-only-2026!',email_confirm:true,user_metadata:{name:'browser verification fixture'}});
  if(error) throw error;
  fs.writeFileSync(fixtureFile,JSON.stringify({id:data.user.id})); console.log('preview fixture ready');
}
