import ExpoModulesCore
import UIKit

internal struct NativePlayerQueueRecord: Record {
  @Field var id: String = ""
  @Field var number: String = ""
  @Field var title: String = ""
  @Field var subtitle: String = ""
}

internal struct NativePlayerLyricStanzaRecord: Record {
  @Field var id: String = ""
  @Field var label: String = ""
  @Field var isCoro: Bool = false
  @Field var text: String = ""
}

internal struct NativePlayerLabelsRecord: Record {
  @Field var listen: String = "Escuchar"
  @Field var read: String = "Letra"
  @Field var moreOptions: String = "Más opciones"
  @Field var stopAndClose: String = "Detener y cerrar"
  @Field var flip180: String = "Girar 180°"
  @Field var switchToPortrait: String = "Cambiar a vertical"
  @Field var switchToLandscape: String = "Girar a horizontal"
  @Field var tabArtwork: String = "Portada"
  @Field var openFullReader: String = "Abrir lectura"
  @Field var volume: String = "Volumen"
  @Field var queueTitle: String = "En cola"
  @Field var nowPlayingSection: String = "Ahora suena"
  @Field var upNextSection: String = "A continuación"
  @Field var queueCountTemplate: String = "{n} himnos"
  @Field var playlistShort: String = "Lista"
  @Field var commentShort: String = "Comentar"
  @Field var projectShort: String = "Proyectar"
  @Field var repeatShort: String = "Repetir"
  @Field var repeatOneShort: String = "Repetir 1"
  @Field var optionsShort: String = "Opciones"
  @Field var readAlongShort: String = "Letra"
  @Field var savedOffline: String = "Disponible sin conexión"
  @Field var downloadOffline: String = "Audio sin conexión"
  @Field var playbackSpeed: String = "Velocidad"
  @Field var normalSpeed: String = "1×"
  @Field var sleepTimer: String = "Temporizador"
  @Field var sleepShort: String = "Dormir"
  @Field var sleepOff: String = "Desactivar"
  @Field var sleepEndOfHymn: String = "Al terminar este himno"
  @Field var sleepMinutesTemplate: String = "{n} minutos"
  @Field var sleepHour: String = "1 hora"
  @Field var like: String = "Me gusta"
  @Field var dislike: String = "No me gusta"
  @Field var favorite: String = "Favorito"
  @Field var share: String = "Compartir"
  @Field var close: String = "Cerrar"
  @Field var shuffleNextHint: String = "Siguiente aleatorio"
  @Field var audioUnavailable: String = "Audio no disponible"
  @Field var audioError: String = "Error al reproducir audio"
  @Field var openOfflineSettings: String = "Descargar en Ajustes"
  @Field var airPlay: String = "AirPlay"
  @Field var changeCover: String = "Portada del Himnario"
}

