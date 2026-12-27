import ExpoModulesCore
import UIKit

/// Minimal, crash-free native iOS orientation controller for focused Hymn Reader & Proyector screens.
/// Uses UIWindowScene.requestGeometryUpdate + setNeedsUpdateOfSupportedInterfaceOrientations on iOS 16+
/// with zero private KVC calls and zero foreground/background observer crashes.
public class ReaderOrientationModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReaderOrientation")

    Function("getCurrentOrientation") { () -> String in
      let readOrientation = { () -> String in
        guard let scene = ReaderOrientationStore.primaryApplicationWindowScene() else {
          return "portrait"
        }
        let orientation: UIInterfaceOrientation
        if #available(iOS 16.0, *) {
          orientation = scene.effectiveGeometry.interfaceOrientation
        } else {
          orientation = scene.interfaceOrientation
        }
        switch orientation {
        case .landscapeLeft:
          return "landscapeLeft"
        case .landscapeRight:
          return "landscapeRight"
        default:
          return "portrait"
        }
      }
      return Thread.isMainThread ? readOrientation() : DispatchQueue.main.sync(execute: readOrientation)
    }

    AsyncFunction("setMode") { (mode: String, promise: Promise) in
      DispatchQueue.main.async {
        if UIDevice.current.userInterfaceIdiom == .pad {
          promise.resolve(true)
          return
        }

        let targetMask: UIInterfaceOrientationMask
        let requestedGeometryMask: UIInterfaceOrientationMask

        switch mode {
        case "auto":
          targetMask = .allButUpsideDown
          requestedGeometryMask = .allButUpsideDown
        case "landscape":
          targetMask = .landscape
          requestedGeometryMask = .landscape
        case "landscapeLeft":
          targetMask = .landscapeLeft
          requestedGeometryMask = .landscapeLeft
        case "landscapeRight":
          targetMask = .landscapeRight
          requestedGeometryMask = .landscapeRight
        default:
          targetMask = .portrait
          requestedGeometryMask = .portrait
        }

        ReaderOrientationStore.shared.setAllowedMask(targetMask)

        guard let scene = ReaderOrientationStore.primaryApplicationWindowScene() else {
          promise.resolve(false)
          return
        }

        let rootVC = scene.windows.first(where: { $0.isKeyWindow })?.rootViewController
          ?? scene.windows.first?.rootViewController

        if #available(iOS 16.0, *) {
          if let rootVC = rootVC {
            rootVC.setNeedsUpdateOfSupportedInterfaceOrientations()
            var presented = rootVC.presentedViewController
            while let vc = presented {
              vc.setNeedsUpdateOfSupportedInterfaceOrientations()
              presented = vc.presentedViewController
            }
          }

          scene.requestGeometryUpdate(.iOS(interfaceOrientations: requestedGeometryMask)) { _ in
            // OS refusals (resizable scenes, iPhone Mirroring, transient background state)
            // are non-fatal; React Native layout adapts smoothly via useWindowDimensions().
          }
        }

        promise.resolve(true)
      }
    }
  }
}
