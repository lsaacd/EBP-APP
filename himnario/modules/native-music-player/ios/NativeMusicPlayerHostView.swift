import ExpoModulesCore
import SwiftUI
import UIKit

/// Zero-interference passthrough container inside `NativeMusicPlayerViewController.view`
/// that hosts React Native child `<Modal>` anchors (`ShareSheet`, `AddToPlaylistModal`,
/// `ProjectorModal`) so Fabric's `RCTModalHostViewComponentView` resolves
/// `[self reactViewController]` directly to `NativeMusicPlayerViewController` and
/// presents child sheets cleanly on top of the zoomed modal player.
private final class PassthroughModalHostContainer: UIView {
  override init(frame: CGRect) {
    super.init(frame: frame)
    backgroundColor = .clear
    clipsToBounds = false
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let hit = super.hitTest(point, with: event)
    return hit === self ? nil : hit
  }
}

/// True modally presented SwiftUI hosting controller using Apple's native iOS 18+/26
/// `UIViewController.Transition.zoom` anchored to the live Mini-Player capsule.
private final class NativeMusicPlayerViewController: UIHostingController<NativeMusicPlayerRootView> {
  private let model: NativeMusicPlayerModel
  let childModalHostContainer = PassthroughModalHostContainer()
  var onNativeDismissed: (() -> Void)?

  init(model: NativeMusicPlayerModel) {
    self.model = model
    super.init(rootView: NativeMusicPlayerRootView(model: model))
    // Solid cover-matched backing keeps 120 Hz zoom corner rounding and portrait <-> landscape
    // rotations seamless in both Light and Dark mode without flashing mismatched seams.
    applyThemeBacking(hex: model.backdropBaseColor, isDark: model.isDarkMode)
    view.isOpaque = true
    modalPresentationStyle = .fullScreen
    modalPresentationCapturesStatusBarAppearance = true
    if #available(iOS 16.4, *) {
      safeAreaRegions = .all
    }
  }

  func applyThemeBacking(hex: String?, isDark: Bool) {
    if isDark {
      view.backgroundColor = UIColor.ebpHex(hex)
        ?? UIColor(red: 0.118, green: 0.039, blue: 0.051, alpha: 1.0)
    } else {
      view.backgroundColor = UIColor.ebpLightBlended(from: hex)
    }
    overrideUserInterfaceStyle = isDark ? .dark : .light
    setNeedsStatusBarAppearanceUpdate()
  }

  @MainActor @objc required dynamic init?(coder aDecoder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override var preferredStatusBarStyle: UIStatusBarStyle {
    model.isDarkMode ? .lightContent : .darkContent
  }

  override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
    UIDevice.current.userInterfaceIdiom == .pad ? .all : .allButUpsideDown
  }

  override func viewDidLoad() {
    super.viewDidLoad()
    childModalHostContainer.frame = .zero
    childModalHostContainer.autoresizingMask = []
    view.addSubview(childModalHostContainer)
  }

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    syncSafeInsets()
  }

  override func viewSafeAreaInsetsDidChange() {
    super.viewSafeAreaInsetsDidChange()
    syncSafeInsets()
  }

  override func viewWillDisappear(_ animated: Bool) {
    super.viewWillDisappear(animated)
    // Official UIKit hook for interactive iOS 18/26 `.zoom` swipe-down dismissal:
    // fires the instant the interactive transition finishes (or ignores if cancelled),
    // ensuring JS `showFullPlayer` never gets stuck at `true` after swiping down.
    if let coordinator = transitionCoordinator {
      coordinator.animate(alongsideTransition: nil) { [weak self] context in
        guard let self, !context.isCancelled else { return }
        DispatchQueue.main.async { [weak self] in
          guard let self else { return }
          if self.presentingViewController == nil && self.presentedViewController == nil {
            self.onNativeDismissed?()
          }
        }
      }
    }
  }

  override func viewDidDisappear(_ animated: Bool) {
    super.viewDidDisappear(animated)
    if isBeingDismissed || presentingViewController == nil {
      onNativeDismissed?()
    } else {
      // Fallback for iOS 18/26 `.zoom` transitions where `presentingViewController` clears
      // right after `viewDidDisappear` returns.
      DispatchQueue.main.async { [weak self] in
        guard let self else { return }
        if self.presentingViewController == nil && self.presentedViewController == nil {
          self.onNativeDismissed?()
        }
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.16) { [weak self] in
        guard let self else { return }
        if self.presentingViewController == nil && self.presentedViewController == nil {
          self.onNativeDismissed?()
        }
      }
    }
  }

  private func syncSafeInsets() {
    let insets = view.window?.safeAreaInsets ?? view.safeAreaInsets
    let next = EdgeInsets(
      top: insets.top,
      leading: insets.left,
      bottom: insets.bottom,
      trailing: insets.right
    )
    if model.hostSafeInsets != next {
      model.hostSafeInsets = next
    }
  }
}

