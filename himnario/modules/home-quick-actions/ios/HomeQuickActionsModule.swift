import ExpoModulesCore
import UIKit

internal struct HomeQuickActionRecord: Record {
  @Field var type: String = ""
  @Field var title: String = ""
  @Field var subtitle: String?
  @Field var symbolName: String = ""
}

public final class HomeQuickActionsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("HomeQuickActions")

    Events("onQuickAction")

    OnStartObserving("onQuickAction") {
      HomeQuickActionsStore.shared.setListener { [weak self] actionType in
        self?.sendEvent("onQuickAction", ["type": actionType])
      }
    }

    OnStopObserving("onQuickAction") {
      HomeQuickActionsStore.shared.setListener(nil)
    }

    OnDestroy {
      HomeQuickActionsStore.shared.setListener(nil)
    }

    Function("consumePendingAction") { () -> String? in
      return HomeQuickActionsStore.shared.consumePendingAction()
    }

    AsyncFunction("setShortcutItems") { (records: [HomeQuickActionRecord], promise: Promise) in
      DispatchQueue.main.async {
        let shortcutItems: [UIApplicationShortcutItem] = records.prefix(4).compactMap { record in
          let cleanType = record.type.trimmingCharacters(in: .whitespacesAndNewlines)
          let cleanTitle = record.title.trimmingCharacters(in: .whitespacesAndNewlines)
          guard !cleanType.isEmpty, !cleanTitle.isEmpty else { return nil }
          let cleanSymbol = record.symbolName.trimmingCharacters(in: .whitespacesAndNewlines)
          let icon: UIApplicationShortcutIcon? = cleanSymbol.isEmpty
            ? nil
            : UIApplicationShortcutIcon(systemImageName: cleanSymbol)
          return UIApplicationShortcutItem(
            type: cleanType,
            localizedTitle: cleanTitle,
            localizedSubtitle: record.subtitle,
            icon: icon,
            userInfo: nil
          )
        }
        UIApplication.shared.shortcutItems = shortcutItems
        promise.resolve(true)
      }
    }
  }
}
