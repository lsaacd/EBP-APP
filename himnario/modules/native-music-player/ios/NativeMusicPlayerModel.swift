import Foundation
import SwiftUI
import UIKit

internal struct NativePlayerQueueItem: Identifiable, Equatable {
  let id: String
  let number: String
  let title: String
  let subtitle: String
}

internal struct NativePlayerLyricStanza: Identifiable, Equatable {
  let id: String
  let label: String
  let isCoro: Bool
  let text: String
}

internal struct NativePlayerLabels: Equatable {
  var listen: String = "Escuchar"
  var read: String = "Letra"
  var moreOptions: String = "Más opciones"
  var stopAndClose: String = "Detener y cerrar"
  var flip180: String = "Girar 180°"
  var switchToPortrait: String = "Cambiar a vertical"
  var switchToLandscape: String = "Girar a horizontal"
  var tabArtwork: String = "Portada"
  var openFullReader: String = "Abrir lectura"
  var volume: String = "Volumen"
  var queueTitle: String = "En cola"
  var nowPlayingSection: String = "Ahora suena"
  var upNextSection: String = "A continuación"
  var queueCountTemplate: String = "{n} himnos"
  var playlistShort: String = "Lista"
  var commentShort: String = "Comentar"
  var projectShort: String = "Proyectar"
  var repeatShort: String = "Repetir"
  var repeatOneShort: String = "Repetir 1"
  var optionsShort: String = "Opciones"
  var readAlongShort: String = "Letra"
  var savedOffline: String = "Disponible sin conexión"
  var downloadOffline: String = "Audio sin conexión"
  var playbackSpeed: String = "Velocidad"
  var normalSpeed: String = "1×"
  var sleepTimer: String = "Temporizador"
  var sleepShort: String = "Dormir"
  var sleepOff: String = "Desactivar"
  var sleepEndOfHymn: String = "Al terminar este himno"
  var sleepMinutesTemplate: String = "{n} minutos"
  var sleepHour: String = "1 hora"
  var like: String = "Me gusta"
  var dislike: String = "No me gusta"
  var favorite: String = "Favorito"
  var share: String = "Compartir"
  var close: String = "Cerrar"
  var shuffleNextHint: String = "Siguiente aleatorio"
  var audioUnavailable: String = "Audio no disponible"
  var audioError: String = "Error al reproducir audio"
  var openOfflineSettings: String = "Descargar en Ajustes"
  var airPlay: String = "AirPlay"
  var changeCover: String = "Portada del Himnario"
}

internal final class NativeMusicPlayerModel: ObservableObject {
  @Published var visible: Bool = false
  @Published var hymnId: String = ""
  @Published var hymnBadge: String = ""
  @Published var title: String = ""
  @Published var subtitle: String = ""
  @Published var creditUrl: String? = nil
  @Published var queueLabel: String = "Himnario El Buen Pastor"
  @Published var coverUri: String? = nil
  @Published var coverIs3D: Bool = false
  @Published var isDarkMode: Bool = true
  @Published var backdropColors: [String] = []
  @Published var backdropBaseColor: String? = nil

  @Published var isPlaying: Bool = false
  @Published var isLoading: Bool = false
  @Published var audioAvailable: Bool = true
  @Published var playbackError: String? = nil

  @Published var isFavorite: Bool = false
  @Published var isSavedOffline: Bool = false
  @Published var isShuffled: Bool = false
  @Published var repeatMode: String = "off" // "off" | "all" | "one"
  @Published var playbackRate: Double = 1.0

  @Published var myReaction: Int = 0 // -1 | 0 | 1
  @Published var likesCount: Int = 0
  @Published var isAdmin: Bool = false
  @Published var dislikesCount: Int = 0

  @Published var sleepMode: String = "off" // "off" | "endOfHymn" | "deadline"
  @Published var sleepRemainingLabel: String? = nil

  @Published var hasPrev: Bool = false
  @Published var hasNext: Bool = false
  @Published var prevCaption: String? = nil
  @Published var nextCaption: String? = nil

  @Published var positionSec: Double = 0
  @Published var durationSec: Double = 0
  @Published var progressSyncTimestamp: Date = Date()

  @Published var canRotateOrientation: Bool = true
  @Published var hostSafeInsets: EdgeInsets = EdgeInsets()
  @Published var queueItems: [NativePlayerQueueItem] = []
  @Published var lyricsStanzas: [NativePlayerLyricStanza] = []
  @Published var labels: NativePlayerLabels = NativePlayerLabels()

