import CoreText
import ExpoModulesCore
import UIKit

internal struct HymnRowModel: Equatable {
  let id: String
  let number: String
  let title: String
  let subtitle: String
  let pillLabel: String
  let hasAudio: Bool
}

internal struct PlaylistRowModel: Equatable {
  let id: String
  let name: String
  let hymnIdSet: Set<String>
}

internal struct MenuLabelsModel: Equatable {
  let play: String
  let saveFavorite: String
  let removeFavorite: String
  let addToPlaylist: String
  let share: String
}

// MARK: - Synchronous 120Hz Right-Edge Scrubber Track Control

private final class HymnScrubberTrackControl: UIControl {
  var onScrub: ((_ fraction: CGFloat, _ isBeginning: Bool, _ isEnding: Bool) -> Void)?

  private func fraction(for touch: UITouch) -> CGFloat {
    let h = max(1, bounds.height)
    let y = touch.location(in: self).y
    return min(1, max(0, y / h))
  }

  override func beginTracking(_ touch: UITouch, with event: UIEvent?) -> Bool {
    onScrub?(fraction(for: touch), true, false)
    return true
  }

  override func continueTracking(_ touch: UITouch, with event: UIEvent?) -> Bool {
    onScrub?(fraction(for: touch), false, false)
    return true
  }

  override func endTracking(_ touch: UITouch?, with event: UIEvent?) {
    if let touch {
      onScrub?(fraction(for: touch), false, true)
    } else {
      onScrub?(0, false, true)
    }
  }

  override func cancelTracking(with event: UIEvent?) {
    onScrub?(0, false, true)
  }
}

// MARK: - Recycled Native UITableViewCell (~12 instances in RAM for all 637 hymns)

private final class HymnTableViewCell: UITableViewCell {
  static let reuseId = "EBPNativeHymnCell"

  private let numberLabel = UILabel()
  private let titleLabel = UILabel()
  private let subtitleLabel = UILabel()
  private let textStack = UIStackView()
  private let dividerView = UIView()
  private var numberWidthConstraint: NSLayoutConstraint?

  override init(style: UITableViewCell.CellStyle, reuseIdentifier: String?) {
    super.init(style: style, reuseIdentifier: reuseIdentifier)
    setupViews()
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  private func setupViews() {
    backgroundColor = .clear
    contentView.backgroundColor = .clear
    selectionStyle = .none

    numberLabel.translatesAutoresizingMaskIntoConstraints = false
    numberLabel.numberOfLines = 1
    numberLabel.adjustsFontSizeToFitWidth = true
    numberLabel.minimumScaleFactor = 0.6
    numberLabel.baselineAdjustment = .alignCenters
    numberLabel.setContentHuggingPriority(.required, for: .horizontal)
    numberLabel.setContentCompressionResistancePriority(.required, for: .horizontal)

    titleLabel.numberOfLines = 1
    titleLabel.adjustsFontSizeToFitWidth = true
    titleLabel.minimumScaleFactor = 0.81
    titleLabel.lineBreakMode = .byTruncatingTail
    titleLabel.baselineAdjustment = .alignCenters

    subtitleLabel.numberOfLines = 1
    subtitleLabel.lineBreakMode = .byTruncatingTail

    textStack.translatesAutoresizingMaskIntoConstraints = false
    textStack.axis = .vertical
    textStack.alignment = .fill
    textStack.distribution = .fill
    textStack.spacing = 3
    textStack.addArrangedSubview(titleLabel)
    textStack.addArrangedSubview(subtitleLabel)

    dividerView.translatesAutoresizingMaskIntoConstraints = false

    contentView.addSubview(numberLabel)
    contentView.addSubview(textStack)
    contentView.addSubview(dividerView)

    let numWidth = numberLabel.widthAnchor.constraint(equalToConstant: 46)
    numberWidthConstraint = numWidth

    NSLayoutConstraint.activate([
      numberLabel.leadingAnchor.constraint(equalTo: contentView.leadingAnchor, constant: 26),
      numberLabel.centerYAnchor.constraint(equalTo: contentView.centerYAnchor),
      numWidth,

      textStack.leadingAnchor.constraint(equalTo: numberLabel.trailingAnchor, constant: 14),
      textStack.trailingAnchor.constraint(equalTo: contentView.trailingAnchor, constant: -54),
      textStack.centerYAnchor.constraint(equalTo: contentView.centerYAnchor),

      dividerView.leadingAnchor.constraint(equalTo: contentView.leadingAnchor, constant: 16),
      dividerView.trailingAnchor.constraint(equalTo: contentView.trailingAnchor, constant: -28),
      dividerView.bottomAnchor.constraint(equalTo: contentView.bottomAnchor),
      dividerView.heightAnchor.constraint(equalToConstant: 1.0),
    ])
  }

  override func setHighlighted(_ highlighted: Bool, animated: Bool) {
    super.setHighlighted(highlighted, animated: animated)
    let targetAlpha: CGFloat = highlighted ? 0.72 : 1.0
    if animated {
      UIView.animate(withDuration: 0.12) {
        self.contentView.alpha = targetAlpha
      }
    } else {
      contentView.alpha = targetAlpha
    }
  }

  func configure(
    item: HymnRowModel,
    numberFont: UIFont,
    titleFont: UIFont,
    subtitleFont: UIFont,
    numberWidth: CGFloat,
    primaryColor: UIColor,
    onSurfaceColor: UIColor,
    subtitleColor: UIColor,
    dividerColor: UIColor
  ) {
    numberLabel.font = numberFont
    numberLabel.textColor = primaryColor
    numberLabel.text = item.number
    if numberWidthConstraint?.constant != numberWidth {
      numberWidthConstraint?.constant = numberWidth
    }

    titleLabel.font = titleFont
    titleLabel.textColor = onSurfaceColor
    titleLabel.text = item.title

    let upper = item.subtitle.uppercased()
    if upper.isEmpty {
      subtitleLabel.attributedText = nil
      subtitleLabel.text = ""
    } else {
      subtitleLabel.attributedText = NSAttributedString(
        string: upper,
        attributes: [
          .font: subtitleFont,
          .foregroundColor: subtitleColor,
          .kern: 1.4,
        ]
      )
    }

    dividerView.backgroundColor = dividerColor
    accessibilityLabel = "\(item.number). \(item.title). \(item.subtitle)"
  }
}

// MARK: - Main Native UITableView ExpoView

public final class NativeHymnListView: ExpoView, UITableViewDataSource, UITableViewDelegate {
  let onSelectHymn = EventDispatcher()
  let onMenuAction = EventDispatcher()
  let onHeaderScroll = EventDispatcher()

