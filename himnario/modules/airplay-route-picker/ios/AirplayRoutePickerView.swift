import AVKit
import ExpoModulesCore
import UIKit

public final class AirplayRoutePickerView: ExpoView, AVRoutePickerViewDelegate {
  private let routePickerView = AVRoutePickerView(frame: .zero)
  private let impactFeedback = UIImpactFeedbackGenerator(style: .light)

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .clear
    clipsToBounds = false

    routePickerView.backgroundColor = .clear
    routePickerView.tintColor = UIColor.white.withAlphaComponent(0.90)
    routePickerView.activeTintColor = UIColor(red: 0.973, green: 0.443, blue: 0.443, alpha: 1.0)
    routePickerView.prioritizesVideoDevices = false
    routePickerView.delegate = self

    addSubview(routePickerView)
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    let side = min(bounds.width, bounds.height, 30)
    let targetFrame = CGRect(
      x: (bounds.width - side) * 0.5,
      y: (bounds.height - side) * 0.5,
      width: side,
      height: side
    )
    if routePickerView.frame != targetFrame {
      routePickerView.frame = targetFrame
    }
  }

  public override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    guard !isHidden, isUserInteractionEnabled, alpha > 0.01, bounds.contains(point) else {
      return nil
    }
    let converted = convert(point, to: routePickerView)
    if let direct = routePickerView.hitTest(converted, with: event) {
      return direct
    }
    let centerInPicker = CGPoint(x: routePickerView.bounds.midX, y: routePickerView.bounds.midY)
    return routePickerView.hitTest(centerInPicker, with: event) ?? routePickerView
  }

  func setButtonTintColor(_ color: UIColor) {
    routePickerView.tintColor = color
  }

  func setButtonActiveTintColor(_ color: UIColor) {
    routePickerView.activeTintColor = color
  }

  func setPrioritizesVideoDevices(_ prioritize: Bool) {
    routePickerView.prioritizesVideoDevices = prioritize
  }

  func setAccessibilityLabelText(_ label: String?) {
    routePickerView.accessibilityLabel = label
    accessibilityLabel = label
  }

  // MARK: - AVRoutePickerViewDelegate

  public func routePickerViewWillBeginPresentingRoutes(_ routePickerView: AVRoutePickerView) {
    impactFeedback.impactOccurred()
  }
}
