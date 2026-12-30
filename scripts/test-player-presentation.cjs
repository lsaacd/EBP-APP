const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('../himnario/node_modules/typescript');
function compile(file,deps){const source=ts.transpileModule(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React}}).outputText;const module={exports:{}};new Function('require','module','exports',source)(n=>{if(!(n in deps))throw Error('Unexpected dependency '+n);return deps[n];},module,module.exports);return module.exports;}
const {
  lyricsNavigation,
  expandedArtworkFrame,
  expandedLandscapeArtworkFrame,
  isLandscapePlayerViewport,
} = compile('himnario/utils/playerPresentation.ts',{});
test('lyrics navigation preserves same screen and replaces other hymn routes',()=>{assert.equal(lyricsNavigation('/hymn/5','5'),'none');assert.equal(lyricsNavigation('/hymn/5','14'),'replace');assert.equal(lyricsNavigation('/hymn/123','E123'),'replace');for(const page of ['/home','/playlist/abc','/settings'])assert.equal(lyricsNavigation(page,'14'),'push');});
test('artwork fits safe portrait controls and shrinks to allow an error banner',()=>{for(const [w,h,t,b] of [[393,852,59,34],[375,667,20,0],[820,1180,24,20]]){const r=expandedArtworkFrame(w,h,t,b,false),error=expandedArtworkFrame(w,h,t,b,true);assert.equal(r.x,(w-r.width)/2);assert.equal(r.y,t+83);assert.equal(r.height,r.width);assert.ok(r.width<=w-56);assert.ok(error.width<=r.width);assert.ok(r.height+474+t+b<=h);}});
test('landscape viewport detection and 2-column artwork framing fit every phone and iPad cleanly',()=>{
  assert.equal(isLandscapePlayerViewport(393,852),false);
  assert.equal(isLandscapePlayerViewport(852,393),true);
  assert.equal(isLandscapePlayerViewport(667,375),true);
  assert.equal(isLandscapePlayerViewport(1180,820),true);
  for(const [w,h,t,b,l,ri] of [[874,402,0,21,59,59],[667,375,0,0,0,0],[1180,820,24,20,0,0]]){
    const f=expandedLandscapeArtworkFrame(w,h,t,b,l,ri);
    assert.equal(f.width,f.height);
    assert.ok(f.width>=140 && f.width<=340);
    assert.ok(f.x>=Math.max(l,20));
    assert.ok(f.y>=f.topBarHeight);
    assert.ok(f.y+f.height<=h-f.padBottom);
    assert.ok(f.leftColumnWidth<w*0.45);
  }
});
test('landscape-reachable modals declare supportedOrientations to prevent iOS UIKit orientation crash',()=>{
  for(const rel of [
    'himnario/components/MiniPlayer.tsx',
    'himnario/components/ShareSheet.tsx',
    'himnario/components/CustomizeReadingSheet.tsx',
    'himnario/components/AddToPlaylistModal.tsx',
    'himnario/components/ProjectorModal.tsx',
  ]){
    const src=fs.readFileSync(path.resolve(__dirname,'..',rel),'utf8');
    assert.match(src,/supportedOrientations=/,`${rel} must set supportedOrientations on <Modal>`);
  }
});
test('NativeMusicPlayer Expo module and NativeTabs.BottomAccessory wiring stay structurally valid',()=>{
  const modCfg=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/expo-module.config.json'),'utf8'));
  assert.deepEqual(modCfg.platforms,['ios']);
  assert.deepEqual(modCfg.ios.modules,['NativeMusicPlayerModule']);
  const swiftUi=fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/ios/NativeMusicPlayerSwiftUI.swift'),'utf8');
  assert.match(swiftUi,/#available\(iOS 26\.0, \*\)/);
  assert.match(swiftUi,/#if compiler\(>=6\.2\)/);
  assert.match(swiftUi,/GlassEffectContainer/);
  assert.match(swiftUi,/AVRoutePickerView/);
  assert.match(swiftUi,/func bottomActionDock\(/);
  assert.match(swiftUi,/func centeredActionPillsRow\(/);
  assert.match(swiftUi,/"text\.quote"/);
  assert.doesNotMatch(swiftUi,/actionPillCarousel/);
  const tabsLayout=fs.readFileSync(path.resolve(__dirname,'..','himnario/app/(tabs)/_layout.tsx'),'utf8');
  assert.match(tabsLayout,/NativeTabs\.BottomAccessory/);
  const rootLayout=fs.readFileSync(path.resolve(__dirname,'..','himnario/app/_layout.tsx'),'utf8');
  assert.match(rootLayout,/usesNativeTabAccessory/);
});
function provider(snapshot){let full=false;const opens=[],clears=[];const native={open:(...args)=>{opens.push(args);return Promise.resolve();},clear:()=>{clears.push(true);return Promise.resolve();},subscribe:()=>()=>{},getSnapshot:()=>snapshot};const react={createContext:()=>({Provider:{}}),createElement:(type,props)=>({type,props}),useContext:()=>{},useState:initial=>[initial===false?full:initial,v=>{full=v;}],useEffect:()=>{},useSyncExternalStore:(_,get)=>get()};react.default=react;
const mod=compile('himnario/context/NowPlayingContext.tsx',{react,'@react-native-async-storage/async-storage':{default:{}},'../utils/haptics':{},'../audio/native-player':{nativePlayer:native,setTrackTitleResolver:()=>{}},'../audio/offline-audio':{refreshOfflineAudio:()=>{}},'./LanguageContext':{useLanguage:()=>({hymnLanguage:'es'})},'../data/alabanzasEnglish':{ALABANZAS_ENGLISH:{}}});
return {value:()=>mod.NowPlayingProvider({children:null}).props.value,opens,clears,full:()=>full};}
test('expanding a loaded track does not restart audio and minimizing never clears it',()=>{const f=provider({currentHymnId:'14',error:null});f.value().openPlayer('14');assert.equal(f.full(),true);assert.equal(f.opens.length,0);f.value().closeFullPlayer();assert.equal(f.full(),false);assert.equal(f.clears.length,0);f.value().clearNowPlaying();assert.equal(f.clears.length,1);});
test('a new track, explicit queue change or failed track still reaches native playback',()=>{let f=provider({currentHymnId:'14',error:null});f.value().openPlayer('5');assert.deepEqual(f.opens[0],['5',undefined]);f.value().openPlayer('14',['14','15']);assert.deepEqual(f.opens[1],['14',['14','15']]);f=provider({currentHymnId:'14',error:'failed'});f.value().openPlayer('14');assert.equal(f.opens.length,1);});