  // Live UI gesture coordination flags read by UIKit ZoomOptions.interactiveDismissShouldBegin
  var isPortraitLyricsOpen: Bool = false
  var isScrubbing: Bool = false
  var isSwipingArtwork: Bool = false

  // Action callbacks wired by NativeMusicPlayerHostView -> Expo EventDispatchers
  var onDismiss: (() -> Void)?
  var onStopAndClose: (() -> Void)?
  var onOpenLyrics: (() -> Void)?
  var onTogglePlayPause: (() -> Void)?
  var onSkipPrev: ((Bool) -> Void)?
  var onSkipNext: ((Bool) -> Void)?
  var onSeek: ((Double) -> Void)?
  var onToggleShuffle: (() -> Void)?
  var onCycleRepeat: (() -> Void)?
  var onToggleFavorite: (() -> Void)?
  var onShare: (() -> Void)?
  var onReact: ((Int) -> Void)?
  var onOpenPlaylist: (() -> Void)?
  var onOpenComments: (() -> Void)?
  var onOpenProjector: (() -> Void)?
  var onOpenCoverPicker: (() -> Void)?
  var onSetPlaybackRate: ((Double) -> Void)?
  var onSleepAction: ((String) -> Void)?
  var onOpenOfflineSettings: (() -> Void)?
  var onFlip180: (() -> Void)?
  var onSwitchPortrait: (() -> Void)?
  var onSwitchLandscape: (() -> Void)?
  var onSelectQueueTrack: ((String) -> Void)?
  var onOpenCreditUrl: ((String) -> Void)?
  var onVisibilityAnimationDone: ((Bool) -> Void)?

  func livePosition(at now: Date) -> Double {
    guard durationSec > 0 else { return 0 }
    if !isPlaying {
      return min(durationSec, max(0, positionSec))
    }
    let elapsed = max(0, now.timeIntervalSince(progressSyncTimestamp)) * max(0.5, playbackRate)
    return min(durationSec, max(0, positionSec + elapsed))
  }
}

internal struct NativeExtractedBackdropPalette {
  let colors: [Color]
  let base: UIColor
}

internal extension UIColor {
  static func ebpHex(_ raw: String?) -> UIColor? {
    guard let raw else { return nil }
    let cleaned = raw.trimmingCharacters(in: .whitespacesAndNewlines)
      .replacingOccurrences(of: "#", with: "")
    guard cleaned.count == 6, let value = UInt32(cleaned, radix: 16) else { return nil }
    let r = CGFloat((value >> 16) & 0xFF) / 255.0
    let g = CGFloat((value >> 8) & 0xFF) / 255.0
    let b = CGFloat(value & 0xFF) / 255.0
    return UIColor(red: r, green: g, blue: b, alpha: 1.0)
  }

  /// Blends a dark cover base hex softly toward warm ivory `#FCF9F2` for Light Mode VC backing.
  static func ebpLightBlended(from raw: String?) -> UIColor {
    let base = ebpHex(raw) ?? UIColor(red: 0.275, green: 0.098, blue: 0.122, alpha: 1.0)
    var r: CGFloat = 0
    var g: CGFloat = 0
    var b: CGFloat = 0
    var a: CGFloat = 1
    base.getRed(&r, green: &g, blue: &b, alpha: &a)
    let mix: CGFloat = 0.78
    return UIColor(
      red: r * (1 - mix) + 0.988 * mix,
      green: g * (1 - mix) + 0.976 * mix,
      blue: b * (1 - mix) + 0.949 * mix,
      alpha: 1.0
    )
  }
}

internal extension Color {
  static func ebpHex(_ raw: String?) -> Color? {
    guard let ui = UIColor.ebpHex(raw) else { return nil }
    return Color(uiColor: ui)
  }
}

internal final class NativeCoverImageCache {
  static let shared = NativeCoverImageCache()
  private var cache: [String: UIImage] = [:]
  private var paletteCache: [String: NativeExtractedBackdropPalette] = [:]
  private let lock = NSLock()

