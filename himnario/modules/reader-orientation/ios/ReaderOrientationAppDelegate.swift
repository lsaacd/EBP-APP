import ExpoModulesCore
import UIKit

/// Thread-safe holder for the active iPhone orientation mask.
/// iPad (`supportsTablet: true`) always returns `.all` so Split View / Slide Over
/// and Apple App Store multitasking guidelines stay 100% compliant.
internal final class ReaderOrientationStore: @unchecked Sendable {
  static let shared = ReaderOrientationStore()

  private let lock = NSLock()
  private var _allowedMask: UIInterfaceOrientationMask = .portrait

  private init() {}

  var allowedMask: UIInterfaceOrientationMask {
    lock.lock()
    defer { lock.unlock() }
    return _allowedMask
  }

  func setAllowedMask(_ mask: UIInterfaceOrientationMask) {
    lock.lock()
    _allowedMask = mask
    lock.unlock()
  }

  static func primaryApplicationWindowScene() -> UIWindowScene? {
    let appScenes = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .filter { $0.session.role == .windowApplication }

    return appScenes.first(where: { $0.activationState == .foregroundActive })
      ?? appScenes.first(where: { $0.activationState == .foregroundInactive })
      ?? appScenes.first
  }
}

@objc(ReaderOrientationAppDelegate)
public class ReaderOrientationAppDelegate: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    supportedInterfaceOrientationsFor window: UIWindow?
  ) -> UIInterfaceOrientationMask {
    if UIDevice.current.userInterfaceIdiom == .pad {
      return .all
    }
    return ReaderOrientationStore.shared.allowedMask
  }
}