public final class NativeMusicPlayerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NativeMusicPlayer")

    View(NativeMusicPlayerHostView.self) {
      Events(
        "onDismiss",
        "onStopAndClose",
        "onOpenLyrics",
        "onTogglePlayPause",
        "onSkipPrev",
        "onSkipNext",
        "onSeek",
        "onToggleShuffle",
        "onCycleRepeat",
        "onToggleFavorite",
        "onShare",
        "onReact",
        "onOpenPlaylist",
        "onOpenComments",
        "onOpenProjector",
        "onOpenCoverPicker",
        "onSetPlaybackRate",
        "onSleepAction",
        "onOpenOfflineSettings",
        "onFlip180",
        "onSwitchPortrait",
        "onSwitchLandscape",
        "onSelectQueueTrack",
        "onOpenCreditUrl"
      )

      Prop("visible") { (view: NativeMusicPlayerHostView, visible: Bool) in
        view.setVisible(visible)
      }

      Prop("hymnId") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.hymnId = value ?? ""
      }

      Prop("hymnBadge") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.hymnBadge = value ?? ""
      }

      Prop("title") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.title = value ?? ""
      }

      Prop("subtitle") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.subtitle = value ?? ""
      }

      Prop("creditUrl") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.creditUrl = value
      }

      Prop("queueLabel") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.queueLabel = value ?? "Himnario El Buen Pastor"
      }

      Prop("coverUri") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.coverUri = value
      }

      Prop("coverIs3D") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.coverIs3D = value
      }

      Prop("isDarkMode") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.setIsDarkMode(value)
      }

      Prop("backdropColors") { (view: NativeMusicPlayerHostView, value: [String]?) in
        view.model.backdropColors = value ?? []
      }

      Prop("backdropBaseColor") { (view: NativeMusicPlayerHostView, value: String?) in
        view.setBackdropBaseColor(value)
      }

      Prop("isPlaying") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.isPlaying = value
      }

      Prop("isLoading") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.isLoading = value
      }

      Prop("audioAvailable") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.audioAvailable = value
      }

      Prop("playbackError") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.playbackError = value
      }

      Prop("isFavorite") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.isFavorite = value
      }

      Prop("isSavedOffline") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.isSavedOffline = value
      }

      Prop("isShuffled") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.isShuffled = value
      }

      Prop("repeatMode") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.repeatMode = value ?? "off"
      }

      Prop("playbackRate") { (view: NativeMusicPlayerHostView, value: Double) in
        view.model.playbackRate = value > 0 ? value : 1.0
      }

      Prop("myReaction") { (view: NativeMusicPlayerHostView, value: Int) in
        view.model.myReaction = value
      }

      Prop("likesCount") { (view: NativeMusicPlayerHostView, value: Int) in
        view.model.likesCount = max(0, value)
      }

      Prop("isAdmin") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.isAdmin = value
      }

      Prop("dislikesCount") { (view: NativeMusicPlayerHostView, value: Int) in
        view.model.dislikesCount = max(0, value)
      }

      Prop("sleepMode") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.sleepMode = value ?? "off"
      }

      Prop("sleepRemainingLabel") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.sleepRemainingLabel = value
      }

      Prop("hasPrev") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.hasPrev = value
      }

      Prop("hasNext") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.hasNext = value
      }

      Prop("prevCaption") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.prevCaption = value
      }

      Prop("nextCaption") { (view: NativeMusicPlayerHostView, value: String?) in
        view.model.nextCaption = value
      }

      Prop("positionSec") { (view: NativeMusicPlayerHostView, value: Double) in
        view.model.positionSec = max(0, value)
        view.model.progressSyncTimestamp = Date()
      }

      Prop("durationSec") { (view: NativeMusicPlayerHostView, value: Double) in
        view.model.durationSec = max(0, value)
      }

      Prop("canRotateOrientation") { (view: NativeMusicPlayerHostView, value: Bool) in
        view.model.canRotateOrientation = value
      }

      Prop("queueItems") { (view: NativeMusicPlayerHostView, records: [NativePlayerQueueRecord]) in
        view.model.queueItems = records.map {
          NativePlayerQueueItem(
            id: $0.id,
            number: $0.number,
            title: $0.title,
            subtitle: $0.subtitle
          )
        }
      }

      Prop("lyricsStanzas") { (view: NativeMusicPlayerHostView, records: [NativePlayerLyricStanzaRecord]) in
        view.model.lyricsStanzas = records.map {
          NativePlayerLyricStanza(
            id: $0.id,
            label: $0.label,
            isCoro: $0.isCoro,
            text: $0.text
          )
        }
      }

      Prop("labels") { (view: NativeMusicPlayerHostView, rec: NativePlayerLabelsRecord?) in
        guard let rec else { return }
        view.model.labels = NativePlayerLabels(
          listen: rec.listen,
          read: rec.read,
          moreOptions: rec.moreOptions,
          stopAndClose: rec.stopAndClose,
          flip180: rec.flip180,
          switchToPortrait: rec.switchToPortrait,
          switchToLandscape: rec.switchToLandscape,
          tabArtwork: rec.tabArtwork,
          openFullReader: rec.openFullReader,
          volume: rec.volume,
          queueTitle: rec.queueTitle,
          nowPlayingSection: rec.nowPlayingSection,
          upNextSection: rec.upNextSection,
          queueCountTemplate: rec.queueCountTemplate,
          playlistShort: rec.playlistShort,
          commentShort: rec.commentShort,
          projectShort: rec.projectShort,
          repeatShort: rec.repeatShort,
          repeatOneShort: rec.repeatOneShort,
          optionsShort: rec.optionsShort,
          readAlongShort: rec.readAlongShort,
          savedOffline: rec.savedOffline,
          downloadOffline: rec.downloadOffline,
          playbackSpeed: rec.playbackSpeed,
          normalSpeed: rec.normalSpeed,
          sleepTimer: rec.sleepTimer,
          sleepShort: rec.sleepShort,
          sleepOff: rec.sleepOff,
          sleepEndOfHymn: rec.sleepEndOfHymn,
          sleepMinutesTemplate: rec.sleepMinutesTemplate,
          sleepHour: rec.sleepHour,
          like: rec.like,
          dislike: rec.dislike,
          favorite: rec.favorite,
          share: rec.share,
          close: rec.close,
          shuffleNextHint: rec.shuffleNextHint,
          audioUnavailable: rec.audioUnavailable,
          audioError: rec.audioError,
          openOfflineSettings: rec.openOfflineSettings,
          airPlay: rec.airPlay,
          changeCover: rec.changeCover
        )
      }
    }

    View(NativeMusicPlayerZoomSourceView.self) {
      Events("onSwipeUp")

      Prop("active") { (view: NativeMusicPlayerZoomSourceView, active: Bool) in
        view.isPrimarySource = active
        if active && view.window != nil {
          NativeMusicPlayerZoomSourceRegistry.shared.register(view)
        }
      }

      Prop("cornerRadius") { (view: NativeMusicPlayerZoomSourceView, radius: Double) in
        view.capsuleRadius = CGFloat(max(0, radius))
        view.setNeedsLayout()
      }

      Prop("swipeUpEnabled") { (view: NativeMusicPlayerZoomSourceView, enabled: Bool) in
        view.swipeUpEnabled = enabled
      }
    }
  }
}