  func image(for uri: String?) -> UIImage? {
    guard let uri, !uri.isEmpty else { return nil }
    lock.lock()
    if let cached = cache[uri] {
      lock.unlock()
      return cached
    }
    lock.unlock()

    var loaded: UIImage?
    if uri.hasPrefix("file://") {
      if let url = URL(string: uri) {
        loaded = UIImage(contentsOfFile: url.path)
      }
      if loaded == nil {
        let stripped = String(uri.dropFirst(7))
        let decodedPath = stripped.removingPercentEncoding ?? stripped
        loaded = UIImage(contentsOfFile: decodedPath)
      }
    } else if uri.hasPrefix("/") {
      loaded = UIImage(contentsOfFile: uri)
    } else if let bundleImg = UIImage(named: uri) {
      loaded = bundleImg
    }

    if let loaded {
      lock.lock()
      cache[uri] = loaded
      lock.unlock()
    }
    return loaded
  }

  func store(_ image: UIImage, for uri: String) {
    lock.lock()
    cache[uri] = image
    paletteCache.removeValue(forKey: uri)
    lock.unlock()
  }

  /// Automatic offscreen dominant-color fallback for any cover without a preset palette.
  /// Ignores transparent pixels (safe for 3D transparent covers) and clamps HSB for AAA legibility.
  func dominantMeshPalette(for uri: String?) -> NativeExtractedBackdropPalette? {
    guard let uri, !uri.isEmpty else { return nil }
    lock.lock()
    if let cached = paletteCache[uri] {
      lock.unlock()
      return cached
    }
    lock.unlock()

    guard let img = image(for: uri), let cgImage = img.cgImage else { return nil }
    let side = 12
    var pixels = [UInt8](repeating: 0, count: side * side * 4)
    let colorSpace = CGColorSpaceCreateDeviceRGB()
    let bitmapInfo = CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue
    guard let ctx = CGContext(
      data: &pixels,
      width: side,
      height: side,
      bitsPerComponent: 8,
      bytesPerRow: side * 4,
      space: colorSpace,
      bitmapInfo: bitmapInfo
    ) else { return nil }

    ctx.interpolationQuality = .medium
    ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: side, height: side))

    var sumR: CGFloat = 0
    var sumG: CGFloat = 0
    var sumB: CGFloat = 0
    var weightSum: CGFloat = 0

    for i in stride(from: 0, to: pixels.count, by: 4) {
      let a = CGFloat(pixels[i + 3]) / 255.0
      guard a > 0.55 else { continue }
      let r = min(1, (CGFloat(pixels[i]) / 255.0) / a)
      let g = min(1, (CGFloat(pixels[i + 1]) / 255.0) / a)
      let b = min(1, (CGFloat(pixels[i + 2]) / 255.0) / a)
      let maxC = max(r, max(g, b))
      let minC = min(r, min(g, b))
      let sat = maxC > 0.001 ? (maxC - minC) / maxC : 0
      // Favor saturated midtones slightly over extreme white lettering or dead black margins
      let w = (maxC > 0.92 && sat < 0.12) ? 0.15 : (0.5 + sat * 1.4)
      sumR += r * w
      sumG += g * w
      sumB += b * w
      weightSum += w
    }

    guard weightSum > 0 else { return nil }
    let avg = UIColor(
      red: sumR / weightSum,
      green: sumG / weightSum,
      blue: sumB / weightSum,
      alpha: 1.0
    )
    var h: CGFloat = 0
    var s: CGFloat = 0
    var b: CGFloat = 0
    var alpha: CGFloat = 1
    avg.getHue(&h, saturation: &s, brightness: &b, alpha: &alpha)

    let clampedSat = min(max(s, 0.05), 0.62)
    let peakBri = min(max(b * 0.55, 0.16), 0.28)
    let midBri = max(0.11, peakBri * 0.78)
    let floorBri = max(0.06, peakBri * 0.44)

    func stop(_ satScale: CGFloat, _ bri: CGFloat) -> Color {
      Color(uiColor: UIColor(
        hue: h,
        saturation: min(0.68, clampedSat * satScale),
        brightness: bri,
        alpha: 1.0
      ))
    }

    let colors: [Color] = [
      stop(1.00, peakBri * 0.94), stop(0.95, peakBri * 1.06), stop(1.02, midBri * 0.96),
      stop(0.98, midBri * 1.02),  stop(0.94, peakBri * 0.98), stop(1.04, midBri * 0.80),
      stop(1.05, floorBri * 1.04), stop(1.00, floorBri * 1.18), stop(1.08, floorBri * 0.88),
    ]
    let base = UIColor(hue: h, saturation: min(0.65, clampedSat), brightness: floorBri, alpha: 1.0)
    let result = NativeExtractedBackdropPalette(colors: colors, base: base)
    lock.lock()
    paletteCache[uri] = result
    lock.unlock()
    return result
  }
}