public final class NativeMusicPlayerHostView: ExpoView {
  internal let model = NativeMusicPlayerModel()

  let onDismiss = EventDispatcher()
  let onStopAndClose = EventDispatcher()
  let onOpenLyrics = EventDispatcher()
  let onTogglePlayPause = EventDispatcher()
  let onSkipPrev = EventDispatcher()
  let onSkipNext = EventDispatcher()
  let onSeek = EventDispatcher()
  let onToggleShuffle = EventDispatcher()
  let onCycleRepeat = EventDispatcher()
  let onToggleFavorite = EventDispatcher()
  let onShare = EventDispatcher()
  let onReact = EventDispatcher()
  let onOpenPlaylist = EventDispatcher()
  let onOpenComments = EventDispatcher()
  let onOpenProjector = EventDispatcher()
  let onOpenCoverPicker = EventDispatcher()
  let onSetPlaybackRate = EventDispatcher()
  let onSleepAction = EventDispatcher()
  let onOpenOfflineSettings = EventDispatcher()
  let onFlip180 = EventDispatcher()
  let onSwitchPortrait = EventDispatcher()
  let onSwitchLandscape = EventDispatcher()
  let onSelectQueueTrack = EventDispatcher()
  let onOpenCreditUrl = EventDispatcher()

  private var playerVC: NativeMusicPlayerViewController?
  private var mountedChildViews: [UIView] = []
  private var desiredVisible = false
  private var lastSyncedVisibleProp = false
  private var isProgrammaticallyDismissing = false
  private var isPresentingOrDismissing = false
  private var pendingNotifyJSOnDismiss = false
  private var pendingDismissCompletions: [() -> Void] = []
  private var retryWorkItem: DispatchWorkItem?
  private var transitionWatchdog: DispatchWorkItem?

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .clear
    clipsToBounds = false
    isOpaque = false
    isUserInteractionEnabled = false

