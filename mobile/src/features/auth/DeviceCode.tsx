import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { deviceLogin, type DeviceReply } from './deviceLogin';
import { QRCode } from './QRCode';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { useUI } from '../../ui/UIProvider';

export function DeviceCode() {
  const [code, setCode] = useState<DeviceReply>(); const [state, setState] = useState<DeviceReply>(); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const ui = useUI();
  const create = async () => { setBusy(true); try { const reply=await deviceLogin({ action:'create' }); setCode(reply); setState(reply); setError(''); } catch(err) { setError(String(err)); } finally { setBusy(false); } };
  useEffect(() => {
    if (!code?.id) return;
    let active=true; const poll=async()=>{ try { const result=await deviceLogin({action:'status',id:code.id}); if(active)setState(result); }catch(err){if(active)setError(String(err));} };
    const timer=setInterval(()=>{void poll();},2000); return()=>{active=false;clearInterval(timer);};
  },[code?.id]);
  const approve=async()=>{if(!code?.id)return;setBusy(true);try{setState(await deviceLogin({action:'approve',id:code.id}));ui.toast({text:'device approved'});}catch(err){setError(String(err));}finally{setBusy(false);}};
  return <View style={{gap:16,alignItems:'center'}}><Text>on the other phone: scan a code</Text>{code?.qr && state?.state==='ready' && <QRCode value={code.qr} />}{code?.expires_at && <Text mono muted size={12}>valid until {new Date(code.expires_at).toLocaleTimeString()}</Text>}{state?.state==='waiting' && <><Text>{state.device_name ?? 'another device'} wants to sign in</Text><Button label="approve this device" tone="live" busy={busy} onPress={()=>{void approve();}}/><Button label="deny" tone="rose" onPress={()=>{void deviceLogin({action:'cancel',id:code?.id}).then(setState);}}/></>}{state?.state==='approved' && <Text>approved · signing it in</Text>}{state?.state==='done' && <Text>device signed in</Text>}{!!error && <Text color="#FB7185">{error}</Text>}<Button label={code?'show a new code':'show code'} busy={busy} onPress={()=>{void create();}}/></View>;
}
