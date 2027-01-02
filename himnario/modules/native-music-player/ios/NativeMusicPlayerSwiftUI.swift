import AVKit
import SwiftUI
import UIKit

// MARK: - iOS 26 Liquid Glass & Matte Translucent Surface Helpers

private struct PlayerGlassContainer<Content: View>: View {
  let spacing: CGFloat
  @ViewBuilder let content: () -> Content

  init(spacing: CGFloat = 10, @ViewBuilder content: @escaping () -> Content) {
    self.spacing = spacing
    self.content = content
  }

  var body: some View {
    if #available(iOS 26.0, *) {
#if compiler(>=6.2)
      GlassEffectContainer(spacing: spacing) {
        content()
      }
#else
      content()
#endif
    } else {
      content()
    }
  }
}

private extension View {
  /// Pure untinted iOS 26 circular Liquid Glass adapting cleanly to Light & Dark mode.
  @ViewBuilder
  func playerTopGlassCircle(tint: Color? = nil, interactive: Bool = true, isDark: Bool = true) -> some View {
    if #available(iOS 26.0, *) {
#if compiler(>=6.2)
      if let tint {
        self.glassEffect(Glass.clear.interactive(interactive).tint(tint.opacity(0.28)), in: Circle())
      } else {
        self.glassEffect(Glass.clear.interactive(interactive), in: Circle())
      }
#else
      self.fallbackGlassCircle(tint: tint, isDark: isDark)
#endif
    } else {
      self.fallbackGlassCircle(tint: tint, isDark: isDark)
    }
  }

  /// Pure untinted iOS 26 capsule Liquid Glass for the `Escuchar | Letra` top segmented pill.
  @ViewBuilder
  func playerTopGlassCapsule(interactive: Bool = true, isDark: Bool = true) -> some View {
    if #available(iOS 26.0, *) {
#if compiler(>=6.2)
      self.glassEffect(Glass.clear.interactive(interactive), in: Capsule())
#else
      self
        .background(Capsule().fill(isDark ? Color.white.opacity(0.11) : Color.black.opacity(0.07)))
        .overlay(Capsule().strokeBorder(isDark ? Color.white.opacity(0.16) : Color.black.opacity(0.10), lineWidth: 0.5))
#endif
    } else {
      self
        .background(Capsule().fill(isDark ? Color.white.opacity(0.11) : Color.black.opacity(0.07)))
        .overlay(Capsule().strokeBorder(isDark ? Color.white.opacity(0.16) : Color.black.opacity(0.10), lineWidth: 0.5))
    }
  }

  /// Soft rimless frosted circle adapting cleanly across Light & Dark mode.
  func playerSoftCircle(active: Bool = false, isDark: Bool = true) -> some View {
    self
      .background(
        Circle()
          .fill(
            isDark
              ? (active ? Color.white.opacity(0.16) : Color.white.opacity(0.085))
              : (active ? Color.black.opacity(0.13) : Color.black.opacity(0.065))
          )
      )
  }

  /// Borderless frosted capsule for centered Dwell action pills (`Comentar`, `Lista`).
  func playerSoftCapsule(tint: Color? = nil, active: Bool = false, isDark: Bool = true) -> some View {
    self
      .background(
        Capsule()
          .fill(
            tint?.opacity(0.36)
              ?? (isDark
                ? Color.white.opacity(active ? 0.21 : 0.11)
                : Color.black.opacity(active ? 0.14 : 0.075))
          )
      )
  }

  func fallbackGlassCircle(tint: Color?, isDark: Bool = true) -> some View {
    self
      .background(
        Circle()
          .fill(tint?.opacity(0.30) ?? (isDark ? Color.white.opacity(0.11) : Color.black.opacity(0.07)))
      )
      .overlay(
        Circle()
          .strokeBorder(isDark ? Color.white.opacity(0.18) : Color.black.opacity(0.10), lineWidth: 0.5)
      )
  }

  @ViewBuilder
  func playerHideScrollContentBackground() -> some View {
    if #available(iOS 16.0, *) {
      self.scrollContentBackground(.hidden)
    } else {
      self
    }
  }

  @ViewBuilder
  func playerFixedMenuOrder() -> some View {
    if #available(iOS 16.0, *) {
      self.menuOrder(.fixed)
    } else {
      self
    }
  }

  @ViewBuilder
  func playerSymbolReplaceTransition() -> some View {
    if #available(iOS 17.0, *) {
      self.contentTransition(.symbolEffect(.replace))
    } else {
      self
    }
  }

  @ViewBuilder
  func playerClipped(_ clip: Bool) -> some View {
    if clip {
      self.clipped()
    } else {
      self
    }
  }

  @ViewBuilder
  func playerBounceSymbol<V: Equatable>(value: V) -> some View {
    if #available(iOS 17.0, *) {
      self.symbolEffect(.bounce, value: value)
    } else {
      self
    }
  }

  @ViewBuilder
  func playerScrollBounceBasedOnSize() -> some View {
    if #available(iOS 16.4, *) {
      self.scrollBounceBehavior(.basedOnSize)
    } else {
      self
    }
  }

  /// Tracks interactive scrolling without attaching a SwiftUI `DragGesture` on iOS 18+,
  /// so pull-down-at-top smoothly hands off to UIKit's native `.zoom` swipe-down dismiss.
  @ViewBuilder
  func playerOnInteractiveScroll(_ onInteract: @escaping () -> Void) -> some View {
    if #available(iOS 18.0, *) {
      self.onScrollPhaseChange { _, phase in
        if phase == .interacting {
          onInteract()
        }
      }
    } else {
      self.simultaneousGesture(
        DragGesture(minimumDistance: 8).onChanged { _ in
          onInteract()
        }
      )
    }
  }
}

/// True UIKit axis-locked horizontal pan recognizer for album cover track-skipping.
/// `gestureRecognizerShouldBegin` rejects downward/vertical drags BEFORE `.began`,
/// allowing UIKit's native 120 Hz `.zoom` swipe-down dismiss to work seamlessly from
/// dead-center of the album artwork without any center dead zone.
private struct HorizontalOnlyPanOverlay: UIViewRepresentable {
  let onChanged: (CGFloat) -> Void
  let onEnded: (CGFloat, CGFloat) -> Void
  let onCancelled: () -> Void

  final class Coordinator: NSObject, UIGestureRecognizerDelegate {
    var parent: HorizontalOnlyPanOverlay

    init(parent: HorizontalOnlyPanOverlay) {
      self.parent = parent
    }

    func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
      guard let pan = gestureRecognizer as? UIPanGestureRecognizer else { return false }
      let v = pan.velocity(in: pan.view)
      return abs(v.x) > abs(v.y) * 1.45 && abs(v.x) > 12
    }

    func gestureRecognizer(
      _ gestureRecognizer: UIGestureRecognizer,
      shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer
    ) -> Bool {
      return false
    }

    @objc func handlePan(_ pan: UIPanGestureRecognizer) {
      let tx = pan.translation(in: pan.view).x
      let vx = pan.velocity(in: pan.view).x
      switch pan.state {
      case .began, .changed:
        parent.onChanged(tx)
      case .ended:
        parent.onEnded(tx, vx)
      case .cancelled, .failed:
        parent.onCancelled()
      default:
        break
      }
    }
  }

  func makeCoordinator() -> Coordinator {
    Coordinator(parent: self)
  }

  func makeUIView(context: Context) -> UIView {
    let view = UIView(frame: .zero)
    view.backgroundColor = .clear
    view.isUserInteractionEnabled = true
    let pan = UIPanGestureRecognizer(
      target: context.coordinator,
      action: #selector(Coordinator.handlePan(_:))
    )
    pan.delegate = context.coordinator
    pan.maximumNumberOfTouches = 1
    pan.cancelsTouchesInView = false
    view.addGestureRecognizer(pan)
    return view
  }

  func updateUIView(_ uiView: UIView, context: Context) {
    context.coordinator.parent = self
  }
}

// MARK: - Formatting & Haptics

private func formatClock(_ seconds: Double) -> String {
  guard seconds.isFinite, seconds >= 0 else { return "0:00" }
  let total = Int(seconds.rounded(.down))
  let mins = total / 60
  let secs = total % 60
  return "\(mins):\(secs < 10 ? "0" : "")\(secs)"
}

private func formatRate(_ rate: Double) -> String {
  if abs(rate - Double(Int(rate))) < 0.001 {
    return "\(Int(rate))×"
  }
  return String(format: "%g×", rate)
}

private enum PlayerHaptics {
  static func light() {
    UIImpactFeedbackGenerator(style: .light).impactOccurred()
  }

  static func medium() {
    UIImpactFeedbackGenerator(style: .medium).impactOccurred()
  }

  static func selection() {
    UISelectionFeedbackGenerator().selectionChanged()
  }
}

private let kCrimsonTint = Color(red: 0.68, green: 0.14, blue: 0.18)
private let kSoftCoral = Color(red: 0.99, green: 0.72, blue: 0.71)

/// Semantic Light & Dark Mode ink and surface palette for the full-screen native music player.
private struct PlayerThemePalette {
  let isDark: Bool

  var primaryInk: Color { isDark ? .white : Color(red: 0.09, green: 0.08, blue: 0.08) }
  var secondaryInk: Color { isDark ? .white.opacity(0.64) : Color(red: 0.12, green: 0.10, blue: 0.10).opacity(0.68) }
  var mutedInk: Color { isDark ? .white.opacity(0.54) : Color(red: 0.12, green: 0.10, blue: 0.10).opacity(0.60) }
  var controlIdleInk: Color { isDark ? .white.opacity(0.68) : Color(red: 0.10, green: 0.09, blue: 0.09).opacity(0.66) }
  var disabledInk: Color { isDark ? .white.opacity(0.24) : Color.black.opacity(0.22) }
  var accentInk: Color { isDark ? kSoftCoral : Color(red: 0.56, green: 0.10, blue: 0.14) }
  var badgeFill: Color { isDark ? Color.white.opacity(0.18) : Color.black.opacity(0.10) }
  var circleFill: Color { isDark ? Color.white.opacity(0.085) : Color.black.opacity(0.065) }
  var circleActiveFill: Color { isDark ? Color.white.opacity(0.18) : Color.black.opacity(0.13) }
  var segmentActiveFill: Color { isDark ? Color.white.opacity(0.26) : Color.black.opacity(0.12) }
  var scrubberTrackIdle: Color { isDark ? Color.white.opacity(0.16) : Color.black.opacity(0.14) }
  var scrubberTrackActive: Color { isDark ? Color.white.opacity(0.24) : Color.black.opacity(0.22) }
  var scrubberFillIdle: Color { isDark ? Color.white.opacity(0.56) : Color(red: 0.10, green: 0.09, blue: 0.09).opacity(0.62) }
  var scrubberFillActive: Color { isDark ? Color.white.opacity(0.96) : Color(red: 0.08, green: 0.07, blue: 0.07).opacity(0.92) }
  var queueRowFill: Color { isDark ? Color.white.opacity(0.08) : Color.black.opacity(0.05) }
  var queueRowActiveFill: Color { isDark ? Color.white.opacity(0.11) : Color.black.opacity(0.09) }
  var queueSeparator: Color { isDark ? Color.white.opacity(0.12) : Color.black.opacity(0.10) }
}

// MARK: - Native AVRoutePickerView Wrapper (100% Full-Column / Full-Pill Tappable)

private final class TappableAirPlayContainer: UIView, AVRoutePickerViewDelegate {
  private let picker = AVRoutePickerView(frame: .zero)
  private var preferredIconSize: CGFloat = 24
  private var pinTopOffset: CGFloat? = nil

  override init(frame: CGRect) {
    super.init(frame: frame)
    backgroundColor = .clear
    clipsToBounds = false
    picker.backgroundColor = .clear
    picker.tintColor = UIColor.white.withAlphaComponent(0.86)
    picker.activeTintColor = UIColor(red: 0.99, green: 0.72, blue: 0.71, alpha: 1)
    picker.prioritizesVideoDevices = false
    picker.delegate = self
    addSubview(picker)
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  func applyStyle(iconSize: CGFloat, tintAlpha: CGFloat, pinTopOffset: CGFloat?) {
    let needsRelayout = self.preferredIconSize != iconSize || self.pinTopOffset != pinTopOffset
    self.preferredIconSize = iconSize
    self.pinTopOffset = pinTopOffset
    picker.tintColor = UIColor.white.withAlphaComponent(tintAlpha)
    if needsRelayout {
      setNeedsLayout()
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    let side = min(bounds.width, bounds.height, preferredIconSize)
    let yOrigin = pinTopOffset ?? ((bounds.height - side) * 0.5)
    picker.frame = CGRect(
      x: (bounds.width - side) * 0.5,
      y: yOrigin,
      width: side,
      height: side
    )
  }

  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    guard !isHidden, isUserInteractionEnabled, alpha > 0.01, bounds.contains(point) else {
      return nil
    }
    let converted = convert(point, to: picker)
    if let direct = picker.hitTest(converted, with: event) {
      return direct
    }
    let center = CGPoint(x: picker.bounds.midX, y: picker.bounds.midY)
    return picker.hitTest(center, with: event) ?? picker
  }

  func routePickerViewWillBeginPresentingRoutes(_ routePickerView: AVRoutePickerView) {
    PlayerHaptics.light()
  }
}

private struct NativeAirPlayPickerView: UIViewRepresentable {
  let label: String
  var iconSize: CGFloat = 22
  var tintAlpha: CGFloat = 0.86
  var pinTopOffset: CGFloat? = nil

