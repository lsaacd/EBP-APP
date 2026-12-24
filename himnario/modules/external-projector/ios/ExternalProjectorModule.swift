import ExpoModulesCore
import UIKit

// Native iOS AirPlay / HDMI External Display Presenter:
// Renders clean, distraction-free hymn slides directly on a connected external TV or
// projector while the iPhone/iPad shows operator controls (stanza jumper, blank screen,
// next stanza preview). Automatically attaches/detaches when displays connect or disconnect.

private final class ExternalSlideViewController: UIViewController {
  private let container = UIView()
  private let headerLabel = UILabel()
  private let stanzaTagLabel = UILabel()
  private let lyricsLabel = UILabel()
  private let footerLabel = UILabel()
  private let stack = UIStackView()

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = UIColor(red: 0.031, green: 0.027, blue: 0.027, alpha: 1.0)

    container.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(container)

    headerLabel.translatesAutoresizingMaskIntoConstraints = false
    headerLabel.textAlignment = .center
    headerLabel.numberOfLines = 1
    headerLabel.adjustsFontSizeToFitWidth = true
    headerLabel.minimumScaleFactor = 0.7

    stanzaTagLabel.translatesAutoresizingMaskIntoConstraints = false
    stanzaTagLabel.textAlignment = .center
    stanzaTagLabel.numberOfLines = 1

    lyricsLabel.translatesAutoresizingMaskIntoConstraints = false
    lyricsLabel.textAlignment = .center
    lyricsLabel.numberOfLines = 0
    lyricsLabel.lineBreakMode = .byWordWrapping
    lyricsLabel.adjustsFontSizeToFitWidth = true
    lyricsLabel.minimumScaleFactor = 0.35

    footerLabel.translatesAutoresizingMaskIntoConstraints = false
    footerLabel.textAlignment = .center
    footerLabel.numberOfLines = 1

    stack.translatesAutoresizingMaskIntoConstraints = false
    stack.axis = .vertical
    stack.alignment = .fill
    stack.distribution = .fill
    stack.spacing = 22
    stack.addArrangedSubview(stanzaTagLabel)
    stack.addArrangedSubview(lyricsLabel)

    container.addSubview(headerLabel)
    container.addSubview(stack)
    container.addSubview(footerLabel)

    NSLayoutConstraint.activate([
      container.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 64),
      container.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -64),
      container.topAnchor.constraint(equalTo: view.topAnchor, constant: 44),
      container.bottomAnchor.constraint(equalTo: view.bottomAnchor, constant: -36),

      headerLabel.topAnchor.constraint(equalTo: container.topAnchor),
      headerLabel.leadingAnchor.constraint(equalTo: container.leadingAnchor),
      headerLabel.trailingAnchor.constraint(equalTo: container.trailingAnchor),

      stack.centerYAnchor.constraint(equalTo: container.centerYAnchor),
      stack.leadingAnchor.constraint(equalTo: container.leadingAnchor),
      stack.trailingAnchor.constraint(equalTo: container.trailingAnchor),
      stack.topAnchor.constraint(greaterThanOrEqualTo: headerLabel.bottomAnchor, constant: 24),
      stack.bottomAnchor.constraint(lessThanOrEqualTo: footerLabel.topAnchor, constant: -24),

