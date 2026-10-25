import { registerRootComponent } from 'expo';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, TextInput, View, Pressable } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DataContext } from '../../mobile/src/features/data/DataProvider';
import { Navigation, useNavigation } from '../../mobile/src/features/navigation/Navigation';
import { NavIslands } from '../../mobile/src/features/navigation/NavIslands';
import { Page } from '../../mobile/src/ui/Page';
import { Text } from '../../mobile/src/ui/Text';
import { UIProvider, useUI } from '../../mobile/src/ui/UIProvider';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { navigationData } from './navigationData';
import { Sheet } from '../../mobile/src/ui/Sheet';
import { Button } from '../../mobile/src/ui/Button';
import { useDeskToasts } from '../../mobile/src/features/navigation/useDeskToasts';
import { CrashSheet } from '../../mobile/src/features/capture/CrashSheet';
import { crashReceipt, pendingCrash, type CrashReceipts, type LocalCrash } from '../../mobile/src/features/capture/crashReport';

const crashContext = { buildId: 'fixture', installedAt: 1, sessionStartedAt: 100000, version: 'fixture' };
let fixtureReport = { signature: 'a'.repeat(64), stack: 'Error: isolated crash fixture', count: 1, at: 1000, buildId: 'fixture', version: 'fixture', development: true };
const crashReceipts: CrashReceipts = {};
const crashFixtureRepository = {
  read: async () => ({ crash: pendingCrash([{ source: 'js', report: fixtureReport }], crashReceipts, crashContext), context: crashContext }),
  acknowledge: async ({ report }: LocalCrash, disposition: 'dismissed' | 'filed') => { crashReceipts.js = crashReceipt(report, disposition); },
};

// This isolated entry never ships in App. It tests the reduced-motion branch without changing OS settings.
if (new URL(window.location.href).searchParams.get('motion') === 'reduce') AccessibilityInfo.isReduceMotionEnabled = async () => true;