  func makeUIView(context: Context) -> TappableAirPlayContainer {
    let view = TappableAirPlayContainer()
    view.accessibilityLabel = label
    view.applyStyle(iconSize: iconSize, tintAlpha: tintAlpha, pinTopOffset: pinTopOffset)
    return view
  }

  func updateUIView(_ uiView: TappableAirPlayContainer, context: Context) {
    uiView.accessibilityLabel = label
    uiView.applyStyle(iconSize: iconSize, tintAlpha: tintAlpha, pinTopOffset: pinTopOffset)
  }
}

/// Invisible, pass-through AVRoutePickerView anchored behind the `Opciones` Menu button so
/// selecting "AirPlay" inside `Opciones` opens Apple's native iOS AirPlay / Bluetooth route sheet
/// cleanly on both iPhone (sheet) and iPad (popover anchored to Opciones) while keeping the dock 4-column.
private final class HiddenAirPlayContainer: UIView, AVRoutePickerViewDelegate {
  private let picker = AVRoutePickerView(frame: CGRect(x: 0, y: 0, width: 24, height: 24))

  override init(frame: CGRect) {
    super.init(frame: frame)
    backgroundColor = .clear
    alpha = 0.01
    picker.backgroundColor = .clear
    picker.tintColor = .clear
    picker.activeTintColor = .clear
    picker.prioritizesVideoDevices = false
    picker.delegate = self
    addSubview(picker)
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    picker.frame = bounds.isEmpty ? CGRect(x: 0, y: 0, width: 24, height: 24) : bounds
  }

  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    return nil
  }

  func triggerRouteSheet() {
    // Allow iOS 26 Liquid Glass Menu teardown animation to complete before presenting AirPlay sheet
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.26) { [weak self] in
      guard let self, self.window != nil, let button = self.findButton(in: self.picker) else {
        return
      }
      button.sendActions(for: .touchUpInside)
    }
  }

  private func findButton(in view: UIView) -> UIButton? {
    if let btn = view as? UIButton { return btn }
    for subview in view.subviews {
      if let found = findButton(in: subview) { return found }
    }
    return nil
  }

  func routePickerViewWillBeginPresentingRoutes(_ routePickerView: AVRoutePickerView) {
    PlayerHaptics.light()
  }
}

private struct HiddenAirPlayTriggerView: UIViewRepresentable {
  let triggerToken: Int

  final class Coordinator {
    var lastToken: Int
    init(token: Int) { self.lastToken = token }
  }

  func makeCoordinator() -> Coordinator {
    Coordinator(token: triggerToken)
  }

  func makeUIView(context: Context) -> HiddenAirPlayContainer {
    HiddenAirPlayContainer(frame: CGRect(x: 0, y: 0, width: 24, height: 24))
  }

  func updateUIView(_ uiView: HiddenAirPlayContainer, context: Context) {
    if triggerToken != context.coordinator.lastToken {
      context.coordinator.lastToken = triggerToken
      uiView.triggerRouteSheet()
    }
  }
}

// MARK: - Smooth Marquee Title (Oyelo Pattern, iOS 15.1+ Compatible)

private struct MarqueeViewportWidthKey: PreferenceKey {
  static var defaultValue: CGFloat = 0
  static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
    value = nextValue()
  }
}

private struct MarqueeTextWidthKey: PreferenceKey {
  static var defaultValue: CGFloat = 0
  static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
    value = nextValue()
  }
}

private struct NativePlayerMarqueeTitle: View {
  let title: String
  let font: Font
  let color: Color
  let isEnabled: Bool

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var viewportWidth: CGFloat = 0
  @State private var textWidth: CGFloat = 0
  @State private var startedAt: Date = Date()

  private let gap: CGFloat = 34
  private let pointsPerSecond: Double = 24
  private let restDuration: TimeInterval = 1.8

  private var isMoving: Bool {
    isEnabled && !reduceMotion && viewportWidth > 0 && textWidth > viewportWidth + 2
  }

  var body: some View {
    Text(verbatim: title)
      .font(font)
      .foregroundColor(color)
      .lineLimit(1)
      .opacity(isMoving ? 0 : 1)
      .frame(maxWidth: .infinity, alignment: .leading)
      .background(
        GeometryReader { geo in
          Color.clear.preference(key: MarqueeViewportWidthKey.self, value: geo.size.width)
        }
      )
      .onPreferenceChange(MarqueeViewportWidthKey.self) { width in
        if abs(width - viewportWidth) > 1 {
          viewportWidth = width
          startedAt = Date()
        }
      }
      .background(alignment: .leading) {
        Text(verbatim: title)
          .font(font)
          .lineLimit(1)
          .fixedSize()
          .hidden()
          .background(
            GeometryReader { geo in
              Color.clear.preference(key: MarqueeTextWidthKey.self, value: geo.size.width)
            }
          )
          .onPreferenceChange(MarqueeTextWidthKey.self) { width in
            if abs(width - textWidth) > 1 {
              textWidth = width
              startedAt = Date()
            }
          }
      }
      .overlay(alignment: .leading) {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0, paused: !isMoving)) { context in
          if isMoving {
            let displacement = marqueeOffset(at: context.date)
            HStack(spacing: gap) {
              Text(verbatim: title).font(font).foregroundColor(color).fixedSize()
              Text(verbatim: title).font(font).foregroundColor(color).fixedSize()
            }
            .offset(x: -displacement)
            .frame(width: viewportWidth, alignment: .leading)
            .mask(
              LinearGradient(
                stops: [
                  .init(color: displacement > 1 ? .clear : .black, location: 0),
                  .init(color: .black, location: min(10 / max(1, viewportWidth), 0.18)),
                  .init(color: .black, location: 1 - min(10 / max(1, viewportWidth), 0.18)),
                  .init(color: .clear, location: 1),
                ],
                startPoint: .leading,
                endPoint: .trailing
              )
            )
          }
        }
      }
      .clipped()
      .onAppear { startedAt = Date() }
      .onChange(of: title) { _ in startedAt = Date() }
  }

  private func marqueeOffset(at date: Date) -> CGFloat {
    let travel = textWidth + gap
    let duration = Double(travel) / pointsPerSecond
    let elapsed = max(0, date.timeIntervalSince(startedAt))
    let phase = elapsed.truncatingRemainder(dividingBy: restDuration + duration)
    return CGFloat(max(0, phase - restDuration) * pointsPerSecond)
  }
}

// MARK: - Sideways / iPhone Duo Companion Stage: Live Scrollable Hymn Lyrics (Oyelo-Inspired)

private struct NativePlayerLyricsStage: View {
  @ObservedObject var model: NativeMusicPlayerModel
  let isSeated: Bool

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var manualFocusedIndex: Int? = nil
  @State private var isUserBrowsing: Bool = false
  @State private var browseResetTask: DispatchWorkItem? = nil

  private func estimatedStanzaIndex(at date: Date) -> Int? {
    let count = model.lyricsStanzas.count
    guard count > 0 else { return nil }
    if let manual = manualFocusedIndex, manual < count {
      return manual
    }
    guard model.durationSec > 1 else { return 0 }
    let progress = min(0.999, max(0, model.livePosition(at: date) / model.durationSec))
    // Keep intro cushion modest (~6%) before advancing past Stanza 1
    let adjusted = max(0, (progress - 0.06) / 0.94)
    return min(count - 1, max(0, Int(adjusted * Double(count))))
  }

  private func markUserBrowsing() {
    isUserBrowsing = true
    browseResetTask?.cancel()
    let item = DispatchWorkItem {
      isUserBrowsing = false
      manualFocusedIndex = nil
    }
    browseResetTask = item
    DispatchQueue.main.asyncAfter(deadline: .now() + 3.2, execute: item)
  }

  var body: some View {
    ZStack(alignment: .topTrailing) {
      TimelineView(.periodic(from: .now, by: 1.0)) { context in
        let activeIdx = estimatedStanzaIndex(at: context.date)

        ScrollViewReader { proxy in
          ScrollView(.vertical, showsIndicators: false) {
            LazyVStack(alignment: .leading, spacing: isSeated ? 16 : 22) {
              if model.lyricsStanzas.isEmpty {
                VStack(alignment: .leading, spacing: 8) {
                  Text(model.title)
                    .font(.system(size: 22, weight: .bold))
                    .foregroundColor(.white)
                  Text(model.subtitle)
                    .font(.system(size: 14, weight: .medium))
                    .foregroundColor(.white.opacity(0.56))
                }
                .padding(.top, 24)
              } else {
                ForEach(Array(model.lyricsStanzas.enumerated()), id: \.element.id) { idx, stanza in
                  let isCurrent = activeIdx == idx

                  Button {
                    PlayerHaptics.selection()
                    manualFocusedIndex = idx
                    markUserBrowsing()
                    withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.35)) {
                      proxy.scrollTo(stanza.id, anchor: .center)
                    }
                  } label: {
                    VStack(alignment: .leading, spacing: 6) {
                      Text(stanza.isCoro ? stanza.label.uppercased() : stanza.label)
                        .font(.system(size: 11.5, weight: .bold).monospacedDigit())
                        .tracking(stanza.isCoro ? 1.8 : 0.4)
                        .foregroundColor(
                          stanza.isCoro
                            ? kSoftCoral.opacity(isCurrent ? 1.0 : 0.82)
                            : Color.white.opacity(isCurrent ? 0.68 : 0.42)
                        )

                      (stanza.isCoro ? Text(stanza.text).italic() : Text(stanza.text))
                        .font(
                          .system(
                            size: isSeated ? 18 : 20.5,
                            weight: isCurrent ? .semibold : .regular,
                            design: .serif
                          )
                        )
                        .lineSpacing(5)
                        .foregroundColor(.white.opacity(isCurrent ? 0.98 : 0.72))
                        .multilineTextAlignment(.leading)
                        .fixedSize(horizontal: false, vertical: true)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 12)
                    .background(
                      RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .fill(Color.white.opacity(isCurrent ? 0.065 : 0.0))
                    )
                    .contentShape(Rectangle())
                  }
                  .buttonStyle(.plain)
                  .id(stanza.id)
                  .animation(reduceMotion ? nil : .easeInOut(duration: 0.28), value: isCurrent)
                }
              }
            }
            .padding(.top, isSeated ? 18 : 42)
            .padding(.bottom, isSeated ? 26 : 56)
            .padding(.horizontal, 8)
          }
          .playerScrollBounceBasedOnSize()
          .playerOnInteractiveScroll {
            markUserBrowsing()
          }
          .onChange(of: activeIdx) { nextIdx in
            guard !isUserBrowsing, let nextIdx, model.lyricsStanzas.indices.contains(nextIdx) else {
              return
            }
            let targetId = model.lyricsStanzas[nextIdx].id
            withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.55)) {
              proxy.scrollTo(targetId, anchor: .center)
            }
          }
          .onChange(of: model.hymnId) { _ in
            manualFocusedIndex = nil
            isUserBrowsing = false
            browseResetTask?.cancel()
            if let first = model.lyricsStanzas.first {
              proxy.scrollTo(first.id, anchor: .top)
            }
          }
        }
      }
      .mask(
        LinearGradient(
          stops: [
            .init(color: .clear, location: 0.0),
            .init(color: .black, location: 0.08),
            .init(color: .black, location: 0.90),
            .init(color: .clear, location: 1.0),
          ],
          startPoint: .top,
          endPoint: .bottom
        )
      )

      // Subtle quick-jump pills floating above top edge fade (Proyector + Abrir lectura)
      HStack(spacing: 8) {
        Button {
          PlayerHaptics.light()
          model.onOpenProjector?()
        } label: {
          HStack(spacing: 5) {
            Image(systemName: "airplayvideo")
              .font(.system(size: 11.5, weight: .semibold))
            Text(model.labels.projectShort)
              .font(.system(size: 11.5, weight: .semibold))
          }
          .foregroundColor(.white.opacity(0.88))
          .padding(.horizontal, 10)
          .padding(.vertical, 6)
          .playerSoftCapsule()
        }
        .buttonStyle(.plain)

        Button {
          PlayerHaptics.selection()
          model.onOpenLyrics?()
        } label: {
          HStack(spacing: 5) {
            Image(systemName: "book")
              .font(.system(size: 11.5, weight: .semibold))
            Text(model.labels.openFullReader)
              .font(.system(size: 11.5, weight: .semibold))
          }
          .foregroundColor(.white.opacity(0.88))
          .padding(.horizontal, 10)
          .padding(.vertical, 6)
          .playerSoftCapsule()
        }
        .buttonStyle(.plain)
      }
      .padding(.top, 2)
      .padding(.trailing, 6)
    }
    .onDisappear {
      browseResetTask?.cancel()
    }
  }
}

// MARK: - Sideways / iPhone Duo Companion Stage: Inline Embedded Up Next Queue (Oyelo Pattern)

private struct NativeEmbeddedQueueStage: View {
  @ObservedObject var model: NativeMusicPlayerModel

  private var subtitleText: String {
    let countText = model.labels.queueCountTemplate.replacingOccurrences(
      of: "{n}",
      with: "\(model.queueItems.count)"
    )
    return "\(model.queueLabel) · \(countText)"
  }

