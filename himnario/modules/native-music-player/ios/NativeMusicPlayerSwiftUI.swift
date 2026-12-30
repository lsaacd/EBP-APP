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

// MARK: - Cover Artwork View (Cached Local / Remote UIImage)

private struct NativeCoverArtImage: View {
  let uri: String?
  @State private var loadedImage: UIImage? = nil

  var body: some View {
    Group {
      if let img = loadedImage ?? NativeCoverImageCache.shared.image(for: uri) {
        Image(uiImage: img)
          .resizable()
          .aspectRatio(contentMode: .fit)
          .background(Color(red: 0.065, green: 0.060, blue: 0.068))
      } else {
        ZStack {
          LinearGradient(
            colors: [
              Color(red: 0.22, green: 0.08, blue: 0.10),
              Color(red: 0.09, green: 0.04, blue: 0.05),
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
    return ""
  }

  private var highlightCenter: Bool {
    model.sleepRemainingLabel != nil && !(model.sleepRemainingLabel?.isEmpty ?? true)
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

      VStack(spacing: compact ? 5 : 7) {
        GeometryReader { barGeo in
          let barW = max(1, barGeo.size.width)
          let barH: CGFloat = isScrubbing ? 8.5 : 3.5
          let fillW: CGFloat = ratio > 0.002 ? max(barH, barW * CGFloat(ratio)) : (isScrubbing ? barH : 0)

          ZStack(alignment: .leading) {
            Capsule()
              .fill(Color.white.opacity(isScrubbing ? 0.24 : 0.15))
              .frame(height: barH)

            if fillW > 0 {
              Capsule()
                .fill(Color.white.opacity(isScrubbing ? 0.96 : 0.72))
                .frame(width: fillW, height: barH)
                .shadow(
                  color: isScrubbing ? Color.white.opacity(0.32) : .clear,
                  radius: 6,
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
          Color(red: 0.19, green: 0.075, blue: 0.095),
          Color(red: 0.09, green: 0.035, blue: 0.048),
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

internal struct NativeMusicPlayerRootView: View {
  @ObservedObject var model: NativeMusicPlayerModel

  @State private var presentedProgress: CGFloat = 1 // 0 = open, 1 = dismissed off bottom
  @State private var dismissDragY: CGFloat = 0
  @State private var artworkDragX: CGFloat = 0
  @State private var artworkCrossedThreshold: Bool = false
  @State private var likeBurstTrigger: Int = 0
  @State private var showQueueSheet: Bool = false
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
          if isLandscape {
            landscapeLayout(size: size, safeInsets: safe)
          } else {
            portraitLayout(size: size, safeInsets: safe)
          }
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

  // MARK: - Deep Midnight Obsidian-Wine Backdrop (Dwell contrast, zero muddy brown)

  private func atmosphericBackdrop(size: CGSize) -> some View {
    ZStack {
      LinearGradient(
        colors: [
          Color(red: 0.095, green: 0.044, blue: 0.058), // Deep velvet obsidian-plum under Dynamic Island
          Color(red: 0.135, green: 0.054, blue: 0.072), // Quiet burgundy glow behind artwork
          Color(red: 0.066, green: 0.030, blue: 0.042), // Serene lower deck
          Color(red: 0.036, green: 0.018, blue: 0.026), // Deep obsidian dock floor
        ],
        startPoint: .top,
        endPoint: .bottom
      )

      // Subtle atmospheric halo centered behind the artwork
      RadialGradient(
        colors: [
          Color(red: 0.34, green: 0.11, blue: 0.15).opacity(0.20),
          Color(red: 0.20, green: 0.07, blue: 0.10).opacity(0.08),
          Color.clear,
        ],
        center: UnitPoint(x: 0.5, y: 0.30),
        startRadius: 24,
        endRadius: max(size.width, size.height) * 0.52
      )

      // Whisper-subtle blurred cover tint (visual only — zero milky wash)
      if let img = NativeCoverImageCache.shared.image(for: model.coverUri) {
        Image(uiImage: img)
          .resizable()
          .aspectRatio(contentMode: .fill)
          .frame(width: size.width, height: size.height)
          .scaleEffect(1.3)
          .blur(radius: 95)
          .saturation(1.1)
          .opacity(0.05)
          .clipped()
          .allowsHitTesting(false)
      }
    }
    .frame(width: size.width, height: size.height)
    .clipped()
  }

  // MARK: - Portrait Layout (Exact Dwell Flow: Minimal Top → Commanding Art → Title+3 Circles → Scrubber → Transport → Centered Pills → 4-Col Dock)

  private func portraitLayout(size: CGSize, safeInsets: EdgeInsets) -> some View {
    let topPad = max(safeInsets.top, 20)
    let bottomPad = max(safeInsets.bottom, 14)
    let usableH = max(460, size.height - topPad - bottomPad)
    let errorReserve: CGFloat = model.playbackError != nil ? 52 : 0
    // Commanding Dwell hero square (~329pt on 393pt iPhone 16 Pro, up to 340pt on Pro Max)
    let artSide = min(
      size.width - 64,
      max(196, usableH - 418 - errorReserve),
      340
    )

    return VStack(spacing: 0) {
      topBar(isLandscape: false)
        .padding(.top, topPad + 6)
        .padding(.horizontal, 20)

      Spacer(minLength: 14)

      artworkStage(side: artSide, clipToColumn: false, columnWidth: size.width)

      Spacer(minLength: 18)

      VStack(spacing: 0) {
        errorBannerView()

        // 1. Single-Line Title + Author + 3 soft rimless circles (Favorito · Compartir · En cola)
        titleAndQuickActionsRow(isLandscape: false)
          .padding(.horizontal, 24)
          .padding(.bottom, 14)

        // 2. Razor-clean Dwell Scrubber directly beneath Title
        NativeElasticScrubber(model: model, compact: false)
          .padding(.horizontal, 24)
          .padding(.bottom, 20)

        // 3. Balanced Primary Transport Row (1× · Prev · Large Play · Next · Shuffle)
        transportControlsRow(isLandscape: false)
          .padding(.horizontal, 22)
          .padding(.bottom, 22)

        // 4. Centered Calm Translucent Pills (Like|Dislike · Lista · AirPlay — zero scroll, zero clipping!)
        centeredActionPillsRow()
          .padding(.horizontal, 24)
          .padding(.bottom, 22)

        // 5. Dwell 4-Column Fixed Bottom Dock (Repetir · Comentar · Opciones · Letra)
        bottomActionDock(compact: false)
          .padding(.horizontal, 12)
      }
      .padding(.bottom, bottomPad + 6)
    }
    .frame(width: size.width, height: size.height)
  }

  // MARK: - 2-Column Sideways Landscape Layout

  private func landscapeLayout(size: CGSize, safeInsets: EdgeInsets) -> some View {
    let topPad = max(safeInsets.top, 8)
    let bottomPad = max(safeInsets.bottom, 10)
    let leftPad = max(safeInsets.leading, 22)
    let rightPad = max(safeInsets.trailing, 22)
    let usableW = max(320, size.width - leftPad - rightPad)
    let usableH = max(180, size.height - topPad - bottomPad - 50)
    let leftColW = floor(usableW * 0.37)
    let artSide = max(144, min(leftColW - 12, usableH - 16, 284))

    return VStack(spacing: 0) {
      topBar(isLandscape: true)
        .padding(.top, topPad + 4)
        .padding(.leading, leftPad)
        .padding(.trailing, rightPad)

      HStack(alignment: .center, spacing: 26) {
        // Left Column: Hero Swipeable Square Artwork
        artworkStage(side: artSide, clipToColumn: true, columnWidth: leftColW)
          .frame(width: leftColW, height: usableH)

        // Right Column: Identical Dwell Hierarchy (Title+3 Circles → Scrubber → Transport → Pills → 4-Col Dock)
        VStack(spacing: 10) {
          errorBannerView()

          titleAndQuickActionsRow(isLandscape: true)

          NativeElasticScrubber(model: model, compact: true)

          transportControlsRow(isLandscape: true)

          centeredActionPillsRow()

          bottomActionDock(compact: true)
        }
        .frame(maxWidth: .infinity)
      }
      .padding(.leading, leftPad)
      .padding(.trailing, rightPad)
      .padding(.bottom, bottomPad)
      .frame(maxHeight: .infinity)
    }
    .frame(width: size.width, height: size.height)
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

          if isLandscape && model.canRotateOrientation {
            Divider()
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

  // MARK: - Hero Artwork Stage (Commanding Dwell Scale + Gentle Pause Breath + Swipe-to-Skip)

  private func artworkStage(side: CGFloat, clipToColumn: Bool, columnWidth: CGFloat) -> some View {
    let stride = side + 24
    let playScale: CGFloat = model.isPlaying ? 1.0 : 0.97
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
      .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
      .shadow(
        color: Color.black.opacity(model.isPlaying ? 0.54 : 0.38),
        radius: model.isPlaying ? 28 : 16,
        x: 0,
        y: model.isPlaying ? 14 : 8
      )
      .scaleEffect(playScale * dragScale)
      .offset(x: artworkDragX)
      .animation(.spring(response: 0.42, dampingFraction: 0.78), value: model.isPlaying)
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

  // MARK: - Title Row + 3 Dwell-Style Soft Rimless Circles (Favorito · Compartir · En cola)

  private func titleAndQuickActionsRow(isLandscape: Bool) -> some View {
    let displaySubtitle: String = {
      let badge = model.hymnBadge.trimmingCharacters(in: .whitespacesAndNewlines)
      let sub = model.subtitle.trimmingCharacters(in: .whitespacesAndNewlines)
      if badge.isEmpty { return sub }
      if sub.isEmpty { return badge }
      if sub.hasPrefix(badge) { return sub }
      return "\(badge) · \(sub)"
    }()

    return HStack(alignment: .center, spacing: 10) {
      VStack(alignment: .leading, spacing: 4) {
        Text(model.title)
          .font(.system(size: isLandscape ? 18 : 20, weight: .bold))
          .foregroundColor(.white)
          .lineLimit(1)
          .minimumScaleFactor(0.76)

        Button {
          if let url = model.creditUrl, !url.isEmpty {
            model.onOpenCreditUrl?(url)
          }
        } label: {
          HStack(spacing: 5) {
            if model.isSavedOffline {
              Image(systemName: "arrow.down.circle.fill")
                .font(.system(size: 11.5, weight: .medium))
                .foregroundColor(.white.opacity(0.46))
            }
            Text(displaySubtitle)
              .font(.system(size: isLandscape ? 13 : 14.5, weight: .regular))
              .foregroundColor(.white.opacity(0.54))
              .lineLimit(1)
          }
        }
        .buttonStyle(.plain)
        .disabled(model.creditUrl == nil || (model.creditUrl?.isEmpty ?? true))
      }

      Spacer(minLength: 6)

      // 3 calm, rimless Dwell circles: Favorite · Share · Up Next Queue
      HStack(spacing: 8) {
        Button {
          if model.isFavorite {
            PlayerHaptics.light()
          } else {
            PlayerHaptics.medium()
          }
          model.onToggleFavorite?()
        } label: {
          Image(systemName: model.isFavorite ? "bookmark.fill" : "bookmark")
            .font(.system(size: 14.5, weight: .regular))
            .foregroundColor(model.isFavorite ? .white.opacity(0.95) : .white.opacity(0.60))
            .playerBounceSymbol(value: model.isFavorite)
            .frame(width: 34, height: 34)
            .playerSoftCircle(active: model.isFavorite)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.favorite)

        Button {
          PlayerHaptics.light()
          model.onShare?()
        } label: {
          Image(systemName: "square.and.arrow.up")
            .font(.system(size: 14.5, weight: .regular))
            .foregroundColor(.white.opacity(0.60))
            .frame(width: 34, height: 34)
            .playerSoftCircle()
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.share)

        Button {
          PlayerHaptics.light()
          showQueueSheet = true
        } label: {
          Image(systemName: "list.bullet")
            .font(.system(size: 14.5, weight: .regular))
            .foregroundColor(.white.opacity(0.60))
            .frame(width: 34, height: 34)
            .playerSoftCircle()
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.queueTitle)
      }
    }
  }

  // MARK: - Transport Controls Row (Dwell-Aligned: 1× · Prev · Pure White Play · Next · Shuffle)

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

  private func centeredActionPillsRow() -> some View {
    HStack(spacing: 10) {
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
                .font(.system(size: 14, weight: .regular))
                .foregroundColor(.white.opacity(model.myReaction == 1 ? 0.96 : 0.84))
                .playerBounceSymbol(value: model.myReaction == 1)
            }
            if model.likesCount > 0 {
              Text("\(model.likesCount)")
                .font(.system(size: 13.5, weight: model.myReaction == 1 ? .semibold : .medium).monospacedDigit())
                .foregroundColor(.white.opacity(0.90))
            }
          }
          .padding(.leading, 14)
          .padding(.trailing, 11)
          .frame(height: 36)
          .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(model.labels.like)

        Rectangle()
          .fill(Color.white.opacity(0.15))
          .frame(width: 0.75, height: 15)

        Button {
          PlayerHaptics.light()
          model.onReact?(-1)
        } label: {
          HStack(spacing: 4) {
            Image(systemName: model.myReaction == -1 ? "hand.thumbsdown.fill" : "hand.thumbsdown")
              .font(.system(size: 14, weight: .regular))
              .foregroundColor(.white.opacity(model.myReaction == -1 ? 0.96 : 0.74))
            if model.isAdmin && model.dislikesCount > 0 {
              Text("\(model.dislikesCount)")
                .font(.system(size: 12, weight: .semibold).monospacedDigit())
                .foregroundColor(kSoftCoral)
            }
          }
          .padding(.leading, 11)
          .padding(.trailing, 14)
          .frame(height: 36)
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
        HStack(spacing: 6) {
          Image(systemName: "text.badge.plus")
            .font(.system(size: 14, weight: .regular))
            .foregroundColor(.white.opacity(0.84))
          Text(model.labels.playlistShort)
            .font(.system(size: 13.5, weight: .medium))
            .foregroundColor(.white.opacity(0.90))
            .lineLimit(1)
        }
        .padding(.horizontal, 15)
        .frame(height: 36)
        .contentShape(Capsule())
        .playerSoftCapsule()
      }
      .buttonStyle(.plain)

      // 3. Native Apple AirPlay / Bluetooth Speaker Picker Pill
      NativeAirPlayPickerView(label: model.labels.airPlay)
        .frame(width: 44, height: 36)
        .playerSoftCapsule()
    }
    .frame(maxWidth: .infinity, alignment: .center)
  }

  // MARK: - Dwell 4-Column Fixed Bottom Action Dock (Repetir · Comentar · Opciones · Letra)

  private func bottomActionDock(compact: Bool) -> some View {
    let repeatActive = model.repeatMode != "off"
    let sleepActive = model.sleepRemainingLabel != nil && !(model.sleepRemainingLabel?.isEmpty ?? true)
    let iconSize: CGFloat = compact ? 18 : 21
    let labelSize: CGFloat = compact ? 10 : 11

    return HStack(spacing: 0) {
      // 1. Repeat
      Button {
        PlayerHaptics.light()
        model.onCycleRepeat?()
      } label: {
        dockItemContent(
          icon: model.repeatMode == "one" ? "repeat.1" : "repeat",
          label: model.repeatMode == "one" ? model.labels.repeatOneShort : model.labels.repeatShort,
          active: repeatActive,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .buttonStyle(.plain)

      // 2. Comments (Comunidad → Himnos)
      Button {
        PlayerHaptics.light()
        model.onOpenComments?()
      } label: {
        dockItemContent(
          icon: "bubble.left.and.text.bubble.right",
          label: model.labels.commentShort,
          active: false,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .buttonStyle(.plain)

      // 3. Options (Native iOS 26 Liquid Glass Menu: Sleep Timer, Projector, Offline)
      Menu {
        Menu {
          Button {
            PlayerHaptics.selection()
            model.onSleepAction?("off")
          } label: {
            HStack {
              Text(model.labels.sleepOff)
              if model.sleepMode == "off" {
                Image(systemName: "checkmark")
              }
            }
          }

          Divider()

          Button {
            PlayerHaptics.selection()
            model.onSleepAction?("end")
          } label: {
            HStack {
              Text(model.labels.sleepEndOfHymn)
              if model.sleepMode == "endOfHymn" {
                Image(systemName: "checkmark")
              }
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
        dockItemContent(
          icon: sleepActive ? "moon.fill" : "slider.horizontal.3",
          label: sleepActive ? (model.sleepRemainingLabel ?? model.labels.optionsShort) : model.labels.optionsShort,
          active: sleepActive,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .accessibilityLabel(model.labels.optionsShort)

      // 4. Read Along / Letra (Exact Dwell column 4)
      Button {
        PlayerHaptics.selection()
        model.onOpenLyrics?()
      } label: {
        dockItemContent(
          icon: "text.quote",
          label: model.labels.readAlongShort,
          active: false,
          iconSize: iconSize,
          labelSize: labelSize
        )
      }
      .buttonStyle(.plain)
    }
  }

  private func dockItemContent(
    icon: String,
    label: String,
    active: Bool,
    iconSize: CGFloat,
    labelSize: CGFloat
  ) -> some View {
    VStack(spacing: 5) {
      Image(systemName: icon)
        .font(.system(size: iconSize, weight: .regular))
        .foregroundColor(active ? kSoftCoral : .white.opacity(0.60))
        .frame(height: iconSize + 3)

      Text(label)
        .font(.system(size: labelSize, weight: active ? .semibold : .regular).monospacedDigit())
        .foregroundColor(active ? kSoftCoral : .white.opacity(0.50))
        .lineLimit(1)
        .minimumScaleFactor(0.85)
    }
    .frame(maxWidth: .infinity)
    .padding(.vertical, 4)
    .contentShape(Rectangle())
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
        guard artworkDragX == 0 else { return }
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