function Shell() {
  const nav = useNavigation(); const ui = useUI();
  const [raw, setRaw] = useState(false); const [sort, setSort] = useState(0); const [status, setStatus] = useState('quiet');
  const [large, setLarge] = useState(false); const [composer, setComposer] = useState(false);
  const [sheet, setSheet] = useState(false); const [nested, setNested] = useState(false); const [result, setResult] = useState('unanswered');
  const [settled, setSettled] = useState(0); const preferred = useRef<React.ComponentRef<typeof View>>(null);
  const [crashFixture, setCrashFixture] = useState(0);
  const configure = ui.setDisplayPreferences;
  useEffect(() => configure({ textSize: large ? 'large' : 'normal', haptics: false }), [configure, large]);
  const data = navigationData(status);
  const button = (label: string, action: () => void) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={action} style={{padding:8,backgroundColor:'#23262B'}}><Text>{label}</Text></Pressable>;
  return <DataContext.Provider value={{data,userId:'r01-fixture',ready:true,syncing:false,pending:0,pendingBriefIds:[],syncedAt:1,error:status === 'sync error' ? 'fixture offline' : null,mutate:async()=>{},transact:async()=>{},defer:async()=>{},refresh:async()=>{},retry:()=>{}}}>
    <DeskToasts />
    <Page title={`${nav.route.screen}${nav.route.screen === 'desk' && nav.route.pair ? ' pairing' : ''}`} footer={composer ? <TextInput accessibilityLabel="fixture composer" placeholder="fixture composer" style={{color:'white',height:52}} /> : undefined}>
      <Text>scroll request {nav.scrollRequest}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>{['quiet','running','waiting','unread','offline','offline running','unpaired','sync error'].map(value => button(value,()=>setStatus(value)))}</View>
      {button('project detail',()=>nav.go({screen:'project',id:'fixture'}))}
      {button('brief detail',()=>nav.go({screen:'brief',id:'fixture'}))}
      {button('pairing',()=>nav.root({screen:'desk',pair:true}))}
      {button('confirmation',()=>{void ui.confirm({title:'drop fixture?',body:'fixture confirmation',action:'drop'}).then(answer=>setResult(answer ? 'dropped' : 'kept'));})}
      <Text>{`confirmation ${result} · commits ${settled}`}</Text>
      {button('undo toast',()=>ui.toast({text:'filed to solar',names:['solar'],tone:'undo',undo:()=>ui.toast({text:'restored · back in dump',names:['dump'],duration:1000}),commit:()=>setSettled(value=>value+1)}))}
      {button('done toast',()=>ui.toast({text:'sent to michu-pc',names:['michu-pc']}))}
      {button('waiting toast',()=>ui.toast({text:'solar asks a question',tone:'waiting',answer:()=>{setResult('answered');nav.go({screen:'chat',id:'fixture'});}}))}
      {button('error toast',()=>ui.toast({text:'couldn’t reach michu-pc',names:['michu-pc'],tone:'error',retry:()=>ui.toast({text:'sent to michu-pc',names:['michu-pc']})}))}
      {button('update toast',()=>ui.toast({text:'brief 1.17 is ready',names:['1.17'],tone:'update',version:'fixture-1.17',notes:()=>setSheet(true)}))}
      {button('large text',()=>setLarge(value=>!value))}
      {button('composer owner',()=>setComposer(value=>!value))}
      {button('focus sheet',()=>setSheet(true))}
      {button('pending crash fixture',()=>setCrashFixture(value=>value+1))}
      {button('new crash event',()=>{ fixtureReport = { ...fixtureReport, count: fixtureReport.count+1, at: fixtureReport.at+1 }; setCrashFixture(value=>value+1); })}
      <TextInput accessibilityLabel="fixture input" placeholder="fixture input" style={{color:'white',padding:12,borderWidth:1,borderColor:'#33373E'}} />
      {Array.from({length:60},(_,i)=><Text key={i}>row {i}</Text>)}
    </Page>
    <View style={{position:'absolute',top:8,right:8}}>{button(nav.route.screen === 'project' ? 'back from detail' : 'push from scroll',()=>nav.route.screen === 'project' ? nav.back() : nav.go({screen:'project',id:'scroll-fixture'}))}</View>
    <NavIslands raw={raw} sort={sort} action={()=>{if(nav.route.screen==='dump')setRaw(!raw);else if(nav.route.screen==='inbox')setSort((sort+1)%3);else if(nav.route.screen==='project'||nav.route.screen==='brief')nav.back();else if(nav.route.screen==='desk'&&!data.pcs.length)nav.root({screen:'desk',pair:true});else nav.go({screen:'new-chat'});}} />
    {sheet && <Sheet title="focus fixture" initialFocus={preferred} onClose={()=>setSheet(false)}><Button label="disabled first" disabled onPress={()=>{}} /><Button label="other focus target" onPress={()=>setNested(true)} /><Button ref={preferred} label="preferred focus target" onPress={()=>setNested(true)} />{nested && <Sheet title="nested focus fixture" onClose={()=>setNested(false)}><Button label="nested action" onPress={()=>setNested(false)} /></Sheet>}</Sheet>}
    {!!crashFixture && <CrashSheet key={crashFixture} repository={crashFixtureRepository} />}
  </DataContext.Provider>;
}
function DeskToasts() { useDeskToasts(); return null; }
function Fixture() {
  const [fonts] = useFonts({Geist_400Regular,Geist_500Medium,Geist_600SemiBold,GeistMono:GeistMono_400Regular});
  return <SafeAreaProvider><View style={{flex:1,alignItems:'center',backgroundColor:'#090A0C'}}><View style={{flex:1,width:'100%',maxWidth:430,backgroundColor:'#0E0F11'}}>{fonts&&<UIProvider><Navigation><Shell/></Navigation></UIProvider>}</View></View></SafeAreaProvider>;
}
registerRootComponent(Fixture);