  var body: some View {
    VStack(spacing: 0) {
      HStack(spacing: 10) {
        VStack(alignment: .leading, spacing: 2) {
          Text(model.labels.queueTitle)
            .font(.system(size: 16.5, weight: .bold))
            .foregroundColor(.white)
          Text(subtitleText)
            .font(.system(size: 12, weight: .medium))
            .foregroundColor(.white.opacity(0.54))
            .lineLimit(1)
        }

        Spacer(minLength: 6)

        HStack(spacing: 8) {
          Button {
            PlayerHaptics.light()
            model.onToggleShuffle?()
          } label: {
            Image(systemName: "shuffle")
              .font(.system(size: 13.5, weight: .medium))
              .foregroundColor(model.isShuffled ? .white : .white.opacity(0.65))
              .frame(width: 32, height: 32)
              .playerSoftCircle(active: model.isShuffled)
          }
          .buttonStyle(.plain)

          Button {
            PlayerHaptics.light()
            model.onCycleRepeat?()
          } label: {
            Image(systemName: model.repeatMode == "one" ? "repeat.1" : "repeat")
              .font(.system(size: 13.5, weight: .medium))
              .foregroundColor(model.repeatMode != "off" ? .white : .white.opacity(0.65))
              .frame(width: 32, height: 32)
              .playerSoftCircle(active: model.repeatMode != "off")
          }
          .buttonStyle(.plain)
        }
      }
      .padding(.horizontal, 12)
      .padding(.top, 4)
      .padding(.bottom, 10)

      Divider().overlay(Color.white.opacity(0.10))

      ScrollViewReader { proxy in
        ScrollView(.vertical, showsIndicators: false) {
          LazyVStack(spacing: 4) {
            ForEach(model.queueItems) { item in
              let isCurrent = item.id == model.hymnId
              let badge = item.id.hasPrefix("E") ? "E\(item.number)" : "#\(item.number)"

              Button {
                PlayerHaptics.selection()
                model.onSelectQueueTrack?(item.id)
              } label: {
                HStack(spacing: 10) {
                  ZStack {
                    RoundedRectangle(cornerRadius: 9, style: .continuous)
                      .fill(isCurrent ? kCrimsonTint : Color.white.opacity(0.085))
                      .frame(width: 38, height: 38)
                    if isCurrent {
                      SwiftUIEqualizerView(isPlaying: model.isPlaying)
                    } else {
                      Text(badge)
                        .font(.system(size: 12, weight: .semibold).monospacedDigit())
                        .foregroundColor(.white.opacity(0.76))
                        .lineLimit(1)
                    }
                  }

                  VStack(alignment: .leading, spacing: 2) {
                    Text(item.title)
                      .font(.system(size: 14.5, weight: isCurrent ? .bold : .semibold))
                      .foregroundColor(.white)
                      .lineLimit(1)
                    Text(item.subtitle)
                      .font(.system(size: 12, weight: .regular))
                      .foregroundColor(.white.opacity(0.52))
                      .lineLimit(1)
                  }

                  Spacer(minLength: 6)

                  if isCurrent {
                    Image(systemName: "waveform")
                      .font(.system(size: 13.5, weight: .semibold))
                      .foregroundColor(kSoftCoral)
                  }
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 7)
                .background(
                  RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .fill(isCurrent ? kCrimsonTint.opacity(0.28) : Color.clear)
                )
                .contentShape(Rectangle())
              }
              .buttonStyle(.plain)
              .id(item.id)
            }
          }
          .padding(.horizontal, 4)
          .padding(.vertical, 8)
        }
        .playerScrollBounceBasedOnSize()
        .onAppear {
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) {
            proxy.scrollTo(model.hymnId, anchor: .center)
          }
        }
        .onChange(of: model.hymnId) { nextId in
          withAnimation(.easeInOut(duration: 0.3)) {
            proxy.scrollTo(nextId, anchor: .center)
          }
        }
      }
    }
  }
}

// MARK: - Classic EBP Rounded Thumb Icon (Exact Vector Path from MusicPlayer.tsx)

private struct EBPThumbShape: Shape {
  func path(in rect: CGRect) -> Path {
    let sx = rect.width / 24.0
    let sy = rect.height / 24.0
    func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
      CGPoint(x: rect.minX + x * sx, y: rect.minY + y * sy)
    }

    var p = Path()
    p.move(to: pt(3.8, 10.6))
    p.addCurve(to: pt(2.2, 13.0), control1: pt(2.8, 11.0), control2: pt(2.2, 11.9))
    p.addLine(to: pt(2.2, 18.2))
    p.addCurve(to: pt(4.4, 20.8), control1: pt(2.2, 19.5), control2: pt(3.1, 20.6))
    p.addLine(to: pt(7.4, 21.4))
    p.addCurve(to: pt(12.8, 22.0), control1: pt(9.0, 21.8), control2: pt(10.8, 22.0))
    p.addLine(to: pt(17.4, 22.0))
    p.addCurve(to: pt(20.7, 19.3), control1: pt(19.1, 22.0), control2: pt(20.4, 20.9))
    p.addCurve(to: pt(20.4, 17.6), control1: pt(20.8, 18.7), control2: pt(20.7, 18.1))
    p.addCurve(to: pt(21.9, 15.1), control1: pt(21.3, 17.1), control2: pt(21.9, 16.2))
    p.addCurve(to: pt(20.9, 12.9), control1: pt(21.9, 14.2), control2: pt(21.5, 13.5))
    p.addCurve(to: pt(21.8, 10.2), control1: pt(21.6, 12.3), control2: pt(22.0, 11.3))
    p.addCurve(to: pt(18.9, 7.8), control1: pt(21.6, 8.8), control2: pt(20.4, 7.8))
    p.addLine(to: pt(14.8, 7.8))
    p.addCurve(to: pt(15.3, 3.1), control1: pt(15.3, 6.2), control2: pt(15.6, 4.4))
    p.addCurve(to: pt(12.9, 1.3), control1: pt(15.0, 1.9), control2: pt(14.1, 1.3))
    p.addCurve(to: pt(11.2, 2.6), control1: pt(12.1, 1.3), control2: pt(11.5, 1.8))
    p.addCurve(to: pt(6.3, 9.5), control1: pt(10.4, 5.0), control2: pt(8.8, 7.7))
    p.addCurve(to: pt(3.8, 10.6), control1: pt(5.4, 10.1), control2: pt(4.6, 10.4))
    p.closeSubpath()
    return p
  }
}

private struct EBPThumbIconView: View {
  let isDown: Bool
  let filled: Bool
  let size: CGFloat
  let color: Color

  var body: some View {
    let lineW = max(1.35, size * (filled ? 0.065 : 0.088))
    ZStack {
      if filled {
        EBPThumbShape()
          .fill(color)
      }
      EBPThumbShape()
        .stroke(color, style: StrokeStyle(lineWidth: lineW, lineCap: .round, lineJoin: .round))
    }
    .frame(width: size, height: size)
    .rotationEffect(.degrees(isDown ? 180 : 0))
  }
}

// MARK: - Radial Like Spark Burst

private struct LikeSparkBurstView: View {
  let trigger: Int
  var isDark: Bool = true
  @State private var progress: CGFloat = 1

  var body: some View {
    ZStack {
      ForEach(0..<8, id: \.self) { index in
        let angle = Double(index) * (.pi / 4.0)
        let dist = 8.0 + Double(progress) * 14.0
        Circle()
          .fill(
            index % 2 == 0
              ? (isDark ? Color.white : Color(red: 0.18, green: 0.14, blue: 0.14))
              : (isDark ? Color(red: 1.0, green: 0.82, blue: 0.58) : Color(red: 0.76, green: 0.48, blue: 0.12))
          )
          .frame(width: max(1.5, 3.8 * (1 - progress)), height: max(1.5, 3.8 * (1 - progress)))
          .offset(
            x: CGFloat(cos(angle) * dist),
            y: CGFloat(sin(angle) * dist)
          )
          .opacity(progress > 0.01 && progress < 0.99 ? Double(1 - progress) : 0)
      }
    }
    .allowsHitTesting(false)
    .onChange(of: trigger) { _ in
      progress = 0.01
      withAnimation(.easeOut(duration: 0.42)) {
        progress = 1
      }
    }
  }
}

// MARK: - Animated 3-Bar Live Equalizer (for Queue Sheet)

private struct SwiftUIEqualizerView: View {
  let isPlaying: Bool
  @State private var phase: Bool = false

  var body: some View {
    HStack(alignment: .bottom, spacing: 2.5) {
      bar(low: 5, high: 15, duration: 0.38, delay: 0.0)
      bar(low: 8, high: 16, duration: 0.31, delay: 0.11)
      bar(low: 4, high: 13, duration: 0.43, delay: 0.06)
    }
    .frame(width: 16, height: 16, alignment: .bottom)
    .onAppear {
      if isPlaying {
        phase = true
      }
    }
    .onChange(of: isPlaying) { playing in
      phase = playing
    }
  }

  private func bar(low: CGFloat, high: CGFloat, duration: Double, delay: Double) -> some View {
    Capsule()
      .fill(Color.white)
      .frame(width: 3, height: isPlaying ? (phase ? high : low) : low + 2)
      .animation(
        isPlaying
          ? .easeInOut(duration: duration).repeatForever(autoreverses: true).delay(delay)
          : .easeOut(duration: 0.18),
        value: phase
      )
  }
}

// MARK: - Dynamic Cover-Matched Dwell Backdrop (iOS 18-26 MeshGradient + Auto Dominant-Color Fallback)

private let kDefaultBackdropColors: [Color] = [
  Color(red: 0.494, green: 0.075, blue: 0.161), // Rich royal burgundy leather
  Color(red: 0.573, green: 0.094, blue: 0.196), // Vibrant top wine luminance
  Color(red: 0.384, green: 0.051, blue: 0.125), // Deep oxblood upper-right
  Color(red: 0.431, green: 0.063, blue: 0.141), // Mid vibrant burgundy
  Color(red: 0.525, green: 0.086, blue: 0.180), // Glowing wine center
  Color(red: 0.322, green: 0.039, blue: 0.102), // Deep velvet wine shadow
  Color(red: 0.212, green: 0.024, blue: 0.067), // Deep wine-espresso floor
  Color(red: 0.267, green: 0.035, blue: 0.090), // Warm lower burgundy base
  Color(red: 0.165, green: 0.020, blue: 0.051), // Quiet dark burgundy corner
]
private let kDefaultBackdropBase = Color(red: 0.114, green: 0.016, blue: 0.035)

private struct NativeAppleMusicBackdrop: View {
  let isPlaying: Bool
  let size: CGSize
  let reduceMotion: Bool
  let isDarkMode: Bool
  let coverUri: String?
  let backdropHexes: [String]
  let backdropBaseHex: String?

  private var resolvedPalette: (colors: [Color], base: Color) {
    let parsed = backdropHexes.compactMap { Color.ebpHex($0) }
    if parsed.count == 9 {
      let base = Color.ebpHex(backdropBaseHex) ?? parsed[8]
      return (parsed, base)
    }
    if let extracted = NativeCoverImageCache.shared.dominantMeshPalette(for: coverUri),
       extracted.colors.count == 9 {
      return (extracted.colors, Color(uiColor: extracted.base))
    }
    return (kDefaultBackdropColors, Color.ebpHex(backdropBaseHex) ?? kDefaultBackdropBase)
  }

  var body: some View {
    let palette = resolvedPalette
    let colors = palette.colors
    let base = palette.base
    let animationKey = "\(isDarkMode)|\(backdropBaseHex ?? "")|\(backdropHexes.joined(separator: ","))|\(coverUri ?? "")"

    ZStack {
      Group {
        if #available(iOS 18.0, *) {
          TimelineView(.animation(minimumInterval: 1.0 / 30.0, paused: !isPlaying || reduceMotion)) { context in
            let t = reduceMotion ? 0.0 : context.date.timeIntervalSinceReferenceDate * 0.16
            let topMidX = Float(0.5 + cos(t * 0.53) * 0.07)
            let leftMidY = Float(0.46 + sin(t * 0.47) * 0.06)
            let rightMidY = Float(0.52 + cos(t * 0.41) * 0.06)
            let centerX = Float(0.5 + sin(t * 0.67) * 0.07)
            let centerY = Float(0.42 + cos(t * 0.59) * 0.06)
            let botMidX = Float(0.5 + sin(t * 0.37) * 0.06)

            MeshGradient(
              width: 3,
              height: 3,
              points: [
                SIMD2<Float>(0.0, 0.0), SIMD2<Float>(topMidX, 0.0), SIMD2<Float>(1.0, 0.0),
                SIMD2<Float>(0.0, leftMidY), SIMD2<Float>(centerX, centerY), SIMD2<Float>(1.0, rightMidY),
                SIMD2<Float>(0.0, 1.0), SIMD2<Float>(botMidX, 1.0), SIMD2<Float>(1.0, 1.0),
              ],
              colors: colors,
              background: base,
              smoothsColors: true
            )
          }
        } else {
          LinearGradient(
            colors: [colors[1], colors[4], colors[6], colors[8]],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
          )
        }
      }
      .saturation(isDarkMode ? 1.16 : 1.62)

      // Semantic Light vs. Dark Mode Scrim over the exact same portada MeshGradient (Apple Music split-slider pattern)
      if isDarkMode {
        LinearGradient(
          stops: [
            .init(color: Color.black.opacity(0.40), location: 0.0),
            .init(color: Color.black.opacity(0.30), location: 0.28),
            .init(color: Color.black.opacity(0.48), location: 0.68),
            .init(color: Color.black.opacity(0.64), location: 1.0),
          ],
          startPoint: .top,
          endPoint: .bottom
        )
      } else {
        Rectangle()
          .fill(.ultraThinMaterial)
          .opacity(0.22)

        LinearGradient(
          stops: [
            .init(color: Color(red: 0.99, green: 0.98, blue: 0.96).opacity(0.42), location: 0.0),
            .init(color: Color(red: 0.99, green: 0.98, blue: 0.96).opacity(0.32), location: 0.30),
            .init(color: Color(red: 0.99, green: 0.98, blue: 0.96).opacity(0.48), location: 0.68),
            .init(color: Color(red: 0.99, green: 0.98, blue: 0.96).opacity(0.58), location: 1.0),
          ],
          startPoint: .top,
          endPoint: .bottom
        )
      }
    }
    .animation(reduceMotion ? nil : .easeInOut(duration: 0.45), value: animationKey)
    .frame(width: size.width, height: size.height)
    .clipped()
    .allowsHitTesting(false)
  }
}