      footerLabel.bottomAnchor.constraint(equalTo: container.bottomAnchor),
      footerLabel.leadingAnchor.constraint(equalTo: container.leadingAnchor),
      footerLabel.trailingAnchor.constraint(equalTo: container.trailingAnchor)
    ])
  }

  func applySlide(_ slide: [String: Any]) {
    let dark = (slide["dark"] as? Bool) ?? true
    let blank = (slide["blank"] as? Bool) ?? false
    let header = (slide["header"] as? String) ?? ""
    let stanzaLabel = (slide["stanzaLabel"] as? String) ?? ""
    let lyrics = (slide["lyrics"] as? String) ?? ""
    let isCoro = (slide["isCoro"] as? Bool) ?? false
    let footer = (slide["footer"] as? String) ?? "Himnario El Buen Pastor · himnarioebp.com"
    let scale = CGFloat((slide["scale"] as? Double) ?? 1.0)

    let bgColor = dark
      ? UIColor(red: 0.031, green: 0.027, blue: 0.027, alpha: 1.0)
      : UIColor(red: 0.988, green: 0.976, blue: 0.949, alpha: 1.0)
    let inkColor = dark
      ? UIColor(red: 0.988, green: 0.976, blue: 0.949, alpha: 1.0)
      : UIColor(red: 0.090, green: 0.071, blue: 0.067, alpha: 1.0)
    let accentColor = dark
      ? UIColor(red: 0.933, green: 0.855, blue: 0.749, alpha: 1.0)
      : UIColor(red: 0.431, green: 0.086, blue: 0.098, alpha: 1.0)
    let mutedColor = dark
      ? UIColor(red: 0.988, green: 0.976, blue: 0.949, alpha: 0.56)
      : UIColor(red: 0.373, green: 0.337, blue: 0.314, alpha: 0.78)

    let screenH = max(view.bounds.height, 720)
    let lineCount = max(1, lyrics.components(separatedBy: "\n").filter { !$0.isEmpty }.count)
    let baseLyricPt = min(max(screenH * 0.072 * (lineCount > 6 ? 0.78 : 1.0) * scale, 26), 92)

    let updateBlock = {
      self.view.backgroundColor = bgColor
      self.container.alpha = blank ? 0.0 : 1.0

      self.headerLabel.text = header
      self.headerLabel.font = UIFont.systemFont(ofSize: max(18, screenH * 0.026), weight: .semibold)
      self.headerLabel.textColor = mutedColor

      self.stanzaTagLabel.text = stanzaLabel.uppercased()
      self.stanzaTagLabel.isHidden = stanzaLabel.isEmpty
      self.stanzaTagLabel.font = UIFont.systemFont(ofSize: max(16, screenH * 0.024), weight: .bold)
      self.stanzaTagLabel.textColor = isCoro ? accentColor : mutedColor

      let serifBase = UIFont.systemFont(ofSize: baseLyricPt, weight: isCoro ? .medium : .regular)
      var desc = serifBase.fontDescriptor.withDesign(.serif) ?? serifBase.fontDescriptor
      if isCoro, let italicDesc = desc.withSymbolicTraits(.traitItalic) {
        desc = italicDesc
      }
      let lyricFont = UIFont(descriptor: desc, size: baseLyricPt)

      let para = NSMutableParagraphStyle()
      para.alignment = .center
      para.lineHeightMultiple = 1.28
      para.lineBreakMode = .byWordWrapping

      self.lyricsLabel.attributedText = NSAttributedString(
        string: lyrics,
        attributes: [
          .font: lyricFont,
          .foregroundColor: isCoro ? accentColor : inkColor,
          .paragraphStyle: para
        ]
      )

      self.footerLabel.text = footer
      self.footerLabel.font = UIFont.systemFont(ofSize: max(13, screenH * 0.018), weight: .medium)
      self.footerLabel.textColor = mutedColor.withAlphaComponent(0.65)
    }

    UIView.transition(
      with: view,
      duration: 0.22,
      options: [.transitionCrossDissolve, .allowAnimatedContent],
      animations: updateBlock,
      completion: nil
    )
  }
}

public class ExternalProjectorModule: Module {
  private var externalWindow: UIWindow?
  private var slideVC: ExternalSlideViewController?
  private var lastSlide: [String: Any]?
  private var observers: [NSObjectProtocol] = []
  private let stateLock = NSLock()
  private var cachedConnected = false
  private var observersRegistered = false

  private func updateCachedConnected(_ value: Bool) {
    stateLock.lock()
    cachedConnected = value
    stateLock.unlock()
  }

