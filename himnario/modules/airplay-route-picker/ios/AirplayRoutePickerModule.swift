import ExpoModulesCore
import UIKit

public final class AirplayRoutePickerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AirplayRoutePicker")

    View(AirplayRoutePickerView.self) {
      Prop("tintColor") { (view: AirplayRoutePickerView, color: UIColor?) in
        if let color {
          view.setButtonTintColor(color)
        }
      }

      Prop("activeTintColor") { (view: AirplayRoutePickerView, color: UIColor?) in
        if let color {
          view.setButtonActiveTintColor(color)
        }
      }

      Prop("prioritizesVideoDevices") { (view: AirplayRoutePickerView, prioritize: Bool) in
        view.setPrioritizesVideoDevices(prioritize)
      }

      Prop("accessibilityLabelText") { (view: AirplayRoutePickerView, label: String?) in
        view.setAccessibilityLabelText(label)
      }
    }
  }
}
