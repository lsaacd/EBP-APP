import ExpoModulesCore
import UIKit

internal enum HomeQuickActionType {
  static let prefix = "com.elbuenpastor.quickaction."
  static let search = "com.elbuenpastor.quickaction.search"
  static let favorites = "com.elbuenpastor.quickaction.favorites"
  static let churches = "com.elbuenpastor.quickaction.churches"
  static let dailyVerse = "com.elbuenpastor.quickaction.daily_verse"
}

/// Thread-safe bridge between `HomeQuickActionsAppDelegate` and `HomeQuickActionsModule`.
/// Captures cold-launch `launchOptions[.shortcutItem]` before JS mounts, deduplicates
/// duplicate UIKit delivery when Expo returns `true` from `didFinishLaunchingWithOptions`,
/// and forwards warm Home Screen long-press triggers immediately when JS is observing.
internal final class HomeQuickActionsStore: @unchecked Sendable {
  static let shared = HomeQuickActionsStore()

  private let lock = NSLock()
  private var pendingAction: String?
  private var lastHandledType: String?
  private var lastHandledUptime: TimeInterval = 0
  private var listener: ((String) -> Void)?

  private init() {}

  func setListener(_ handler: ((String) -> Void)?) {
    lock.lock()
    listener = handler
    lock.unlock()
  }

  func consumePendingAction() -> String? {
    lock.lock()
    let action = pendingAction
    pendingAction = nil
    lock.unlock()
    return action
  }

  @discardableResult
  func handleIncomingAction(_ actionType: String) -> Bool {
    guard actionType.hasPrefix(HomeQuickActionType.prefix) else {
      return false
    }

    let now = ProcessInfo.processInfo.systemUptime
    lock.lock()
    if lastHandledType == actionType && (now - lastHandledUptime) < 1.5 {
      lock.unlock()
      return true
    }
    lastHandledType = actionType
    lastHandledUptime = now

    if let activeListener = listener {
      pendingAction = nil
      lock.unlock()
      DispatchQueue.main.async {
        activeListener(actionType)
      }
      return true
    }

    pendingAction = actionType
    lock.unlock()
    return true
  }

  static func seedDefaultShortcutItemsIfEmpty(_ application: UIApplication) {
    let applyDefaults = {
      guard (application.shortcutItems ?? []).isEmpty else { return }
      let isEnglish = Locale.preferredLanguages.first?.lowercased().hasPrefix("en") == true
      let items: [UIApplicationShortcutItem] = [
        UIApplicationShortcutItem(
          type: HomeQuickActionType.search,
          localizedTitle: isEnglish ? "Search Hymn" : "Buscar himno",
          localizedSubtitle: nil,
          icon: UIApplicationShortcutIcon(systemImageName: "magnifyingglass"),
          userInfo: nil
        ),
        UIApplicationShortcutItem(
          type: HomeQuickActionType.favorites,
          localizedTitle: isEnglish ? "Favorites" : "Favoritos",
          localizedSubtitle: nil,
          icon: UIApplicationShortcutIcon(systemImageName: "bookmark"),
          userInfo: nil
        ),
        UIApplicationShortcutItem(
          type: HomeQuickActionType.churches,
          localizedTitle: isEnglish ? "Churches" : "Iglesias",
          localizedSubtitle: nil,
          icon: UIApplicationShortcutIcon(systemImageName: "building.columns"),
          userInfo: nil
        ),
        UIApplicationShortcutItem(
          type: HomeQuickActionType.dailyVerse,
          localizedTitle: isEnglish ? "Daily Verse" : "Versículo del día",
          localizedSubtitle: nil,
          icon: UIApplicationShortcutIcon(systemImageName: "book.closed"),
          userInfo: nil
        ),
      ]
      application.shortcutItems = items
    }
    if Thread.isMainThread {
      applyDefaults()
    } else {
      DispatchQueue.main.async(execute: applyDefaults)
    }
  }
}

@objc(HomeQuickActionsAppDelegate)
public final class HomeQuickActionsAppDelegate: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    HomeQuickActionsStore.seedDefaultShortcutItemsIfEmpty(application)
    if let shortcutItem = launchOptions?[.shortcutItem] as? UIApplicationShortcutItem {
      HomeQuickActionsStore.shared.handleIncomingAction(shortcutItem.type)
    }
    return true
  }

  public func application(
    _ application: UIApplication,
    performActionFor shortcutItem: UIApplicationShortcutItem,
    completionHandler: @escaping (Bool) -> Void
  ) {
    let handled = HomeQuickActionsStore.shared.handleIncomingAction(shortcutItem.type)
    completionHandler(handled)
  }
}