  private func readCachedConnected() -> Bool {
    stateLock.lock()
    let registered = observersRegistered
    let value = cachedConnected
    stateLock.unlock()
    if registered {
      return value
    }
    let live: Bool
    if Thread.isMainThread {
      live = Self.findExternalTarget() != nil
    } else {
      live = DispatchQueue.main.sync { Self.findExternalTarget() != nil }
    }
    updateCachedConnected(live)
    return live
  }

  public func definition() -> ModuleDefinition {
    Name("ExternalProjector")

    Events("onDisplayChange")

    OnCreate {
      DispatchQueue.main.async { [weak self] in
        guard let self = self else { return }
        self.updateCachedConnected(Self.findExternalTarget() != nil)
        self.registerObservers()
        self.stateLock.lock()
        self.observersRegistered = true
        self.stateLock.unlock()
      }
    }

    OnDestroy {
      DispatchQueue.main.async { [weak self] in
        guard let self = self else { return }
        self.stateLock.lock()
        self.observersRegistered = false
        self.cachedConnected = false
        self.stateLock.unlock()
        self.unregisterObservers()
        self.teardownWindow()
      }
    }

    Function("isConnected") { () -> Bool in
      return self.readCachedConnected()
    }

    AsyncFunction("presentSlide") { (slide: [String: Any], promise: Promise) in
      DispatchQueue.main.async { [weak self] in
        guard let self = self else {
          promise.resolve(false)
          return
        }
        self.lastSlide = slide
        guard self.ensureExternalWindow() else {
          promise.resolve(false)
          return
        }
        self.slideVC?.applySlide(slide)
        promise.resolve(true)
      }
    }

    AsyncFunction("dismiss") { (promise: Promise) in
      DispatchQueue.main.async { [weak self] in
        self?.lastSlide = nil
        self?.teardownWindow()
        promise.resolve(true)
      }
    }
  }

  private enum ExternalTarget {
    case scene(UIWindowScene)
    case screen(UIScreen)
  }

  private static func findExternalTarget() -> ExternalTarget? {
    for scene in UIApplication.shared.connectedScenes {
      if let windowScene = scene as? UIWindowScene {
        let role = windowScene.session.role
        if role == .windowExternalDisplayNonInteractive {
          return .scene(windowScene)
        }
      }
    }
    if let extScreen = UIScreen.screens.first(where: { $0 !== UIScreen.main }) {
      return .screen(extScreen)
    }
    return nil
  }

  private func ensureExternalWindow() -> Bool {
    guard let target = Self.findExternalTarget() else {
      teardownWindow()
      return false
    }
    if externalWindow != nil, slideVC != nil {
      return true
    }

    let vc = ExternalSlideViewController()
    let win: UIWindow
    switch target {
    case .scene(let scene):
      win = UIWindow(windowScene: scene)
    case .screen(let screen):
      win = UIWindow(frame: screen.bounds)
      win.screen = screen
    }
    win.rootViewController = vc
    win.isHidden = false
    self.slideVC = vc
    self.externalWindow = win
    return true
  }

  private func teardownWindow() {
    externalWindow?.isHidden = true
    externalWindow?.rootViewController = nil
    externalWindow = nil
    slideVC = nil
  }

  private func notifyDisplayChange() {
    let connected = Self.findExternalTarget() != nil
    updateCachedConnected(connected)
    if !connected {
      teardownWindow()
    } else if let pending = lastSlide, ensureExternalWindow() {
      slideVC?.applySlide(pending)
    }
    sendEvent("onDisplayChange", ["connected": connected])
  }

  private func registerObservers() {
    let center = NotificationCenter.default
    let names: [Notification.Name] = [
      UIScene.willConnectNotification,
      UIScene.didDisconnectNotification,
      UIScreen.didConnectNotification,
      UIScreen.didDisconnectNotification
    ]
    observers = names.map { name in
      center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
        self?.notifyDisplayChange()
      }
    }
  }

  private func unregisterObservers() {
    let center = NotificationCenter.default
    for obs in observers {
      center.removeObserver(obs)
    }
    observers.removeAll()
  }
}