  private let tableView = UITableView(frame: .zero, style: .plain)
  private let impactFeedback = UIImpactFeedbackGenerator(style: .light)
  private let selectionFeedback = UISelectionFeedbackGenerator()

  // Right-edge 120Hz native scrubber
  private let scrubberContainer = UIView()
  private let scrubberTrackControl = HymnScrubberTrackControl()
  private let scrubberTrackLine = UIView()
  private let scrubberActiveLine = UIView()
  private let scrubberPillEffectView = UIVisualEffectView()
  private let scrubberPillLabel = UILabel()
  private var scrubberActiveHeightConstraint: NSLayoutConstraint?
  private var scrubberBottomConstraint: NSLayoutConstraint?
  private var scrubberFadeWorkItem: DispatchWorkItem?
  private var isScrubbing = false
  private var lastScrubFraction: CGFloat = 0
  private var lastScrubIndex: Int = 0
  private var isPillGlassInstalled = false

  // Data & state
  private var items: [HymnRowModel] = []
  private var favoriteIdSet: Set<String> = []
  private var playlists: [PlaylistRowModel] = []
  private var menuLabels = MenuLabelsModel(
    play: "Reproducir",
    saveFavorite: "Guardar en favoritos",
    removeFavorite: "Quitar de favoritos",
    addToPlaylist: "Añadir a lista",
    share: "Compartir"
  )

  // Layout & theme properties
  private var rowHeight: CGFloat = 76
  private var fontScale: CGFloat = 1.0
  private var topInset: CGFloat = 64
  private var bottomInset: CGFloat = 96
  private var scrubberBottomInset: CGFloat = 96
  private var showScrubber: Bool = true
  private var isDarkMode: Bool = false
  private var primaryColor: UIColor = UIColor(red: 0.431, green: 0.086, blue: 0.098, alpha: 1)
  private var onSurfaceColor: UIColor = .label
  private var onSurfaceVariantColor: UIColor = .secondaryLabel
  private var dividerColor: UIColor = UIColor.separator.withAlphaComponent(0.12)
  private var outlineColor: UIColor = .tertiaryLabel
  private var footerQuoteText: String = ""
  private var footerQuoteAuthor: String = ""

  // Cached fonts (rebuilt only when fontScale changes)
  private var cachedNumberFont: UIFont = NativeHymnListView.makeSerifFont(size: 22, weight: .bold, italic: false, tabular: true)
  private var cachedTitleFont: UIFont = NativeHymnListView.makeSerifFont(size: 18.5, weight: .regular, italic: true, tabular: false)
  private var cachedSubtitleFont: UIFont = UIFont.systemFont(ofSize: 11.5, weight: .regular)
  private var cachedNumberWidth: CGFloat = 46

