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

internal final class NativeCoverImageCache {
  static let shared = NativeCoverImageCache()
  private var cache: [String: UIImage] = [:]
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
    lock.unlock()
  }
}
