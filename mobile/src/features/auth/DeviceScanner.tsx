import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { deviceLogin } from './deviceLogin';
import { supabase } from '../../lib/supabase';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { colors } from '../../design/tokens';
import { ScannerFrame } from './ScannerFrame';
import { AuthLockup } from './AuthLockup';

type Pending = { id:string; secret:string; proof:string };
const pendingStore={get:()=>Platform.OS==='web'?Promise.resolve(sessionStorage.getItem('brief-device-login')):SecureStore.getItemAsync('brief-device-login'),set:(value:string)=>Platform.OS==='web'?Promise.resolve(sessionStorage.setItem('brief-device-login',value)):SecureStore.setItemAsync('brief-device-login',value),clear:()=>Platform.OS==='web'?Promise.resolve(sessionStorage.removeItem('brief-device-login')):SecureStore.deleteItemAsync('brief-device-login')};
export function DeviceScanner({onBack}:{onBack:()=>void}) {
  const [permission,requestPermission]=useCameraPermissions(); const [pending,setPending]=useState<Pending>(); const [error,setError]=useState(''); const busy=useRef(false);
  useEffect(()=>{void pendingStore.get().then(value=>{if(value)setPending(JSON.parse(value));});},[]);
  useEffect(()=>{
    if(!pending)return; let active=true; let polling=false;
    const poll=async()=>{if(polling)return;polling=true;try{const reply=await deviceLogin({action:'poll',id:pending.id,proof:pending.proof});if(reply.state==='denied')throw new Error('this device was not approved');if(reply.verification_hash){const result=await supabase.auth.verifyOtp({type:'magiclink',token_hash:reply.verification_hash});if(result.error)throw result.error;await deviceLogin({action:'ack',id:pending.id,proof:pending.proof});await pendingStore.clear();}}catch(err){if(active)setError(String(err));}finally{polling=false;}};
    const timer=setInterval(()=>{void poll();},2000);void poll();return()=>{active=false;clearInterval(timer);};
  },[pending]);
  const scan=async(value:string)=>{
    if(busy.current)return;busy.current=true;
    try{const url=new URL(value);if(url.protocol!=='brief:'||url.hostname!=='signin')throw new Error('this is not a brief sign-in code');const id=url.searchParams.get('id'),secret=url.searchParams.get('secret');if(!id||!secret)throw new Error('this code is not valid');const proof=Array.from(await Crypto.getRandomBytesAsync(32),b=>b.toString(16).padStart(2,'0')).join('');const next={id,secret,proof};await pendingStore.set(JSON.stringify(next));await deviceLogin({action:'request',...next,device_name:`${Platform.OS} phone`});setPending(next);setError('');}catch(err){setError(String(err));}finally{busy.current=false;}
  };
  if (!pending && permission?.granted) return <ScannerFrame title="point at the code on your other phone" subtitle="there: you · sign in a device" notice={error} back={onBack} scan={({ data }) => { void scan(data); }} />;
  return <View style={{flex:1,backgroundColor:colors.ground,paddingTop:48,paddingHorizontal:24,gap:20}}><IconButton name="back" label="back" onPress={onBack}/>{pending ? <><AuthLockup waiting tagline={false} /><View style={{ flex: 1, justifyContent: 'flex-end', gap: 16, paddingBottom: 32 }}><Text size={20} weight="semibold">approve it there</Text>{!!error && <Text color={colors.rose}>{error}</Text>}<Button label="scan another code" onPress={()=>{void pendingStore.clear();setPending(undefined);setError('');}}/></View></> : <><Text size={20} weight="semibold">brief needs the camera to read the code</Text><Text muted>it’s only used on this screen</Text><Button label={permission?.canAskAgain===false?'open settings':'use camera'} tone="live" onPress={()=>{if(permission?.canAskAgain===false)void Linking.openSettings();else void requestPermission();}}/></>}</View>;
}