  // Dirty flags batched in OnViewDidUpdateProps
  private var needsReloadData = false
  private var needsVisualRefresh = false
  private var needsFooterRefresh = false
  private var needsInsetsRefresh = false
  private var hasAppliedInitialOffset = false
  private var lastFooterWidth: CGFloat = 0
  private var lastSelectTimestamp: TimeInterval = 0
  private var lastSentHeaderY: CGFloat = -1

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    setupTableView()
    setupScrubber()
    rebuildFonts()
  }

  deinit {
    scrubberFadeWorkItem?.cancel()
  }

  // MARK: - Setup

  private func setupTableView() {
    backgroundColor = .clear
    clipsToBounds = true

    tableView.backgroundColor = .clear
    tableView.separatorStyle = .none
    tableView.showsVerticalScrollIndicator = false
    tableView.showsHorizontalScrollIndicator = false
    tableView.keyboardDismissMode = .onDrag
    tableView.contentInsetAdjustmentBehavior = .never
    tableView.rowHeight = rowHeight
    tableView.estimatedRowHeight = rowHeight
    tableView.sectionHeaderHeight = 0
    tableView.sectionFooterHeight = 0
    if #available(iOS 15.0, *) {
      tableView.sectionHeaderTopPadding = 0
    }
    tableView.dataSource = self
    tableView.delegate = self
    tableView.register(HymnTableViewCell.self, forCellReuseIdentifier: HymnTableViewCell.reuseId)

