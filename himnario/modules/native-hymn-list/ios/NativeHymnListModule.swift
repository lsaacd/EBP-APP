import ExpoModulesCore
import UIKit

internal struct NativeHymnItemRecord: Record {
  @Field var id: String = ""
  @Field var kind: String = "hymn"
  @Field var number: String = ""
  @Field var title: String = ""
  @Field var subtitle: String = ""
  @Field var pillLabel: String = ""
  @Field var hasAudio: Bool = false
}

internal struct NativePlaylistRecord: Record {
  @Field var id: String = ""
  @Field var name: String = ""
  @Field var hymnIds: [String] = []
}

internal struct NativeMenuLabelsRecord: Record {
  @Field var play: String = "Reproducir"
  @Field var saveFavorite: String = "Guardar en favoritos"
  @Field var removeFavorite: String = "Quitar de favoritos"
  @Field var addToPlaylist: String = "Añadir a lista"
  @Field var share: String = "Compartir"
}

public final class NativeHymnListModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NativeHymnList")

    View(NativeHymnListView.self) {
      Events(
        "onSelectHymn",
        "onMenuAction",
        "onHeaderScroll"
      )

      Prop("mode") { (view: NativeHymnListView, mode: String?) in
        view.setMode(mode ?? "catalog")
      }

      Prop("items") { (view: NativeHymnListView, items: [NativeHymnItemRecord]) in
        view.setItems(items)
      }

      Prop("favoriteIds") { (view: NativeHymnListView, ids: [String]) in
        view.setFavoriteIds(ids)
      }

      Prop("playlists") { (view: NativeHymnListView, playlists: [NativePlaylistRecord]) in
        view.setPlaylists(playlists)
      }

      Prop("menuLabels") { (view: NativeHymnListView, labels: NativeMenuLabelsRecord?) in
        if let labels {
          view.setMenuLabels(labels)
        }
      }

      Prop("rowHeight") { (view: NativeHymnListView, height: Double) in
        view.setRowHeight(CGFloat(height))
      }

      Prop("fontScale") { (view: NativeHymnListView, scale: Double) in
        view.setFontScale(CGFloat(scale))
      }

      Prop("topInset") { (view: NativeHymnListView, inset: Double) in
        view.setTopInset(CGFloat(inset))
      }

      Prop("bottomInset") { (view: NativeHymnListView, inset: Double) in
        view.setBottomInset(CGFloat(inset))
      }

      Prop("scrubberTopInset") { (view: NativeHymnListView, inset: Double?) in
        view.setScrubberTopInset(inset.map { CGFloat($0) })
      }

      Prop("scrubberBottomInset") { (view: NativeHymnListView, inset: Double) in
        view.setScrubberBottomInset(CGFloat(inset))
      }

      Prop("showScrubber") { (view: NativeHymnListView, show: Bool) in
        view.setShowScrubber(show)
      }

      Prop("isDarkMode") { (view: NativeHymnListView, isDark: Bool) in
        view.setIsDarkMode(isDark)
      }

      Prop("primaryColor") { (view: NativeHymnListView, color: UIColor?) in
        if let color {
          view.setPrimaryColor(color)
        }
      }

      Prop("onPrimaryColor") { (view: NativeHymnListView, color: UIColor?) in
        if let color {
          view.setOnPrimaryColor(color)
        }
      }

      Prop("onSurfaceColor") { (view: NativeHymnListView, color: UIColor?) in
        if let color {
          view.setOnSurfaceColor(color)
        }
      }

      Prop("onSurfaceVariantColor") { (view: NativeHymnListView, color: UIColor?) in
        if let color {
          view.setOnSurfaceVariantColor(color)
        }
      }

      Prop("dividerColor") { (view: NativeHymnListView, color: UIColor?) in
        if let color {
          view.setDividerColor(color)
        }
      }

      Prop("outlineColor") { (view: NativeHymnListView, color: UIColor?) in
        if let color {
          view.setOutlineColor(color)
        }
      }

      Prop("indexLetterColor") { (view: NativeHymnListView, color: UIColor?) in
        if let color {
          view.setIndexLetterColor(color)
        }
      }

      Prop("indexDotColor") { (view: NativeHymnListView, color: UIColor?) in
        if let color {
          view.setIndexDotColor(color)
        }
      }

      Prop("footerQuoteText") { (view: NativeHymnListView, text: String?) in
        view.setFooterQuoteText(text ?? "")
      }

      Prop("footerQuoteAuthor") { (view: NativeHymnListView, text: String?) in
        view.setFooterQuoteAuthor(text ?? "")
      }

      OnViewDidUpdateProps { view in
        view.applyPendingUpdates()
      }

      AsyncFunction("scrollToTop") { (view: NativeHymnListView, animated: Bool) in
        view.scrollToTop(animated: animated)
      }
    }
  }
}
