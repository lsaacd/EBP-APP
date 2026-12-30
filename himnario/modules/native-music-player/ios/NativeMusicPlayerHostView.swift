import ExpoModulesCore
import SwiftUI
import UIKit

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

  private var hostingController: UIHostingController<NativeMusicPlayerRootView>?
  private weak var attachedParentVC: UIViewController?
  private var isCurrentlyPresented = false

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .clear
    clipsToBounds = false
    isOpaque = false
    isHidden = true
    isUserInteractionEnabled = false

    wireCallbacks()

    let rootView = NativeMusicPlayerRootView(model: model)
    let hc = UIHostingController(rootView: rootView)
    hc.view.backgroundColor = .clear
    hc.view.isOpaque = false
    hc.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    hc.view.frame = bounds
    if #available(iOS 16.4, *) {
      hc.safeAreaRegions = .all
    }
    addSubview(hc.view)
    hostingController = hc
  }

  deinit {
    detachHostingController()
  }

  private func wireCallbacks() {
    model.onDismiss = { [weak self] in
      self?.onDismiss([:])
    }
    model.onStopAndClose = { [weak self] in
      self?.onStopAndClose([:])
    }
    model.onOpenLyrics = { [weak self] in
      self?.onOpenLyrics([:])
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
      self?.onOpenComments([:])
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
      self?.onOpenOfflineSettings([:])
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
    model.onVisibilityAnimationDone = { [weak self] isVisible in
      guard let self else { return }
      if !isVisible && !self.isCurrentlyPresented {
        self.isHidden = true
        self.isUserInteractionEnabled = false
      }
    }
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    hostingController?.view.frame = bounds
    syncHostSafeInsets()
  }

  public override func safeAreaInsetsDidChange() {
    super.safeAreaInsetsDidChange()
    syncHostSafeInsets()
  }

  public override func traitCollectionDidChange(_ previousTraitCollection: UITraitCollection?) {
    super.traitCollectionDidChange(previousTraitCollection)
    syncHostSafeInsets()
  }

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    if window != nil {
      attachHostingControllerIfNeeded()
      syncHostSafeInsets()
    } else {
      detachHostingController()
    }
  }

  private func syncHostSafeInsets() {
    let insets = window?.safeAreaInsets ?? safeAreaInsets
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

  private func nearestViewController() -> UIViewController? {
    var responder: UIResponder? = self
    while let current = responder {
      if let vc = current as? UIViewController {
        return vc
      }
      responder = current.next
    }
    return window?.rootViewController
  }

  private func attachHostingControllerIfNeeded() {
    guard let hc = hostingController, let parent = nearestViewController() else { return }
    if attachedParentVC === parent, hc.parent === parent {
      return
    }
    detachHostingController()
    parent.addChild(hc)
    hc.view.frame = bounds
    if hc.view.superview !== self {
      addSubview(hc.view)
    }
    hc.didMove(toParent: parent)
    attachedParentVC = parent
  }

  private func detachHostingController() {
    guard let hc = hostingController, hc.parent != nil else { return }
    hc.willMove(toParent: nil)
    hc.removeFromParent()
    attachedParentVC = nil
  }

  // MARK: - Prop Setters

  func setVisible(_ visible: Bool) {
    isCurrentlyPresented = visible
    if visible {
      attachHostingControllerIfNeeded()
      isHidden = false
      isUserInteractionEnabled = true
    } else {
      isUserInteractionEnabled = false
    }
    model.visible = visible
  }
}