// MARK: - Cover Artwork View (Synced with Active Portada del Himnario)

private struct NativeCoverArtImage: View {
  let uri: String?
  var is3D: Bool = false
  var isDarkMode: Bool = true
  var placeholderTop: Color = Color(red: 0.29, green: 0.10, blue: 0.13)
  var placeholderBottom: Color = Color(red: 0.14, green: 0.045, blue: 0.062)
  @State private var loadedUri: String? = nil
  @State private var loadedImage: UIImage? = nil

  var body: some View {
    let resolvedImage: UIImage? = {
      if loadedUri == uri, let loadedImage {
        return loadedImage
      }
      return NativeCoverImageCache.shared.image(for: uri)
    }()

    Group {
      if let img = resolvedImage {
        if is3D {
          ZStack {
            LinearGradient(
              colors: isDarkMode
                ? [Color.white.opacity(0.06), Color.black.opacity(0.24)]
                : [Color.white.opacity(0.28), Color.black.opacity(0.06)],
              startPoint: .top,
              endPoint: .bottom
            )
            Image(uiImage: img)
              .resizable()
              .aspectRatio(contentMode: .fit)
              .padding(8)
          }
        } else {
          Image(uiImage: img)
            .resizable()
            .aspectRatio(contentMode: .fill)
        }
      } else {
        ZStack {
          LinearGradient(
            colors: [placeholderTop, placeholderBottom],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
          )
          Image(systemName: "music.note")
            .font(.system(size: 48, weight: .semibold))
            .foregroundColor(.white.opacity(0.42))
        }
      }
    }
    .onAppear { loadIfNeeded() }
    .onChange(of: uri) { _ in loadIfNeeded() }
  }

  private func loadIfNeeded() {
    guard let targetUri = uri, !targetUri.isEmpty else {
      loadedUri = nil
      loadedImage = nil
      return
    }
    if let cached = NativeCoverImageCache.shared.image(for: targetUri) {
      loadedUri = targetUri
      loadedImage = cached
      return
    }
    guard let url = URL(string: targetUri), targetUri.hasPrefix("http") else { return }
    URLSession.shared.dataTask(with: url) { data, _, _ in
      guard let data, let img = UIImage(data: data) else { return }
      NativeCoverImageCache.shared.store(img, for: targetUri)
      DispatchQueue.main.async {
        if self.uri == targetUri {
          self.loadedUri = targetUri
          self.loadedImage = img
        }
      }
    }.resume()
  }
}

// MARK: - 120 FPS Elastic Apple Music / Dwell Scrubber

private struct NativeElasticScrubber: View {
  @ObservedObject var model: NativeMusicPlayerModel
  let compact: Bool

  @State private var isScrubbing: Bool = false
  @GestureState private var scrubGestureActive: Bool = false
  @State private var scrubRatio: Double = 0
  @State private var hitEdge: Bool = false
  @State private var showRemaining: Bool = true
  @State private var pendingSeekTarget: Double? = nil
  @State private var pendingSeekDeadline: Date = .distantPast

  var body: some View {
    TimelineView(.animation(minimumInterval: 1.0 / 60.0, paused: !model.isPlaying || isScrubbing)) { context in
      let duration = max(0, model.durationSec)
      let livePos: Double = {
        if isScrubbing {
          return scrubRatio * duration
        }
        if let pending = pendingSeekTarget, Date() < pendingSeekDeadline {
          let current = model.livePosition(at: context.date)
          if abs(current - pending) < 1.0 {
            return current
          }
          return pending
        }
        return model.livePosition(at: context.date)
      }()
      let ratio = duration > 0 ? min(1, max(0, livePos / duration)) : 0
      let remaining = max(0, duration - livePos)
      let rightLabel = duration > 0
        ? (showRemaining ? "-\(formatClock(remaining))" : formatClock(duration))
        : "0:00"

      VStack(spacing: compact ? 6 : 9) {
        GeometryReader { barGeo in
          let barW = max(1, barGeo.size.width)
          let barH: CGFloat = isScrubbing ? 9.0 : (compact ? 4.0 : 5.0)
          let fillW: CGFloat = ratio > 0.002 ? max(barH, barW * CGFloat(ratio)) : (isScrubbing ? barH : 0)
          let pal = PlayerThemePalette(isDark: model.isDarkMode)

          ZStack(alignment: .leading) {
            Capsule()
              .fill(isScrubbing ? pal.scrubberTrackActive : pal.scrubberTrackIdle)
              .frame(height: barH)

            if fillW > 0 {
              Capsule()
                .fill(isScrubbing ? pal.scrubberFillActive : pal.scrubberFillIdle)
                .frame(width: fillW, height: barH)
            }
          }
          .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
          .contentShape(Rectangle())
          .highPriorityGesture(
            DragGesture(minimumDistance: 0)
              .updating($scrubGestureActive) { _, active, _ in
                active = true
              }
              .onChanged { value in
                guard model.audioAvailable, duration > 0 else { return }
                let raw = Double(value.location.x / barW)
                let clamped = min(1, max(0, raw))
                if !isScrubbing {
                  PlayerHaptics.light()
                  model.isScrubbing = true
                  withAnimation(.spring(response: 0.24, dampingFraction: 0.72)) {
                    isScrubbing = true
                  }
                }
                scrubRatio = clamped
                if (raw <= 0 || raw >= 1) && !hitEdge {
                  hitEdge = true
                  PlayerHaptics.selection()
                } else if raw > 0.02 && raw < 0.98 && hitEdge {
                  hitEdge = false
                }
              }
              .onEnded { value in
                guard model.audioAvailable, duration > 0 else { return }
                let clamped = min(1, max(0, Double(value.location.x / barW)))
                let targetSec = clamped * duration
                pendingSeekTarget = targetSec
                pendingSeekDeadline = Date().addingTimeInterval(2.0)
                scrubRatio = clamped
                hitEdge = false
                model.isScrubbing = false
                withAnimation(.spring(response: 0.26, dampingFraction: 0.78)) {
                  isScrubbing = false
                }
                model.onSeek?(targetSec)
              }
          )
        }
        .frame(height: compact ? 18 : 22)
        .opacity(model.audioAvailable ? 1 : 0.4)
        .onChange(of: scrubGestureActive) { active in
          if !active && isScrubbing {
            hitEdge = false
            model.isScrubbing = false
            withAnimation(.spring(response: 0.26, dampingFraction: 0.78)) {
              isScrubbing = false
            }
          }
        }
        .onDisappear {
          if isScrubbing || model.isScrubbing {
            hitEdge = false
            isScrubbing = false
            model.isScrubbing = false
          }
        }

        HStack {
          let pal = PlayerThemePalette(isDark: model.isDarkMode)

          Text(formatClock(livePos))
            .font(.system(size: compact ? 12 : 13, weight: .regular).monospacedDigit())
            .foregroundColor(isScrubbing ? pal.primaryInk : pal.mutedInk)

          Spacer(minLength: 8)

          Button {
            PlayerHaptics.selection()
            showRemaining.toggle()
          } label: {
            Text(rightLabel)
              .font(.system(size: compact ? 12 : 13, weight: .regular).monospacedDigit())
              .foregroundColor(isScrubbing ? pal.primaryInk : pal.mutedInk)
          }
          .buttonStyle(.plain)
        }
      }
    }
  }
}

// MARK: - Native Up Next Queue Sheet (True iOS 26 Translucent Liquid Glass NavigationStack + InsetGrouped List)

private struct NativeUpNextSheetView: View {
  @ObservedObject var model: NativeMusicPlayerModel
  @Binding var isPresented: Bool

  private var currentItem: NativePlayerQueueItem? {
    model.queueItems.first { $0.id == model.hymnId }
  }

  private var upcomingItems: [NativePlayerQueueItem] {
    guard !model.queueItems.isEmpty else { return [] }
    guard let idx = model.queueItems.firstIndex(where: { $0.id == model.hymnId }) else {
      return model.queueItems
    }
    let after = Array(model.queueItems[(idx + 1)...])
    let before = Array(model.queueItems[..<idx])
    return after + before
  }

  var body: some View {
    Group {
      if #available(iOS 16.0, *) {
        NavigationStack {
          queueListContent()
        }
      } else {
        NavigationView {
          queueListContent()
        }
        .navigationViewStyle(.stack)
      }
    }
    .preferredColorScheme(model.isDarkMode ? .dark : .light)
  }

  @ViewBuilder
  private func queueListContent() -> some View {
    let pal = PlayerThemePalette(isDark: model.isDarkMode)
    let list = List {
      if let active = currentItem {
        Section {
          queueRowView(item: active, isCurrent: true)
            .listRowBackground(pal.queueRowActiveFill)
            .listRowInsets(EdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 14))
        } header: {
          Text(model.labels.nowPlayingSection)
            .font(.system(size: 14, weight: .semibold))
            .foregroundColor(pal.secondaryInk)
            .textCase(nil)
        }
      }

      if !upcomingItems.isEmpty {
        Section {
          ForEach(upcomingItems) { item in
            Button {
              PlayerHaptics.selection()
              model.onSelectQueueTrack?(item.id)
            } label: {
              queueRowView(item: item, isCurrent: false)
            }
            .buttonStyle(.plain)
            .listRowBackground(pal.queueRowFill)
            .listRowSeparatorTint(pal.queueSeparator)
            .listRowInsets(EdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 14))
          }
        } header: {
          Text(model.labels.upNextSection)
            .font(.system(size: 14, weight: .semibold))
            .foregroundColor(pal.secondaryInk)
            .textCase(nil)
        }
      }
    }
    .listStyle(.insetGrouped)
    .playerHideScrollContentBackground()
    .navigationTitle(model.labels.queueTitle)
    .navigationBarTitleDisplayMode(.inline)
    .toolbar {
      ToolbarItemGroup(placement: .navigationBarLeading) {
        Button {
          PlayerHaptics.light()
          model.onToggleShuffle?()
        } label: {
          Image(systemName: "shuffle")
            .font(.system(size: 16, weight: .medium))
            .foregroundColor(model.isShuffled ? pal.accentInk : pal.primaryInk.opacity(0.88))
        }
        .accessibilityLabel(model.labels.shuffleNextHint)

        Button {
          PlayerHaptics.light()
          model.onCycleRepeat?()
        } label: {
          Image(systemName: model.repeatMode == "one" ? "repeat.1" : "repeat")
            .font(.system(size: 16, weight: .medium))
            .foregroundColor(model.repeatMode != "off" ? pal.accentInk : pal.primaryInk.opacity(0.88))
        }
        .accessibilityLabel(
          model.repeatMode == "one" ? model.labels.repeatOneShort : model.labels.repeatShort
        )
      }

      ToolbarItem(placement: .navigationBarTrailing) {
        Button {
          PlayerHaptics.light()
          isPresented = false
        } label: {
          Image(systemName: "xmark")
            .font(.system(size: 15, weight: .semibold))
            .foregroundColor(pal.primaryInk.opacity(0.92))
        }
        .accessibilityLabel(model.labels.close)
      }
    }

    if #available(iOS 16.4, *) {
      list
    } else {
      list.background(.ultraThinMaterial, ignoresSafeAreaEdges: .all)
    }
  }

  private func queueRowView(item: NativePlayerQueueItem, isCurrent: Bool) -> some View {
    let pal = PlayerThemePalette(isDark: model.isDarkMode)
    let badge = item.id.hasPrefix("E") ? "E\(item.number)" : "#\(item.number)"

    return HStack(spacing: 12) {
      NativeCoverArtImage(uri: model.coverUri, is3D: model.coverIs3D, isDarkMode: model.isDarkMode)
        .frame(width: 44, height: 44)
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))

      VStack(alignment: .leading, spacing: 3) {
        Text(item.title)
          .font(.system(size: 16, weight: isCurrent ? .semibold : .medium))
          .foregroundColor(pal.primaryInk)
          .lineLimit(1)

        Text("\(badge) · \(item.subtitle)")
          .font(.system(size: 13.5, weight: .regular))
          .foregroundColor(pal.secondaryInk)
          .lineLimit(1)
      }

      Spacer(minLength: 8)

      if isCurrent {
        Image(systemName: "waveform")
          .font(.system(size: 18, weight: .medium))
          .foregroundColor(pal.primaryInk.opacity(0.82))
      }
    }
    .contentShape(Rectangle())
  }
}

// MARK: - Main Native SwiftUI Music Player View

