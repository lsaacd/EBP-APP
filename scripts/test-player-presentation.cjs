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
  computeSafeCenteredHorizontalFrame,
  computeSidewaysDualPaneMetrics,
} = compile('himnario/utils/playerPresentation.ts',{});
const {
  resolveEffectiveOrientationMode,
} = compile('himnario/utils/readerOrientationSync.ts',{
  '../modules/reader-orientation': {
    isReaderOrientationSupported: () => false,
    setReaderOrientationMode: () => Promise.resolve(true),
  },
});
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
test('asymmetric safe-area centering and dual-pane sideways metrics respect iPhone Duo rails and Dynamic Island',()=>{
  // Standard portrait fills between margins
  const portrait=computeSafeCenteredHorizontalFrame(393,480,0,0,18);
  assert.equal(portrait.width,357);
  assert.equal(portrait.left,18);
  assert.equal(portrait.right,18);

  // Landscape with asymmetric Dynamic Island on left stays centered and clear of both edges
  const landscape=computeSafeCenteredHorizontalFrame(852,480,59,21,18);
  assert.equal(landscape.width,480);
  assert.ok(landscape.left>=59+18);
  assert.ok(landscape.right>=21+18);
  assert.equal(Math.round(landscape.left),Math.round((852-480)/2));

  // iPhone Duo asymmetric vertical rail on right pushes column safely clear without clipping
  const duoRail=computeSafeCenteredHorizontalFrame(560,480,12,84,16);
  assert.ok(duoRail.left>=12+16);
  assert.ok(duoRail.right>=84+16);
  assert.equal(Math.round(duoRail.left+duoRail.width+duoRail.right),560);

  // Sideways dual-pane metrics fit SE landscape, 16 Pro landscape, and unfolded Duo/iPad
  for(const [w,h,t,b,l,r] of [[667,375,0,0,0,0],[852,393,0,21,59,21],[1180,820,24,20,0,64]]){
    const m=computeSidewaysDualPaneMetrics(w,h,t,b,l,r);
    assert.ok(m.primaryWidth>=250 && m.primaryWidth<=430);
    assert.ok(m.secondaryWidth>=220);
    assert.ok(m.padLeft>=Math.max(l,20));
    assert.ok(m.padRight>=Math.max(r,20));
    assert.equal(m.primaryWidth+m.gap+m.secondaryWidth,m.usableW);
  }
});
test('orientation priority arbiter unlocks sideways inside MusicPlayer and never lets hidden Projector clobber player',()=>{
  const base={projectorActive:false,projectorMode:'auto',playerActive:false,playerManualMode:'auto',readerActive:false,readerAllowsLandscape:false,readerManualMode:'auto'};
  assert.equal(resolveEffectiveOrientationMode(base),'portrait');
  // Opening MusicPlayer from a tab unlocks auto sideways rotation
  assert.equal(resolveEffectiveOrientationMode({...base,playerActive:true,playerManualMode:'auto'}),'auto');
  // Manual landscape override inside MusicPlayer wins over auto
  assert.equal(resolveEffectiveOrientationMode({...base,playerActive:true,playerManualMode:'landscapeRight'}),'landscapeRight');
  // Closing MusicPlayer back to a landscape-enabled Hymn Reader preserves reader mode
  assert.equal(resolveEffectiveOrientationMode({...base,readerActive:true,readerAllowsLandscape:true,readerManualMode:'landscapeLeft'}),'landscapeLeft');
  // Opening Projector wins while active; closing returns cleanly to MusicPlayer without snapping to portrait
  assert.equal(resolveEffectiveOrientationMode({...base,playerActive:true,playerManualMode:'landscapeRight',projectorActive:true,projectorMode:'auto'}),'auto');
  assert.equal(resolveEffectiveOrientationMode({...base,playerActive:true,playerManualMode:'landscapeRight',projectorActive:false}),'landscapeRight');
});
test('NativeMusicPlayer Expo module, iPhone Duo fold support, and unified MiniPlayer wiring stay structurally valid',()=>{
  const modCfg=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/expo-module.config.json'),'utf8'));
  assert.deepEqual(modCfg.platforms,['ios']);
  assert.deepEqual(modCfg.ios.modules,['NativeMusicPlayerModule']);
  const podspec=fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/ios/NativeMusicPlayer.podspec'),'utf8');
  assert.match(podspec,/MediaPlayer/);
  assert.match(podspec,/HAS_ARRANGEMENT_VIEW/);
  const swiftUi=fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/ios/NativeMusicPlayerSwiftUI.swift'),'utf8');
  assert.match(swiftUi,/#available\(iOS 26\.0, \*\)/);
  assert.match(swiftUi,/#if compiler\(>=6\.2\)/);
  assert.match(swiftUi,/#if HAS_ARRANGEMENT_VIEW/);
  assert.match(swiftUi,/ArrangementView/);
  assert.match(swiftUi,/reservedRegions\(kind: \.division\)/);
  assert.doesNotMatch(swiftUi,/NativeSystemVolumeRow|MPVolumeView/,'Landscape player must not include a redundant volume slider');
  assert.match(swiftUi,/func landscapeControlsDeck\(/,'Landscape player must reuse unified Dwell controls deck beside big hero portada');
  const landscapeSlice=swiftUi.slice(swiftUi.indexOf('private func landscapeLayout('),swiftUi.indexOf('// MARK: - Top Bar'));
  assert.match(landscapeSlice,/artworkStage\(/,'Landscape player must display a big hero portada artworkStage on the left');
  assert.match(landscapeSlice,/dwellTitleRow\(compact: true\)/,'Landscape controls deck must match portrait Dwell title & reactions');
  assert.match(landscapeSlice,/dwellTransportRow\(compact: true\)/,'Landscape controls deck must match portrait 5-button transport row');
  assert.match(landscapeSlice,/dwellBottomDock\(compact: true, isLandscape: true\)/,'Landscape controls deck must match portrait 4-column bottom dock');
  assert.match(swiftUi,/NativePlayerMarqueeTitle/);
  assert.match(swiftUi,/GlassEffectContainer/);
  assert.match(swiftUi,/AVRoutePickerView/);
  assert.match(swiftUi,/MeshGradient/);
  assert.match(swiftUi,/NativeAppleMusicBackdrop/);
  assert.match(swiftUi,/func dwellModeSegmentedControl\(/);
  assert.match(swiftUi,/func dwellTransportRow\(/);
  assert.match(swiftUi,/func dwellActionPillsRow\(/);
  assert.match(swiftUi,/func dwellBottomDock\(/);
  assert.doesNotMatch(swiftUi,/portraitShowLyrics/,'Portrait Letra tab must open the actual hymn reader directly rather than inline lyrics inside the player');
  const segmentedSlice=swiftUi.slice(swiftUi.indexOf('private func dwellModeSegmentedControl('),swiftUi.indexOf('private func dwellTitleRow('));
  assert.match(segmentedSlice,/model\.onOpenLyrics\?\(\)/,'Tapping Letra in dwellModeSegmentedControl must call model.onOpenLyrics?() directly');
  assert.match(segmentedSlice,/minHeight: 44/,'Letra button must expose a full 44pt tap target so UIKit zoom gesture does not swallow taps');
  assert.match(segmentedSlice,/playerTopGlassCapsule\(interactive: false/,'Escuchar|Letra glass capsule must stay non-interactive in .background so iOS 26 glass never swallows Letra button taps');
  assert.match(segmentedSlice,/\.allowsHitTesting\(false\)/,'Escuchar|Letra visual glass background must disable hit testing so touches always land on Letra button');
  assert.match(segmentedSlice,/\.buttonStyle\(\.plain\)/,'Letra button must use plain buttonStyle without competing scale gesture wrappers');
  const titleRowSlice=swiftUi.slice(swiftUi.indexOf('private func dwellTitleRow('),swiftUi.indexOf('private func triggerLikeAnimation('));
  assert.doesNotMatch(titleRowSlice,/arrow\.down\.circle\.fill/,'MusicPlayer title row must omit offline download arrow icon to keep layout clean');
  assert.match(titleRowSlice,/return VStack\(alignment: \.leading/,'MusicPlayer title row must stack full-width title/creator above reaction/playlist/comment row');
  assert.match(titleRowSlice,/model\.onOpenPlaylist\?\(\)/,'Title action row directly above slider must include Lista button');
  assert.match(titleRowSlice,/model\.onOpenComments\?\(\)/,'Title action row directly above slider must include Comentar button');
  assert.doesNotMatch(titleRowSlice,/model\.onToggleFavorite/,'Favorito now lives at slot #2 in bottom dock (no duplicate bookmark in title row)');
  const scrubberSlice=swiftUi.slice(swiftUi.indexOf('private struct NativeElasticScrubber'),swiftUi.indexOf('private struct NativeUpNextSheetView'));
  assert.doesNotMatch(scrubberSlice,/model\.queueLabel/,'Scrubber must not render queueLabel ("Himnario El Buen Pastor") in center below slider');
  const topBarSlice=swiftUi.slice(swiftUi.indexOf('private func topBar(isLandscape:'),swiftUi.indexOf('// MARK: - Hero Artwork Stage'));
  assert.ok(topBarSlice.indexOf('"xmark"')>=0 && topBarSlice.indexOf('"chevron.down"')>topBarSlice.indexOf('"xmark"'),'Top bar must place X (stop & close) on left and chevron.down (minimize) on right');
  assert.match(topBarSlice,/dwellModeSegmentedControl\(\)/,'Top bar must keep Escuchar|Letra centered across both portrait and landscape');
  assert.match(topBarSlice,/model\.onStopAndClose\?\(\)/,'Top-left X button must stop audio and close player');
  assert.match(topBarSlice,/model\.onDismiss\?\(\)/,'Top-right chevron.down button must minimize player');
  assert.doesNotMatch(topBarSlice,/"ellipsis"/,'Top bar must not show ellipsis overflow menu when X and chevron.down occupy left/right');
  assert.match(swiftUi,/func centeredActionPillsRow\(/);
  assert.match(swiftUi,/Glass\.clear\.interactive\(interactive\), in: Circle\(\)/,'Top Liquid Glass buttons must stay untinted');
  assert.match(swiftUi,/"bookmark\.fill"/);
  assert.match(swiftUi,/"bookmark"/);
  assert.match(swiftUi,/struct EBPThumbShape: Shape/);
  assert.match(swiftUi,/struct EBPThumbIconView: View/);
  assert.match(swiftUi,/func triggerLikeAnimation\(/);
  assert.match(swiftUi,/func triggerDislikeAnimation\(/);
  assert.match(swiftUi,/"square\.and\.arrow\.up"/);
  assert.match(swiftUi,/"list\.bullet"/);
  assert.match(swiftUi,/"backward\.end\.fill"/);
  assert.match(swiftUi,/"forward\.end\.fill"/);
  assert.match(swiftUi,/"speedometer"/);
  assert.match(swiftUi,/"tortoise"/,'Speed menu must show Apple SF Symbol tortoise for slower speeds');
  assert.match(swiftUi,/"hare"/,'Speed menu must show Apple SF Symbol hare for faster speeds');
  assert.match(swiftUi,/"moon\.zzz"/);
  assert.match(swiftUi,/"moon\.stars\.fill"/,'Sleep timer menu must show moon SF Symbols for night timer options');
  assert.match(swiftUi,/"flag\.checkered"/,'Sleep timer menu must show flag.checkered for end-of-hymn option');
  assert.match(swiftUi,/"airplayaudio"/,'AirPlay must be available inside Opciones with Apple SF Symbol airplayaudio');
  assert.match(swiftUi,/"airplayvideo"/,'Proyector must use Apple SF Symbol airplayvideo matching the Cloud popup ProjectorIcon');
  assert.doesNotMatch(swiftUi,/systemImage:\s*"tv"|icon:\s*"tv"/,'Proyector should not revert to plain tv icon');
  assert.match(swiftUi,/struct HiddenAirPlayTriggerView: UIViewRepresentable/,'Opciones AirPlay button must trigger native AVRoutePickerView cleanly');
  const dockSlice=swiftUi.slice(swiftUi.indexOf('private func dwellBottomDock('),swiftUi.indexOf('private func dwellDockItem('));
  assert.doesNotMatch(dockSlice,/NativeAirPlayPickerView/,'Portrait dwellBottomDock must stay clean 4-column (AirPlay lives inside Opciones)');
  const idxSpeedSleep=dockSlice.indexOf('dwellSpeedSleepMenu(');
  const idxFav=dockSlice.indexOf('model.onToggleFavorite?()');
  const idxProj=dockSlice.indexOf('model.onOpenProjector?()');
  const idxOpts=dockSlice.indexOf('dwellOptionsMenu(');
  assert.ok(idxSpeedSleep>=0 && idxFav>idxSpeedSleep && idxProj>idxFav && idxOpts>idxProj,'Bottom dock chronological order must be #1 Speed+Sleep -> #2 Favorito -> #3 Proyectar -> #4 Opciones');
  assert.match(dockSlice,/playerFixedMenuOrder\(\)/,'Options menu must use fixed menuOrder so Share stays first at top');
  const optsIdxShare=dockSlice.indexOf('model.onShare?()');
  const optsIdxCover=dockSlice.indexOf('model.onOpenCoverPicker?()');
  const optsIdxAirPlay=dockSlice.indexOf('airPlayTriggerToken += 1');
  assert.ok(optsIdxShare>=0 && optsIdxCover>optsIdxShare && optsIdxAirPlay>optsIdxCover,'Options menu must list Share first, then Change Cover, then AirPlay');
  const nativePlayerTs=fs.readFileSync(path.resolve(__dirname,'..','himnario/audio/native-player.ts'),'utf8');
  assert.match(nativePlayerTs,/export function setLockScreenArtworkUri/,'native-player must support dynamic Lock Screen / Dynamic Island artwork updates');
  assert.match(nativePlayerTs,/updateNowPlayingMetadata/,'setLockScreenArtworkUri must update active Lock Screen metadata live when cover changes');
  const miniPlayerTsx=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/MiniPlayer.tsx'),'utf8');
  assert.match(miniPlayerTsx,/Gesture\.Race\(/,'MiniPlayer must race native-criteria horizontal track swipe against vertical swipe-up');
  assert.match(miniPlayerTsx,/activeOffsetY\(-10\)/,'MiniPlayer vertical swipe-up must activate natively at -10pt without manualActivation drop');
  assert.doesNotMatch(miniPlayerTsx,/manualActivation\(true\)/,'MiniPlayer must not rely on fragile JS-roundtrip manualActivation for quick upward flicks');
  assert.match(miniPlayerTsx,/onSwipeUp=\{handleSwipeOpen\}/,'MiniPlayer must wire native iOS zoom-source swipe-up event to handleSwipeOpen');
  const coverPopTsx=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/HymnCoverPopover.tsx'),'utf8');
  assert.match(coverPopTsx,/supportedOrientations=\{ALL_MODAL_ORIENTATIONS\}/,'HymnCoverPopover must declare supportedOrientations so opening cover picker in landscape never crashes');
  const glassTsx=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/GlassSurface.tsx'),'utf8');
  assert.match(glassTsx,/export function bumpGlobalGlassGeneration/,'GlassSurface must export bumpGlobalGlassGeneration to heal iOS 26 UIGlassEffect after formSheet dismiss');
  const layoutTsx=fs.readFileSync(path.resolve(__dirname,'..','himnario/app/_layout.tsx'),'utf8');
  assert.match(layoutTsx,/bumpGlobalGlassGeneration\(\)/,'RootLayout must trigger bumpGlobalGlassGeneration when native iOS formSheet dismisses');
  assert.match(swiftUi,/"shuffle"/);
  assert.match(swiftUi,/"repeat\.1"/);
  assert.match(swiftUi,/"text\.bubble"/);
  assert.match(swiftUi,/model\.labels\.commentShort/);
  assert.match(swiftUi,/NavigationStack/);
  assert.match(swiftUi,/\.listStyle\(\.insetGrouped\)/);
  assert.match(swiftUi,/scrollContentBackground\(\.hidden\)/);
  assert.match(swiftUi,/presentationBackground\(\.ultraThinMaterial\)/);
  assert.doesNotMatch(swiftUi,/\.ultraThinMaterial\.ignoresSafeArea\(\)/,'Material is a ShapeStyle; use ignoresSafeAreaEdges: .all');
  assert.doesNotMatch(swiftUi,/actionPillCarousel/);
  assert.doesNotMatch(swiftUi,/sheetDismissGesture/,'UIKit UIViewController.Transition.zoom owns interactive swipe-down dismissal');
  assert.match(swiftUi,/HorizontalOnlyPanOverlay/,'Artwork swipe must use UIKit axis-locked HorizontalOnlyPanOverlay so downward drags on cover art pass to UIKit .zoom dismiss');
  assert.match(swiftUi,/gestureRecognizerShouldBegin/,'HorizontalOnlyPanOverlay must reject vertical drags before began');
  assert.match(swiftUi,/model\.isSwipingArtwork/,'Horizontal artwork skip must coordinate with interactiveDismissShouldBegin');
  assert.match(swiftUi,/scrubGestureActive/,'Scrubber must track GestureState to reset isScrubbing if OS cancels touch');
  assert.doesNotMatch(swiftUi,/\.italic\([^)]+\)/,'Avoid iOS 16+ Text.italic(Bool) on iOS 15.1 deployment target');
  assert.match(swiftUi,/loadedUri == uri/,'NativeCoverArtImage must key loaded image by URI so switching covers updates live');
  assert.match(swiftUi,/coverIs3D/,'NativeCoverArtImage must adapt cleanly for 3D transparent book covers');
  const hymnCoversTs=fs.readFileSync(path.resolve(__dirname,'..','himnario/data/hymnCovers.ts'),'utf8');
  assert.match(hymnCoversTs,/hymnal-leather-cover\.jpg/,'hymnCovers must bundle the burgundy leather cover');
  assert.match(hymnCoversTs,/EBP_HYMN_COVER\.png/,'hymnCovers must include the original user-made EBP_HYMN_COVER.png artwork');
  assert.match(hymnCoversTs,/EBP_HYMN_COVER_PORTRAIT\.png/,'hymnCovers must bundle the 2:3 portrait EBP_HYMN_COVER_PORTRAIT.png for classic-emblem');
  assert.match(hymnCoversTs,/emblem-burgundy-square\.png/,'emblem-burgundy must define its dedicated 1:1 square album cover');
  assert.match(hymnCoversTs,/emblem-black-square\.png/,'emblem-black must define its dedicated 1:1 square album cover');
  assert.match(hymnCoversTs,/id:\s*"classic-emblem"/,'hymnCovers must register the classic-emblem cover option');
  const backdropBlocks=hymnCoversTs.match(/backdrop:\s*(?:DEFAULT_COVER_BACKDROP|\{)/g)||[];
  assert.equal(backdropBlocks.length,6,'All 6 Portada del Himnario presets must define a dynamic backdrop palette');
  assert.match(swiftUi,/backdropHexes/,'NativeAppleMusicBackdrop must accept dynamic cover backdrop colors');
  assert.match(swiftUi,/dominantMeshPalette/,'NativeAppleMusicBackdrop must include automatic UIImage dominant-color fallback');
  assert.match(swiftUi,/\.preferredColorScheme\(model\.isDarkMode \? \.dark : \.light\)/,'NativeMusicPlayer must adapt dynamically to Light Mode and Dark Mode');
  assert.match(swiftUi,/struct PlayerThemePalette/,'NativeMusicPlayerSwiftUI must define semantic Light/Dark theme ink tokens');
  const modelSwift=fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/ios/NativeMusicPlayerModel.swift'),'utf8');
  assert.match(modelSwift,/func dominantMeshPalette\(/,'NativeCoverImageCache must compute offscreen dominant-color fallback');
  assert.match(modelSwift,/ebpLightBlended/,'NativeMusicPlayerModel must compute light-mode cover-blended backing color');
  const musicPlayerTsx=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/MusicPlayer.tsx'),'utf8');
  assert.match(musicPlayerTsx,/isDarkMode=\{isDarkMode\}/,'MusicPlayer must pass isDarkMode into NativeMusicPlayerView');
  assert.match(musicPlayerTsx,/resolveActiveHymnCover/,'MusicPlayer must sync its album cover with the selected Portada del Himnario');
  assert.match(musicPlayerTsx,/coverIs3D=\{activeCoverIs3D\}/,'MusicPlayer must forward coverIs3D to NativeMusicPlayerView');
  assert.match(musicPlayerTsx,/backdropColors=\{activeCoverBackdrop\.mesh\}/,'MusicPlayer must forward active portada 9-stop MeshGradient colors to Swift');
  assert.match(musicPlayerTsx,/backdropBaseColor=\{activeCoverBackdrop\.base\}/,'MusicPlayer must forward active portada backing color to Swift VC');
  assert.match(musicPlayerTsx,/colors=\{activeCoverBackdrop\.playerGradient\}/,'Android/Web MusicPlayer must use active portada gradient');
  const favScreenTsx=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/screens/FavoritesScreen.tsx'),'utf8');
  assert.match(favScreenTsx,/favoritesWashDark/,'FavoritesScreen atmospheric wash must adapt to active portada');
  const rnTopBarSlice=musicPlayerTsx.slice(musicPlayerTsx.indexOf('const renderTopBar ='),musicPlayerTsx.indexOf('const renderArtworkStage ='));
  assert.ok(rnTopBarSlice.indexOf('ios="xmark"')>=0 && rnTopBarSlice.indexOf('ios="chevron.down"')>rnTopBarSlice.indexOf('ios="xmark"'),'RN fallback top bar must place X on left and chevron.down on right');
  const hostSwift=fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/ios/NativeMusicPlayerHostView.swift'),'utf8');
  assert.match(hostSwift,/model\.isDarkMode \? \.lightContent : \.darkContent/,'NativeMusicPlayerViewController must adapt status bar style to Light/Dark Mode');
  assert.match(hostSwift,/UIViewController\.Transition\.ZoomOptions/);
  assert.match(hostSwift,/\.zoom\(options:/);
  assert.match(hostSwift,/interactiveDismissShouldBegin/);
  assert.match(hostSwift,/return context\.willBegin/,'Zoom dismiss must respect UIKit context.willBegin for nested scroll views & landscape controls');
  assert.match(hostSwift,/view\.isOpaque = true/,'Presented player VC backing must be opaque burgundy to prevent corner/rotation flash');
  assert.match(hostSwift,/flushPendingDismissCallbacks/,'Programmatic dismiss must wait for vc.dismiss completion before releasing orientation lock');
  assert.match(hostSwift,/transitionCoordinator/,'NativeMusicPlayerViewController must hook transitionCoordinator so interactive .zoom swipe-down always notifies JS and clears showFullPlayer');
  assert.match(hostSwift,/scheduleReconcileRetry/,'NativeMusicPlayerHostView must yield a runloop tick before re-presenting after .zoom dismiss to prevent UIKit touch freeze');
  assert.match(hostSwift,/clearZoomTransition/,'NativeMusicPlayerHostView must clear preferredTransition after dismiss so reused VC never holds stale _UIZoomTransitionController state');
  assert.match(hostSwift,/modalTransitionStyle = \.coverVertical/,'Top-left X stop-and-close must clear .zoom and use crisp coverVertical dismiss for instant exit');
  assert.match(hostSwift,/"phase":\s*"pauseOnly"/,'Top-left X close must pause audio idempotently on Frame 1 before dismissing');
  assert.match(hostSwift,/"phase":\s*"complete"/,'Top-left X close must clear player after dismiss finishes');
  assert.match(hostSwift,/onOpenCoverPicker/,'NativeMusicPlayerHostView must forward onOpenCoverPicker event to open HymnCoverPopover');
  assert.match(hostSwift,/armTransitionWatchdog/,'NativeMusicPlayerHostView must include a watchdog so interrupted UIKit transitions never deadlock');
  assert.match(hostSwift,/lastSyncedVisibleProp/,'NativeMusicPlayerHostView.setVisible must ignore redundant visible=true re-renders during native dismiss');
  assert.match(hostSwift,/NativeMusicPlayerViewController/);
  assert.match(hostSwift,/PassthroughModalHostContainer/);
  assert.match(hostSwift,/mountChildComponentView/);
  const zoomSwift=fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/ios/NativeMusicPlayerZoomSourceView.swift'),'utf8');
  assert.match(zoomSwift,/NativeMusicPlayerZoomSourceRegistry/);
  assert.match(zoomSwift,/NativeMusicPlayerZoomSourceView/);
  assert.match(zoomSwift,/min\(requested, halfHeight\)/,'Zoom source capsule cornerRadius must clamp to half height in compact landscape');
  assert.match(zoomSwift,/UIPanGestureRecognizer/,'NativeMusicPlayerZoomSourceView must attach a native UIKit upward pan recognizer for iOS 26 BottomAccessory swipe-up');
  assert.match(zoomSwift,/let onSwipeUp = EventDispatcher\(\)/,'NativeMusicPlayerZoomSourceView must dispatch onSwipeUp to MiniPlayer');
  assert.match(zoomSwift,/gestureRecognizerShouldBegin/,'Native swipe-up pan must yield immediately on taps, long-presses, downward drags, and horizontal track swipes');
  assert.doesNotMatch(zoomSwift,/self\.transform\s*=/,'NativeMusicPlayerZoomSourceView must never mutate transform before UIKit .zoom snapshots its source rect');
  const authSwiftUi=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/AuthSheetSwiftUI.tsx'),'utf8');
  assert.match(authSwiftUi,/renderMenuButtonRow\(t\.profileChurches,\s*'map',\s*onOpenChurches,\s*t\.profileMap\)/,'Cuenta Quick Access must restore v2.0.0 Iglesias map shortcut');
  const authSheet=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/AuthSheet.tsx'),'utf8');
  assert.match(authSheet,/renderMenuRow\(\s*t\.profileChurches,\s*'map',\s*'map'/,'AuthSheet fallback Quick Access must restore v2.0.0 Iglesias map shortcut');
  const miniPlayer=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/MiniPlayer.tsx'),'utf8');
  assert.match(miniPlayer,/NativeMusicPlayerZoomSourceView/);
  assert.match(miniPlayer,/\/favorites\/playlist\//,'Accessory zoom source must stay active on nested Favorites playlist routes');
  assert.match(miniPlayer,/iosCapsule/);
  assert.match(miniPlayer,/inline-dock/);
  assert.match(miniPlayer,/MarqueeTitle/);
  assert.match(miniPlayer,/MiniPlayerProgressHairline/);
  assert.match(miniPlayer,/formatMiniTitle/,'MiniPlayer must prefix hymn/estribillo number before title without author clutter');
  assert.match(miniPlayer,/return `\$\{prefix\} \$\{item\.title\}`;/,'MiniPlayer title must separate number and title with a clean space (no # or middot)');
  assert.doesNotMatch(miniPlayer,/return `\$\{prefix\} · \$\{item\.title\}`/,'MiniPlayer title must not include middot separator');
  assert.match(miniPlayer,/lastOpenTapAtRef/,'MiniPlayer must debounce rapid repeated taps so mid-zoom close/reopen pulses never freeze UIKit .zoom');
  assert.match(miniPlayer,/ios="backward\.fill"/,'MiniPlayer must include native Previous (backward.fill) button alongside Play/Pause and Next');
  assert.doesNotMatch(miniPlayer,/audioCredit\?\.name/,'MiniPlayer must not display author/credit subtitle details');
  const swiftPlayer=fs.readFileSync(path.resolve(__dirname,'..','himnario/modules/native-music-player/ios/NativeMusicPlayerSwiftUI.swift'),'utf8');
  assert.match(swiftPlayer,/struct HorizontalOnlyPanOverlay: UIViewRepresentable/,'NativeMusicPlayerSwiftUI must use axis-locked UIKit HorizontalOnlyPanOverlay so downward drags on artwork pass to .zoom dismiss');
  assert.doesNotMatch(swiftPlayer,/\.simultaneousGesture\(artworkSwipeGesture/,'artworkStage must not attach a SwiftUI DragGesture that blocks middle swipe-down');
  const hymnReader=fs.readFileSync(path.resolve(__dirname,'..','himnario/app/hymn/[id].tsx'),'utf8');
  assert.match(hymnReader,/landscapeInlineMiniPlayerVisible/,'Landscape Hymn Reader must keep inline-dock MiniPlayer mounted while full player is open on iOS');
  assert.match(hymnReader,/miniPlayerVisible[\s\S]*?\(Platform\.OS === 'ios' \|\| !showFullPlayer\)/,'Portrait Hymn Reader must keep miniPlayerVisible active during iOS full-player swipe-down so prev/next arrows never hide or jump');
  assert.match(hymnReader,/navArrowsAnimStyle/,'Prev/next arrows must use smooth UI-thread navArrowsAnimStyle');
  const toastCapsule=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/ToastCapsule.tsx'),'utf8');
  assert.match(toastCapsule,/GlassSurface/,'ToastCapsule must render on native Liquid GlassSurface');
  assert.match(toastCapsule,/glassEffectStyle="regular"/,'ToastCapsule must use .regular Liquid Glass matching Oyelo');
  assert.match(toastCapsule,/ios="xmark"/,'ToastCapsule must expose Oyelo-style xmark dismiss button');
  const toastUtil=fs.readFileSync(path.resolve(__dirname,'..','himnario/utils/toast.ts'),'utf8');
  assert.match(toastUtil,/onDismiss:\s*dismissCurrentToast/,'Toast helpers must wire xmark dismiss to sonner-native toast.dismiss');
  const modSrc=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/CommunityModeration.tsx'),'utf8');
  assert.match(modSrc,/<ToastCapsule/,'CommunityModeration must use shared Liquid Glass ToastCapsule');
  const profileSrc=fs.readFileSync(path.resolve(__dirname,'..','himnario/components/CommunityProfile.tsx'),'utf8');
  assert.match(profileSrc,/<ToastCapsule/,'CommunityProfile must use shared Liquid Glass ToastCapsule');
  const tabsLayout=fs.readFileSync(path.resolve(__dirname,'..','himnario/app/(tabs)/_layout.tsx'),'utf8');
  assert.match(tabsLayout,/NativeTabs\.BottomAccessory/);
  const rootLayout=fs.readFileSync(path.resolve(__dirname,'..','himnario/app/_layout.tsx'),'utf8');
  assert.match(rootLayout,/usesNativeTabAccessory/);
  assert.match(rootLayout,/setPlayerOrientationClaim/);
  assert.match(rootLayout,/usesInlineHymnLandscapeMiniPlayer/);
});
function provider(snapshot){let full=false;const opens=[],clears=[];const native={open:(...args)=>{opens.push(args);return Promise.resolve();},clear:()=>{clears.push(true);return Promise.resolve();},subscribe:()=>()=>{},getSnapshot:()=>snapshot};const react={createContext:()=>({Provider:{}}),createElement:(type,props)=>({type,props}),useContext:()=>{},useState:initial=>[initial===false?full:initial,v=>{full=v;}],useEffect:()=>{},useSyncExternalStore:(_,get)=>get()};react.default=react;
const mod=compile('himnario/context/NowPlayingContext.tsx',{react,'react-native':{Platform:{OS:'ios'}},'@react-native-async-storage/async-storage':{default:{}},'expo-asset':{Asset:{fromModule:()=>({localUri:'file:///cover.jpg'})}},'../utils/haptics':{},'../audio/native-player':{nativePlayer:native,setTrackTitleResolver:()=>{},setLockScreenArtworkUri:()=>{}},'../audio/offline-audio':{refreshOfflineAudio:()=>{}},'./LanguageContext':{useLanguage:()=>({hymnLanguage:'es'})},'../data/alabanzasEnglish':{ALABANZAS_ENGLISH:{}},'../data/hymnCovers':{hymnCoversStore:{subscribe:()=>()=>{},getSnapshot:()=>({selectedId:'classic-default',favoriteIds:[],downloadingIds:new Set(),savedIds:new Set(),localUris:{},squareLocalUris:{},bytes:0,downloadingAll:false})},initHymnCovers:async()=>{},resolveActiveHymnCover:()=>({preset:{id:'classic-default'},source:101,is3D:false})}});
return {value:()=>mod.NowPlayingProvider({children:null}).props.value,opens,clears,full:()=>full};}
test('expanding a loaded track does not restart audio and minimizing never clears it',()=>{const f=provider({currentHymnId:'14',error:null});f.value().openPlayer('14');assert.equal(f.full(),true);assert.equal(f.opens.length,0);f.value().closeFullPlayer();assert.equal(f.full(),false);assert.equal(f.clears.length,0);f.value().clearNowPlaying();assert.equal(f.clears.length,1);});
test('a new track, explicit queue change or failed track still reaches native playback',()=>{let f=provider({currentHymnId:'14',error:null});f.value().openPlayer('5');assert.deepEqual(f.opens[0],['5',undefined]);f.value().openPlayer('14',['14','15']);assert.deepEqual(f.opens[1],['14',['14','15']]);f=provider({currentHymnId:'14',error:'failed'});f.value().openPlayer('14');assert.equal(f.opens.length,1);});
test('dual portrait vs square hymn covers match each escudo container ratio and fall back cleanly offline',()=>{
  const covers=compile('himnario/data/hymnCovers.ts',{
    'react-native':{Platform:{OS:'ios'}},
    'expo-file-system/legacy':{cacheDirectory:'file:///cache/',documentDirectory:'file:///docs/',makeDirectoryAsync:async()=>{},getInfoAsync:async()=>({exists:false}),downloadAsync:async()=>({status:200}),deleteAsync:async()=>{},moveAsync:async()=>{}},
    '@react-native-async-storage/async-storage':{default:{getItem:async()=>null,setItem:async()=>{}}},
    '../assets/images/hymnal-leather-cover.jpg':101,
    '../assets/images/EBP_HYMN_COVER.png':102,
    '../assets/images/EBP_HYMN_COVER_PORTRAIT.png':103,
  });
  const baseState={selectedId:'emblem-burgundy',favoriteIds:[],downloadingIds:new Set(),savedIds:new Set(),localUris:{},squareLocalUris:{},bytes:0,downloadingAll:false};
  // 1. Escudo dorado: 2:3 3D book in portrait (Home/pickers), 1:1 full-bleed leather square in MusicPlayer/MiniPlayer/Favorites
  const goldPortrait=covers.resolveActiveHymnCover(baseState,null,'portrait');
  assert.equal(goldPortrait.source.uri,'https://audio.himnarioebp.com/hymn-covers/newer-hymn-cover.png');
  assert.equal(goldPortrait.is3D,true);
  const goldSquare=covers.resolveActiveHymnCover(baseState,null,'square');
  assert.equal(goldSquare.source.uri,'https://audio.himnarioebp.com/hymn-covers/emblem-burgundy-square.png');
  assert.equal(goldSquare.is3D,false);
  // 2. Escudo plateado: 2:3 3D book in portrait, 1:1 full-bleed black leather square in square slots
  const silverState={...baseState,selectedId:'emblem-black'};
  const silverPortrait=covers.resolveActiveHymnCover(silverState,null,'portrait');
  assert.equal(silverPortrait.source.uri,'https://audio.himnarioebp.com/hymn-covers/newer-dark-hymn-cover.png');
  assert.equal(silverPortrait.is3D,true);
  const silverSquare=covers.resolveActiveHymnCover(silverState,null,'square');
  assert.equal(silverSquare.source.uri,'https://audio.himnarioebp.com/hymn-covers/emblem-black-square.png');
  assert.equal(silverSquare.is3D,false);
  // 3. Escudo oficial: 2:3 portrait EBP-ALBULM-OG (103) in Home/pickers, 1:1 square EBP_HYMN_COVER (102) in MusicPlayer/MiniPlayer/Favorites
  const ogState={...baseState,selectedId:'classic-emblem'};
  const ogPortrait=covers.resolveActiveHymnCover(ogState,null,'portrait');
  assert.equal(ogPortrait.source,103);
  assert.equal(ogPortrait.is3D,false);
  const ogSquare=covers.resolveActiveHymnCover(ogState,null,'square');
  assert.equal(ogSquare.source,102);
  assert.equal(ogSquare.is3D,false);
  // 4. Offline square failure falls back to same preset's cached portrait file before other presets
  const offlineFallback=covers.resolveActiveHymnCover({...baseState,localUris:{'emblem-burgundy':'file:///cache/hymn-covers/emblem-burgundy.png'}},'emblem-burgundy','square');
  assert.equal(offlineFallback.source.uri,'file:///cache/hymn-covers/emblem-burgundy.png');
  assert.equal(offlineFallback.is3D,true);
});