    wireCallbacks()
    _ = ensurePlayerViewController()
  }

  deinit {
    retryWorkItem?.cancel()
    transitionWatchdog?.cancel()
    let vc = playerVC
    if let vc, vc.presentingViewController != nil {
      DispatchQueue.main.async {
        vc.dismiss(animated: false)
      }
    }
  }

  private func ensurePlayerViewController() -> NativeMusicPlayerViewController {
    if let existing = playerVC {
      return existing
    }
    let vc = NativeMusicPlayerViewController(model: model)
    vc.onNativeDismissed = { [weak self] in
      self?.handleNativeDismissCompleted()
    }
    _ = vc.view // Trigger viewDidLoad so childModalHostContainer exists before RN mounts children
    for child in mountedChildViews {
      if child.superview !== vc.childModalHostContainer {
        vc.childModalHostContainer.addSubview(child)
      }
    }
    playerVC = vc
    return vc
  }

  private func wireCallbacks() {
    model.onDismiss = { [weak self] in
      guard let self else { return }
      self.dismissPresentedPlayer(notifyDismiss: true)
    }
    model.onStopAndClose = { [weak self] in
      guard let self else { return }
      // Pause audio idempotently on Frame 1 (never toggles playback back on) and dismiss via
      // crisp native coverVertical instead of slower .zoom toward a MiniPlayer about to unmount.
      self.model.isPlaying = false
      self.onStopAndClose(["phase": "pauseOnly"])
      self.clearZoomTransition(on: self.playerVC)
      self.playerVC?.modalTransitionStyle = .coverVertical
      self.dismissPresentedPlayer(notifyDismiss: false) { [weak self] in
        self?.onStopAndClose(["phase": "complete"])
      }
    }
    model.onOpenLyrics = { [weak self] in
      guard let self else { return }
      self.dismissPresentedPlayer(notifyDismiss: false) { [weak self] in
        self?.onOpenLyrics([:])
      }
    }
    model.onTogglePlayPause = { [weak self] in
      self?.onTogglePlayPause([:])
    }
    model.onSkipPrev = { [weak self] silent in
      self?.onSkipPrev(["silent": silent])
    }
    model.onSkipNext = { [weak self] silent in
      self?.onSkipNext(["silent": silent])
    }
    model.onSeek = { [weak self] seconds in
      self?.onSeek(["seconds": seconds])
    }
    model.onToggleShuffle = { [weak self] in
      self?.onToggleShuffle([:])
    }
    model.onCycleRepeat = { [weak self] in
      self?.onCycleRepeat([:])
    }
    model.onToggleFavorite = { [weak self] in
      self?.onToggleFavorite([:])
    }
    model.onShare = { [weak self] in
      self?.onShare([:])
    }
    model.onReact = { [weak self] value in
      self?.onReact(["value": value])
    }
    model.onOpenPlaylist = { [weak self] in
      self?.onOpenPlaylist([:])
    }
    model.onOpenComments = { [weak self] in
      guard let self else { return }
      self.dismissPresentedPlayer(notifyDismiss: false) { [weak self] in
        self?.onOpenComments([:])
      }
    }
    model.onOpenProjector = { [weak self] in
      self?.onOpenProjector([:])
    }
    model.onOpenCoverPicker = { [weak self] in
      self?.onOpenCoverPicker([:])
    }
    model.onSetPlaybackRate = { [weak self] rate in
      self?.onSetPlaybackRate(["rate": rate])
    }
    model.onSleepAction = { [weak self] actionId in
      self?.onSleepAction(["actionId": actionId])
    }
    model.onOpenOfflineSettings = { [weak self] in
      guard let self else { return }
      self.dismissPresentedPlayer(notifyDismiss: false) { [weak self] in
        self?.onOpenOfflineSettings([:])
      }
    }
    model.onFlip180 = { [weak self] in
      self?.onFlip180([:])
    }
    model.onSwitchPortrait = { [weak self] in
      self?.onSwitchPortrait([:])
    }
    model.onSwitchLandscape = { [weak self] in
      self?.onSwitchLandscape([:])
    }
    model.onSelectQueueTrack = { [weak self] id in
      self?.onSelectQueueTrack(["id": id])
    }
    model.onOpenCreditUrl = { [weak self] url in
      self?.onOpenCreditUrl(["url": url])
    }
  }

  // MARK: - Fabric Child Modal Mounting (ShareSheet, AddToPlaylistModal, ProjectorModal)

  public override func mountChildComponentView(_ childComponentView: UIView, index: Int) {
    mountedChildViews.removeAll { $0 === childComponentView }
    let clamped = max(0, min(index, mountedChildViews.count))
    mountedChildViews.insert(childComponentView, at: clamped)

    let vc = ensurePlayerViewController()
    let container = vc.childModalHostContainer
    let subIndex = max(0, min(clamped, container.subviews.count))
    container.insertSubview(childComponentView, at: subIndex)
  }

  public override func unmountChildComponentView(_ childComponentView: UIView, index: Int) {
    mountedChildViews.removeAll { $0 === childComponentView }
    childComponentView.removeFromSuperview()
  }

  // MARK: - Window & Presentation Coordinator

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    if window != nil && desiredVisible {
      DispatchQueue.main.async { [weak self] in
        self?.reconcilePresentation()
      }
    }
  }

  private func topPresentingViewController() -> UIViewController? {
    guard let root = window?.rootViewController else { return nil }
    var current = root
    while let presented = current.presentedViewController,
      !presented.isBeingDismissed,
      presented !== playerVC
    {
      current = presented
    }
    return current
  }

  private func configureZoomTransition(
    for vc: NativeMusicPlayerViewController,
    targetWindow: UIWindow?
  ) {
    vc.modalPresentationStyle = .fullScreen
    if #available(iOS 18.0, *) {
      let options = UIViewController.Transition.ZoomOptions()
      options.dimmingColor = UIColor.black.withAlphaComponent(model.isDarkMode ? 0.32 : 0.16)
      options.interactiveDismissShouldBegin = { [weak self] context in
        guard let self else { return context.willBegin }
        if self.model.isScrubbing || self.model.isSwipingArtwork {
          return false
        }
        // Respect UIKit's built-in scroll-view & control negotiation (matching Oyelo's native
        // .navigationTransition(.zoom)): scrolling lyrics/queue or dragging hardware volume stays
        // uninterrupted, while downward drags on top bar, cover art, controls, or scroll top zoom smoothly.
        return context.willBegin
      }
      vc.preferredTransition = .zoom(options: options) { [weak targetWindow] _ in
        NativeMusicPlayerZoomSourceRegistry.shared.bestVisibleSourceView(in: targetWindow)
      }
    }
  }

  private func resetGestureFlags() {
    model.isPortraitLyricsOpen = false
    model.isScrubbing = false
    model.isSwipingArtwork = false
  }

  private func flushPendingDismissCallbacks(emitDismissIfStillHidden: Bool) {
    let shouldNotifyDismiss = pendingNotifyJSOnDismiss && emitDismissIfStillHidden && !desiredVisible
    pendingNotifyJSOnDismiss = false
    let completions = pendingDismissCompletions
    pendingDismissCompletions.removeAll()
    if shouldNotifyDismiss {
      onDismiss([:])
    }
    for completion in completions {
      completion()
    }
  }

  private func scheduleReconcileRetry(after delay: TimeInterval = 0.08) {
    retryWorkItem?.cancel()
    let work = DispatchWorkItem { [weak self] in
      self?.retryWorkItem = nil
      self?.reconcilePresentation()
    }
    retryWorkItem = work
    DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: work)
  }

  private func armTransitionWatchdog() {
    transitionWatchdog?.cancel()
    let work = DispatchWorkItem { [weak self] in
      guard let self else { return }
      self.transitionWatchdog = nil
      guard self.isPresentingOrDismissing else { return }
      if let vc = self.playerVC, vc.isBeingPresented || vc.isBeingDismissed {
        self.armTransitionWatchdog()
        return
      }
      self.isPresentingOrDismissing = false
      self.isProgrammaticallyDismissing = false
      self.reconcilePresentation()
    }
    transitionWatchdog = work
    DispatchQueue.main.asyncAfter(deadline: .now() + 1.2, execute: work)
  }

  private func cancelTransitionWatchdog() {
    transitionWatchdog?.cancel()
    transitionWatchdog = nil
  }

  private func clearZoomTransition(on vc: NativeMusicPlayerViewController?) {
    if #available(iOS 18.0, *) {
      vc?.preferredTransition = nil
    }
  }

  private func reconcilePresentation() {
    guard !isPresentingOrDismissing else { return }
    let vc = ensurePlayerViewController()

    if desiredVisible {
      guard window != nil else { return }
      if vc.presentingViewController != nil {
        if vc.isBeingDismissed || vc.transitionCoordinator != nil {
          scheduleReconcileRetry(after: 0.10)
          return
        }
        model.visible = true
        return
      }
      guard let presenter = topPresentingViewController() else { return }
      guard
        !presenter.isBeingPresented,
        !presenter.isBeingDismissed,
        presenter.presentedViewController == nil,
        presenter.transitionCoordinator == nil,
        !vc.isBeingPresented,
        !vc.isBeingDismissed,
        vc.transitionCoordinator == nil
      else {
        scheduleReconcileRetry(after: 0.10)
        return
      }

      configureZoomTransition(for: vc, targetWindow: window)
      model.visible = true
      isProgrammaticallyDismissing = false
      isPresentingOrDismissing = true
      armTransitionWatchdog()
      presenter.present(vc, animated: true) { [weak self] in
        guard let self else { return }
        self.cancelTransitionWatchdog()
        self.isPresentingOrDismissing = false
        if !self.desiredVisible {
          // Yield a runloop tick so UIKit finishes tearing down the .zoom presentation context before dismissing.
          self.scheduleReconcileRetry(after: 0.06)
        }
      }
    } else {
      guard vc.presentingViewController != nil else {
        clearZoomTransition(on: vc)
        model.visible = false
        resetGestureFlags()
        flushPendingDismissCallbacks(emitDismissIfStillHidden: true)
        return
      }
      if vc.isBeingDismissed { return }
      if vc.isBeingPresented || vc.transitionCoordinator != nil {
        scheduleReconcileRetry(after: 0.10)
        return
      }
      isProgrammaticallyDismissing = true
      isPresentingOrDismissing = true
      armTransitionWatchdog()
      // Keep model.visible = true until the zoom-collapse finishes so lyrics/artwork never
      // snap mid-flight and orientation lock only releases AFTER the card lands in the capsule.
      vc.dismiss(animated: true) { [weak self] in
        guard let self else { return }
        self.cancelTransitionWatchdog()
        self.isPresentingOrDismissing = false
        self.isProgrammaticallyDismissing = false
        self.clearZoomTransition(on: self.playerVC)
        if self.desiredVisible {
          self.flushPendingDismissCallbacks(emitDismissIfStillHidden: false)
          // Never synchronously re-present the same VC inside its own .zoom dismiss completion;
          // wait one tick so UIKit tears down _UIZoomTransitionController / UITransitionView cleanly.
          self.scheduleReconcileRetry(after: 0.08)
        } else {
          self.model.visible = false
          self.resetGestureFlags()
          self.flushPendingDismissCallbacks(emitDismissIfStillHidden: true)
        }
      }
    }
  }

  private func dismissPresentedPlayer(
    notifyDismiss: Bool,
    afterDismiss: (() -> Void)? = nil
  ) {
    desiredVisible = false
    if notifyDismiss {
      pendingNotifyJSOnDismiss = true
    }
    if let afterDismiss {
      pendingDismissCompletions.append(afterDismiss)
    }

    let vc = ensurePlayerViewController()
    guard vc.presentingViewController != nil else {
      cancelTransitionWatchdog()
      clearZoomTransition(on: vc)
      isPresentingOrDismissing = false
      isProgrammaticallyDismissing = false
      model.visible = false
      resetGestureFlags()
      flushPendingDismissCallbacks(emitDismissIfStillHidden: true)
      return
    }
    if vc.isBeingDismissed || isProgrammaticallyDismissing {
      return
    }
    if vc.isBeingPresented || isPresentingOrDismissing || vc.transitionCoordinator != nil {
      scheduleReconcileRetry(after: 0.10)
      return
    }
    reconcilePresentation()
  }

  private func handleNativeDismissCompleted() {
    let wasProgrammatic = isProgrammaticallyDismissing
    if wasProgrammatic {
      // Programmatic dismiss completion handler owns state teardown & deferred JS callbacks.
      return
    }
    cancelTransitionWatchdog()
    clearZoomTransition(on: playerVC)
    isPresentingOrDismissing = false
    resetGestureFlags()
    if desiredVisible {
      desiredVisible = false
      model.visible = false
      pendingNotifyJSOnDismiss = false
      pendingDismissCompletions.removeAll()
      onDismiss([:])
    } else {
      model.visible = false
      flushPendingDismissCallbacks(emitDismissIfStillHidden: true)
    }
  }

  // MARK: - Prop Setters

  func setBackdropBaseColor(_ hex: String?) {
    model.backdropBaseColor = hex
    playerVC?.applyThemeBacking(hex: hex, isDark: model.isDarkMode)
  }

  func setIsDarkMode(_ isDark: Bool) {
    model.isDarkMode = isDark
    playerVC?.applyThemeBacking(hex: model.backdropBaseColor, isDark: isDark)
  }

  func setVisible(_ visible: Bool) {
    let changed = visible != lastSyncedVisibleProp
    lastSyncedVisibleProp = visible
    // Ignore redundant `visible=true` prop commits (e.g., 500ms progress sync re-renders)
    // while a native dismissal (`Letra`, `✕`, `⌄`, or swipe-down) is already in flight or finished,
    // so the player never bounces back open or swallows `onOpenLyrics`.
    if !changed && visible && (!desiredVisible || isProgrammaticallyDismissing || isPresentingOrDismissing) {
      return
    }
    desiredVisible = visible
    if visible {
      pendingNotifyJSOnDismiss = false
      model.visible = true
    } else if playerVC?.presentingViewController == nil {
      isPresentingOrDismissing = false
      isProgrammaticallyDismissing = false
      model.visible = false
      resetGestureFlags()
    }
    reconcilePresentation()
  }
}
