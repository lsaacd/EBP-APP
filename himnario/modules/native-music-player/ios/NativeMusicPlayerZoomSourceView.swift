import ExpoModulesCore
import UIKit

/// Weak registry tracking live Mini-Player capsules across all 3 app contexts:
/// 1. iOS 26 NativeTabs.BottomAccessory (4 main tabs)
/// 2. Floating iOS 26 Liquid Glass MiniPlayer (Hymn Reader & pushed screens)
/// 3. Inline Dock MiniPlayer (sideways landscape Hymn Reader)
internal final class NativeMusicPlayerZoomSourceRegistry {
  static let shared = NativeMusicPlayerZoomSourceRegistry()

  private final class Entry {
    weak var view: NativeMusicPlayerZoomSourceView?
    let registeredAt: CFTimeInterval

    init(view: NativeMusicPlayerZoomSourceView) {
      self.view = view
      self.registeredAt = CACurrentMediaTime()
    }
  }

  private var entries: [Entry] = []
  private let lock = NSLock()

  func register(_ view: NativeMusicPlayerZoomSourceView) {
    lock.lock()
    defer { lock.unlock() }
    entries.removeAll { $0.view == nil || $0.view === view }
    entries.append(Entry(view: view))
  }

  func unregister(_ view: NativeMusicPlayerZoomSourceView) {
    lock.lock()
    defer { lock.unlock() }
    entries.removeAll { $0.view == nil || $0.view === view }
  }

  /// Returns the most recently active, currently visible Mini-Player source view
  /// inside the target window so iOS 18+/26 `UIViewController.Transition.zoom`
  /// morphs seamlessly out of and back into the live capsule.
  func bestVisibleSourceView(in targetWindow: UIWindow?) -> UIView? {
    lock.lock()
    entries.removeAll { $0.view == nil }
    let snapshot = entries.compactMap { $0.view }
    lock.unlock()

    // Prefer the most recently mounted/focused visible source view
    var bestCandidate: NativeMusicPlayerZoomSourceView?
    for view in snapshot.reversed() {
      guard isViewEligibleForZoom(view, in: targetWindow) else { continue }
      if view.isPrimarySource {
        return view
      }
      if bestCandidate == nil {
        bestCandidate = view
      }
    }
    return bestCandidate
  }

  private func isViewEligibleForZoom(
    _ view: UIView,
    in targetWindow: UIWindow?
  ) -> Bool {
    guard let window = view.window else { return false }
    if let targetWindow, window !== targetWindow {
      return false
    }
    guard !view.isHidden, view.alpha > 0.05 else { return false }
    guard view.bounds.width >= 40, view.bounds.height >= 24 else { return false }

    // Ensure no ancestor hides or collapses this view
    var ancestor = view.superview
    while let current = ancestor {
      if current.isHidden || current.alpha <= 0.05 {
        return false
      }
      ancestor = current.superview
    }

    // Must intersect the visible window bounds on screen
    let rectInWindow = view.convert(view.bounds, to: window)
    guard rectInWindow.width >= 40, rectInWindow.height >= 24 else { return false }
    return rectInWindow.intersects(window.bounds)
  }
}

/// Lightweight ExpoView wrapper placed around the live Mini-Player capsule so UIKit's
/// native iOS 18/26 `.zoom` transition morphs the fullscreen sheet directly into and
/// out of the capsule with continuous pill curvature, AND a native UIKit upward pan
/// recognizer reliably opens the full player inside iOS 26 `UITabAccessory` without
/// conflicting with taps, long-press menus, playback buttons, or horizontal track swipes.
public final class NativeMusicPlayerZoomSourceView: ExpoView, UIGestureRecognizerDelegate {
  internal var isPrimarySource: Bool = true
  internal var capsuleRadius: CGFloat = 0
  internal var swipeUpEnabled: Bool = true
  let onSwipeUp = EventDispatcher()

  private var swipeUpPan: UIPanGestureRecognizer?
  private var didTriggerSwipeUp = false

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .clear
    clipsToBounds = false
    layer.cornerCurve = .continuous

    let pan = UIPanGestureRecognizer(target: self, action: #selector(handleSwipeUpPan(_:)))
    pan.maximumNumberOfTouches = 1
    pan.cancelsTouchesInView = true
    pan.delaysTouchesBegan = false
    pan.delaysTouchesEnded = false
    pan.delegate = self
    addGestureRecognizer(pan)
    swipeUpPan = pan
  }

  deinit {
    NativeMusicPlayerZoomSourceRegistry.shared.unregister(self)
  }

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    if window != nil {
      NativeMusicPlayerZoomSourceRegistry.shared.register(self)
    } else {
      NativeMusicPlayerZoomSourceRegistry.shared.unregister(self)
    }
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    let halfHeight = bounds.height * 0.5
    let requested = capsuleRadius > 0 ? capsuleRadius : 29
    let targetRadius = halfHeight > 0 ? min(requested, halfHeight) : requested
    if abs(layer.cornerRadius - targetRadius) > 0.5 {
      layer.cornerRadius = targetRadius
    }
  }

  public override func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
    guard gestureRecognizer === swipeUpPan else {
      return super.gestureRecognizerShouldBegin(gestureRecognizer)
    }
    guard swipeUpEnabled, window != nil, bounds.height > 0, let pan = gestureRecognizer as? UIPanGestureRecognizer else {
      return false
    }
    let vel = pan.velocity(in: self)
    let trans = pan.translation(in: self)
    // Begin ONLY on a clear upward drag/flick — immediately yield on taps, long-presses,
    // downward drags, and horizontal track-carousel swipes so all MiniPlayer features stay untouched.
    let upwardByVelocity = vel.y < -35 && abs(vel.y) > abs(vel.x) * 1.2
    let upwardByTranslation = trans.y < -4 && abs(trans.y) > abs(trans.x) * 1.2
    return upwardByVelocity || upwardByTranslation
  }

  public func gestureRecognizer(
    _ gestureRecognizer: UIGestureRecognizer,
    shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer
  ) -> Bool {
    // Once a genuine upward swipe begins on the MiniPlayer pill, prevent the underlying
    // tab scroll view or JS Pressable from simultaneously scrolling or firing a duplicate tap.
    return false
  }

  @objc private func handleSwipeUpPan(_ pan: UIPanGestureRecognizer) {
    let trans = pan.translation(in: self)
    let vel = pan.velocity(in: self)
    switch pan.state {
    case .began:
      didTriggerSwipeUp = false
      if trans.y <= -12 || vel.y <= -260 {
        triggerSwipeUpOnce()
      }
    case .changed:
      if !didTriggerSwipeUp && (trans.y <= -12 || vel.y <= -260) {
        triggerSwipeUpOnce()
      }
    case .ended:
      if !didTriggerSwipeUp && (trans.y <= -8 || vel.y <= -180) {
        triggerSwipeUpOnce()
      }
      didTriggerSwipeUp = false
    case .cancelled, .failed:
      didTriggerSwipeUp = false
    default:
      break
    }
  }

  private func triggerSwipeUpOnce() {
    guard !didTriggerSwipeUp, swipeUpEnabled else { return }
    didTriggerSwipeUp = true
    onSwipeUp([:])
  }
}
