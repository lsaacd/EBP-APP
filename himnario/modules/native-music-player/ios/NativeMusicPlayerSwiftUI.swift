import AVKit
import MediaPlayer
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
  /// Calm dark obsidian iOS 26 circular Liquid Glass (matches Dwell's poised `⌄` and `•••` buttons without chalky halo).
  @ViewBuilder
  func playerTopGlassCircle(tint: Color? = nil, interactive: Bool = true) -> some View {
    if #available(iOS 26.0, *) {
#if compiler(>=6.2)
      self
        .background(
          Circle().fill(tint?.opacity(0.30) ?? Color.black.opacity(0.28))
        )
        .glassEffect(Glass.clear.interactive(interactive).tint(tint?.opacity(0.24) ?? Color.black.opacity(0.22)), in: Circle())
#else
      self.fallbackGlassCircle(tint: tint)
#endif
    } else {
      self.fallbackGlassCircle(tint: tint)
    }
  }

  /// Whisper-subtle rimless matte-translucent circle for title actions (`Favorito`, `Compartir`, `En cola`).
  func playerSoftCircle(active: Bool = false) -> some View {
    self
      .background(
        Circle()
          .fill(active ? Color.white.opacity(0.18) : Color.white.opacity(0.08))
      )
  }

  /// Calm rimless matte-translucent capsule for centered action pills (matches Dwell's narrator/ambient pills).
  func playerSoftCapsule(tint: Color? = nil) -> some View {
    self
      .background(
        Capsule()
          .fill(tint?.opacity(0.38) ?? Color.white.opacity(0.085))
      )
  }

  func fallbackGlassCircle(tint: Color?) -> some View {
    self
      .background(
        Circle()
          .fill(tint?.opacity(0.34) ?? Color.white.opacity(0.085))
      )
      .overlay(Circle().strokeBorder(Color.white.opacity(0.14), lineWidth: 0.5))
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

// MARK: - Native AVRoutePickerView Wrapper (100% Full-Pill Tappable)

private final class TappableAirPlayContainer: UIView, AVRoutePickerViewDelegate {
  private let picker = AVRoutePickerView(frame: .zero)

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

  override func layoutSubviews() {
    super.layoutSubviews()
    let side = min(bounds.width, bounds.height, 22)
    picker.frame = CGRect(
      x: (bounds.width - side) * 0.5,
      y: (bounds.height - side) * 0.5,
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

  func makeUIView(context: Context) -> TappableAirPlayContainer {
    let view = TappableAirPlayContainer()
    view.accessibilityLabel = label
    return view
  }

  func updateUIView(_ uiView: TappableAirPlayContainer, context: Context) {
    uiView.accessibilityLabel = label
  }
}

// MARK: - Native Hardware Volume Slider (Oyelo MPVolumeView Pattern)

private final class NativePlayerVolumeView: MPVolumeView {
  private static let trackHeight: CGFloat = 5
  private static let minimumTrack = trackImage(color: .white, height: trackHeight)
  private static let maximumTrack = trackImage(
    color: UIColor.white.withAlphaComponent(0.24),
    height: trackHeight
  )
  private weak var styledSlider: UISlider?

  override init(frame: CGRect) {
    super.init(frame: frame)
    backgroundColor = .clear
    tintColor = .white
    setContentHuggingPriority(.defaultLow, for: .horizontal)
    setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override func volumeSliderRect(forBounds bounds: CGRect) -> CGRect {
    CGRect(origin: .zero, size: bounds.size)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    applyTrackStyle()
  }

  func applyTrackStyle() {
    guard let slider = findSlider(in: self) else { return }
    slider.minimumTrackTintColor = .white
    slider.maximumTrackTintColor = UIColor.white.withAlphaComponent(0.24)
    slider.thumbTintColor = .white
    guard styledSlider !== slider else { return }
    styledSlider = slider
    for state: UIControl.State in [.normal, .highlighted] {
      slider.setMinimumTrackImage(Self.minimumTrack, for: state)
      slider.setMaximumTrackImage(Self.maximumTrack, for: state)
    }
  }

  private func findSlider(in view: UIView) -> UISlider? {
    if let slider = view as? UISlider { return slider }
    for subview in view.subviews {
      if let slider = findSlider(in: subview) { return slider }
    }
    return nil
  }

  private static func trackImage(color: UIColor, height: CGFloat) -> UIImage {
    let size = CGSize(width: height * 2, height: height)
    let image = UIGraphicsImageRenderer(size: size).image { _ in
      color.setFill()
      UIBezierPath(roundedRect: CGRect(origin: .zero, size: size), cornerRadius: height / 2).fill()
    }
    let cap = height / 2
    return image.resizableImage(
      withCapInsets: UIEdgeInsets(top: 0, left: cap, bottom: 0, right: cap),
      resizingMode: .stretch
    )
  }
}

private struct NativeSystemVolumeControl: UIViewRepresentable {
  func makeUIView(context: Context) -> MPVolumeView {
    NativePlayerVolumeView(frame: CGRect(x: 0, y: 0, width: 220, height: 32))
  }

  func updateUIView(_ view: MPVolumeView, context: Context) {
    (view as? NativePlayerVolumeView)?.applyTrackStyle()
  }

  @available(iOS 16.0, *)
  func sizeThatFits(
    _ proposal: ProposedViewSize,
    uiView: MPVolumeView,
    context: Context
  ) -> CGSize? {
    CGSize(width: proposal.width ?? 220, height: 30)
  }
}

private struct NativeSystemVolumeRow: View {
  let label: String

  var body: some View {
    #if !targetEnvironment(simulator)
    HStack(spacing: 8) {
      Image(systemName: "speaker.fill")
        .font(.system(size: 11, weight: .medium))
        .foregroundColor(.white.opacity(0.46))
        .accessibilityHidden(true)

      NativeSystemVolumeControl()
        .frame(maxWidth: .infinity, minHeight: 28, maxHeight: 30)
        .accessibilityLabel(label)

      Image(systemName: "speaker.wave.3.fill")
        .font(.system(size: 11, weight: .medium))
        .foregroundColor(.white.opacity(0.46))
        .accessibilityHidden(true)
    }
    #else
    EmptyView()
    #endif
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
          .simultaneousGesture(
            DragGesture(minimumDistance: 8).onChanged { _ in
              markUserBrowsing()
            }
          )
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
            Image(systemName: "tv")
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

// MARK: - Radial Like Spark Burst

private struct LikeSparkBurstView: View {
  let trigger: Int
  @State private var progress: CGFloat = 1

  var body: some View {
    ZStack {
      ForEach(0..<8, id: \.self) { index in
        let angle = Double(index) * (.pi / 4.0)
        let dist = 8.0 + Double(progress) * 14.0
        Circle()
          .fill(index % 2 == 0 ? Color.white : Color(red: 1.0, green: 0.82, blue: 0.58))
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

// MARK: - Living 3x3 SwiftUI MeshGradient Backdrop (Apple Music iOS 18-26 Standard)

private struct NativeAppleMusicBackdrop: View {
  let isPlaying: Bool
  let size: CGSize
  let reduceMotion: Bool

  var body: some View {
    ZStack {
      if #available(iOS 18.0, *) {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0, paused: !isPlaying || reduceMotion)) { context in
          let t = reduceMotion ? 0.0 : context.date.timeIntervalSinceReferenceDate * 0.22
          let topMidX = Float(0.5 + cos(t * 0.61) * 0.14)
          let leftMidY = Float(0.48 + sin(t * 0.53) * 0.12)
          let rightMidY = Float(0.52 + cos(t * 0.47) * 0.12)
          let centerX = Float(0.5 + sin(t * 0.87) * 0.15)
          let centerY = Float(0.40 + cos(t * 0.71) * 0.11)
          let botMidX = Float(0.5 + sin(t * 0.43) * 0.12)

          MeshGradient(
            width: 3,
            height: 3,
            points: [
              SIMD2<Float>(0.0, 0.0), SIMD2<Float>(topMidX, 0.0), SIMD2<Float>(1.0, 0.0),
              SIMD2<Float>(0.0, leftMidY), SIMD2<Float>(centerX, centerY), SIMD2<Float>(1.0, rightMidY),
              SIMD2<Float>(0.0, 1.0), SIMD2<Float>(botMidX, 1.0), SIMD2<Float>(1.0, 1.0),
            ],
            colors: [
              Color(red: 0.072, green: 0.036, blue: 0.062), // Midnight obsidian-plum
              Color(red: 0.215, green: 0.056, blue: 0.098), // Royal velvet crimson glow
              Color(red: 0.062, green: 0.042, blue: 0.074), // Deep twilight slate
              Color(red: 0.135, green: 0.042, blue: 0.078), // Rich sanctuary burgundy
              Color(red: 0.285, green: 0.082, blue: 0.112), // Warm glowing heart behind crest
              Color(red: 0.115, green: 0.058, blue: 0.088), // Subtle amethyst shadow
              Color(red: 0.034, green: 0.018, blue: 0.030), // Deep OLED floor
              Color(red: 0.068, green: 0.028, blue: 0.046), // Quiet lower rose-ink
              Color(red: 0.028, green: 0.016, blue: 0.028), // Deep OLED floor
            ],
            background: Color(red: 0.032, green: 0.016, blue: 0.026),
            smoothsColors: true
          )
        }
      } else {
        LinearGradient(
          colors: [
            Color(red: 0.090, green: 0.040, blue: 0.066),
            Color(red: 0.175, green: 0.056, blue: 0.086),
            Color(red: 0.064, green: 0.028, blue: 0.044),
            Color(red: 0.032, green: 0.016, blue: 0.026),
          ],
          startPoint: .topLeading,
          endPoint: .bottomTrailing
        )
      }

      // Subtle warm crown-gold halo centered behind the artwork
      RadialGradient(
        colors: [
          Color(red: 0.85, green: 0.64, blue: 0.34).opacity(0.08),
          Color(red: 0.42, green: 0.10, blue: 0.16).opacity(0.10),
          Color.clear,
        ],
        center: UnitPoint(x: 0.5, y: 0.31),
        startRadius: 16,
        endRadius: max(size.width, size.height) * 0.46
      )

      // Smooth lower readability veil for AAA contrast on scrubber, transport, volume & icons
      LinearGradient(
        stops: [
          .init(color: Color.black.opacity(0.14), location: 0.0),
          .init(color: Color.clear, location: 0.24),
          .init(color: Color.black.opacity(0.12), location: 0.62),
          .init(color: Color.black.opacity(0.42), location: 1.0),
        ],
        startPoint: .top,
        endPoint: .bottom
      )
    }
    .frame(width: size.width, height: size.height)
    .clipped()
    .allowsHitTesting(false)
  }
}

// MARK: - Cover Artwork View (Harmonized Royal Editorial Crest Card / Remote Album Art)

private struct NativeCoverArtImage: View {
  let uri: String?
  @State private var loadedImage: UIImage? = nil

  private var isRemotePhoto: Bool {
    guard let uri else { return false }
    return uri.hasPrefix("http")
  }

  var body: some View {
    Group {
      if let img = loadedImage ?? NativeCoverImageCache.shared.image(for: uri) {
        if isRemotePhoto {
          Image(uiImage: img)
            .resizable()
            .aspectRatio(contentMode: .fill)
        } else {
          GeometryReader { geo in
            let side = min(geo.size.width, geo.size.height)
            let isCompact = side < 96
            ZStack {
              // Deep obsidian-crimson velvet sanctuary card (replaces flat charcoal box)
              RadialGradient(
                colors: [
                  Color(red: 0.168, green: 0.064, blue: 0.092),
                  Color(red: 0.084, green: 0.034, blue: 0.054),
                  Color(red: 0.036, green: 0.018, blue: 0.030),
                ],
                center: UnitPoint(x: 0.5, y: 0.44),
                startRadius: side * 0.04,
                endRadius: side * 0.74
              )

              // Soft warm antique-gold radial bloom harmonizing with the crest crown
              RadialGradient(
                colors: [
                  Color(red: 0.92, green: 0.74, blue: 0.42).opacity(isCompact ? 0.12 : 0.16),
                  Color(red: 0.48, green: 0.14, blue: 0.22).opacity(0.11),
                  Color.clear,
                ],
                center: UnitPoint(x: 0.5, y: 0.42),
                startRadius: 2,
                endRadius: side * 0.48
              )

              Image(uiImage: img)
                .resizable()
                .aspectRatio(contentMode: .fit)
                .padding(side * (isCompact ? 0.09 : 0.115))
                .shadow(
                  color: Color.black.opacity(isCompact ? 0.36 : 0.50),
                  radius: isCompact ? 4 : 16,
                  x: 0,
                  y: isCompact ? 2 : 8
                )
            }
            .frame(width: geo.size.width, height: geo.size.height)
          }
        }
      } else {
        ZStack {
          LinearGradient(
            colors: [
              Color(red: 0.20, green: 0.07, blue: 0.10),
              Color(red: 0.07, green: 0.03, blue: 0.05),
            ],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
          )
          Image(systemName: "music.note")
            .font(.system(size: 50, weight: .semibold))
            .foregroundColor(.white.opacity(0.42))
        }
      }
    }
    .onAppear { loadIfNeeded() }
    .onChange(of: uri) { _ in loadIfNeeded() }
  }

  private func loadIfNeeded() {
    guard let uri, !uri.isEmpty else { return }
    if let cached = NativeCoverImageCache.shared.image(for: uri) {
      loadedImage = cached
      return
    }
    guard let url = URL(string: uri), uri.hasPrefix("http") else { return }
    URLSession.shared.dataTask(with: url) { data, _, _ in
      guard let data, let img = UIImage(data: data) else { return }
      NativeCoverImageCache.shared.store(img, for: uri)
      DispatchQueue.main.async {
        self.loadedImage = img
      }
    }.resume()
  }
}

// MARK: - 120 FPS Elastic Apple Music / Dwell Scrubber

private struct NativeElasticScrubber: View {
  @ObservedObject var model: NativeMusicPlayerModel
  let compact: Bool

  @State private var isScrubbing: Bool = false
  @State private var scrubRatio: Double = 0
  @State private var hitEdge: Bool = false
  @State private var showRemaining: Bool = true
  @State private var pendingSeekTarget: Double? = nil
  @State private var pendingSeekDeadline: Date = .distantPast

  private var centerCaption: String {
    if let rem = model.sleepRemainingLabel, !rem.isEmpty {
      return "☾ \(rem)"
    }
    if abs(model.playbackRate - 1.0) >= 0.01 {
      return formatRate(model.playbackRate)
    }
    return ""
  }

  private var highlightCenter: Bool {
    (model.sleepRemainingLabel != nil && !(model.sleepRemainingLabel?.isEmpty ?? true))
      || abs(model.playbackRate - 1.0) >= 0.01
  }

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

      VStack(spacing: compact ? 5 : 8) {
        GeometryReader { barGeo in
          let barW = max(1, barGeo.size.width)
          let barH: CGFloat = isScrubbing ? 9.5 : (compact ? 4.0 : 4.5)
          let fillW: CGFloat = ratio > 0.002 ? max(barH, barW * CGFloat(ratio)) : (isScrubbing ? barH : 0)

          ZStack(alignment: .leading) {
            Capsule()
              .fill(Color.white.opacity(isScrubbing ? 0.26 : 0.18))
              .frame(height: barH)

            if fillW > 0 {
              Capsule()
                .fill(Color.white.opacity(isScrubbing ? 0.98 : 0.78))
                .frame(width: fillW, height: barH)
                .shadow(
                  color: isScrubbing ? Color.white.opacity(0.36) : .clear,
                  radius: 8,
                  x: 0,
                  y: 0
                )
            }
          }
          .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
          .contentShape(Rectangle())
          .highPriorityGesture(
            DragGesture(minimumDistance: 0)
              .onChanged { value in
                guard model.audioAvailable, duration > 0 else { return }
                let raw = Double(value.location.x / barW)
                let clamped = min(1, max(0, raw))
                if !isScrubbing {
                  PlayerHaptics.light()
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
                withAnimation(.spring(response: 0.26, dampingFraction: 0.78)) {
                  isScrubbing = false
                }
                model.onSeek?(targetSec)
              }
          )
        }
        .frame(height: compact ? 18 : 22)
        .opacity(model.audioAvailable ? 1 : 0.4)

        HStack {
          Text(formatClock(livePos))
            .font(.system(size: 12, weight: .regular).monospacedDigit())
            .foregroundColor(isScrubbing ? .white : .white.opacity(0.48))

          Spacer(minLength: 8)

          if !centerCaption.isEmpty {
            Text(centerCaption)
              .font(.system(size: 12, weight: highlightCenter ? .semibold : .regular).monospacedDigit())
              .foregroundColor(highlightCenter ? kSoftCoral : .white.opacity(0.40))
              .lineLimit(1)
          }

          Spacer(minLength: 8)

          Button {
            PlayerHaptics.selection()
            showRemaining.toggle()
          } label: {
            Text(rightLabel)
              .font(.system(size: 12, weight: .regular).monospacedDigit())
              .foregroundColor(isScrubbing ? .white : .white.opacity(0.48))
          }
          .buttonStyle(.plain)
        }
      }
    }
  }
}

// MARK: - Native Up Next Queue Sheet (iOS 26 Liquid Glass Sheet)

private struct NativeUpNextSheetView: View {
  @ObservedObject var model: NativeMusicPlayerModel
  @Binding var isPresented: Bool

  private var subtitleText: String {
    let countText = model.labels.queueCountTemplate.replacingOccurrences(
      of: "{n}",
      with: "\(model.queueItems.count)"
    )
    return "\(model.queueLabel) · \(countText)"
  }

  var body: some View {
    VStack(spacing: 0) {
      HStack(spacing: 12) {
        VStack(alignment: .leading, spacing: 2) {
          Text(model.labels.queueTitle)
            .font(.system(size: 18, weight: .bold))
            .foregroundColor(.white)
          Text(subtitleText)
            .font(.system(size: 13, weight: .medium))
            .foregroundColor(.white.opacity(0.58))
            .lineLimit(1)
        }

        Spacer(minLength: 8)

        HStack(spacing: 8) {
          Button {
            PlayerHaptics.light()
            model.onToggleShuffle?()
          } label: {
            Image(systemName: "shuffle")
              .font(.system(size: 14, weight: .medium))
              .foregroundColor(model.isShuffled ? .white : .white.opacity(0.68))
              .frame(width: 34, height: 34)
              .playerSoftCircle(active: model.isShuffled)
          }
          .buttonStyle(.plain)

          Button {
            PlayerHaptics.light()
            model.onCycleRepeat?()
          } label: {
            Image(systemName: model.repeatMode == "one" ? "repeat.1" : "repeat")
              .font(.system(size: 14, weight: .medium))
              .foregroundColor(model.repeatMode != "off" ? .white : .white.opacity(0.68))
              .frame(width: 34, height: 34)
              .playerSoftCircle(active: model.repeatMode != "off")
          }
          .buttonStyle(.plain)

          Button {
            PlayerHaptics.light()
            isPresented = false
          } label: {
            Image(systemName: "xmark")
              .font(.system(size: 13.5, weight: .semibold))
              .foregroundColor(.white.opacity(0.88))
              .frame(width: 34, height: 34)
              .playerTopGlassCircle()
          }
          .buttonStyle(.plain)
        }
      }
      .padding(.horizontal, 20)
      .padding(.top, 18)
      .padding(.bottom, 12)

      Divider().overlay(Color.white.opacity(0.12))

      ScrollViewReader { proxy in
        ScrollView {
          LazyVStack(spacing: 4) {
            ForEach(model.queueItems) { item in
              let isCurrent = item.id == model.hymnId
              let badge = item.id.hasPrefix("E") ? "E\(item.number)" : "#\(item.number)"

              Button {
                PlayerHaptics.selection()
                model.onSelectQueueTrack?(item.id)
              } label: {
                HStack(spacing: 12) {
                  ZStack {
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                      .fill(isCurrent ? kCrimsonTint : Color.white.opacity(0.09))
                      .frame(width: 42, height: 42)
                    if isCurrent {
                      SwiftUIEqualizerView(isPlaying: model.isPlaying)
                    } else {
                      Text(badge)
                        .font(.system(size: 12.5, weight: .semibold).monospacedDigit())
                        .foregroundColor(.white.opacity(0.78))
                        .lineLimit(1)
                    }
                  }

                  VStack(alignment: .leading, spacing: 2) {
                    Text(item.title)
                      .font(.system(size: 15, weight: isCurrent ? .bold : .semibold))
                      .foregroundColor(.white)
                      .lineLimit(1)
                    Text(item.subtitle)
                      .font(.system(size: 12.5, weight: .regular))
                      .foregroundColor(.white.opacity(0.55))
                      .lineLimit(1)
                  }

                  Spacer(minLength: 6)

                  if isCurrent {
                    Image(systemName: "waveform")
                      .font(.system(size: 14, weight: .semibold))
                      .foregroundColor(kSoftCoral)
                  }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(
                  RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(isCurrent ? kCrimsonTint.opacity(0.28) : Color.clear)
                )
                .contentShape(Rectangle())
              }
              .buttonStyle(.plain)
              .id(item.id)
            }
          }
          .padding(.horizontal, 12)
          .padding(.vertical, 8)
        }
        .onAppear {
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) {
            proxy.scrollTo(model.hymnId, anchor: .center)
          }
        }
      }
    }
    .background(
      LinearGradient(
        colors: [
          Color(red: 0.125, green: 0.048, blue: 0.074),
          Color(red: 0.046, green: 0.022, blue: 0.036),
        ],
        startPoint: .top,
        endPoint: .bottom
      )
      .ignoresSafeArea()
    )
    .preferredColorScheme(.dark)
  }
}

// MARK: - Main Native SwiftUI Music Player View

private enum SidewaysCompanionPane: Equatable {
  case lyrics
  case queue
  case artwork
}

internal struct NativeMusicPlayerRootView: View {
  @ObservedObject var model: NativeMusicPlayerModel

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var presentedProgress: CGFloat = 1 // 0 = open, 1 = dismissed off bottom
  @State private var dismissDragY: CGFloat = 0
  @State private var artworkDragX: CGFloat = 0
  @State private var artworkCrossedThreshold: Bool = false
  @State private var likeBurstTrigger: Int = 0
  @State private var showQueueSheet: Bool = false
  @State private var portraitShowLyrics: Bool = false
  @State private var companionPane: SidewaysCompanionPane = .lyrics
  @State private var showLoadingSpinner: Bool = false
  @State private var loadingWorkItem: DispatchWorkItem? = nil

  private let playbackRates: [Double] = [2.0, 1.75, 1.5, 1.25, 1.15, 1.0, 0.85, 0.75]

  private var effectiveCompanionPane: SidewaysCompanionPane {
    if companionPane == .lyrics && model.lyricsStanzas.isEmpty {
      return .artwork
    }
    return companionPane
  }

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
      let totalOffsetY = presentedProgress * (size.height + 60) + dismissDragY
      let dragRatio = min(1, max(0, dismissDragY / max(240, size.height * 0.6)))
      let sheetCorner: CGFloat = dismissDragY > 2 ? 36 * min(1, dismissDragY / 60) : 0

      ZStack {
        // Subtle dimming scrim behind interactive sheet drag
        Color.black
          .opacity(Double(max(0, 1 - presentedProgress)) * Double(1 - dragRatio) * 0.42)
          .frame(width: size.width, height: size.height)
          .allowsHitTesting(false)

        // Full-Screen Player Sheet — strictly constrained to screen bounds
        Group {
          playerContainerLayout(size: size, safeInsets: safe, isLandscape: isLandscape)
        }
        .frame(width: size.width, height: size.height)
        .background(
          atmosphericBackdrop(size: size)
            .frame(width: size.width, height: size.height)
            .clipped()
        )
        .clipShape(RoundedRectangle(cornerRadius: sheetCorner, style: .continuous))
        .scaleEffect(1.0 - dragRatio * 0.04)
        .offset(y: max(0, totalOffsetY))
        .shadow(color: Color.black.opacity(0.45), radius: 24, x: 0, y: -4)
        .simultaneousGesture(sheetDismissGesture(containerHeight: size.height))
      }
      .frame(width: size.width, height: size.height)
    }
    .ignoresSafeArea()
    .preferredColorScheme(.dark)
    .onAppear {
      if model.visible && presentedProgress > 0.01 {
        dismissDragY = 0
        artworkDragX = 0
        withAnimation(.spring(response: 0.40, dampingFraction: 0.88)) {
          presentedProgress = 0
        }
      }
    }
    .onChange(of: model.visible) { nowVisible in
      if nowVisible {
        dismissDragY = 0
        artworkDragX = 0
        withAnimation(.spring(response: 0.40, dampingFraction: 0.88)) {
          presentedProgress = 0
        }
      } else {
        showQueueSheet = false
        portraitShowLyrics = false
        withAnimation(.spring(response: 0.34, dampingFraction: 0.92)) {
          presentedProgress = 1
          dismissDragY = 0
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.36) {
          model.onVisibilityAnimationDone?(false)
        }
      }
    }
    .onChange(of: model.hymnId) { _ in
      artworkDragX = 0
      artworkCrossedThreshold = false
      if portraitShowLyrics && model.lyricsStanzas.isEmpty {
        portraitShowLyrics = false
      }
    }
    .onChange(of: model.isLoading) { loading in
      loadingWorkItem?.cancel()
      if !loading {
        showLoadingSpinner = false
      } else {
        let item = DispatchWorkItem { showLoadingSpinner = true }
        loadingWorkItem = item
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.45, execute: item)
      }
    }
    .sheet(isPresented: $showQueueSheet) {
      queueSheetContent()
    }
  }

  @ViewBuilder
  private func queueSheetContent() -> some View {
    if #available(iOS 16.0, *) {
      NativeUpNextSheetView(model: model, isPresented: $showQueueSheet)
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    } else {
      NativeUpNextSheetView(model: model, isPresented: $showQueueSheet)
    }
  }

  // MARK: - Living Apple Music MeshGradient Backdrop

  private func atmosphericBackdrop(size: CGSize) -> some View {
    NativeAppleMusicBackdrop(
      isPlaying: model.isPlaying && model.visible,
      size: size,
      reduceMotion: reduceMotion
    )
  }

  // MARK: - Portrait Layout (Apple Music iOS 26 Pure: Grabber → Hero Art / Inline Lyrics → Marquee + 2 Circles → Elastic Scrubber → 3-Btn Transport → Volume → 4-Icon Bar)

  private func portraitLayout(size: CGSize, safeInsets: EdgeInsets) -> some View {
    let topPad = max(safeInsets.top, 20)
    let bottomPad = max(safeInsets.bottom, 14)
    let usableH = max(460, size.height - topPad - bottomPad)
    let errorReserve: CGFloat = model.playbackError != nil ? 52 : 0
    let showingLyrics = portraitShowLyrics && !model.lyricsStanzas.isEmpty
    // Edge-to-edge commanding Apple Music artwork (~341pt on 393pt iPhone 16 Pro, up to 356pt on Pro Max)
    let artSide = min(
      size.width - 52,
      max(196, usableH - 404 - errorReserve),
      356
    )

    return VStack(spacing: 0) {
      // Minimal Apple Music top sheet grabber (tap or drag down anywhere to dismiss)
      portraitSheetGrabber(containerHeight: size.height)
        .padding(.top, topPad + 4)

      if showingLyrics {
        // Compact Apple Music Mini-Header (tap cover to return to Hero Artwork)
        portraitLyricsHeader()
          .padding(.horizontal, 24)
          .padding(.top, 4)
          .padding(.bottom, 8)
          .transition(.opacity)

        // Full-Height Inline Apple Music Lyrics Stage over the living MeshGradient
        NativePlayerLyricsStage(model: model, isSeated: false)
          .padding(.horizontal, 14)
          .frame(maxWidth: .infinity, maxHeight: .infinity)
          .transition(.opacity)
      } else {
        Spacer(minLength: 10)

        artworkStage(
          side: artSide,
          clipToColumn: false,
          columnWidth: size.width,
          isPortraitHero: true
        )
        .transition(.opacity)

        Spacer(minLength: 18)

        // 1. Apple Music Marquee Title + Subtitle + 2 Unified Circles (Favorite & ••• Menu)
        appleMusicMetadataRow()
          .padding(.horizontal, 26)
          .padding(.bottom, 16)
      }

      VStack(spacing: 0) {
        errorBannerView()

        // 2. Apple Music Elastic Scrubber
        NativeElasticScrubber(model: model, compact: showingLyrics)
          .padding(.horizontal, 26)
          .padding(.bottom, showingLyrics ? 14 : 24)

        // 3. Spacious Apple Music 3-Button Transport Core (⏮ · ▶/⏸ · ⏭)
        appleMusicTransportRow(compact: showingLyrics)
          .padding(.horizontal, 26)
          .padding(.bottom, showingLyrics ? 14 : 24)

        // 4. Native Hardware Volume Slider (Apple Music MPVolumeView)
        NativeSystemVolumeRow(label: model.labels.volume)
          .padding(.horizontal, 26)
          .padding(.bottom, showingLyrics ? 10 : 18)

        // 5. Clean 4-Icon Apple Music Bottom Utility Bar (Inline Lyrics · Like · AirPlay · Queue)
        appleMusicBottomBar()
          .padding(.horizontal, 24)
      }
      .padding(.bottom, bottomPad + 4)
    }
    .frame(width: size.width, height: size.height)
    .animation(reduceMotion ? nil : .spring(response: 0.42, dampingFraction: 0.86), value: showingLyrics)
  }

  private func portraitSheetGrabber(containerHeight: CGFloat) -> some View {
    Button {
      PlayerHaptics.light()
      dismissInteractive()
    } label: {
      Capsule()
        .fill(Color.white.opacity(0.36))
        .frame(width: 38, height: 5)
        .frame(maxWidth: .infinity)
        .frame(height: 24)
        .contentShape(Rectangle())
    }
    .buttonStyle(.plain)
    .accessibilityLabel(model.labels.close)
    .highPriorityGesture(
      DragGesture(minimumDistance: 10)
        .onChanged { value in
          let dy = value.translation.height
          guard dy > 0 else { return }
          dismissDragY = dy
        }
        .onEnded { value in
          guard dismissDragY > 0 else { return }
          let predictedY = value.predictedEndTranslation.height
          let shouldDismiss = dismissDragY > min(120, containerHeight * 0.22)
            || (dismissDragY > 20 && predictedY > 220)
          if shouldDismiss {
            dismissInteractive()
          } else {
            withAnimation(.spring(response: 0.34, dampingFraction: 0.84)) {
              dismissDragY = 0
            }
          }
        }
    )
  }

  private var formattedPlayerSubtitle: String {
    let badge = model.hymnBadge.trimmingCharacters(in: .whitespacesAndNewlines)
    let sub = model.subtitle.trimmingCharacters(in: .whitespacesAndNewlines)
    if badge.isEmpty { return sub }
    if sub.isEmpty { return badge }
    if sub.hasPrefix(badge) { return sub }
    return "\(badge) · \(sub)"
  }

  private func portraitLyricsHeader() -> some View {
    HStack(alignment: .center, spacing: 12) {
      Button {
        PlayerHaptics.selection()
        withAnimation(reduceMotion ? nil : .spring(response: 0.40, dampingFraction: 0.84)) {
          portraitShowLyrics = false
        }
      } label: {
        NativeCoverArtImage(uri: model.coverUri)
          .frame(width: 48, height: 48)
          .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
              .strokeBorder(Color.white.opacity(0.14), lineWidth: 0.5)
          )
          .shadow(color: Color.black.opacity(0.38), radius: 8, x: 0, y: 4)
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.tabArtwork)

      VStack(alignment: .leading, spacing: 2.5) {
        NativePlayerMarqueeTitle(
          title: model.title,
          font: .system(size: 17, weight: .bold),
          color: .white,
          isEnabled: model.visible && !showQueueSheet
        )

        HStack(spacing: 4) {
          if model.isSavedOffline {
            Image(systemName: "arrow.down.circle.fill")
              .font(.system(size: 11, weight: .medium))
              .foregroundColor(.white.opacity(0.50))
          }
          Text(formattedPlayerSubtitle)
            .font(.system(size: 13.5, weight: .regular))
            .foregroundColor(.white.opacity(0.58))
            .lineLimit(1)
        }
      }

      Spacer(minLength: 6)

      appleMusicTitleActionButtons()
    }
  }

  private func appleMusicMetadataRow() -> some View {
    HStack(alignment: .center, spacing: 12) {
      VStack(alignment: .leading, spacing: 4) {
        NativePlayerMarqueeTitle(
          title: model.title,
          font: .system(size: 22, weight: .bold),
          color: .white,
          isEnabled: model.visible && !showQueueSheet
        )

        Button {
          if let url = model.creditUrl, !url.isEmpty {
            model.onOpenCreditUrl?(url)
          }
        } label: {
          HStack(spacing: 5) {
            if model.isSavedOffline {
              Image(systemName: "arrow.down.circle.fill")
                .font(.system(size: 12, weight: .medium))
                .foregroundColor(.white.opacity(0.52))
            }
            Text(formattedPlayerSubtitle)
              .font(.system(size: 16, weight: .regular))
              .foregroundColor(.white.opacity(0.58))
              .lineLimit(1)
          }
        }
        .buttonStyle(.plain)
        .disabled(model.creditUrl == nil || (model.creditUrl?.isEmpty ?? true))
      }

      Spacer(minLength: 8)

      appleMusicTitleActionButtons()
    }
  }

  private func appleMusicTitleActionButtons() -> some View {
    let sleepActive = model.sleepRemainingLabel != nil && !(model.sleepRemainingLabel?.isEmpty ?? true)
    let speedActive = abs(model.playbackRate - 1.0) >= 0.01

    return HStack(spacing: 10) {
      // 1. Favorite Circle
      Button {
        if model.isFavorite {
          PlayerHaptics.light()
        } else {
          PlayerHaptics.medium()
        }
        model.onToggleFavorite?()
      } label: {
        Image(systemName: model.isFavorite ? "bookmark.fill" : "bookmark")
          .font(.system(size: 14, weight: .semibold))
          .foregroundColor(model.isFavorite ? .white : .white.opacity(0.84))
          .playerBounceSymbol(value: model.isFavorite)
          .frame(width: 32, height: 32)
          .playerSoftCircle(active: model.isFavorite)
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.favorite)

      // 2. Unified Apple Music `•••` Overflow Menu (all secondary actions cleanly organized)
      Menu {
        Button {
          PlayerHaptics.light()
          model.onShare?()
        } label: {
          Label(model.labels.share, systemImage: "square.and.arrow.up")
        }

        Button {
          PlayerHaptics.light()
          model.onOpenPlaylist?()
        } label: {
          Label(model.labels.playlistShort, systemImage: "text.badge.plus")
        }

        Button {
          PlayerHaptics.light()
          model.onOpenComments?()
        } label: {
          Label(model.labels.commentShort, systemImage: "bubble.left.and.text.bubble.right")
        }

        Button {
          PlayerHaptics.selection()
          model.onOpenLyrics?()
        } label: {
          Label(model.labels.openFullReader, systemImage: "book")
        }

        Divider()

        Menu {
          ForEach(playbackRates, id: \.self) { rate in
            Button {
              PlayerHaptics.selection()
              model.onSetPlaybackRate?(rate)
            } label: {
              HStack {
                Text(abs(rate - 1.0) < 0.01 ? model.labels.normalSpeed : formatRate(rate))
                if abs(model.playbackRate - rate) < 0.01 {
                  Image(systemName: "checkmark")
                }
              }
            }
          }
        } label: {
          Label(
            speedActive ? "\(model.labels.playbackSpeed) (\(formatRate(model.playbackRate)))" : model.labels.playbackSpeed,
            systemImage: "speedometer"
          )
        }

        Menu {
          Button {
            PlayerHaptics.selection()
            model.onSleepAction?("off")
          } label: {
            HStack {
              Text(model.labels.sleepOff)
              if model.sleepMode == "off" { Image(systemName: "checkmark") }
            }
          }
          Divider()
          Button {
            PlayerHaptics.selection()
            model.onSleepAction?("end")
          } label: {
            HStack {
              Text(model.labels.sleepEndOfHymn)
              if model.sleepMode == "endOfHymn" { Image(systemName: "checkmark") }
            }
          }
          Divider()
          ForEach([10, 15, 30, 45, 60], id: \.self) { mins in
            Button {
              PlayerHaptics.selection()
              model.onSleepAction?("\(mins)")
            } label: {
              Text(
                mins == 60
                  ? model.labels.sleepHour
                  : model.labels.sleepMinutesTemplate.replacingOccurrences(of: "{n}", with: "\(mins)")
              )
            }
          }
        } label: {
          Label(
            sleepActive ? "\(model.labels.sleepTimer) (\(model.sleepRemainingLabel ?? ""))" : model.labels.sleepTimer,
            systemImage: sleepActive ? "moon.fill" : "moon.zzz"
          )
        }

        Button {
          PlayerHaptics.light()
          model.onOpenProjector?()
        } label: {
          Label(model.labels.projectShort, systemImage: "tv")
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

        if model.canRotateOrientation {
          Button {
            PlayerHaptics.selection()
            model.onSwitchLandscape?()
          } label: {
            Label(model.labels.switchToLandscape, systemImage: "rotate.right")
          }
        }

        Divider()

        Button(role: .destructive) {
          PlayerHaptics.light()
          model.onStopAndClose?()
        } label: {
          Label(model.labels.stopAndClose, systemImage: "xmark.circle")
        }
      } label: {
        Image(systemName: "ellipsis")
          .font(.system(size: 14, weight: .semibold))
          .foregroundColor(.white.opacity(0.84))
          .frame(width: 32, height: 32)
          .playerSoftCircle()
      }
      .accessibilityLabel(model.labels.moreOptions)
    }
  }

  private func appleMusicTransportRow(compact: Bool) -> some View {
    let playGlyph: CGFloat = compact ? 38 : 48
    let skipGlyph: CGFloat = compact ? 25 : 29

    return HStack(spacing: compact ? 42 : 52) {
      // Previous
      Button {
        PlayerHaptics.light()
        model.onSkipPrev?(false)
      } label: {
        Image(systemName: "backward.fill")
          .font(.system(size: skipGlyph, weight: .semibold))
          .foregroundColor(model.hasPrev ? .white : .white.opacity(0.24))
          .frame(width: 54, height: 54)
          .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.hasPrev)

      // Pure White Apple Music Play / Pause Hero Glyph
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

      // Next
      Button {
        PlayerHaptics.light()
        model.onSkipNext?(false)
      } label: {
        Image(systemName: "forward.fill")
          .font(.system(size: skipGlyph, weight: .semibold))
          .foregroundColor(model.hasNext ? .white : .white.opacity(0.24))
          .frame(width: 54, height: 54)
          .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.hasNext)
    }
    .frame(maxWidth: .infinity, alignment: .center)
  }

  private func appleMusicBottomBar() -> some View {
    let lyricsActive = portraitShowLyrics && !model.lyricsStanzas.isEmpty
    let liked = model.myReaction == 1

    return HStack(spacing: 0) {
      // 1. Inline Portrait Lyrics Toggle (Apple Music quote.bubble)
      Button {
        PlayerHaptics.selection()
        if model.lyricsStanzas.isEmpty {
          model.onOpenLyrics?()
        } else {
          withAnimation(reduceMotion ? nil : .spring(response: 0.40, dampingFraction: 0.85)) {
            portraitShowLyrics.toggle()
          }
        }
      } label: {
        Image(systemName: lyricsActive ? "quote.bubble.fill" : "quote.bubble")
          .font(.system(size: 20, weight: .medium))
          .foregroundColor(lyricsActive ? .black : .white.opacity(0.68))
          .frame(width: 44, height: 34)
          .background(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
              .fill(lyricsActive ? Color.white.opacity(0.92) : Color.clear)
          )
          .frame(maxWidth: .infinity, minHeight: 44)
          .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.readAlongShort)

      // 2. Like w/ Spark Burst & Live Count (long-press context menu for Dislike)
      Button {
        let willLike = !liked
        if willLike {
          PlayerHaptics.medium()
          likeBurstTrigger += 1
        } else {
          PlayerHaptics.light()
        }
        model.onReact?(1)
      } label: {
        HStack(spacing: 5) {
          ZStack {
            LikeSparkBurstView(trigger: likeBurstTrigger)
            Image(systemName: liked ? "hand.thumbsup.fill" : "hand.thumbsup")
              .font(.system(size: 19, weight: .medium))
              .foregroundColor(liked ? .white : .white.opacity(0.68))
              .playerBounceSymbol(value: liked)
          }
          if model.likesCount > 0 {
            Text("\(model.likesCount)")
              .font(.system(size: 13.5, weight: liked ? .semibold : .medium).monospacedDigit())
              .foregroundColor(liked ? .white : .white.opacity(0.64))
          }
        }
        .frame(maxWidth: .infinity, minHeight: 44)
        .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .contextMenu {
        Button {
          PlayerHaptics.medium()
          if !liked { likeBurstTrigger += 1 }
          model.onReact?(1)
        } label: {
          Label(model.labels.like, systemImage: liked ? "hand.thumbsup.fill" : "hand.thumbsup")
        }
        Button {
          PlayerHaptics.light()
          model.onReact?(-1)
        } label: {
          Label(model.labels.dislike, systemImage: model.myReaction == -1 ? "hand.thumbsdown.fill" : "hand.thumbsdown")
        }
      }
      .accessibilityLabel(model.labels.like)

      // 3. Native Apple AirPlay / Bluetooth Speaker Picker
      NativeAirPlayPickerView(label: model.labels.airPlay)
        .frame(maxWidth: .infinity, minHeight: 44)

      // 4. Up Next Queue Sheet (with Shuffle & Repeat right inside)
      Button {
        PlayerHaptics.light()
        showQueueSheet = true
      } label: {
        Image(systemName: "list.bullet")
          .font(.system(size: 20, weight: .medium))
          .foregroundColor(
            (model.isShuffled || model.repeatMode != "off")
              ? kSoftCoral
              : .white.opacity(0.68)
          )
          .frame(maxWidth: .infinity, minHeight: 44)
          .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .accessibilityLabel(model.labels.queueTitle)
    }
  }

  // MARK: - Adaptive Portrait / Sideways Landscape / iPhone Duo Fold Layout

  @ViewBuilder
  private func playerContainerLayout(
    size: CGSize,
    safeInsets: EdgeInsets,
    isLandscape: Bool
  ) -> some View {
    #if HAS_ARRANGEMENT_VIEW
    if #available(iOS 27.1, *) {
      // Native iPhone Duo fold & Split View arrangement (Oyelo pattern):
      // • Seated / horizontal fold -> Companion Stage (Lyrics/Queue/Artwork) above hinge, Controls below hinge.
      // • Vertical fold / wide unfolded -> Horizontal 2-pane split with system hinge clearance.
      // • Compact folded outer display -> Standard Dwell portrait layout.
      GeometryReader { available in
        let bounds = CGRect(origin: .zero, size: available.size)
        let divisions = available.reservedRegions(kind: .division).filter {
          $0.frame.intersects(bounds)
        }
        let hasHorizontalDivision = divisions.contains { $0.frame.width > $0.frame.height }
        let hasVerticalDivision = divisions.contains { $0.frame.height > $0.frame.width }

        if hasHorizontalDivision {
          ArrangementView {
            VStack(spacing: 0) {
              topBar(isLandscape: true)
                .padding(.top, max(safeInsets.top, 8) + 4)
                .padding(.leading, max(safeInsets.leading, 20))
                .padding(.trailing, max(safeInsets.trailing, 20))

              secondaryCompanionPane(
                availableWidth: max(240, size.width - max(safeInsets.leading, 20) - max(safeInsets.trailing, 20)),
                availableHeight: max(160, size.height * 0.44),
                isSeated: true
              )
              .padding(.leading, max(safeInsets.leading, 16))
              .padding(.trailing, max(safeInsets.trailing, 16))
            }
          } secondary: {
            primarySidewaysControlsPane(isSeated: true, compactWidth: false)
              .padding(.leading, max(safeInsets.leading, 22))
              .padding(.trailing, max(safeInsets.trailing, 22))
              .padding(.bottom, max(safeInsets.bottom, 10))
          }
          .arrangementViewStyle(.split.axes(.vertical))
        } else if hasVerticalDivision || isLandscape {
          VStack(spacing: 0) {
            topBar(isLandscape: true)
              .padding(.top, max(safeInsets.top, 8) + 4)
              .padding(.leading, max(safeInsets.leading, 20))
              .padding(.trailing, max(safeInsets.trailing, 20))

            ArrangementView {
              primarySidewaysControlsPane(isSeated: false, compactWidth: size.width < 700)
                .padding(.leading, max(safeInsets.leading, 20))
                .padding(.trailing, 10)
                .padding(.bottom, max(safeInsets.bottom, 10))
            } secondary: {
              secondaryCompanionPane(
                availableWidth: max(240, size.width * 0.48),
                availableHeight: max(180, size.height - max(safeInsets.top, 8) - max(safeInsets.bottom, 10) - 56),
                isSeated: false
              )
              .padding(.leading, 10)
              .padding(.trailing, max(safeInsets.trailing, 20))
              .padding(.bottom, max(safeInsets.bottom, 10))
            }
            .arrangementViewStyle(.split.axes(.horizontal))
          }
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

  // MARK: - 2-Pane Sideways Landscape & iPhone Duo Layout (Oyelo + Dwell Synthesis)

  private func landscapeLayout(size: CGSize, safeInsets: EdgeInsets) -> some View {
    let topPad = max(safeInsets.top, 8)
    let bottomPad = max(safeInsets.bottom, 10)
    // Preserve asymmetric safe-area insets independently (Dynamic Island vs Duo vertical rail)
    let leftPad = max(safeInsets.leading, 20)
    let rightPad = max(safeInsets.trailing, 20)
    let usableW = max(320, size.width - leftPad - rightPad)
    let usableH = max(180, size.height - topPad - bottomPad - 48)
    let gutter: CGFloat = usableW >= 720 ? 22 : 16
    let primaryColW = max(255, min(420, floor((usableW - gutter) * 0.44)))
    let secondaryColW = max(210, usableW - gutter - primaryColW)

    return VStack(spacing: 0) {
      topBar(isLandscape: true)
        .padding(.top, topPad + 4)
        .padding(.leading, leftPad)
        .padding(.trailing, rightPad)

      HStack(alignment: .center, spacing: 0) {
        // Left Primary Pane: Scroll-safe Dwell/Oyelo Playback Deck
        primarySidewaysControlsPane(isSeated: false, compactWidth: primaryColW < 300)
          .frame(width: primaryColW, height: usableH)

        // Subtle atmospheric hairline separating controls & live companion stage
        Rectangle()
          .fill(Color.white.opacity(0.08))
          .frame(width: 0.75)
          .padding(.vertical, 14)
          .padding(.horizontal, gutter * 0.5)

        // Right Secondary Pane: Live Hymn Lyrics · Inline Queue · Full Swipeable Artwork
        secondaryCompanionPane(
          availableWidth: secondaryColW,
          availableHeight: usableH,
          isSeated: false
        )
        .frame(width: secondaryColW, height: usableH)
      }
      .padding(.leading, leftPad)
      .padding(.trailing, rightPad)
      .padding(.bottom, bottomPad)
      .frame(maxHeight: .infinity)
    }
    .frame(width: size.width, height: size.height)
  }

  private func primarySidewaysControlsPane(isSeated: Bool, compactWidth: Bool) -> some View {
    GeometryReader { paneGeo in
      ScrollView(.vertical, showsIndicators: false) {
        VStack(spacing: isSeated ? 8 : 11) {
          Spacer(minLength: 0)

          errorBannerView()

          // Compact Horizontal Header (thumbnail automatically omitted when Full Artwork is active on the right)
          sidewaysHeaderRow(
            showThumbnail: effectiveCompanionPane != .artwork,
            compactWidth: compactWidth
          )

          NativeElasticScrubber(model: model, compact: true)

          transportControlsRow(isLandscape: true)

          NativeSystemVolumeRow(label: model.labels.volume)

          centeredActionPillsRow(compact: true)

          sidewaysCompanionDock(compact: compactWidth || isSeated)

          Spacer(minLength: 0)
        }
        .frame(minHeight: paneGeo.size.height)
      }
      .playerScrollBounceBasedOnSize()
    }
  }

  private func sidewaysHeaderRow(showThumbnail: Bool, compactWidth: Bool) -> some View {
    let displaySubtitle: String = {
      let badge = model.hymnBadge.trimmingCharacters(in: .whitespacesAndNewlines)
      let sub = model.subtitle.trimmingCharacters(in: .whitespacesAndNewlines)
      if badge.isEmpty { return sub }
      if sub.isEmpty { return badge }
      if sub.hasPrefix(badge) { return sub }
      return "\(badge) · \(sub)"
    }()

    return HStack(alignment: .center, spacing: 10) {
      if showThumbnail {
        Button {
          PlayerHaptics.selection()
          withAnimation(.easeInOut(duration: 0.28)) {
            companionPane = .artwork
          }
        } label: {
          NativeCoverArtImage(uri: model.coverUri)
            .frame(width: compactWidth ? 42 : 48, height: compactWidth ? 42 : 48)
            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
            .shadow(color: Color.black.opacity(0.36), radius: 8, x: 0, y: 4)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.tabArtwork)
      }

      VStack(alignment: .leading, spacing: 3) {
        NativePlayerMarqueeTitle(
          title: model.title,
          font: .system(size: compactWidth ? 16.5 : 18, weight: .bold),
          color: .white,
          isEnabled: model.visible && !showQueueSheet
        )

        Button {
          if let url = model.creditUrl, !url.isEmpty {
            model.onOpenCreditUrl?(url)
          }
        } label: {
          HStack(spacing: 4) {
            if model.isSavedOffline {
              Image(systemName: "arrow.down.circle.fill")
                .font(.system(size: 11, weight: .medium))
                .foregroundColor(.white.opacity(0.46))
            }
            Text(displaySubtitle)
              .font(.system(size: 12.5, weight: .regular))
              .foregroundColor(.white.opacity(0.54))
              .lineLimit(1)
          }
        }
        .buttonStyle(.plain)
        .disabled(model.creditUrl == nil || (model.creditUrl?.isEmpty ?? true))
      }

      Spacer(minLength: 4)

      HStack(spacing: 7) {
        Button {
          if model.isFavorite {
            PlayerHaptics.light()
          } else {
            PlayerHaptics.medium()
          }
          model.onToggleFavorite?()
        } label: {
          Image(systemName: model.isFavorite ? "bookmark.fill" : "bookmark")
            .font(.system(size: 13.5, weight: .regular))
            .foregroundColor(model.isFavorite ? .white.opacity(0.95) : .white.opacity(0.62))
            .playerBounceSymbol(value: model.isFavorite)
            .frame(width: 32, height: 32)
            .playerSoftCircle(active: model.isFavorite)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.favorite)

        Button {
          PlayerHaptics.light()
          model.onShare?()
        } label: {
          Image(systemName: "square.and.arrow.up")
            .font(.system(size: 13.5, weight: .regular))
            .foregroundColor(.white.opacity(0.62))
            .frame(width: 32, height: 32)
            .playerSoftCircle()
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.share)
      }
    }
  }

  @ViewBuilder
  private func secondaryCompanionPane(
    availableWidth: CGFloat,
    availableHeight: CGFloat,
    isSeated: Bool
  ) -> some View {
    let activePane = effectiveCompanionPane
    let artSide = max(144, min(availableWidth - 20, availableHeight - 20, 320))

    ZStack {
      switch activePane {
      case .lyrics:
        NativePlayerLyricsStage(model: model, isSeated: isSeated)
          .transition(.opacity)
      case .queue:
        NativeEmbeddedQueueStage(model: model)
          .transition(.opacity)
      case .artwork:
        artworkStage(side: artSide, clipToColumn: true, columnWidth: availableWidth)
          .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
          .transition(.opacity)
      }
    }
    .animation(.easeInOut(duration: 0.28), value: activePane)
  }

  private func sidewaysCompanionDock(compact: Bool) -> some View {
    let activePane = effectiveCompanionPane
    let repeatActive = model.repeatMode != "off"
    let sleepActive = model.sleepRemainingLabel != nil && !(model.sleepRemainingLabel?.isEmpty ?? true)
    let iconSize: CGFloat = compact ? 16.5 : 18
    let labelSize: CGFloat = compact ? 9.5 : 10

    return HStack(spacing: 4) {
      // 1. Inline Live Lyrics toggle
      if !model.lyricsStanzas.isEmpty {
        Button {
          PlayerHaptics.selection()
          withAnimation(.easeInOut(duration: 0.28)) {
            companionPane = activePane == .lyrics ? .artwork : .lyrics
          }
        } label: {
          sidewaysDockItem(
            icon: activePane == .lyrics ? "quote.bubble.fill" : "text.quote",
            label: model.labels.readAlongShort,
            active: activePane == .lyrics,
            iconSize: iconSize,
            labelSize: labelSize
          )
        }
        .buttonStyle(.plain)
      }

      // 2. Inline Embedded Up Next Queue toggle
      Button {
        PlayerHaptics.selection()
        withAnimation(.easeInOut(duration: 0.28)) {
          companionPane = activePane == .queue
            ? (model.lyricsStanzas.isEmpty ? .artwork : .lyrics)
            : .queue
        }
      } label: {
        sidewaysDockItem(
          icon: "list.bullet",
          label: model.labels.queueTitle,
          active: activePane == .queue,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .buttonStyle(.plain)

      // 3. Full Artwork toggle
      Button {
        PlayerHaptics.selection()
        withAnimation(.easeInOut(duration: 0.28)) {
          companionPane = .artwork
        }
      } label: {
        sidewaysDockItem(
          icon: activePane == .artwork ? "photo.fill" : "photo",
          label: model.labels.tabArtwork,
          active: activePane == .artwork,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .buttonStyle(.plain)

      // 4. Repeat
      Button {
        PlayerHaptics.light()
        model.onCycleRepeat?()
      } label: {
        sidewaysDockItem(
          icon: model.repeatMode == "one" ? "repeat.1" : "repeat",
          label: model.repeatMode == "one" ? model.labels.repeatOneShort : model.labels.repeatShort,
          active: repeatActive,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .buttonStyle(.plain)

      // 5. Options (Sleep Timer, Comments, Projector, Offline)
      Menu {
        Button {
          PlayerHaptics.light()
          model.onOpenComments?()
        } label: {
          Label(model.labels.commentShort, systemImage: "bubble.left.and.text.bubble.right")
        }

        Menu {
          Button {
            PlayerHaptics.selection()
            model.onSleepAction?("off")
          } label: {
            HStack {
              Text(model.labels.sleepOff)
              if model.sleepMode == "off" { Image(systemName: "checkmark") }
            }
          }
          Divider()
          Button {
            PlayerHaptics.selection()
            model.onSleepAction?("end")
          } label: {
            HStack {
              Text(model.labels.sleepEndOfHymn)
              if model.sleepMode == "endOfHymn" { Image(systemName: "checkmark") }
            }
          }
          Divider()
          ForEach([10, 15, 30, 45, 60], id: \.self) { mins in
            Button {
              PlayerHaptics.selection()
              model.onSleepAction?("\(mins)")
            } label: {
              Text(
                mins == 60
                  ? model.labels.sleepHour
                  : model.labels.sleepMinutesTemplate.replacingOccurrences(of: "{n}", with: "\(mins)")
              )
            }
          }
        } label: {
          Label(
            sleepActive ? "\(model.labels.sleepTimer) (\(model.sleepRemainingLabel ?? ""))" : model.labels.sleepTimer,
            systemImage: sleepActive ? "moon.fill" : "moon.zzz"
          )
        }

        Button {
          PlayerHaptics.light()
          model.onOpenProjector?()
        } label: {
          Label(model.labels.projectShort, systemImage: "tv")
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
      } label: {
        sidewaysDockItem(
          icon: sleepActive ? "moon.fill" : "slider.horizontal.3",
          label: sleepActive ? (model.sleepRemainingLabel ?? model.labels.optionsShort) : model.labels.optionsShort,
          active: sleepActive,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .accessibilityLabel(model.labels.optionsShort)
    }
  }

  private func sidewaysDockItem(
    icon: String,
    label: String,
    active: Bool,
    iconSize: CGFloat,
    labelSize: CGFloat
  ) -> some View {
    VStack(spacing: 3.5) {
      Image(systemName: icon)
        .font(.system(size: iconSize, weight: active ? .semibold : .regular))
        .foregroundColor(active ? .white : .white.opacity(0.60))
        .frame(height: iconSize + 2)

      Text(label)
        .font(.system(size: labelSize, weight: active ? .semibold : .regular).monospacedDigit())
        .foregroundColor(active ? kSoftCoral : .white.opacity(0.50))
        .lineLimit(1)
        .minimumScaleFactor(0.8)
    }
    .frame(maxWidth: .infinity)
    .padding(.vertical, 6)
    .background(
      RoundedRectangle(cornerRadius: 12, style: .continuous)
        .fill(active ? Color.white.opacity(0.11) : Color.clear)
    )
    .contentShape(Rectangle())
  }

  // MARK: - Minimal Top Bar (Exact Dwell iOS 26: ⌄ left · clean center · ••• right)

  private func topBar(isLandscape: Bool) -> some View {
    let circleSize: CGFloat = isLandscape ? 38 : 44

    return PlayerGlassContainer(spacing: 12) {
      HStack(spacing: 10) {
        // Minimize button (dark obsidian Liquid Glass circle)
        Button {
          PlayerHaptics.light()
          dismissInteractive()
        } label: {
          Image(systemName: "chevron.down")
            .font(.system(size: 16, weight: .medium))
            .foregroundColor(.white.opacity(0.90))
            .frame(width: circleSize, height: circleSize)
            .playerTopGlassCircle()
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.close)

        Spacer(minLength: 12)

        // Native iOS 26 Liquid Glass `•••` Overflow Menu
        Menu {
          Button {
            PlayerHaptics.light()
            model.onOpenProjector?()
          } label: {
            Label(model.labels.projectShort, systemImage: "tv")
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

          Divider()

          Button(role: .destructive) {
            PlayerHaptics.light()
            model.onStopAndClose?()
          } label: {
            Label(model.labels.stopAndClose, systemImage: "xmark.circle")
          }
        } label: {
          Image(systemName: "ellipsis")
            .font(.system(size: 16, weight: .medium))
            .foregroundColor(.white.opacity(0.90))
            .frame(width: circleSize, height: circleSize)
            .playerTopGlassCircle()
        }
        .accessibilityLabel(model.labels.moreOptions)
      }
      .frame(height: circleSize)
    }
  }

  // MARK: - Hero Artwork Stage (Apple Music Spring Pause-Shrink + Specular Rim + Swipe-to-Skip)

  private func artworkStage(
    side: CGFloat,
    clipToColumn: Bool,
    columnWidth: CGFloat,
    isPortraitHero: Bool = false
  ) -> some View {
    let stride = side + 24
    let corner: CGFloat = isPortraitHero ? 18 : 16
    let playScale: CGFloat = isPortraitHero
      ? (model.isPlaying ? 1.0 : 0.86)
      : (model.isPlaying ? 1.0 : 0.97)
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

      // Active Hero Artwork Card
      ZStack {
        NativeCoverArtImage(uri: model.coverUri)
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
      .overlay(
        RoundedRectangle(cornerRadius: corner, style: .continuous)
          .strokeBorder(
            LinearGradient(
              colors: [
                Color.white.opacity(0.22),
                Color.white.opacity(0.06),
                Color.white.opacity(0.02),
              ],
              startPoint: .topLeading,
              endPoint: .bottomTrailing
            ),
            lineWidth: 0.6
          )
      )
      .shadow(
        color: Color.black.opacity(model.isPlaying ? 0.58 : 0.34),
        radius: model.isPlaying ? 32 : 14,
        x: 0,
        y: model.isPlaying ? 16 : 6
      )
      .scaleEffect(playScale * dragScale)
      .offset(x: artworkDragX)
      .animation(
        reduceMotion ? nil : .spring(response: 0.48, dampingFraction: 0.76),
        value: model.isPlaying
      )
    }
    .frame(width: clipToColumn ? columnWidth : side, height: side)
    .playerClipped(clipToColumn)
    .contentShape(Rectangle())
    .gesture(artworkSwipeGesture(stride: stride))
  }

  private func peekArtworkCard(side: CGFloat, caption: String?) -> some View {
    ZStack(alignment: .bottom) {
      NativeCoverArtImage(uri: model.coverUri)
        .frame(width: side, height: side)
      if let caption, !caption.isEmpty {
        Text(caption)
          .font(.system(size: 12, weight: .semibold))
          .foregroundColor(.white)
          .lineLimit(1)
          .padding(.horizontal, 12)
          .padding(.vertical, 6)
          .background(.ultraThinMaterial, in: Capsule())
          .padding(.bottom, 12)
          .padding(.horizontal, 12)
      }
    }
    .frame(width: side, height: side)
    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    .scaleEffect(0.95)
  }

  // MARK: - Transport Controls Row (Sideways / iPhone Duo Controls Deck)

  private func transportControlsRow(isLandscape: Bool) -> some View {
    let playGlyph: CGFloat = isLandscape ? 36 : 46
    let skipGlyph: CGFloat = isLandscape ? 22 : 25
    let speedActive = abs(model.playbackRate - 1.0) >= 0.01

    return HStack {
      // Far Left: 1× Playback Speed Menu (Exact Dwell 2× slot)
      Menu {
        ForEach(playbackRates, id: \.self) { rate in
          Button {
            PlayerHaptics.selection()
            model.onSetPlaybackRate?(rate)
          } label: {
            HStack {
              Text(abs(rate - 1.0) < 0.01 ? model.labels.normalSpeed : formatRate(rate))
              if abs(model.playbackRate - rate) < 0.01 {
                Image(systemName: "checkmark")
              }
            }
          }
        }
      } label: {
        Text(speedActive ? formatRate(model.playbackRate) : "1×")
          .font(.system(size: 15.5, weight: .semibold).monospacedDigit())
          .foregroundColor(speedActive ? kSoftCoral : .white.opacity(0.76))
          .frame(width: 44, height: 44)
          .contentShape(Rectangle())
      }
      .accessibilityLabel(model.labels.playbackSpeed)

      Spacer(minLength: 4)

      // Previous
      Button {
        PlayerHaptics.light()
        model.onSkipPrev?(false)
      } label: {
        Image(systemName: "backward.fill")
          .font(.system(size: skipGlyph, weight: .semibold))
          .foregroundColor(model.hasPrev ? .white.opacity(0.92) : .white.opacity(0.22))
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
        Image(systemName: "forward.fill")
          .font(.system(size: skipGlyph, weight: .semibold))
          .foregroundColor(model.hasNext ? .white.opacity(0.92) : .white.opacity(0.22))
          .frame(width: 48, height: 48)
          .contentShape(Rectangle())
      }
      .buttonStyle(PlayPressButtonStyle())
      .disabled(!model.hasNext)

      Spacer(minLength: 4)

      // Far Right: Shuffle
      Button {
        PlayerHaptics.light()
        model.onToggleShuffle?()
      } label: {
        VStack(spacing: 4) {
          Image(systemName: "shuffle")
            .font(.system(size: 17.5, weight: .medium))
            .foregroundColor(model.isShuffled ? .white : .white.opacity(0.48))
          Circle()
            .fill(model.isShuffled ? kSoftCoral : .clear)
            .frame(width: 3.5, height: 3.5)
        }
        .frame(width: 44, height: 44)
        .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
    }
  }

  // MARK: - Centered Calm Action Pills (Matches Dwell Narrator/Ambient Row — ZERO Scroll, ZERO Clipping!)

  private func centeredActionPillsRow(compact: Bool = false) -> some View {
    let pillHeight: CGFloat = compact ? 32 : 36
    let pillFont: CGFloat = compact ? 12.5 : 13.5

    return HStack(spacing: compact ? 8 : 10) {
      // 1. Joined Like | Dislike Pill w/ Radial Spark Burst
      HStack(spacing: 0) {
        Button {
          let willLike = model.myReaction != 1
          if willLike {
            PlayerHaptics.medium()
            likeBurstTrigger += 1
          } else {
            PlayerHaptics.light()
          }
          model.onReact?(1)
        } label: {
          HStack(spacing: 5) {
            ZStack {
              LikeSparkBurstView(trigger: likeBurstTrigger)
              Image(systemName: model.myReaction == 1 ? "hand.thumbsup.fill" : "hand.thumbsup")
                .font(.system(size: compact ? 13 : 14, weight: .regular))
                .foregroundColor(.white.opacity(model.myReaction == 1 ? 0.96 : 0.84))
                .playerBounceSymbol(value: model.myReaction == 1)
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
          PlayerHaptics.light()
          model.onReact?(-1)
        } label: {
          HStack(spacing: 4) {
            Image(systemName: model.myReaction == -1 ? "hand.thumbsdown.fill" : "hand.thumbsdown")
              .font(.system(size: compact ? 13 : 14, weight: .regular))
              .foregroundColor(.white.opacity(model.myReaction == -1 ? 0.96 : 0.74))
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
          .foregroundColor(kSoftCoral)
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
          .foregroundColor(.white)
          .padding(.horizontal, 12)
          .padding(.vertical, 5)
          .playerSoftCapsule()
        }
        .buttonStyle(.plain)
      }
      .padding(.horizontal, 20)
      .padding(.bottom, 8)
    }
  }

  // MARK: - Gestures

  private func artworkSwipeGesture(stride: CGFloat) -> some Gesture {
    DragGesture(minimumDistance: 12)
      .onChanged { value in
        guard dismissDragY == 0 else { return }
        let dx = value.translation.width
        let dy = value.translation.height
        guard abs(dx) > abs(dy) * 1.15 else { return }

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
      .onEnded { value in
        let dx = artworkDragX
        let vx = value.predictedEndTranslation.width - value.translation.width
        let commitNext = model.hasNext && (dx < -stride * 0.25 || (dx < -20 && vx < -160))
        let commitPrev = model.hasPrev && (dx > stride * 0.25 || (dx > 20 && vx > 160))

        artworkCrossedThreshold = false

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
  }

  private func sheetDismissGesture(containerHeight: CGFloat) -> some Gesture {
    DragGesture(minimumDistance: 16)
      .onChanged { value in
        guard artworkDragX == 0, !portraitShowLyrics else { return }
        let dy = value.translation.height
        let dx = value.translation.width
        guard dy > 0, dy > abs(dx) * 1.35 else { return }
        dismissDragY = dy
      }
      .onEnded { value in
        guard dismissDragY > 0 else { return }
        let predictedY = value.predictedEndTranslation.height
        let shouldDismiss = dismissDragY > min(130, containerHeight * 0.24)
          || (dismissDragY > 24 && predictedY > 240)
        if shouldDismiss {
          dismissInteractive()
        } else {
          withAnimation(.spring(response: 0.34, dampingFraction: 0.84)) {
            dismissDragY = 0
          }
        }
      }
  }

  private func dismissInteractive() {
    withAnimation(.spring(response: 0.34, dampingFraction: 0.90)) {
      presentedProgress = 1
      dismissDragY = 0
    }
    model.onDismiss?()
  }
}

private struct PlayPressButtonStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View {
    configuration.label
      .scaleEffect(configuration.isPressed ? 0.86 : 1.0)
      .animation(.spring(response: 0.22, dampingFraction: 0.72), value: configuration.isPressed)
  }
}
