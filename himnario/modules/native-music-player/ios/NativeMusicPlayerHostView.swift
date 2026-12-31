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
    view.backgroundColor = .clear
    view.isOpaque = false
    modalPresentationStyle = .fullScreen
    modalPresentationCapturesStatusBarAppearance = true
    if #available(iOS 16.4, *) {
      safeAreaRegions = .all
    }
  }

  @MainActor @objc required dynamic init?(coder aDecoder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override var preferredStatusBarStyle: UIStatusBarStyle {
    .lightContent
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

  override func viewDidDisappear(_ animated: Bool) {
    super.viewDidDisappear(animated)
    if isBeingDismissed || presentingViewController == nil {
      onNativeDismissed?()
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
  private var isProgrammaticallyDismissing = false
  private var isPresentingOrDismissing = false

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
      self.dismissPresentedPlayer(notifyJS: true)
    }
    model.onStopAndClose = { [weak self] in
      guard let self else { return }
      self.dismissPresentedPlayer(notifyJS: false)
      self.onStopAndClose([:])
    }
    model.onOpenLyrics = { [weak self] in
      guard let self else { return }
      self.dismissPresentedPlayer(notifyJS: false)
      self.onOpenLyrics([:])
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
      self.dismissPresentedPlayer(notifyJS: false)
      self.onOpenComments([:])
    }
    model.onOpenProjector = { [weak self] in
      self?.onOpenProjector([:])
    }
    model.onSetPlaybackRate = { [weak self] rate in
      self?.onSetPlaybackRate(["rate": rate])
    }
    model.onSleepAction = { [weak self] actionId in
      self?.onSleepAction(["actionId": actionId])
    }
    model.onOpenOfflineSettings = { [weak self] in
      guard let self else { return }
      self.dismissPresentedPlayer(notifyJS: false)
      self.onOpenOfflineSettings([:])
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
      options.dimmingColor = UIColor.black.withAlphaComponent(0.32)
      options.interactiveDismissShouldBegin = { [weak self] context in
        guard let self else { return true }
        if self.model.isScrubbing {
          return false
        }
        if self.model.isPortraitLyricsOpen {
          // Let inline hymn lyrics scroll freely while keeping the top bar/header draggable
          return context.location.y < 140
        }
        return true
      }
      vc.preferredTransition = .zoom(options: options) { [weak targetWindow] _ in
        NativeMusicPlayerZoomSourceRegistry.shared.bestVisibleSourceView(in: targetWindow)
      }
    }
  }

  private func reconcilePresentation() {
    guard !isPresentingOrDismissing else { return }
    let vc = ensurePlayerViewController()

    if desiredVisible {
      guard window != nil else { return }
      if vc.presentingViewController != nil {
        model.visible = true
        return
      }
      guard let presenter = topPresentingViewController() else { return }
      guard !presenter.isBeingDismissed, presenter.presentedViewController == nil else {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.12) { [weak self] in
          self?.reconcilePresentation()
        }
        return
      }

      configureZoomTransition(for: vc, targetWindow: window)
      model.visible = true
      isProgrammaticallyDismissing = false
      isPresentingOrDismissing = true
      presenter.present(vc, animated: true) { [weak self] in
        guard let self else { return }
        self.isPresentingOrDismissing = false
        if !self.desiredVisible {
          self.reconcilePresentation()
        }
      }
    } else {
      model.visible = false
      guard vc.presentingViewController != nil, !vc.isBeingDismissed else { return }
      isProgrammaticallyDismissing = true
      isPresentingOrDismissing = true
      vc.dismiss(animated: true) { [weak self] in
        guard let self else { return }
        self.isPresentingOrDismissing = false
        self.isProgrammaticallyDismissing = false
        if self.desiredVisible {
          self.reconcilePresentation()
        }
      }
    }
  }

  private func dismissPresentedPlayer(notifyJS: Bool) {
    desiredVisible = false
    model.visible = false
    if notifyJS {
      onDismiss([:])
    }
    reconcilePresentation()
  }

  private func handleNativeDismissCompleted() {
    let wasProgrammatic = isProgrammaticallyDismissing
    isProgrammaticallyDismissing = false
    isPresentingOrDismissing = false
    model.isPortraitLyricsOpen = false
    model.isScrubbing = false
    if !wasProgrammatic && desiredVisible {
      desiredVisible = false
      model.visible = false
      onDismiss([:])
    } else if desiredVisible {
      DispatchQueue.main.async { [weak self] in
        self?.reconcilePresentation()
      }
    }
  }

  // MARK: - Prop Setters

  func setVisible(_ visible: Bool) {
    desiredVisible = visible
    model.visible = visible
    reconcilePresentation()
  }
}