    addSubview(tableView)
  }

  private func setupScrubber() {
    scrubberContainer.translatesAutoresizingMaskIntoConstraints = false
    scrubberContainer.backgroundColor = .clear
    scrubberContainer.alpha = 0.35

    scrubberTrackControl.translatesAutoresizingMaskIntoConstraints = false
    scrubberTrackControl.backgroundColor = .clear
    scrubberTrackControl.onScrub = { [weak self] fraction, isBeginning, isEnding in
      self?.handleScrub(fraction: fraction, isBeginning: isBeginning, isEnding: isEnding)
    }

    scrubberTrackLine.translatesAutoresizingMaskIntoConstraints = false
    scrubberTrackLine.isUserInteractionEnabled = false
    scrubberTrackLine.layer.cornerRadius = 3

    scrubberActiveLine.translatesAutoresizingMaskIntoConstraints = false
    scrubberActiveLine.isUserInteractionEnabled = false
    scrubberActiveLine.layer.cornerRadius = 3

    scrubberPillEffectView.translatesAutoresizingMaskIntoConstraints = false
    scrubberPillEffectView.clipsToBounds = true
    scrubberPillEffectView.layer.cornerRadius = 11
    scrubberPillEffectView.layer.borderWidth = 1.0 / UIScreen.main.scale
    scrubberPillEffectView.isUserInteractionEnabled = false

    scrubberPillLabel.translatesAutoresizingMaskIntoConstraints = false
    scrubberPillLabel.font = UIFont.systemFont(ofSize: 10, weight: .bold)
    scrubberPillLabel.textAlignment = .center
    scrubberPillLabel.numberOfLines = 1
    scrubberPillLabel.adjustsFontSizeToFitWidth = true
    scrubberPillLabel.minimumScaleFactor = 0.78

    scrubberPillEffectView.contentView.addSubview(scrubberPillLabel)
    scrubberTrackControl.addSubview(scrubberTrackLine)
    scrubberTrackControl.addSubview(scrubberActiveLine)
    scrubberContainer.addSubview(scrubberTrackControl)
    scrubberContainer.addSubview(scrubberPillEffectView)
    addSubview(scrubberContainer)

    let activeHeight = scrubberActiveLine.heightAnchor.constraint(equalToConstant: 12)
    scrubberActiveHeightConstraint = activeHeight
    let bottomConstraint = scrubberContainer.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -scrubberBottomInset)
    scrubberBottomConstraint = bottomConstraint

    NSLayoutConstraint.activate([
      scrubberContainer.topAnchor.constraint(equalTo: topAnchor, constant: 58),
      scrubberContainer.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -2),
      scrubberContainer.widthAnchor.constraint(equalToConstant: 54),
      bottomConstraint,

      scrubberTrackControl.topAnchor.constraint(equalTo: scrubberContainer.topAnchor),
      scrubberTrackControl.leadingAnchor.constraint(equalTo: scrubberContainer.leadingAnchor),
      scrubberTrackControl.trailingAnchor.constraint(equalTo: scrubberContainer.trailingAnchor),
      scrubberTrackControl.bottomAnchor.constraint(equalTo: scrubberPillEffectView.topAnchor, constant: -8),

      scrubberTrackLine.centerXAnchor.constraint(equalTo: scrubberTrackControl.centerXAnchor),
      scrubberTrackLine.topAnchor.constraint(equalTo: scrubberTrackControl.topAnchor),
      scrubberTrackLine.bottomAnchor.constraint(equalTo: scrubberTrackControl.bottomAnchor),
      scrubberTrackLine.widthAnchor.constraint(equalToConstant: 6),

      scrubberActiveLine.centerXAnchor.constraint(equalTo: scrubberTrackControl.centerXAnchor),
      scrubberActiveLine.topAnchor.constraint(equalTo: scrubberTrackControl.topAnchor),
      scrubberActiveLine.widthAnchor.constraint(equalToConstant: 6),
      activeHeight,

      scrubberPillEffectView.centerXAnchor.constraint(equalTo: scrubberContainer.centerXAnchor),
      scrubberPillEffectView.bottomAnchor.constraint(equalTo: scrubberContainer.bottomAnchor),
      scrubberPillEffectView.widthAnchor.constraint(greaterThanOrEqualToConstant: 50),
      scrubberPillEffectView.heightAnchor.constraint(equalToConstant: 22),

      scrubberPillLabel.leadingAnchor.constraint(equalTo: scrubberPillEffectView.contentView.leadingAnchor, constant: 6),
      scrubberPillLabel.trailingAnchor.constraint(equalTo: scrubberPillEffectView.contentView.trailingAnchor, constant: -6),
      scrubberPillLabel.centerYAnchor.constraint(equalTo: scrubberPillEffectView.contentView.centerYAnchor),
    ])

    applyScrubberTheme()
  }

  private func installPillGlassIfNeeded() {
    guard !isPillGlassInstalled, window != nil else { return }
    isPillGlassInstalled = true
    applyPillGlassEffect()
  }

  private func applyPillGlassEffect() {
    #if compiler(>=6.2)
    if #available(iOS 26.0, *),
       let glassClass = NSClassFromString("UIGlassEffect") as? NSObject.Type,
       glassClass.responds(to: Selector(("effectWithStyle:"))) {
      scrubberPillEffectView.effect = UIVisualEffect()
      let effect = UIGlassEffect(style: .regular)
      effect.isInteractive = true
      scrubberPillEffectView.overrideUserInterfaceStyle = isDarkMode ? .dark : .light
      scrubberPillEffectView.effect = effect
      scrubberPillEffectView.layer.borderColor = UIColor.white.withAlphaComponent(isDarkMode ? 0.20 : 0.35).cgColor
      return
    }
    #endif
    let blurStyle: UIBlurEffect.Style = isDarkMode ? .systemChromeMaterialDark : .systemChromeMaterialLight
    scrubberPillEffectView.effect = UIBlurEffect(style: blurStyle)
    scrubberPillEffectView.layer.borderColor = (isDarkMode ? UIColor.white : UIColor.black).withAlphaComponent(0.14).cgColor
  }

  public override func willMove(toWindow newWindow: UIWindow?) {
    super.willMove(toWindow: newWindow)
    if newWindow == nil {
      scrubberPillEffectView.effect = UIVisualEffect()
    }
  }

  private func applyScrubberTheme() {
    let dark = isDarkMode
    let accent = dark ? UIColor.white : UIColor(red: 0.431, green: 0.086, blue: 0.098, alpha: 1)
    scrubberTrackLine.backgroundColor = accent.withAlphaComponent(0.14)
    scrubberActiveLine.backgroundColor = accent
    scrubberPillLabel.textColor = accent
    if isPillGlassInstalled {
      applyPillGlassEffect()
    }
  }

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      isPillGlassInstalled = false
    } else {
      setNeedsLayout()
    }
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    if tableView.frame != bounds {
      tableView.frame = bounds
    }
    installPillGlassIfNeeded()
    if bounds.width > 0 && abs(bounds.width - lastFooterWidth) > 0.5 {
      lastFooterWidth = bounds.width
      rebuildFooterView()
    }
    updateScrubberBarGeometry(fraction: lastScrubFraction)
  }

  // MARK: - Prop Setters (Batched via OnViewDidUpdateProps)

  func setItems(_ records: [NativeHymnItemRecord]) {
    let next = records.map {
      HymnRowModel(
        id: $0.id,
        number: $0.number,
        title: $0.title,
        subtitle: $0.subtitle,
        pillLabel: $0.pillLabel,
        hasAudio: $0.hasAudio
      )
    }
    if next != items {
      items = next
      needsReloadData = true
    }
  }

  func setFavoriteIds(_ ids: [String]) {
    favoriteIdSet = Set(ids)
  }

  func setPlaylists(_ records: [NativePlaylistRecord]) {
    playlists = records.map {
      PlaylistRowModel(id: $0.id, name: $0.name, hymnIdSet: Set($0.hymnIds))
    }
  }

  func setMenuLabels(_ labels: NativeMenuLabelsRecord) {
    menuLabels = MenuLabelsModel(
      play: labels.play,
      saveFavorite: labels.saveFavorite,
      removeFavorite: labels.removeFavorite,
      addToPlaylist: labels.addToPlaylist,
      share: labels.share
    )
  }

  func setRowHeight(_ height: CGFloat) {
    let clamped = max(56, min(200, height))
    if abs(clamped - rowHeight) > 0.5 {
      rowHeight = clamped
      tableView.rowHeight = clamped
      tableView.estimatedRowHeight = clamped
      needsReloadData = true
    }
  }

  func setFontScale(_ scale: CGFloat) {
    let clamped = max(1.0, min(2.0, scale))
    if abs(clamped - fontScale) > 0.01 {
      fontScale = clamped
      rebuildFonts()
      needsVisualRefresh = true
    }
  }

  func setTopInset(_ inset: CGFloat) {
    let clamped = max(0, inset)
    if abs(clamped - topInset) > 0.5 {
      topInset = clamped
      needsInsetsRefresh = true
    }
  }

  func setBottomInset(_ inset: CGFloat) {
    let clamped = max(0, inset)
    if abs(clamped - bottomInset) > 0.5 {
      bottomInset = clamped
      needsInsetsRefresh = true
      needsFooterRefresh = true
    }
  }

  func setScrubberBottomInset(_ inset: CGFloat) {
    let clamped = max(8, inset)
    if abs(clamped - scrubberBottomInset) > 0.5 {
      scrubberBottomInset = clamped
      scrubberBottomConstraint?.constant = -clamped
    }
  }

  func setShowScrubber(_ show: Bool) {
    if show != showScrubber {
      showScrubber = show
      updateScrubberVisibility()
    }
  }

  func setIsDarkMode(_ dark: Bool) {
    if dark != isDarkMode {
      isDarkMode = dark
      applyScrubberTheme()
      needsVisualRefresh = true
      needsFooterRefresh = true
    }
  }

  func setPrimaryColor(_ color: UIColor) {
    if color != primaryColor {
      primaryColor = color
      needsVisualRefresh = true
      needsFooterRefresh = true
    }
  }

  func setOnSurfaceColor(_ color: UIColor) {
    if color != onSurfaceColor {
      onSurfaceColor = color
      needsVisualRefresh = true
      needsFooterRefresh = true
    }
  }

  func setOnSurfaceVariantColor(_ color: UIColor) {
    if color != onSurfaceVariantColor {
      onSurfaceVariantColor = color
      needsVisualRefresh = true
    }
  }

  func setDividerColor(_ color: UIColor) {
    if color != dividerColor {
      dividerColor = color
      needsVisualRefresh = true
    }
  }

  func setOutlineColor(_ color: UIColor) {
    if color != outlineColor {
      outlineColor = color
      needsFooterRefresh = true
    }
  }

  func setFooterQuoteText(_ text: String) {
    if text != footerQuoteText {
      footerQuoteText = text
      needsFooterRefresh = true
    }
  }

  func setFooterQuoteAuthor(_ text: String) {
    if text != footerQuoteAuthor {
      footerQuoteAuthor = text
      needsFooterRefresh = true
    }
  }

  func applyPendingUpdates() {
    if needsInsetsRefresh || !hasAppliedInitialOffset {
      let wasAtTop = !hasAppliedInitialOffset || tableView.contentOffset.y <= -tableView.contentInset.top + 2
      tableView.contentInset = UIEdgeInsets(top: topInset, left: 0, bottom: 0, right: 0)
      if wasAtTop {
        tableView.contentOffset = CGPoint(x: 0, y: -topInset)
        lastSentHeaderY = -1
        emitHeaderScrollIfNeeded(for: -topInset)
      }
      hasAppliedInitialOffset = true
      needsInsetsRefresh = false
    }

    if needsFooterRefresh {
      rebuildFooterView()
      needsFooterRefresh = false
    }

    if needsReloadData {
      tableView.reloadData()
      needsReloadData = false
      needsVisualRefresh = false
      let (minY, maxY) = scrollBounds()
      let curY = tableView.contentOffset.y
      if curY > maxY || curY < minY {
        let clampedY = min(maxY, max(minY, curY))
        tableView.setContentOffset(CGPoint(x: 0, y: clampedY), animated: false)
        emitHeaderScrollIfNeeded(for: clampedY)
      }
      updateScrubberVisibility()
      syncScrubberToCurrentOffset()
    } else if needsVisualRefresh {
      refreshVisibleCells()
      needsVisualRefresh = false
    }
  }

  func scrollToTop(animated: Bool) {
    let target = CGPoint(x: 0, y: -topInset)
    tableView.setContentOffset(target, animated: animated)
    lastScrubFraction = 0
    lastScrubIndex = 0
    updateScrubberBarGeometry(fraction: 0)
    if let first = items.first {
      scrubberPillLabel.text = first.pillLabel
    }
    lastSentHeaderY = -1
    emitHeaderScrollIfNeeded(for: target.y)
  }

  // MARK: - Typography & Footer Helpers

  private static func makeSerifFont(size: CGFloat, weight: UIFont.Weight, italic: Bool, tabular: Bool) -> UIFont {
    let base = UIFont.systemFont(ofSize: size, weight: weight)
    var descriptor = base.fontDescriptor.withDesign(.serif) ?? base.fontDescriptor
    if italic {
      var traits = descriptor.symbolicTraits
      traits.insert(.traitItalic)
      if let italicDesc = descriptor.withSymbolicTraits(traits) {
        descriptor = italicDesc
      }
    }
    if tabular {
      descriptor = descriptor.addingAttributes([
        .featureSettings: [[
          UIFontDescriptor.FeatureKey.type: kNumberSpacingType,
          UIFontDescriptor.FeatureKey.selector: kMonospacedNumbersSelector,
        ]]
      ])
    }
    return UIFont(descriptor: descriptor, size: size)
  }

  private func rebuildFonts() {
    cachedNumberFont = Self.makeSerifFont(size: 22 * fontScale, weight: .bold, italic: false, tabular: true)
    cachedTitleFont = Self.makeSerifFont(size: 18.5 * fontScale, weight: .regular, italic: true, tabular: false)
    cachedSubtitleFont = UIFont.systemFont(ofSize: 11.5 * fontScale, weight: .regular)
    cachedNumberWidth = min(68, round(46 * min(fontScale, 1.45)))
  }

  private func refreshVisibleCells() {
    let subtitleColor = onSurfaceVariantColor.withAlphaComponent(0.7)
    for cell in tableView.visibleCells {
      guard let hymnCell = cell as? HymnTableViewCell,
            let indexPath = tableView.indexPath(for: cell),
            indexPath.row < items.count else { continue }
      hymnCell.configure(
        item: items[indexPath.row],
        numberFont: cachedNumberFont,
        titleFont: cachedTitleFont,
        subtitleFont: cachedSubtitleFont,
        numberWidth: cachedNumberWidth,
        primaryColor: primaryColor,
        onSurfaceColor: onSurfaceColor,
        subtitleColor: subtitleColor,
        dividerColor: dividerColor
      )
    }
  }

  private func rebuildFooterView() {
    let width = bounds.width > 0 ? bounds.width : UIScreen.main.bounds.width
    let container = UIView()
    container.backgroundColor = .clear

    let stack = UIStackView()
    stack.translatesAutoresizingMaskIntoConstraints = false
    stack.axis = .vertical
    stack.alignment = .center
    stack.spacing = 12
    stack.alpha = 0.30

    let symbolConfig = UIImage.SymbolConfiguration(pointSize: 28, weight: .regular)
    let iconView = UIImageView(image: UIImage(systemName: "sparkles", withConfiguration: symbolConfig))
    iconView.tintColor = primaryColor
    iconView.contentMode = .scaleAspectFit
    stack.addArrangedSubview(iconView)
    stack.setCustomSpacing(16, after: iconView)

    let quoteLabel = UILabel()
    quoteLabel.font = Self.makeSerifFont(size: 18, weight: .regular, italic: true, tabular: false)
    quoteLabel.textColor = onSurfaceColor
    quoteLabel.textAlignment = .center
    quoteLabel.numberOfLines = 0
    quoteLabel.preferredMaxLayoutWidth = min(280, max(180, width - 80))
    quoteLabel.text = footerQuoteText
    stack.addArrangedSubview(quoteLabel)
    stack.setCustomSpacing(8, after: quoteLabel)

    let authorLabel = UILabel()
    authorLabel.textAlignment = .center
    authorLabel.numberOfLines = 1
    authorLabel.attributedText = NSAttributedString(
      string: footerQuoteAuthor.uppercased(),
      attributes: [
        .font: UIFont.systemFont(ofSize: 12, weight: .regular),
        .foregroundColor: outlineColor,
        .kern: 1.0,
      ]
    )
    stack.addArrangedSubview(authorLabel)

    container.addSubview(stack)
    let bottomSpace = max(48, bottomInset + 24)
    NSLayoutConstraint.activate([
      stack.topAnchor.constraint(equalTo: container.topAnchor, constant: 76),
      stack.centerXAnchor.constraint(equalTo: container.centerXAnchor),
      stack.widthAnchor.constraint(lessThanOrEqualToConstant: min(280, max(180, width - 80))),
      stack.bottomAnchor.constraint(equalTo: container.bottomAnchor, constant: -bottomSpace),
    ])

    let targetSize = CGSize(width: width, height: UIView.layoutFittingCompressedSize.height)
    let measured = container.systemLayoutSizeFitting(
      targetSize,
      withHorizontalFittingPriority: .required,
      verticalFittingPriority: .fittingSizeLevel
    )
    container.frame = CGRect(x: 0, y: 0, width: width, height: max(220, ceil(measured.height)))
    tableView.tableFooterView = container
  }

  // MARK: - Synchronous Scrubber & Scroll Sync

  private func updateScrubberVisibility() {
    let shouldShow = showScrubber && items.count > 10
    scrubberContainer.isHidden = !shouldShow
    if shouldShow, let first = items.first, (scrubberPillLabel.text ?? "").isEmpty {
      scrubberPillLabel.text = first.pillLabel
    }
  }

  private func revealScrubberBriefly() {
    scrubberFadeWorkItem?.cancel()
    if scrubberContainer.alpha < 0.99 {
      UIView.animate(withDuration: 0.12) {
        self.scrubberContainer.alpha = 1.0
      }
    }
    guard !isScrubbing else { return }
    let work = DispatchWorkItem { [weak self] in
      guard let self, !self.isScrubbing else { return }
      UIView.animate(withDuration: 0.24) {
        self.scrubberContainer.alpha = 0.35
      }
    }
    scrubberFadeWorkItem = work
    DispatchQueue.main.asyncAfter(deadline: .now() + 2.0, execute: work)
  }

  private func updateScrubberBarGeometry(fraction: CGFloat) {
    let clamped = min(1, max(0, fraction))
    let trackH = scrubberTrackControl.bounds.height
    guard trackH > 0 else { return }
    scrubberActiveHeightConstraint?.constant = max(12, clamped * trackH)
  }

  private func scrollBounds() -> (minY: CGFloat, maxY: CGFloat) {
    let minY = -tableView.contentInset.top
    let contentH = tableView.contentSize.height > 0
      ? tableView.contentSize.height
      : CGFloat(items.count) * rowHeight
    let maxY = max(minY, contentH - tableView.bounds.height + tableView.contentInset.bottom)
    return (minY, maxY)
  }

  private func handleScrub(fraction: CGFloat, isBeginning: Bool, isEnding: Bool) {
    guard !items.isEmpty else { return }
    let clamped = min(1, max(0, fraction))
    if isBeginning {
      isScrubbing = true
      selectionFeedback.prepare()
      selectionFeedback.selectionChanged()
      revealScrubberBriefly()
    }

    let (minY, maxY) = scrollBounds()
    let targetIndex: Int
    let targetY: CGFloat

    if clamped <= 0.001 {
      targetIndex = 0
      targetY = minY
    } else if clamped >= 0.999 {
      targetIndex = items.count - 1
      targetY = maxY
    } else {
      targetIndex = min(items.count - 1, max(0, Int(round(clamped * Double(items.count - 1)))))
      targetY = min(maxY, max(minY, CGFloat(targetIndex) * rowHeight))
    }

    lastScrubFraction = clamped
    if targetIndex != lastScrubIndex {
      lastScrubIndex = targetIndex
      scrubberPillLabel.text = items[targetIndex].pillLabel
    }
    updateScrubberBarGeometry(fraction: clamped)

    // Synchronous main-thread scroll — UITableView dequeues & paints cells in the exact same 120Hz frame
    tableView.setContentOffset(CGPoint(x: 0, y: targetY), animated: false)
    emitHeaderScrollIfNeeded(for: targetY)

    if isEnding {
      isScrubbing = false
      revealScrubberBriefly()
    }
  }

  private func syncScrubberToCurrentOffset() {
    guard !items.isEmpty else { return }
    let offsetY = tableView.contentOffset.y
    let (minY, maxY) = scrollBounds()
    let span = max(1, maxY - minY)
    let fraction = min(1, max(0, (offsetY - minY) / span))
    let index: Int
    if offsetY <= 0 {
      index = 0
    } else if maxY > minY && offsetY >= maxY - 4 {
      index = items.count - 1
    } else {
      index = min(items.count - 1, max(0, Int(floor((offsetY + rowHeight * 0.35) / max(1, rowHeight)))))
    }
    lastScrubFraction = fraction
    if index != lastScrubIndex || (scrubberPillLabel.text ?? "").isEmpty {
      lastScrubIndex = index
      scrubberPillLabel.text = items[index].pillLabel
    }
    updateScrubberBarGeometry(fraction: fraction)
  }

  private func emitHeaderScrollIfNeeded(for offsetY: CGFloat) {
    // Only dispatch to JS while the floating chips header (0..84pt) is transitioning.
    // Once scrolled past the header, zero scroll events cross to JS across all 637 rows.
    let headerY = min(84, max(0, offsetY + topInset))
    if abs(headerY - lastSentHeaderY) > 0.5 {
      lastSentHeaderY = headerY
      onHeaderScroll(["offsetY": Double(headerY)])
    }
  }

  // MARK: - UITableViewDataSource

  public func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int {
    return items.count
  }

  public func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
    guard let cell = tableView.dequeueReusableCell(withIdentifier: HymnTableViewCell.reuseId, for: indexPath) as? HymnTableViewCell else {
      return UITableViewCell()
    }
    let item = items[indexPath.row]
    cell.configure(
      item: item,
      numberFont: cachedNumberFont,
      titleFont: cachedTitleFont,
      subtitleFont: cachedSubtitleFont,
      numberWidth: cachedNumberWidth,
      primaryColor: primaryColor,
      onSurfaceColor: onSurfaceColor,
      subtitleColor: onSurfaceVariantColor.withAlphaComponent(0.7),
      dividerColor: dividerColor
    )
    return cell
  }

  // MARK: - UITableViewDelegate

  public func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
    tableView.deselectRow(at: indexPath, animated: true)
    guard indexPath.row < items.count else { return }
    let now = CACurrentMediaTime()
    guard now - lastSelectTimestamp >= 0.42 else { return }
    lastSelectTimestamp = now
    impactFeedback.impactOccurred()
    onSelectHymn(["id": items[indexPath.row].id])
  }

  public func tableView(
    _ tableView: UITableView,
    contextMenuConfigurationForRowAt indexPath: IndexPath,
    point: CGPoint
  ) -> UIContextMenuConfiguration? {
    guard indexPath.row < items.count else { return nil }
    let item = items[indexPath.row]
    let labels = menuLabels
    let isFav = favoriteIdSet.contains(item.id)
    let currentPlaylists = playlists

    // Built lazily ONLY on long-press (zero allocations during scroll, nil preview avoids crash).
    return UIContextMenuConfiguration(identifier: nil, previewProvider: nil) { [weak self] _ in
      var children: [UIMenuElement] = []

      if item.hasAudio {
        children.append(
          UIAction(
            title: labels.play,
            image: UIImage(systemName: "play.fill")
          ) { _ in
            self?.onMenuAction(["action": "play", "hymnId": item.id])
          }
        )
      }

      children.append(
        UIAction(
          title: isFav ? labels.removeFavorite : labels.saveFavorite,
          image: UIImage(systemName: isFav ? "bookmark.slash" : "bookmark")
        ) { _ in
          self?.onMenuAction(["action": "toggleFavorite", "hymnId": item.id])
        }
      )

      if !currentPlaylists.isEmpty {
        let playlistActions: [UIAction] = currentPlaylists.map { pl in
          let inList = pl.hymnIdSet.contains(item.id)
          return UIAction(
            title: pl.name,
            state: inList ? .on : .off
          ) { _ in
            self?.onMenuAction([
              "action": "togglePlaylist",
              "hymnId": item.id,
              "playlistId": pl.id,
            ])
          }
        }
        children.append(
          UIMenu(
            title: labels.addToPlaylist,
            image: UIImage(systemName: "text.badge.plus"),
            children: playlistActions
          )
        )
      }

      children.append(
        UIAction(
          title: labels.share,
          image: UIImage(systemName: "square.and.arrow.up")
        ) { _ in
          self?.onMenuAction(["action": "share", "hymnId": item.id])
        }
      )

      return UIMenu(title: "\(item.number). \(item.title)", children: children)
    }
  }

  public func scrollViewDidScroll(_ scrollView: UIScrollView) {
    emitHeaderScrollIfNeeded(for: scrollView.contentOffset.y)
    if !isScrubbing {
      syncScrubberToCurrentOffset()
      revealScrubberBriefly()
    }
  }
}