internal struct NativeMusicPlayerRootView: View {
  @ObservedObject var model: NativeMusicPlayerModel

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var artworkDragX: CGFloat = 0
  @State private var artworkCrossedThreshold: Bool = false
  @State private var likeBurstTrigger: Int = 0
  @State private var likeScale: CGFloat = 1.0
  @State private var likeRotation: Double = 0.0
  @State private var likeOffsetY: CGFloat = 0.0
  @State private var dislikeScale: CGFloat = 1.0
  @State private var showQueueSheet: Bool = false
  @State private var airPlayTriggerToken: Int = 0
  @State private var showLoadingSpinner: Bool = false
  @State private var loadingWorkItem: DispatchWorkItem? = nil

  private let playbackRates: [Double] = [2.0, 1.75, 1.5, 1.25, 1.15, 1.0, 0.85, 0.75]

  var body: some View {
    GeometryReader { geo in
      let size = geo.size
      // Read real UIKit window safe areas (immune to .ignoresSafeArea() zeroing geo.safeAreaInsets)
      let safe = EdgeInsets(
        top: max(geo.safeAreaInsets.top, model.hostSafeInsets.top),
        leading: max(geo.safeAreaInsets.leading, model.hostSafeInsets.leading),
        bottom: max(geo.safeAreaInsets.bottom, model.hostSafeInsets.bottom),
        trailing: max(geo.safeAreaInsets.trailing, model.hostSafeInsets.trailing)
      )
      let isLandscape = size.width > size.height && size.width >= 560

      // Full-screen player content — UIKit's native iOS 18/26 UIViewController.Transition.zoom
      // handles 120 Hz 2D floating-card swipe-down, bezel corner rounding, scaling, and dimming.
      Group {
        playerContainerLayout(size: size, safeInsets: safe, isLandscape: isLandscape)
      }
      .frame(width: size.width, height: size.height)
      .background(
        atmosphericBackdrop(size: size)
          .frame(width: size.width, height: size.height)
          .clipped()
      )
    }
    .ignoresSafeArea()
    .preferredColorScheme(model.isDarkMode ? .dark : .light)
    .onChange(of: model.visible) { nowVisible in
      if nowVisible {
        artworkDragX = 0
        artworkCrossedThreshold = false
        model.isSwipingArtwork = false
      } else {
        showQueueSheet = false
        artworkDragX = 0
        artworkCrossedThreshold = false
        model.isPortraitLyricsOpen = false
        model.isScrubbing = false
        model.isSwipingArtwork = false
      }
    }
    .onChange(of: model.hymnId) { _ in
      artworkDragX = 0
      artworkCrossedThreshold = false
      model.isSwipingArtwork = false
    }
    .onChange(of: model.isLoading) { loading in
      loadingWorkItem?.cancel()
      if !loading || !model.isPlaying {
        showLoadingSpinner = false
      } else {
        let item = DispatchWorkItem { showLoadingSpinner = true }
        loadingWorkItem = item
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.55, execute: item)
      }
    }
    .onChange(of: model.isPlaying) { playing in
      if !playing {
        loadingWorkItem?.cancel()
        showLoadingSpinner = false
      }
    }
    .sheet(isPresented: $showQueueSheet) {
      queueSheetContent()
    }
  }

  @ViewBuilder
  private func queueSheetContent() -> some View {
    if #available(iOS 26.0, *) {
      NativeUpNextSheetView(model: model, isPresented: $showQueueSheet)
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    } else if #available(iOS 16.4, *) {
      NativeUpNextSheetView(model: model, isPresented: $showQueueSheet)
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .presentationBackground(.ultraThinMaterial)
    } else if #available(iOS 16.0, *) {
      NativeUpNextSheetView(model: model, isPresented: $showQueueSheet)
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    } else {
      NativeUpNextSheetView(model: model, isPresented: $showQueueSheet)
    }
  }

  private var pal: PlayerThemePalette {
    PlayerThemePalette(isDark: model.isDarkMode)
  }

  // MARK: - Dynamic Cover-Matched Backdrop

  private func atmosphericBackdrop(size: CGSize) -> some View {
    NativeAppleMusicBackdrop(
      isPlaying: model.isPlaying && model.visible,
      size: size,
      reduceMotion: reduceMotion,
      isDarkMode: model.isDarkMode,
      coverUri: model.coverUri,
      backdropHexes: model.backdropColors,
      backdropBaseHex: model.backdropBaseColor
    )
  }

  // MARK: - Portrait Layout (Zero-AI Dwell Anatomy + Larger Apple SF Symbols + Warm Burgundy Leather)

  private func portraitLayout(size: CGSize, safeInsets: EdgeInsets) -> some View {
    let topPad = max(safeInsets.top, 20)
    let bottomPad = max(safeInsets.bottom, 14)
    let usableH = max(460, size.height - topPad - bottomPad)
    let errorReserve: CGFloat = model.playbackError != nil ? 52 : 0
    // Exact Dwell square cover proportion (~324-338pt on iPhone 16 Pro / Pro Max)
    let artSide = min(
      size.width - 64,
      max(196, usableH - 420 - errorReserve),
      338
    )

    return VStack(spacing: 0) {
      // Top Bar: Untinted Liquid Glass ✕ left (Stop & Close) · Escuchar|Letra · Untinted Liquid Glass ⌄ right (Minimize)
      topBar(isLandscape: false)
        .padding(.top, topPad + 6)
        .padding(.horizontal, 16)

      Spacer(minLength: 14)

      artworkStage(
        side: artSide,
        clipToColumn: false,
        columnWidth: size.width,
        isPortraitHero: false
      )

      Spacer(minLength: 18)

      VStack(spacing: 0) {
        errorBannerView()

        // 1. Full-width Title & Creator + Single Row ([👍|👎] · Lista · Comentar) directly above scrubber
        dwellTitleRow(compact: false)
          .padding(.horizontal, 18)
          .padding(.bottom, 14)

        // 2. Clean 5pt Dwell Scrubber aligned flush with Title & Action Row
        NativeElasticScrubber(model: model, compact: false)
          .padding(.horizontal, 18)
          .padding(.bottom, 24)

        // 3. Larger Apple SF Symbol 5-Button Transport Row (Shuffle · Prev · Play/Pause · Next · Repeat)
        dwellTransportRow(compact: false)
          .padding(.horizontal, 18)
          .padding(.bottom, 28)

        // 4. Enlarged 25pt Light Apple SF Symbol 4-Column Bottom Dock (#1 Speed+Sleep · #2 Favorito · #3 Proyectar · #4 Opciones)
        dwellBottomDock(compact: false)
          .padding(.horizontal, 10)
      }
      .padding(.bottom, bottomPad + 6)
    }
    .frame(width: size.width, height: size.height)
  }

  private func dwellModeSegmentedControl() -> some View {
    // Keep the iOS 26 Liquid Glass capsule strictly visual (`interactive: false` + `.allowsHitTesting(false)`)
    // in `.background(...)` so it can NEVER intercept touches meant for the `Letra` Button.
    // `Letra` is a bare top-level `.buttonStyle(.plain)` Button with a full 44pt tap target —
    // identical to the proven `✕` and `⌄` buttons in the top bar.
    HStack(spacing: 0) {
      Text(model.labels.listen)
        .font(.system(size: 13.5, weight: .semibold))
        .foregroundColor(pal.primaryInk)
        .padding(.horizontal, 18)
        .frame(height: 28)
        .background(
          Capsule()
            .fill(pal.segmentActiveFill)
        )
        .padding(.vertical, 8)
        .allowsHitTesting(false)

      // Tapping Letra directly opens the full hymn reader page ("Abrir lectura") instead of an inline box.
      Button {
        PlayerHaptics.selection()
        model.onOpenLyrics?()
      } label: {
        Text(model.labels.read)
          .font(.system(size: 13.5, weight: .medium))
          .foregroundColor(pal.primaryInk.opacity(0.76))
          .padding(.horizontal, 18)
          .frame(minWidth: 72, minHeight: 44)
          .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.openFullReader)
    }
    .padding(.horizontal, 3)
    .frame(height: 44)
    .background(
      Capsule()
        .fill(Color.clear)
        .frame(height: 34)
        .playerTopGlassCapsule(interactive: false, isDark: model.isDarkMode)
        .allowsHitTesting(false)
    )
  }

  private func dwellTitleRow(compact: Bool) -> some View {
    let trimmedBadge = model.hymnBadge.trimmingCharacters(in: .whitespacesAndNewlines)
    let isLiked = model.myReaction == 1
    let isDisliked = model.myReaction == -1
    let pillHeight: CGFloat = compact ? 32 : 34
    let iconSize: CGFloat = compact ? 15.5 : 16.5
    let textSize: CGFloat = compact ? 13 : 14

    return VStack(alignment: .leading, spacing: compact ? 8 : 11) {
      // Full-width hymn title + creator credit without cropping (download SVG removed for simplicity)
      VStack(alignment: .leading, spacing: 4) {
        NativePlayerMarqueeTitle(
          title: model.title,
          font: .system(size: compact ? 18.5 : 21.5, weight: .bold),
          color: pal.primaryInk,
          isEnabled: model.visible && !showQueueSheet
        )

        HStack(spacing: 7) {
          Button {
            if let url = model.creditUrl, !url.isEmpty {
              model.onOpenCreditUrl?(url)
            }
          } label: {
            Text(model.subtitle)
              .font(.system(size: compact ? 13.5 : 15, weight: .regular))
              .foregroundColor(pal.secondaryInk)
              .lineLimit(1)
              .truncationMode(.tail)
          }
          .buttonStyle(.plain)
          .disabled(model.creditUrl == nil || (model.creditUrl?.isEmpty ?? true))

          if !trimmedBadge.isEmpty {
            Text(trimmedBadge)
              .font(.system(size: 11.5, weight: .semibold).monospacedDigit())
              .foregroundColor(pal.primaryInk.opacity(0.90))
              .padding(.horizontal, 8)
              .padding(.vertical, 2.5)
              .background(Capsule().fill(pal.badgeFill))
              .fixedSize(horizontal: true, vertical: false)
          }
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)

      // Single clean row right above slider: Joined [👍|👎] · Lista · Comentar (Favorito lives at #2 in bottom dock)
      HStack(spacing: compact ? 6 : 8) {
        HStack(spacing: 0) {
          Button {
            let willLike = model.myReaction != 1
            triggerLikeAnimation(willLike: willLike)
            model.onReact?(1)
          } label: {
            HStack(spacing: 4) {
              ZStack {
                LikeSparkBurstView(trigger: likeBurstTrigger, isDark: model.isDarkMode)
                EBPThumbIconView(
                  isDown: false,
                  filled: isLiked,
                  size: iconSize,
                  color: isLiked ? pal.primaryInk : pal.primaryInk.opacity(0.84)
                )
                .scaleEffect(likeScale)
                .rotationEffect(.degrees(likeRotation))
                .offset(y: likeOffsetY)
              }

              if model.likesCount > 0 {
                Text("\(model.likesCount)")
                  .font(.system(size: textSize, weight: isLiked ? .semibold : .medium).monospacedDigit())
                  .foregroundColor(isLiked ? pal.primaryInk : pal.primaryInk.opacity(0.86))
                  .lineLimit(1)
                  .fixedSize(horizontal: true, vertical: false)
              }
            }
            .padding(.leading, compact ? 10 : 12)
            .padding(.trailing, compact ? 8 : 10)
            .frame(height: pillHeight)
            .contentShape(Rectangle())
          }
          .buttonStyle(.plain)
          .accessibilityLabel(model.labels.like)

          Rectangle()
            .fill(pal.queueSeparator)
            .frame(width: 0.75, height: 15)

          Button {
            triggerDislikeAnimation()
            model.onReact?(-1)
          } label: {
            HStack(spacing: 4) {
              EBPThumbIconView(
                isDown: true,
                filled: isDisliked,
                size: iconSize,
                color: isDisliked ? pal.primaryInk : pal.primaryInk.opacity(0.76)
              )
              .scaleEffect(dislikeScale)

              if model.isAdmin && model.dislikesCount > 0 {
                Text("\(model.dislikesCount)")
                  .font(.system(size: 12, weight: .semibold).monospacedDigit())
                  .foregroundColor(pal.accentInk)
                  .lineLimit(1)
                  .fixedSize(horizontal: true, vertical: false)
              }
            }
            .padding(.leading, compact ? 8 : 10)
            .padding(.trailing, compact ? 10 : 12)
            .frame(height: pillHeight)
            .contentShape(Rectangle())
          }
          .buttonStyle(.plain)
          .accessibilityLabel(model.labels.dislike)
        }
        .playerSoftCapsule(isDark: model.isDarkMode)

        Button {
          PlayerHaptics.light()
          model.onOpenPlaylist?()
        } label: {
          HStack(spacing: compact ? 5 : 6) {
            Image(systemName: "text.badge.plus")
              .font(.system(size: iconSize - 0.5, weight: .regular))
              .foregroundColor(pal.primaryInk.opacity(0.90))
            Text(model.labels.playlistShort)
              .font(.system(size: textSize, weight: .medium))
              .foregroundColor(pal.primaryInk.opacity(0.94))
              .lineLimit(1)
              .minimumScaleFactor(0.84)
          }
          .padding(.horizontal, compact ? 9 : 13)
          .frame(height: pillHeight)
          .contentShape(Capsule())
          .playerSoftCapsule(isDark: model.isDarkMode)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.playlistShort)

        Button {
          PlayerHaptics.light()
          model.onOpenComments?()
        } label: {
          HStack(spacing: compact ? 5 : 6) {
            Image(systemName: "text.bubble")
              .font(.system(size: iconSize - 0.5, weight: .regular))
              .foregroundColor(pal.primaryInk.opacity(0.90))
            Text(model.labels.commentShort)
              .font(.system(size: textSize, weight: .medium))
              .foregroundColor(pal.primaryInk.opacity(0.94))
              .lineLimit(1)
              .minimumScaleFactor(0.84)
          }
          .padding(.horizontal, compact ? 9 : 13)
          .frame(height: pillHeight)
          .contentShape(Capsule())
          .playerSoftCapsule(isDark: model.isDarkMode)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.commentShort)

        Spacer(minLength: 0)
      }
    }
  }

  private func triggerLikeAnimation(willLike: Bool) {
    if willLike {
      PlayerHaptics.medium()
      likeBurstTrigger += 1
      guard !reduceMotion else { return }
      withAnimation(.easeOut(duration: 0.06)) {
        likeScale = 0.84
        likeRotation = -16
        likeOffsetY = 1.0
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.06) {
        withAnimation(.easeOut(duration: 0.13)) {
          likeScale = 1.22
          likeRotation = 8
          likeOffsetY = -2.5
        }
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.19) {
        withAnimation(.easeInOut(duration: 0.13)) {
          likeScale = 1.0
          likeRotation = 0
          likeOffsetY = 0
        }
      }
    } else {
      PlayerHaptics.light()
      guard !reduceMotion else { return }
      likeRotation = 0
      likeOffsetY = 0
      withAnimation(.easeOut(duration: 0.065)) {
        likeScale = 0.88
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.065) {
        withAnimation(.easeOut(duration: 0.12)) {
          likeScale = 1.0
        }
      }
    }
  }

  private func triggerDislikeAnimation() {
    PlayerHaptics.light()
    guard !reduceMotion else { return }
    withAnimation(.easeOut(duration: 0.065)) {
      dislikeScale = 0.86
    }
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.065) {
      withAnimation(.easeOut(duration: 0.10)) {
        dislikeScale = 1.08
      }
    }
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.165) {
      withAnimation(.easeInOut(duration: 0.11)) {
        dislikeScale = 1.0
      }
    }
  }

  private func dwellTransportRow(compact: Bool) -> some View {
    let playGlyph: CGFloat = compact ? 40 : 48
    let skipGlyph: CGFloat = compact ? 23 : 27
    let sideGlyph: CGFloat = compact ? 20 : 23
    let repeatActive = model.repeatMode != "off"

    return HStack {
      // Far Left: Shuffle (Enlarged native Apple SF Symbol)
      Button {
        PlayerHaptics.light()
        model.onToggleShuffle?()
      } label: {
        VStack(spacing: 4) {
          Image(systemName: "shuffle")
            .font(.system(size: sideGlyph, weight: model.isShuffled ? .semibold : .regular))
            .foregroundColor(model.isShuffled ? pal.primaryInk : pal.controlIdleInk)
          Circle()
            .fill(model.isShuffled ? pal.primaryInk : .clear)
            .frame(width: 4, height: 4)
        }
        .frame(width: 44, height: 46)
        .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .accessibilityLabel(model.labels.shuffleNextHint)

      Spacer(minLength: 4)

      // Previous Track (Larger Apple SF Symbol backward.end.fill)
      Button {
        PlayerHaptics.light()
        model.onSkipPrev?(false)
      } label: {
        Image(systemName: "backward.end.fill")
          .font(.system(size: skipGlyph, weight: .semibold))
          .foregroundColor(model.hasPrev ? pal.primaryInk : pal.disabledInk)
          .frame(width: 50, height: 50)
          .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.hasPrev)

      Spacer(minLength: 4)

      // Commanding Containerless Play / Pause Glyph
      Button {
        PlayerHaptics.light()
        model.onTogglePlayPause?()
      } label: {
        ZStack {
          if showLoadingSpinner {
            ProgressView()
              .progressViewStyle(CircularProgressViewStyle(tint: pal.primaryInk))
              .scaleEffect(1.3)
          } else {
            Image(systemName: model.isPlaying ? "pause.fill" : "play.fill")
              .font(.system(size: playGlyph, weight: .bold))
              .foregroundColor(pal.primaryInk)
              .offset(x: model.isPlaying ? 0 : 2.5)
              .playerSymbolReplaceTransition()
          }
        }
        .frame(width: 68, height: compact ? 52 : 62)
        .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.audioAvailable)
      .opacity(model.audioAvailable ? 1 : 0.36)

      Spacer(minLength: 4)

      // Next Track (Larger Apple SF Symbol forward.end.fill)
      Button {
        PlayerHaptics.light()
        model.onSkipNext?(false)
      } label: {
        Image(systemName: "forward.end.fill")
          .font(.system(size: skipGlyph, weight: .semibold))
          .foregroundColor(model.hasNext ? pal.primaryInk : pal.disabledInk)
          .frame(width: 50, height: 50)
          .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.hasNext)

      Spacer(minLength: 4)

      // Far Right: Repeat / Repeat 1 (Enlarged native Apple SF Symbol)
      Button {
        PlayerHaptics.light()
        model.onCycleRepeat?()
      } label: {
        VStack(spacing: 4) {
          Image(systemName: model.repeatMode == "one" ? "repeat.1" : "repeat")
            .font(.system(size: sideGlyph, weight: repeatActive ? .semibold : .regular))
            .foregroundColor(repeatActive ? pal.primaryInk : pal.controlIdleInk)
          Circle()
            .fill(repeatActive ? pal.primaryInk : .clear)
            .frame(width: 4, height: 4)
        }
        .frame(width: 44, height: 46)
        .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .accessibilityLabel(
        model.repeatMode == "one" ? model.labels.repeatOneShort : model.labels.repeatShort
      )
    }
  }

  /// Exactly 2 symmetric, borderless Dwell middle pills (`Comentar` · `Lista`).
  private func dwellActionPillsRow(compact: Bool = false) -> some View {
    let pillHeight: CGFloat = compact ? 34 : 36
    let iconSize: CGFloat = compact ? 16 : 17.5
    let textSize: CGFloat = compact ? 14 : 15
    let padH: CGFloat = compact ? 16 : 18

    return HStack(spacing: compact ? 12 : 14) {
      // Pill 1: Community Hymn Chat (`Comentar` -> /community-chat tagged with this hymn)
      Button {
        PlayerHaptics.light()
        model.onOpenComments?()
      } label: {
        HStack(spacing: 7) {
          Image(systemName: "text.bubble")
            .font(.system(size: iconSize, weight: .regular))
            .foregroundColor(pal.primaryInk.opacity(0.90))
          Text(model.labels.commentShort)
            .font(.system(size: textSize, weight: .medium))
            .foregroundColor(pal.primaryInk.opacity(0.94))
            .lineLimit(1)
        }
        .padding(.horizontal, padH)
        .frame(height: pillHeight)
        .contentShape(Capsule())
        .playerSoftCapsule(isDark: model.isDarkMode)
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.commentShort)

      // Pill 2: Add to Playlist
      Button {
        PlayerHaptics.light()
        model.onOpenPlaylist?()
      } label: {
        HStack(spacing: 7) {
          Image(systemName: "text.badge.plus")
            .font(.system(size: iconSize, weight: .regular))
            .foregroundColor(pal.primaryInk.opacity(0.90))
          Text(model.labels.playlistShort)
            .font(.system(size: textSize, weight: .medium))
            .foregroundColor(pal.primaryInk.opacity(0.94))
            .lineLimit(1)
        }
        .padding(.horizontal, padH)
        .frame(height: pillHeight)
        .contentShape(Capsule())
        .playerSoftCapsule(isDark: model.isDarkMode)
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.playlistShort)
    }
    .frame(maxWidth: .infinity, alignment: .center)
  }

  private func dwellBottomDock(compact: Bool, isLandscape: Bool = false) -> some View {
    let iconSize: CGFloat = compact ? 21 : 25
    let labelSize: CGFloat = compact ? 10.5 : 11.5

    return HStack(spacing: 0) {
      // #1: Unified Speed & Sleep Timer Menu (lets user pick either Velocidad or Temporizador cleanly)
      dwellSpeedSleepMenu(iconSize: iconSize, labelSize: labelSize)

      // #2: Favorite (exact v2.0.0 dock position w/ spring bounce & haptic)
      Button {
        if model.isFavorite {
          PlayerHaptics.light()
        } else {
          PlayerHaptics.medium()
        }
        model.onToggleFavorite?()
      } label: {
        dwellDockItem(
          icon: model.isFavorite ? "bookmark.fill" : "bookmark",
          label: model.labels.favorite,
          active: model.isFavorite,
          iconSize: iconSize,
          labelSize: labelSize,
          bounceFavorite: true
        )
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.favorite)

      // #3: Proyector (Apple SF Symbol: airplayvideo — matches Cloud popup ProjectorIcon)
      Button {
        PlayerHaptics.light()
        model.onOpenProjector?()
      } label: {
        dwellDockItem(
          icon: "airplayvideo",
          label: model.labels.projectShort,
          active: false,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .buttonStyle(.plain)

      // #4: Options (Fixed top-to-bottom order: Share FIRST -> Change Cover -> AirPlay -> Up Next -> Offline -> Reader -> Orientation)
      dwellOptionsMenu(iconSize: iconSize, labelSize: labelSize, isLandscape: isLandscape)
    }
  }

  private func dwellSpeedSleepMenu(iconSize: CGFloat, labelSize: CGFloat) -> some View {
    let speedActive = abs(model.playbackRate - 1.0) >= 0.01
    let sleepActive = model.sleepRemainingLabel != nil && !(model.sleepRemainingLabel?.isEmpty ?? true)
    let speedOrSleepActive = speedActive || sleepActive
    let speedSleepIcon = sleepActive ? "moon.fill" : "speedometer"
    let speedSleepLabel: String = {
      if sleepActive, let rem = model.sleepRemainingLabel, !rem.isEmpty {
        return speedActive ? "\(formatRate(model.playbackRate)) · \(rem)" : rem
      }
      return speedActive ? formatRate(model.playbackRate) : "1×"
    }()
    let endOfHymnSymbol: String = {
      if #available(iOS 16.0, *) { return "flag.checkered" }
      return "flag.fill"
    }()
    let normalSpeedSymbol: String = {
      if #available(iOS 17.0, *) { return "gauge.with.dots.needle.50percent" }
      return "speedometer"
    }()

    return Menu {
      Menu {
        ForEach(playbackRates, id: \.self) { rate in
          let isCurrent = abs(model.playbackRate - rate) < 0.01
          let title = abs(rate - 1.0) < 0.01 ? model.labels.normalSpeed : formatRate(rate)
          let symbol = abs(rate - 1.0) < 0.01 ? normalSpeedSymbol : (rate < 1.0 ? "tortoise" : "hare")

          Toggle(
            isOn: Binding(
              get: { isCurrent },
              set: { _ in
                PlayerHaptics.selection()
                model.onSetPlaybackRate?(rate)
              }
            )
          ) {
            Label(title, systemImage: symbol)
          }
        }
      } label: {
        Label(
          speedActive ? "\(model.labels.playbackSpeed) (\(formatRate(model.playbackRate)))" : model.labels.playbackSpeed,
          systemImage: "speedometer"
        )
      }

      Menu {
        Toggle(
          isOn: Binding(
            get: { model.sleepMode == "off" },
            set: { _ in
              PlayerHaptics.selection()
              model.onSleepAction?("off")
            }
          )
        ) {
          Label(model.labels.sleepOff, systemImage: "xmark.circle")
        }
        Divider()
        Toggle(
          isOn: Binding(
            get: { model.sleepMode == "endOfHymn" },
            set: { _ in
              PlayerHaptics.selection()
              model.onSleepAction?("end")
            }
          )
        ) {
          Label(model.labels.sleepEndOfHymn, systemImage: endOfHymnSymbol)
        }
        Divider()
        ForEach([10, 15, 30, 45, 60], id: \.self) { mins in
          Button {
            PlayerHaptics.selection()
            model.onSleepAction?("\(mins)")
          } label: {
            Label(
              mins == 60
                ? model.labels.sleepHour
                : model.labels.sleepMinutesTemplate.replacingOccurrences(of: "{n}", with: "\(mins)"),
              systemImage: mins == 60 ? "moon.stars.fill" : "moon.fill"
            )
          }
        }
      } label: {
        Label(
          sleepActive && !(model.sleepRemainingLabel?.isEmpty ?? true)
            ? "\(model.labels.sleepTimer) (\(model.sleepRemainingLabel ?? ""))"
            : model.labels.sleepTimer,
          systemImage: sleepActive ? "moon.fill" : "moon.zzz"
        )
      }
    } label: {
      dwellDockItem(
        icon: speedSleepIcon,
        label: speedSleepLabel,
        active: speedOrSleepActive,
        iconSize: iconSize,
        labelSize: labelSize
      )
    }
    .playerFixedMenuOrder()
    .accessibilityLabel("\(model.labels.playbackSpeed), \(model.labels.sleepTimer)")
  }

  private func dwellOptionsMenu(iconSize: CGFloat, labelSize: CGFloat, isLandscape: Bool) -> some View {
    Menu {
      Button {
        PlayerHaptics.light()
        model.onShare?()
      } label: {
        Label(model.labels.share, systemImage: "square.and.arrow.up")
      }

      Button {
        PlayerHaptics.light()
        model.onOpenCoverPicker?()
      } label: {
        Label(model.labels.changeCover, systemImage: "photo.on.rectangle.angled")
      }

      Button {
        PlayerHaptics.light()
        airPlayTriggerToken += 1
      } label: {
        Label(model.labels.airPlay, systemImage: "airplayaudio")
      }

      Button {
        PlayerHaptics.light()
        showQueueSheet = true
      } label: {
        Label(model.labels.queueTitle, systemImage: "list.bullet")
      }

      Button {
        PlayerHaptics.light()
        model.onOpenOfflineSettings?()
      } label: {
        Label(
          model.isSavedOffline ? model.labels.savedOffline : model.labels.downloadOffline,
          systemImage: model.isSavedOffline ? "checkmark.circle.fill" : "arrow.down.circle"
        )
      }

      Button {
        PlayerHaptics.selection()
        model.onOpenLyrics?()
      } label: {
        Label(model.labels.openFullReader, systemImage: "book")
      }

      if model.canRotateOrientation {
        Divider()
        if isLandscape {
          Button {
            PlayerHaptics.selection()
            model.onFlip180?()
          } label: {
            Label(model.labels.flip180, systemImage: "rotate.right")
          }
          Button {
            PlayerHaptics.selection()
            model.onSwitchPortrait?()
          } label: {
            Label(model.labels.switchToPortrait, systemImage: "iphone")
          }
        } else {
          Button {
            PlayerHaptics.selection()
            model.onSwitchLandscape?()
          } label: {
            Label(model.labels.switchToLandscape, systemImage: "rotate.right")
          }
        }
      }
    } label: {
      dwellDockItem(
        icon: "slider.horizontal.3",
        label: model.labels.optionsShort,
        active: false,
        iconSize: iconSize,
        labelSize: labelSize
      )
    }
    .playerFixedMenuOrder()
    .background(
      HiddenAirPlayTriggerView(triggerToken: airPlayTriggerToken)
        .frame(width: 24, height: 24)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    )
    .accessibilityLabel(model.labels.optionsShort)
  }

  private func dwellDockItem(
    icon: String,
    label: String,
    active: Bool,
    iconSize: CGFloat,
    labelSize: CGFloat,
    bounceFavorite: Bool = false
  ) -> some View {
    VStack(spacing: 6) {
      if bounceFavorite {
        Image(systemName: icon)
          .font(.system(size: iconSize, weight: .light))
          .foregroundColor(active ? pal.primaryInk : pal.mutedInk)
          .playerBounceSymbol(value: model.isFavorite)
          .frame(height: iconSize + 4)
      } else {
        Image(systemName: icon)
          .font(.system(size: iconSize, weight: .light))
          .foregroundColor(active ? pal.primaryInk : pal.mutedInk)
          .frame(height: iconSize + 4)
      }

      Text(label)
        .font(.system(size: labelSize, weight: active ? .semibold : .regular).monospacedDigit())
        .foregroundColor(active ? pal.primaryInk : pal.mutedInk)
        .lineLimit(1)
        .minimumScaleFactor(0.85)
    }
    .frame(maxWidth: .infinity)
    .padding(.vertical, 4)
    .contentShape(Rectangle())
  }

  // MARK: - Adaptive Portrait / 2-Column Landscape / iPhone Duo Fold Layout

  @ViewBuilder
  private func playerContainerLayout(
    size: CGSize,
    safeInsets: EdgeInsets,
    isLandscape: Bool
  ) -> some View {
    #if HAS_ARRANGEMENT_VIEW
    if #available(iOS 27.1, *) {
      // Native iPhone Duo fold arrangement — only engages ArrangementView when an actual
      // physical division/hinge is present so standard landscape iPhones always show both columns.
      GeometryReader { available in
        let bounds = CGRect(origin: .zero, size: available.size)
        let divisions = available.reservedRegions(kind: .division).filter {
          $0.frame.intersects(bounds)
        }
        let hasHorizontalDivision = divisions.contains { $0.frame.width > $0.frame.height }
        let hasVerticalDivision = divisions.contains { $0.frame.height > $0.frame.width }

        if hasHorizontalDivision {
          let topArtSide = max(168, min(size.width - 80, size.height * 0.36, 300))
          ArrangementView {
            VStack(spacing: 8) {
              topBar(isLandscape: true)
                .padding(.top, max(safeInsets.top, 8) + 4)
                .padding(.leading, max(safeInsets.leading, 20))
                .padding(.trailing, max(safeInsets.trailing, 20))

              Spacer(minLength: 4)
              artworkStage(
                side: topArtSide,
                clipToColumn: true,
                columnWidth: max(220, size.width - max(safeInsets.leading, 20) - max(safeInsets.trailing, 20)),
                isPortraitHero: false
              )
              Spacer(minLength: 4)
            }
          } secondary: {
            landscapeControlsDeck(isSeated: true)
              .padding(.leading, max(safeInsets.leading, 22))
              .padding(.trailing, max(safeInsets.trailing, 22))
              .padding(.bottom, max(safeInsets.bottom, 10))
          }
          .arrangementViewStyle(.split.axes(.vertical))
        } else if hasVerticalDivision {
          let splitArtSide = max(172, min(size.width * 0.40, size.height - max(safeInsets.top, 8) - max(safeInsets.bottom, 10) - 68, 340))
          VStack(spacing: 0) {
            topBar(isLandscape: true)
              .padding(.top, max(safeInsets.top, 8) + 4)
              .padding(.leading, max(safeInsets.leading, 20))
              .padding(.trailing, max(safeInsets.trailing, 20))

            ArrangementView {
              artworkStage(
                side: splitArtSide,
                clipToColumn: true,
                columnWidth: max(220, size.width * 0.44),
                isPortraitHero: false
              )
              .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
              .padding(.leading, max(safeInsets.leading, 20))
              .padding(.trailing, 10)
              .padding(.bottom, max(safeInsets.bottom, 10))
            } secondary: {
              landscapeControlsDeck(isSeated: false)
                .padding(.leading, 10)
                .padding(.trailing, max(safeInsets.trailing, 20))
                .padding(.bottom, max(safeInsets.bottom, 10))
            }
            .arrangementViewStyle(.split.axes(.horizontal))
          }
        } else if isLandscape {
          landscapeLayout(size: size, safeInsets: safeInsets)
        } else {
          portraitLayout(size: size, safeInsets: safeInsets)
        }
      }
    } else if isLandscape {
      landscapeLayout(size: size, safeInsets: safeInsets)
    } else {
      portraitLayout(size: size, safeInsets: safeInsets)
    }
    #else
    if isLandscape {
      landscapeLayout(size: size, safeInsets: safeInsets)
    } else {
      portraitLayout(size: size, safeInsets: safeInsets)
    }
    #endif
  }

  // MARK: - 2-Column Landscape Layout (Big Hero Portada Left · Identical Dwell Portrait Controls Right · Zero Volume Bar)

  private func landscapeLayout(size: CGSize, safeInsets: EdgeInsets) -> some View {
    let topPad = max(safeInsets.top, 8)
    let bottomPad = max(safeInsets.bottom, 10)
    // Preserve asymmetric safe-area insets independently (Dynamic Island / home indicator)
    let leftPad = max(safeInsets.leading, 20)
    let rightPad = max(safeInsets.trailing, 20)
    let usableW = max(320, size.width - leftPad - rightPad)
    let usableH = max(180, size.height - topPad - bottomPad - 46)
    let contentMaxW = min(usableW, 920)
    let gutter: CGFloat = contentMaxW >= 700 ? 28 : 20
    let maxArtForControls = max(150, contentMaxW - gutter - 290)
    let artSide = max(150, min(usableH - 16, floor((contentMaxW - gutter) * 0.44), maxArtForControls, 340))
    let controlsColW = max(240, contentMaxW - gutter - artSide)

    return VStack(spacing: 0) {
      topBar(isLandscape: true)
        .padding(.top, topPad + 4)
        .padding(.leading, leftPad)
        .padding(.trailing, rightPad)

      HStack(alignment: .center, spacing: gutter) {
        // Left Column: Big swipeable hero portada matching portrait quality
        artworkStage(
          side: artSide,
          clipToColumn: true,
          columnWidth: artSide,
          isPortraitHero: false
        )
        .frame(width: artSide, height: usableH, alignment: .center)

        // Right Column: Exact same Dwell features as portrait (no redundant volume slider)
        landscapeControlsDeck(isSeated: false)
          .frame(width: controlsColW, height: usableH)
      }
      .frame(width: contentMaxW, height: usableH, alignment: .center)
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
      .padding(.leading, leftPad)
      .padding(.trailing, rightPad)
      .padding(.bottom, bottomPad)
    }
    .frame(width: size.width, height: size.height)
  }

  /// Landscape controls deck mirroring portrait Dwell features 1-for-1 (no redundant volume slider).
  private func landscapeControlsDeck(isSeated: Bool) -> some View {
    GeometryReader { paneGeo in
      ScrollView(.vertical, showsIndicators: false) {
        VStack(spacing: isSeated ? 8 : 10) {
          Spacer(minLength: 0)

          errorBannerView()

          // 1. Full-width Title & Creator + Single Row ([👍|👎] · Lista · Comentar)
          dwellTitleRow(compact: true)

          // 2. Clean 5pt Dwell Scrubber
          NativeElasticScrubber(model: model, compact: true)

          // 3. 5-Button Apple SF Symbol Transport Row (Shuffle · Prev · Play/Pause · Next · Repeat)
          dwellTransportRow(compact: true)

          // 4. 4-Column Apple SF Symbol Bottom Dock (#1 Speed+Sleep · #2 Favorito · #3 Proyectar · #4 Opciones)
          dwellBottomDock(compact: true, isLandscape: true)

          Spacer(minLength: 0)
        }
        .frame(minHeight: paneGeo.size.height)
      }
      .playerScrollBounceBasedOnSize()
    }
  }

  // MARK: - Top Bar (Untinted Liquid Glass ✕ Stop & Close · Escuchar|Letra · Untinted Liquid Glass ⌄ Minimize)

  private func topBar(isLandscape: Bool) -> some View {
    let circleSize: CGFloat = isLandscape ? 38 : 44
    let closeGlyphSize: CGFloat = isLandscape ? 15 : 17
    let arrowGlyphSize: CGFloat = isLandscape ? 17 : 20

    // Keep topBar outside `GlassEffectContainer` because the 3 controls are separated by Spacers
    // and never morph together — avoids iOS 26 shared glass hit-test interference on `Escuchar | Letra`.
    return HStack(spacing: 10) {
      // Left: Stop playback & close player (pure untinted iOS 26 Liquid Glass circle)
      Button {
        PlayerHaptics.light()
        model.onStopAndClose?()
      } label: {
        Image(systemName: "xmark")
          .font(.system(size: closeGlyphSize, weight: .medium))
          .foregroundColor(pal.primaryInk.opacity(0.95))
          .frame(width: circleSize, height: circleSize)
          .playerTopGlassCircle(isDark: model.isDarkMode)
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.stopAndClose)

      Spacer(minLength: 8)

      dwellModeSegmentedControl()

      Spacer(minLength: 8)

      // Right: Minimize player to MiniPlayer (native iOS 18/26 zoom dismiss)
      Button {
        PlayerHaptics.light()
        model.onDismiss?()
      } label: {
        Image(systemName: "chevron.down")
          .font(.system(size: arrowGlyphSize, weight: .light))
          .foregroundColor(pal.primaryInk.opacity(0.95))
          .frame(width: circleSize, height: circleSize)
          .playerTopGlassCircle(isDark: model.isDarkMode)
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.close)
    }
    .frame(height: circleSize)
  }

  // MARK: - Hero Artwork Stage (Clean Full-Bleed Leather Book Cover + Soft Natural Shadow + Swipe-to-Skip)

  private func artworkStage(
    side: CGFloat,
    clipToColumn: Bool,
    columnWidth: CGFloat,
    isPortraitHero: Bool = false
  ) -> some View {
    let stride = side + 24
    let corner: CGFloat = 12
    let playScale: CGFloat = isPortraitHero
      ? (model.isPlaying ? 1.0 : 0.88)
      : (model.isPlaying ? 1.0 : 0.94)
    let dragScale: CGFloat = 1.0 - min(0.04, abs(artworkDragX) / max(stride, 1) * 0.04)

    return ZStack {
      // Peeking previous artwork card
      if model.hasPrev && artworkDragX > 4 {
        peekArtworkCard(side: side, caption: model.prevCaption)
          .offset(x: -stride + artworkDragX)
          .opacity(min(1, Double(artworkDragX / 36)))
      }

      // Peeking next artwork card
      if model.hasNext && artworkDragX < -4 {
        peekArtworkCard(
          side: side,
          caption: model.isShuffled ? model.labels.shuffleNextHint : model.nextCaption
        )
        .offset(x: stride + artworkDragX)
        .opacity(min(1, Double(-artworkDragX / 36)))
      }

      // Active Hero Artwork Card (synced live with user's selected Portada del Himnario)
      ZStack {
        NativeCoverArtImage(
          uri: model.coverUri,
          is3D: model.coverIs3D,
          isDarkMode: model.isDarkMode,
          placeholderTop: Color.ebpHex(model.backdropColors.first) ?? kDefaultBackdropColors[0],
          placeholderBottom: Color.ebpHex(model.backdropBaseColor) ?? kDefaultBackdropBase
        )
          .frame(width: side, height: side)

        if !model.audioAvailable {
          ZStack {
            Color.black.opacity(0.65)
            VStack(spacing: 8) {
              Image(systemName: "speaker.slash.fill")
                .font(.system(size: 30, weight: .medium))
                .foregroundColor(.white.opacity(0.6))
              Text(model.labels.audioUnavailable)
                .font(.system(size: 13, weight: .medium))
                .foregroundColor(.white.opacity(0.7))
            }
          }
        }
      }
      .frame(width: side, height: side)
      .clipShape(RoundedRectangle(cornerRadius: corner, style: .continuous))
      .shadow(
        color: Color.black.opacity(model.isPlaying ? 0.44 : 0.28),
        radius: model.isPlaying ? 26 : 14,
        x: 0,
        y: model.isPlaying ? 12 : 6
      )
      .scaleEffect(playScale * dragScale)
      .offset(x: artworkDragX)
      .animation(
        reduceMotion ? nil : .spring(response: 0.48, dampingFraction: 0.78),
        value: model.isPlaying
      )
    }
    .frame(width: clipToColumn ? columnWidth : side, height: side)
    .playerClipped(clipToColumn && abs(artworkDragX) > 0.5)
    .overlay(
      HorizontalOnlyPanOverlay(
        onChanged: { dx in
          handleArtworkHorizontalDragChanged(dx: dx, stride: stride)
        },
        onEnded: { dx, vx in
          handleArtworkHorizontalDragEnded(dx: dx, vx: vx, stride: stride)
        },
        onCancelled: {
          handleArtworkHorizontalDragCancelled()
        }
      )
    )
  }

  private func peekArtworkCard(side: CGFloat, caption: String?) -> some View {
    ZStack(alignment: .bottom) {
      NativeCoverArtImage(
        uri: model.coverUri,
        is3D: model.coverIs3D,
        isDarkMode: model.isDarkMode
      )
        .frame(width: side, height: side)
      if let caption, !caption.isEmpty {
        Text(caption)
          .font(.system(size: 12, weight: .semibold))
          .foregroundColor(pal.primaryInk)
          .lineLimit(1)
          .padding(.horizontal, 12)
          .padding(.vertical, 6)
          .background(.ultraThinMaterial, in: Capsule())
          .padding(.bottom, 12)
          .padding(.horizontal, 12)
      }
    }
    .frame(width: side, height: side)
    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    .scaleEffect(0.95)
  }

  // MARK: - Transport Controls Row (Sideways / iPhone Duo Controls Deck)

  private func transportControlsRow(isLandscape: Bool) -> some View {
    let playGlyph: CGFloat = isLandscape ? 36 : 46
    let skipGlyph: CGFloat = isLandscape ? 22 : 25
    let sideGlyph: CGFloat = isLandscape ? 19 : 22
    let repeatActive = model.repeatMode != "off"

    return HStack {
      // Far Left: Shuffle
      Button {
        PlayerHaptics.light()
        model.onToggleShuffle?()
      } label: {
        VStack(spacing: 3.5) {
          Image(systemName: "shuffle")
            .font(.system(size: sideGlyph, weight: model.isShuffled ? .semibold : .regular))
            .foregroundColor(model.isShuffled ? .white : .white.opacity(0.62))
          Circle()
            .fill(model.isShuffled ? .white : .clear)
            .frame(width: 3.5, height: 3.5)
        }
        .frame(width: 44, height: 44)
        .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .accessibilityLabel(model.labels.shuffleNextHint)

      Spacer(minLength: 4)

      // Previous
      Button {
        PlayerHaptics.light()
        model.onSkipPrev?(false)
      } label: {
        Image(systemName: "backward.end.fill")
          .font(.system(size: skipGlyph, weight: .semibold))
          .foregroundColor(model.hasPrev ? .white.opacity(0.94) : .white.opacity(0.22))
          .frame(width: 48, height: 48)
          .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.hasPrev)

      Spacer(minLength: 4)

      // Pure Containerless White Play / Pause Glyph
      Button {
        PlayerHaptics.light()
        model.onTogglePlayPause?()
      } label: {
        ZStack {
          if showLoadingSpinner {
            ProgressView()
              .progressViewStyle(CircularProgressViewStyle(tint: .white))
              .scaleEffect(1.3)
          } else {
            Image(systemName: model.isPlaying ? "pause.fill" : "play.fill")
              .font(.system(size: playGlyph, weight: .bold))
              .foregroundColor(.white)
              .offset(x: model.isPlaying ? 0 : 2)
              .playerSymbolReplaceTransition()
          }
        }
        .frame(width: isLandscape ? 54 : 66, height: isLandscape ? 48 : 60)
        .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.audioAvailable)
      .opacity(model.audioAvailable ? 1 : 0.36)

      Spacer(minLength: 4)

      // Next
      Button {
        PlayerHaptics.light()
        model.onSkipNext?(false)
      } label: {
        Image(systemName: "forward.end.fill")
          .font(.system(size: skipGlyph, weight: .semibold))
          .foregroundColor(model.hasNext ? .white.opacity(0.94) : .white.opacity(0.22))
          .frame(width: 48, height: 48)
          .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.hasNext)

      Spacer(minLength: 4)

      // Far Right: Repeat / Repeat 1
      Button {
        PlayerHaptics.light()
        model.onCycleRepeat?()
      } label: {
        VStack(spacing: 3.5) {
          Image(systemName: model.repeatMode == "one" ? "repeat.1" : "repeat")
            .font(.system(size: sideGlyph, weight: repeatActive ? .semibold : .regular))
            .foregroundColor(repeatActive ? .white : .white.opacity(0.62))
          Circle()
            .fill(repeatActive ? .white : .clear)
            .frame(width: 3.5, height: 3.5)
        }
        .frame(width: 44, height: 44)
        .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .accessibilityLabel(
        model.repeatMode == "one" ? model.labels.repeatOneShort : model.labels.repeatShort
      )
    }
  }

  // MARK: - Centered Calm Action Pills (Matches Dwell Narrator/Ambient Row — ZERO Scroll, ZERO Clipping!)

  private func centeredActionPillsRow(compact: Bool = false) -> some View {
    let pillHeight: CGFloat = compact ? 32 : 36
    let pillFont: CGFloat = compact ? 12.5 : 13.5

    return HStack(spacing: compact ? 8 : 10) {
      // 1. Joined Like | Dislike Pill w/ Classic EBP Rounded Thumb & Radial Spark Burst (Sideways)
      HStack(spacing: 0) {
        Button {
          let willLike = model.myReaction != 1
          triggerLikeAnimation(willLike: willLike)
          model.onReact?(1)
        } label: {
          HStack(spacing: 5) {
            ZStack {
              LikeSparkBurstView(trigger: likeBurstTrigger)
              EBPThumbIconView(
                isDown: false,
                filled: model.myReaction == 1,
                size: compact ? 14.5 : 16,
                color: .white.opacity(model.myReaction == 1 ? 0.98 : 0.84)
              )
              .scaleEffect(likeScale)
              .rotationEffect(.degrees(likeRotation))
              .offset(y: likeOffsetY)
            }
            if model.likesCount > 0 {
              Text("\(model.likesCount)")
                .font(.system(size: pillFont, weight: model.myReaction == 1 ? .semibold : .medium).monospacedDigit())
                .foregroundColor(.white.opacity(0.90))
            }
          }
          .padding(.leading, compact ? 11 : 14)
          .padding(.trailing, compact ? 9 : 11)
          .frame(height: pillHeight)
          .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.like)

        Rectangle()
          .fill(Color.white.opacity(0.15))
          .frame(width: 0.75, height: compact ? 13 : 15)

        Button {
          triggerDislikeAnimation()
          model.onReact?(-1)
        } label: {
          HStack(spacing: 4) {
            EBPThumbIconView(
              isDown: true,
              filled: model.myReaction == -1,
              size: compact ? 14.5 : 16,
              color: .white.opacity(model.myReaction == -1 ? 0.98 : 0.74)
            )
            .scaleEffect(dislikeScale)
            if model.isAdmin && model.dislikesCount > 0 {
              Text("\(model.dislikesCount)")
                .font(.system(size: 11.5, weight: .semibold).monospacedDigit())
                .foregroundColor(kSoftCoral)
            }
          }
          .padding(.leading, compact ? 9 : 11)
          .padding(.trailing, compact ? 11 : 14)
          .frame(height: pillHeight)
          .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.dislike)
      }
      .playerSoftCapsule()

      // 2. Add to Playlist Pill
      Button {
        PlayerHaptics.light()
        model.onOpenPlaylist?()
      } label: {
        HStack(spacing: 5) {
          Image(systemName: "text.badge.plus")
            .font(.system(size: compact ? 13 : 14, weight: .regular))
            .foregroundColor(.white.opacity(0.84))
          Text(model.labels.playlistShort)
            .font(.system(size: pillFont, weight: .medium))
            .foregroundColor(.white.opacity(0.90))
            .lineLimit(1)
        }
        .padding(.horizontal, compact ? 12 : 15)
        .frame(height: pillHeight)
        .contentShape(Capsule())
        .playerSoftCapsule()
      }
      .buttonStyle(.plain)

      // 3. Native Apple AirPlay / Bluetooth Speaker Picker Pill
      NativeAirPlayPickerView(label: model.labels.airPlay)
        .frame(width: compact ? 40 : 44, height: pillHeight)
        .playerSoftCapsule()
    }
    .frame(maxWidth: .infinity, alignment: .center)
  }

  @ViewBuilder
  private func errorBannerView() -> some View {
    if let err = model.playbackError, !err.isEmpty {
      VStack(spacing: 6) {
        Text(model.labels.audioError)
          .font(.system(size: 12.5, weight: .medium))
          .foregroundColor(pal.accentInk)
          .multilineTextAlignment(.center)

        Button {
          PlayerHaptics.light()
          model.onOpenOfflineSettings?()
        } label: {
          HStack(spacing: 6) {
            Image(systemName: "arrow.down.circle.fill")
              .font(.system(size: 13, weight: .semibold))
            Text(model.labels.openOfflineSettings)
              .font(.system(size: 12, weight: .semibold))
          }
          .foregroundColor(pal.primaryInk)
          .padding(.horizontal, 12)
          .padding(.vertical, 5)
          .playerSoftCapsule(isDark: model.isDarkMode)
        }
        .buttonStyle(.plain)
      }
      .padding(.horizontal, 20)
      .padding(.bottom, 8)
    }
  }

  // MARK: - Gestures (Axis-Locked Horizontal Track Swipe — Zero Vertical Interference)

  private func handleArtworkHorizontalDragChanged(dx: CGFloat, stride: CGFloat) {
    model.isSwipingArtwork = true
    let clamped: CGFloat
    if dx < 0 {
      clamped = model.hasNext ? max(-stride, dx) : max(-stride * 0.22, dx * 0.22)
    } else {
      clamped = model.hasPrev ? min(stride, dx) : min(stride * 0.22, dx * 0.22)
    }
    artworkDragX = clamped

    let canCommit = (clamped < 0 && model.hasNext) || (clamped > 0 && model.hasPrev)
    if canCommit && abs(clamped) >= stride * 0.25 && !artworkCrossedThreshold {
      artworkCrossedThreshold = true
      PlayerHaptics.selection()
    } else if abs(clamped) < stride * 0.18 && artworkCrossedThreshold {
      artworkCrossedThreshold = false
    }
  }

  private func handleArtworkHorizontalDragEnded(dx: CGFloat, vx: CGFloat, stride: CGFloat) {
    model.isSwipingArtwork = false
    artworkCrossedThreshold = false

    let clamped: CGFloat
    if dx < 0 {
      clamped = model.hasNext ? max(-stride, dx) : max(-stride * 0.22, dx * 0.22)
    } else {
      clamped = model.hasPrev ? min(stride, dx) : min(stride * 0.22, dx * 0.22)
    }
    let commitNext = model.hasNext && (clamped < -stride * 0.25 || (clamped < -20 && vx < -520))
    let commitPrev = model.hasPrev && (clamped > stride * 0.25 || (clamped > 20 && vx > 520))

    if commitNext {
      withAnimation(.easeOut(duration: 0.16)) {
        artworkDragX = -stride
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.16) {
        PlayerHaptics.light()
        model.onSkipNext?(true)
        artworkDragX = 0
      }
    } else if commitPrev {
      withAnimation(.easeOut(duration: 0.16)) {
        artworkDragX = stride
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.16) {
        PlayerHaptics.light()
        model.onSkipPrev?(true)
        artworkDragX = 0
      }
    } else {
      withAnimation(.spring(response: 0.32, dampingFraction: 0.78)) {
        artworkDragX = 0
      }
    }
  }

  private func handleArtworkHorizontalDragCancelled() {
    model.isSwipingArtwork = false
    artworkCrossedThreshold = false
    if artworkDragX != 0 {
      withAnimation(.spring(response: 0.30, dampingFraction: 0.80)) {
        artworkDragX = 0
      }
    }
  }
}

private struct PlayPressButtonStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View {
    configuration.label
      .scaleEffect(configuration.isPressed ? 0.86 : 1.0)
      .animation(.spring(response: 0.22, dampingFraction: 0.72), value: configuration.isPressed)
  }
}
