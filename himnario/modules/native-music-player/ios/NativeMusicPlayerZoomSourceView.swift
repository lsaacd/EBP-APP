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
/// out of the capsule with continuous pill curvature.
public final class NativeMusicPlayerZoomSourceView: ExpoView {
  internal var isPrimarySource: Bool = true
  internal var capsuleRadius: CGFloat = 0

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .clear
    clipsToBounds = false
    layer.cornerCurve = .continuous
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
}
