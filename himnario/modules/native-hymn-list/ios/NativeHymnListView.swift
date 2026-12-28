import CoreText
import ExpoModulesCore
import UIKit

internal enum NativeListMode: String {
  case catalog
  case index
}

internal enum HymnRowKind: String {
  case hymn
  case mainHeader
  case letterHeader
}

internal struct HymnRowModel: Equatable {
  let id: String
  let kind: HymnRowKind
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

private let kIndexAlphabet: [String] = [
  "#", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
  "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
]

// MARK: - Synchronous 120Hz Right-Edge Scrubber Track Control

private final class HymnScrubberTrackControl: UIControl {
  var onScrub: ((_ fraction: CGFloat, _ isBeginning: Bool, _ isEnding: Bool) -> Void)?
  var verticalInset: CGFloat = 0
  var horizontalExpandLeft: CGFloat = 0

  override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    let expanded = bounds.inset(by: UIEdgeInsets(top: -4, left: -horizontalExpandLeft, bottom: -4, right: -6))
    return expanded.contains(point)
  }

  private func fraction(for touch: UITouch) -> CGFloat {
    let usableH = max(1, bounds.height - verticalInset * 2)
    let y = touch.location(in: self).y - verticalInset
    return min(1, max(0, y / usableH))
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

// MARK: - Vector Retina Dotted Leader Layer (Zero Bitmap Memory)

private final class DottedLeaderView: UIView {
  override class var layerClass: AnyClass { CAShapeLayer.self }

  private var shapeLayer: CAShapeLayer { layer as! CAShapeLayer }

  var dotColor: UIColor = UIColor.separator {
    didSet {
      shapeLayer.strokeColor = dotColor.cgColor
    }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    isUserInteractionEnabled = false
    backgroundColor = .clear
    shapeLayer.fillColor = nil
    shapeLayer.lineWidth = 1.0
    shapeLayer.lineCap = .round
    shapeLayer.lineDashPattern = [1.2, 3.2]
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    let path = UIBezierPath()
    let midY = bounds.height * 0.5
    path.move(to: CGPoint(x: 0, y: midY))
    path.addLine(to: CGPoint(x: bounds.width, y: midY))
    shapeLayer.path = path.cgPath
  }
}

// MARK: - Recycled Catalog Cell (~12 instances in RAM for all 637 hymns)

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

// MARK: - Recycled Índice Cells (Main Header, --A-- Letter Header, Dotted Leader Hymn Row)

private final class IndiceMainHeaderCell: UITableViewCell {
  static let reuseId = "EBPIndiceMainHeaderCell"

  private let titleLabel = UILabel()

  override init(style: UITableViewCell.CellStyle, reuseIdentifier: String?) {
    super.init(style: style, reuseIdentifier: reuseIdentifier)
    backgroundColor = .clear
    contentView.backgroundColor = .clear
    selectionStyle = .none

    titleLabel.translatesAutoresizingMaskIntoConstraints = false
    titleLabel.textAlignment = .center
    titleLabel.numberOfLines = 0
    contentView.addSubview(titleLabel)

    NSLayoutConstraint.activate([
      titleLabel.leadingAnchor.constraint(equalTo: contentView.leadingAnchor, constant: 24),
      titleLabel.trailingAnchor.constraint(equalTo: contentView.trailingAnchor, constant: -44),
      titleLabel.centerYAnchor.constraint(equalTo: contentView.centerYAnchor),
    ])
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  func configure(title: String, font: UIFont, textColor: UIColor) {
    titleLabel.attributedText = NSAttributedString(
      string: title,
      attributes: [
        .font: font,
        .foregroundColor: textColor,
        .kern: 1.0,
      ]
    )
    accessibilityTraits = .header
    accessibilityLabel = title
  }
}

private final class IndiceLetterHeaderCell: UITableViewCell {
  static let reuseId = "EBPIndiceLetterHeaderCell"

  private let letterLabel = UILabel()

  override init(style: UITableViewCell.CellStyle, reuseIdentifier: String?) {
    super.init(style: style, reuseIdentifier: reuseIdentifier)
    backgroundColor = .clear
    contentView.backgroundColor = .clear
    selectionStyle = .none

    letterLabel.translatesAutoresizingMaskIntoConstraints = false
    letterLabel.textAlignment = .center
    letterLabel.numberOfLines = 1
    contentView.addSubview(letterLabel)

    NSLayoutConstraint.activate([
      letterLabel.leadingAnchor.constraint(equalTo: contentView.leadingAnchor, constant: 24),
      letterLabel.trailingAnchor.constraint(equalTo: contentView.trailingAnchor, constant: -44),
      letterLabel.centerYAnchor.constraint(equalTo: contentView.centerYAnchor),
    ])
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  func configure(title: String, font: UIFont, textColor: UIColor) {
    letterLabel.attributedText = NSAttributedString(
      string: title,
      attributes: [
        .font: font,
        .foregroundColor: textColor,
        .kern: 1.5,
      ]
    )
    accessibilityTraits = .header
    accessibilityLabel = title
  }
}

private final class IndiceHymnTableViewCell: UITableViewCell {
  static let reuseId = "EBPIndiceHymnCell"

  private let titleLabel = UILabel()
  private let dottedLeader = DottedLeaderView()
  private let numberLabel = UILabel()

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

    titleLabel.translatesAutoresizingMaskIntoConstraints = false
    titleLabel.numberOfLines = 1
    titleLabel.lineBreakMode = .byTruncatingTail
    titleLabel.setContentHuggingPriority(.defaultHigh, for: .horizontal)
    titleLabel.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)

    dottedLeader.translatesAutoresizingMaskIntoConstraints = false
    dottedLeader.setContentHuggingPriority(.defaultLow, for: .horizontal)
    dottedLeader.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)

    numberLabel.translatesAutoresizingMaskIntoConstraints = false
    numberLabel.numberOfLines = 1
    numberLabel.textAlignment = .right
    numberLabel.setContentHuggingPriority(.required, for: .horizontal)
    numberLabel.setContentCompressionResistancePriority(.required, for: .horizontal)

    contentView.addSubview(titleLabel)
    contentView.addSubview(dottedLeader)
    contentView.addSubview(numberLabel)

    NSLayoutConstraint.activate([
      titleLabel.leadingAnchor.constraint(equalTo: contentView.leadingAnchor, constant: 24),
      titleLabel.centerYAnchor.constraint(equalTo: contentView.centerYAnchor),

      dottedLeader.leadingAnchor.constraint(equalTo: titleLabel.trailingAnchor, constant: 10),
      dottedLeader.trailingAnchor.constraint(equalTo: numberLabel.leadingAnchor, constant: -10),
      dottedLeader.centerYAnchor.constraint(equalTo: contentView.centerYAnchor, constant: 4),
      dottedLeader.heightAnchor.constraint(equalToConstant: 2),
      dottedLeader.widthAnchor.constraint(greaterThanOrEqualToConstant: 10),

      numberLabel.trailingAnchor.constraint(equalTo: contentView.trailingAnchor, constant: -44),
      numberLabel.centerYAnchor.constraint(equalTo: contentView.centerYAnchor),
    ])
  }

  override func setHighlighted(_ highlighted: Bool, animated: Bool) {
    super.setHighlighted(highlighted, animated: animated)
    let targetAlpha: CGFloat = highlighted ? 0.68 : 1.0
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
    titleFont: UIFont,
    numberFont: UIFont,
    textColor: UIColor,
    dotColor: UIColor
  ) {
    titleLabel.font = titleFont
    titleLabel.textColor = textColor
    titleLabel.text = item.title

    dottedLeader.dotColor = dotColor

    numberLabel.font = numberFont
    numberLabel.textColor = textColor
    numberLabel.text = item.number

    accessibilityLabel = "\(item.title), \(item.number)"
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

  // Catalog mode: Right-edge 120Hz native number scrubber
  private let scrubberContainer = UIView()
  private let scrubberTrackControl = HymnScrubberTrackControl()
  private let scrubberTrackLine = UIView()
  private let scrubberActiveLine = UIView()
  private let scrubberPillEffectView = UIVisualEffectView()
  private let scrubberPillLabel = UILabel()
  private var scrubberTopConstraint: NSLayoutConstraint?
  private var scrubberActiveHeightConstraint: NSLayoutConstraint?
  private var scrubberBottomConstraint: NSLayoutConstraint?
  private var scrubberFadeWorkItem: DispatchWorkItem?
  private var isScrubbing = false
  private var lastScrubFraction: CGFloat = 0
  private var lastScrubIndex: Int = 0

  // Index mode: Right-edge 120Hz Liquid Glass A–Z capsule + current-letter Glass badge + centered 82x82 Glass bubble
  private let alphabetCapsuleContainer = UIView()
  private let alphabetCapsuleEffectView = UIVisualEffectView()
  private let alphabetStack = UIStackView()
  private var alphabetLabels: [UILabel] = []
  private let alphabetTrackControl = HymnScrubberTrackControl()
  private let alphabetCurrentPillContainer = UIView()
  private let alphabetCurrentPillEffectView = UIVisualEffectView()
  private let alphabetCurrentPillLabel = UILabel()
  private let alphabetCurrentPillControl = UIControl()
  private let alphabetBubbleContainer = UIView()
  private let alphabetBubbleEffectView = UIVisualEffectView()
  private let alphabetBubbleLabel = UILabel()
  private var alphabetBubbleFadeWorkItem: DispatchWorkItem?
  private var activeAlphabetLetter: String?
  private var currentScrollLetter: String = "A"
  private var indexLetterRowMap: [String: Int] = ["#": 0]
  private var indexLetterSections: [(offset: CGFloat, letter: String)] = []
  private var indexRowOffsets: [CGFloat] = []
  private var indexTotalRowsHeight: CGFloat = 0

  private var isGlassEffectsInstalled = false

  // Data & state
  private var mode: NativeListMode = .catalog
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
  private var customScrubberTopInset: CGFloat?
  private var scrubberBottomInset: CGFloat = 96
  private var showScrubber: Bool = true
  private var isDarkMode: Bool = false
  private var primaryColor: UIColor = UIColor(red: 0.431, green: 0.086, blue: 0.098, alpha: 1)
  private var onPrimaryColor: UIColor = .white
  private var onSurfaceColor: UIColor = .label
  private var onSurfaceVariantColor: UIColor = .secondaryLabel
  private var dividerColor: UIColor = UIColor.separator.withAlphaComponent(0.12)
  private var outlineColor: UIColor = .tertiaryLabel
  private var indexLetterColor: UIColor?
  private var indexDotColor: UIColor?
  private var footerQuoteText: String = ""
  private var footerQuoteAuthor: String = ""

  // Cached fonts (rebuilt only when fontScale changes)
  private var cachedNumberFont: UIFont = NativeHymnListView.makeSerifFont(size: 22, weight: .bold, italic: false, tabular: true)
  private var cachedTitleFont: UIFont = NativeHymnListView.makeSerifFont(size: 18.5, weight: .regular, italic: true, tabular: false)
  private var cachedSubtitleFont: UIFont = UIFont.systemFont(ofSize: 11.5, weight: .regular)
  private var cachedNumberWidth: CGFloat = 46
  private var cachedIndiceMainHeaderFont: UIFont = NativeHymnListView.makeSerifFont(size: 22, weight: .bold, italic: false, tabular: false)
  private var cachedIndiceLetterHeaderFont: UIFont = NativeHymnListView.makeSerifFont(size: 18, weight: .bold, italic: false, tabular: false)
  private var cachedIndiceTitleFont: UIFont = NativeHymnListView.makeSerifFont(size: 19, weight: .regular, italic: false, tabular: false)
  private var cachedIndiceNumberFont: UIFont = NativeHymnListView.makeSerifFont(size: 19, weight: .bold, italic: false, tabular: true)
  private var cachedAlphabetBubbleFont: UIFont = NativeHymnListView.makeSerifFont(size: 36, weight: .bold, italic: false, tabular: false)

  // Dirty flags batched in OnViewDidUpdateProps
  private var needsReloadData = false
  private var needsVisualRefresh = false
  private var needsFooterRefresh = false
  private var needsInsetsRefresh = false
  private var needsIndexLookupRefresh = false
  private var hasAppliedInitialOffset = false
  private var lastFooterWidth: CGFloat = 0
  private var lastSelectTimestamp: TimeInterval = 0
  private var lastSentHeaderY: CGFloat = -1

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    setupTableView()
    setupScrubber()
    setupAlphabetControls()
    rebuildFonts()
    updateControlModeVisibility()
  }

  deinit {
    scrubberFadeWorkItem?.cancel()
    alphabetBubbleFadeWorkItem?.cancel()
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
    tableView.sectionHeaderHeight = 0
    tableView.sectionFooterHeight = 0
    if #available(iOS 15.0, *) {
      tableView.sectionHeaderTopPadding = 0
    }
    tableView.dataSource = self
    tableView.delegate = self
    tableView.register(HymnTableViewCell.self, forCellReuseIdentifier: HymnTableViewCell.reuseId)
    tableView.register(IndiceMainHeaderCell.self, forCellReuseIdentifier: IndiceMainHeaderCell.reuseId)
    tableView.register(IndiceLetterHeaderCell.self, forCellReuseIdentifier: IndiceLetterHeaderCell.reuseId)
    tableView.register(IndiceHymnTableViewCell.self, forCellReuseIdentifier: IndiceHymnTableViewCell.reuseId)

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

    let topConstraint = scrubberContainer.topAnchor.constraint(equalTo: topAnchor, constant: 58)
    scrubberTopConstraint = topConstraint
    let activeHeight = scrubberActiveLine.heightAnchor.constraint(equalToConstant: 12)
    scrubberActiveHeightConstraint = activeHeight
    let bottomConstraint = scrubberContainer.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -scrubberBottomInset)
    scrubberBottomConstraint = bottomConstraint

    NSLayoutConstraint.activate([
      topConstraint,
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

  private func setupAlphabetControls() {
    alphabetCapsuleContainer.backgroundColor = .clear
    alphabetCapsuleContainer.layer.shadowColor = UIColor.black.cgColor
    alphabetCapsuleContainer.layer.shadowOffset = CGSize(width: 0, height: 4)
    alphabetCapsuleContainer.layer.shadowOpacity = 0.10
    alphabetCapsuleContainer.layer.shadowRadius = 8

    alphabetCapsuleEffectView.translatesAutoresizingMaskIntoConstraints = false
    alphabetCapsuleEffectView.clipsToBounds = true
    alphabetCapsuleEffectView.layer.cornerRadius = 15
    alphabetCapsuleEffectView.layer.borderWidth = 1.0 / UIScreen.main.scale
    alphabetCapsuleEffectView.isUserInteractionEnabled = false

    alphabetStack.translatesAutoresizingMaskIntoConstraints = false
    alphabetStack.axis = .vertical
    alphabetStack.alignment = .fill
    alphabetStack.distribution = .fillEqually
    alphabetStack.spacing = 0
    alphabetStack.isUserInteractionEnabled = false

    let letterFont = UIFont.systemFont(ofSize: 11, weight: .bold)
    alphabetLabels = kIndexAlphabet.map { letter in
      let label = UILabel()
      label.text = letter
      label.font = letterFont
      label.textAlignment = .center
      label.numberOfLines = 1
      label.clipsToBounds = true
      label.layer.cornerRadius = 9
      label.isUserInteractionEnabled = false
      alphabetStack.addArrangedSubview(label)
      return label
    }

    alphabetTrackControl.translatesAutoresizingMaskIntoConstraints = false
    alphabetTrackControl.backgroundColor = .clear
    alphabetTrackControl.verticalInset = 6
    alphabetTrackControl.horizontalExpandLeft = 10
    alphabetTrackControl.accessibilityTraits = .adjustable
    alphabetTrackControl.onScrub = { [weak self] fraction, isBeginning, isEnding in
      self?.handleAlphabetScrub(fraction: fraction, isBeginning: isBeginning, isEnding: isEnding)
    }

    alphabetCapsuleEffectView.contentView.addSubview(alphabetStack)
    alphabetCapsuleContainer.addSubview(alphabetCapsuleEffectView)
    alphabetCapsuleContainer.addSubview(alphabetTrackControl)
    addSubview(alphabetCapsuleContainer)

    // Floating 28x28 Liquid Glass current-letter badge directly beneath the A–Z capsule
    alphabetCurrentPillContainer.backgroundColor = .clear
    alphabetCurrentPillContainer.layer.shadowColor = UIColor.black.cgColor
    alphabetCurrentPillContainer.layer.shadowOffset = CGSize(width: 0, height: 3)
    alphabetCurrentPillContainer.layer.shadowOpacity = 0.12
    alphabetCurrentPillContainer.layer.shadowRadius = 8

    alphabetCurrentPillEffectView.translatesAutoresizingMaskIntoConstraints = false
    alphabetCurrentPillEffectView.clipsToBounds = true
    alphabetCurrentPillEffectView.layer.cornerRadius = 14
    alphabetCurrentPillEffectView.layer.borderWidth = 1.0 / UIScreen.main.scale
    alphabetCurrentPillEffectView.isUserInteractionEnabled = false

    alphabetCurrentPillLabel.translatesAutoresizingMaskIntoConstraints = false
    alphabetCurrentPillLabel.font = Self.makeSerifFont(size: 13.5, weight: .bold, italic: false, tabular: false)
    alphabetCurrentPillLabel.textAlignment = .center
    alphabetCurrentPillLabel.numberOfLines = 1
    alphabetCurrentPillLabel.text = currentScrollLetter

    alphabetCurrentPillControl.translatesAutoresizingMaskIntoConstraints = false
    alphabetCurrentPillControl.backgroundColor = .clear
    alphabetCurrentPillControl.accessibilityTraits = .button
    alphabetCurrentPillControl.addTarget(self, action: #selector(handleCurrentLetterPillTap), for: .touchUpInside)

    alphabetCurrentPillEffectView.contentView.addSubview(alphabetCurrentPillLabel)
    alphabetCurrentPillContainer.addSubview(alphabetCurrentPillEffectView)
    alphabetCurrentPillContainer.addSubview(alphabetCurrentPillControl)
    addSubview(alphabetCurrentPillContainer)

    NSLayoutConstraint.activate([
      alphabetCapsuleEffectView.topAnchor.constraint(equalTo: alphabetCapsuleContainer.topAnchor),
      alphabetCapsuleEffectView.bottomAnchor.constraint(equalTo: alphabetCapsuleContainer.bottomAnchor),
      alphabetCapsuleEffectView.leadingAnchor.constraint(equalTo: alphabetCapsuleContainer.leadingAnchor),
      alphabetCapsuleEffectView.trailingAnchor.constraint(equalTo: alphabetCapsuleContainer.trailingAnchor),

      alphabetStack.topAnchor.constraint(equalTo: alphabetCapsuleEffectView.contentView.topAnchor, constant: 6),
      alphabetStack.bottomAnchor.constraint(equalTo: alphabetCapsuleEffectView.contentView.bottomAnchor, constant: -6),
      alphabetStack.leadingAnchor.constraint(equalTo: alphabetCapsuleEffectView.contentView.leadingAnchor, constant: 4),
      alphabetStack.trailingAnchor.constraint(equalTo: alphabetCapsuleEffectView.contentView.trailingAnchor, constant: -4),

      alphabetTrackControl.topAnchor.constraint(equalTo: alphabetCapsuleContainer.topAnchor),
      alphabetTrackControl.bottomAnchor.constraint(equalTo: alphabetCapsuleContainer.bottomAnchor),
      alphabetTrackControl.leadingAnchor.constraint(equalTo: alphabetCapsuleContainer.leadingAnchor),
      alphabetTrackControl.trailingAnchor.constraint(equalTo: alphabetCapsuleContainer.trailingAnchor),

      alphabetCurrentPillEffectView.topAnchor.constraint(equalTo: alphabetCurrentPillContainer.topAnchor),
      alphabetCurrentPillEffectView.bottomAnchor.constraint(equalTo: alphabetCurrentPillContainer.bottomAnchor),
      alphabetCurrentPillEffectView.leadingAnchor.constraint(equalTo: alphabetCurrentPillContainer.leadingAnchor),
      alphabetCurrentPillEffectView.trailingAnchor.constraint(equalTo: alphabetCurrentPillContainer.trailingAnchor),

      alphabetCurrentPillLabel.centerXAnchor.constraint(equalTo: alphabetCurrentPillEffectView.contentView.centerXAnchor),
      alphabetCurrentPillLabel.centerYAnchor.constraint(equalTo: alphabetCurrentPillEffectView.contentView.centerYAnchor),

      alphabetCurrentPillControl.topAnchor.constraint(equalTo: alphabetCurrentPillContainer.topAnchor),
      alphabetCurrentPillControl.bottomAnchor.constraint(equalTo: alphabetCurrentPillContainer.bottomAnchor),
      alphabetCurrentPillControl.leadingAnchor.constraint(equalTo: alphabetCurrentPillContainer.leadingAnchor),
      alphabetCurrentPillControl.trailingAnchor.constraint(equalTo: alphabetCurrentPillContainer.trailingAnchor),
    ])

    // Centered 82x82 Liquid Glass floating letter bubble
    alphabetBubbleContainer.translatesAutoresizingMaskIntoConstraints = false
    alphabetBubbleContainer.backgroundColor = .clear
    alphabetBubbleContainer.isUserInteractionEnabled = false
    alphabetBubbleContainer.alpha = 0
    alphabetBubbleContainer.isHidden = true
    alphabetBubbleContainer.layer.shadowColor = UIColor.black.cgColor
    alphabetBubbleContainer.layer.shadowOffset = CGSize(width: 0, height: 10)
    alphabetBubbleContainer.layer.shadowOpacity = 0.22
    alphabetBubbleContainer.layer.shadowRadius = 18

    alphabetBubbleEffectView.translatesAutoresizingMaskIntoConstraints = false
    alphabetBubbleEffectView.clipsToBounds = true
    alphabetBubbleEffectView.layer.cornerRadius = 28
    alphabetBubbleEffectView.layer.borderWidth = 1.0 / UIScreen.main.scale

    alphabetBubbleLabel.translatesAutoresizingMaskIntoConstraints = false
    alphabetBubbleLabel.font = cachedAlphabetBubbleFont
    alphabetBubbleLabel.textAlignment = .center
    alphabetBubbleLabel.numberOfLines = 1

    alphabetBubbleEffectView.contentView.addSubview(alphabetBubbleLabel)
    alphabetBubbleContainer.addSubview(alphabetBubbleEffectView)
    addSubview(alphabetBubbleContainer)

    NSLayoutConstraint.activate([
      alphabetBubbleContainer.centerXAnchor.constraint(equalTo: centerXAnchor),
      alphabetBubbleContainer.centerYAnchor.constraint(equalTo: centerYAnchor),
      alphabetBubbleContainer.widthAnchor.constraint(equalToConstant: 82),
      alphabetBubbleContainer.heightAnchor.constraint(equalToConstant: 82),

      alphabetBubbleEffectView.topAnchor.constraint(equalTo: alphabetBubbleContainer.topAnchor),
      alphabetBubbleEffectView.bottomAnchor.constraint(equalTo: alphabetBubbleContainer.bottomAnchor),
      alphabetBubbleEffectView.leadingAnchor.constraint(equalTo: alphabetBubbleContainer.leadingAnchor),
      alphabetBubbleEffectView.trailingAnchor.constraint(equalTo: alphabetBubbleContainer.trailingAnchor),

      alphabetBubbleLabel.centerXAnchor.constraint(equalTo: alphabetBubbleEffectView.contentView.centerXAnchor),
      alphabetBubbleLabel.centerYAnchor.constraint(equalTo: alphabetBubbleEffectView.contentView.centerYAnchor),
    ])

    applyAlphabetLabelTheme()
  }

  private func installGlassEffectsIfNeeded() {
    guard !isGlassEffectsInstalled, window != nil else { return }
    isGlassEffectsInstalled = true
    applyGlassEffects()
  }

  private func applyGlassEffect(to effectView: UIVisualEffectView) {
    #if compiler(>=6.2)
    if #available(iOS 26.0, *),
       let glassClass = NSClassFromString("UIGlassEffect") as? NSObject.Type,
       glassClass.responds(to: Selector(("effectWithStyle:"))) {
      effectView.effect = UIVisualEffect()
      let effect = UIGlassEffect(style: .regular)
      effect.isInteractive = true
      effectView.overrideUserInterfaceStyle = isDarkMode ? .dark : .light
      effectView.effect = effect
      effectView.layer.borderColor = UIColor.white.withAlphaComponent(isDarkMode ? 0.20 : 0.35).cgColor
      return
    }
    #endif
    let blurStyle: UIBlurEffect.Style = isDarkMode ? .systemChromeMaterialDark : .systemChromeMaterialLight
    effectView.effect = UIBlurEffect(style: blurStyle)
    effectView.layer.borderColor = (isDarkMode ? UIColor.white : UIColor.black).withAlphaComponent(0.14).cgColor
  }

  private func applyGlassEffects() {
    applyGlassEffect(to: scrubberPillEffectView)
    applyGlassEffect(to: alphabetCapsuleEffectView)
    applyGlassEffect(to: alphabetCurrentPillEffectView)
    applyGlassEffect(to: alphabetBubbleEffectView)
  }

  public override func willMove(toWindow newWindow: UIWindow?) {
    super.willMove(toWindow: newWindow)
    if newWindow == nil {
      scrubberPillEffectView.effect = UIVisualEffect()
      alphabetCapsuleEffectView.effect = UIVisualEffect()
      alphabetCurrentPillEffectView.effect = UIVisualEffect()
      alphabetBubbleEffectView.effect = UIVisualEffect()
    }
  }

  private func applyScrubberTheme() {
    let dark = isDarkMode
    let accent = dark ? UIColor.white : UIColor(red: 0.431, green: 0.086, blue: 0.098, alpha: 1)
    scrubberTrackLine.backgroundColor = accent.withAlphaComponent(0.14)
    scrubberActiveLine.backgroundColor = accent
    scrubberPillLabel.textColor = accent
    alphabetCurrentPillLabel.textColor = accent
    alphabetBubbleLabel.textColor = primaryColor
    applyAlphabetLabelTheme()
    if isGlassEffectsInstalled {
      applyGlassEffects()
    }
  }

  private func applyAlphabetLabelTheme() {
    let mutedColor = outlineColor.withAlphaComponent(0.40)
    for (idx, letter) in kIndexAlphabet.enumerated() {
      guard idx < alphabetLabels.count else { break }
      let label = alphabetLabels[idx]
      let isCurrent = activeAlphabetLetter == letter
      let hasLetter = indexLetterRowMap[letter] != nil
      if isCurrent {
        label.backgroundColor = primaryColor
        label.textColor = onPrimaryColor
      } else {
        label.backgroundColor = .clear
        label.textColor = hasLetter ? primaryColor : mutedColor
      }
    }
  }

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      isGlassEffectsInstalled = false
    } else {
      setNeedsLayout()
    }
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    if tableView.frame != bounds {
      tableView.frame = bounds
    }
    installGlassEffectsIfNeeded()
    if bounds.width > 0 && abs(bounds.width - lastFooterWidth) > 0.5 {
      lastFooterWidth = bounds.width
      rebuildFooterView()
    }
    if mode == .catalog {
      updateScrubberBarGeometry(fraction: lastScrubFraction)
    } else {
      layoutAlphabetCapsule()
    }
  }

  private func layoutAlphabetCapsule() {
    guard bounds.width > 0, bounds.height > 0 else { return }
    let topPad = customScrubberTopInset ?? (topInset + 8)
    let bottomPad = scrubberBottomInset
    let badgeSize: CGFloat = 28
    let badgeGap: CGFloat = 8
    let badgeReserved = badgeSize + badgeGap
    let availableGroupH = max(240, bounds.height - topPad - bottomPad)
    let maxCapsuleH = max(120, availableGroupH - badgeReserved)
    let capsuleH = min(580, maxCapsuleH)
    let clampedH = min(capsuleH, max(120, bounds.height - topPad - badgeReserved - 4))
    let totalGroupH = clampedH + badgeReserved
    let groupY = topPad + max(0, (availableGroupH - totalGroupH) * 0.5)
    let x = max(0, bounds.width - 6 - 28)
    let capsuleFrame = CGRect(
      x: x,
      y: max(topPad, min(bounds.height - totalGroupH - 4, groupY)),
      width: 28,
      height: clampedH
    )
    if alphabetCapsuleContainer.frame != capsuleFrame {
      alphabetCapsuleContainer.frame = capsuleFrame
    }
    let badgeFrame = CGRect(
      x: x,
      y: capsuleFrame.maxY + badgeGap,
      width: badgeSize,
      height: badgeSize
    )
    if alphabetCurrentPillContainer.frame != badgeFrame {
      alphabetCurrentPillContainer.frame = badgeFrame
    }
  }

  // MARK: - Prop Setters (Batched via OnViewDidUpdateProps)

  func setMode(_ raw: String) {
    let next: NativeListMode = raw == "index" ? .index : .catalog
    if next != mode {
      mode = next
      needsReloadData = true
      needsIndexLookupRefresh = true
      updateControlModeVisibility()
    }
  }

  func setItems(_ records: [NativeHymnItemRecord]) {
    let next = records.map {
      HymnRowModel(
        id: $0.id,
        kind: HymnRowKind(rawValue: $0.kind) ?? .hymn,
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
      needsIndexLookupRefresh = true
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
    let clamped = max(36, min(200, height))
    if abs(clamped - rowHeight) > 0.5 {
      rowHeight = clamped
      if mode == .catalog {
        needsReloadData = true
      }
    }
  }

  func setFontScale(_ scale: CGFloat) {
    let clamped = max(1.0, min(2.0, scale))
    if abs(clamped - fontScale) > 0.01 {
      fontScale = clamped
      rebuildFonts()
      needsVisualRefresh = true
      if mode == .index {
        needsIndexLookupRefresh = true
        needsReloadData = true
      }
    }
  }

  func setTopInset(_ inset: CGFloat) {
    let clamped = max(0, inset)
    if abs(clamped - topInset) > 0.5 {
      topInset = clamped
      needsInsetsRefresh = true
      setNeedsLayout()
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

  func setScrubberTopInset(_ inset: CGFloat?) {
    let clamped = inset.map { max(0, $0) }
    if customScrubberTopInset != clamped {
      customScrubberTopInset = clamped
      scrubberTopConstraint?.constant = clamped ?? 58
      setNeedsLayout()
    }
  }

  func setScrubberBottomInset(_ inset: CGFloat) {
    let clamped = max(8, inset)
    if abs(clamped - scrubberBottomInset) > 0.5 {
      scrubberBottomInset = clamped
      scrubberBottomConstraint?.constant = -clamped
      setNeedsLayout()
    }
  }

  func setShowScrubber(_ show: Bool) {
    if show != showScrubber {
      showScrubber = show
      updateControlModeVisibility()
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
      alphabetBubbleLabel.textColor = color
      applyAlphabetLabelTheme()
      needsVisualRefresh = true
      needsFooterRefresh = true
    }
  }

  func setOnPrimaryColor(_ color: UIColor) {
    if color != onPrimaryColor {
      onPrimaryColor = color
      applyAlphabetLabelTheme()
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
      applyAlphabetLabelTheme()
      needsFooterRefresh = true
    }
  }

  func setIndexLetterColor(_ color: UIColor) {
    if color != indexLetterColor {
      indexLetterColor = color
      needsVisualRefresh = true
    }
  }

  func setIndexDotColor(_ color: UIColor) {
    if color != indexDotColor {
      indexDotColor = color
      needsVisualRefresh = true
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
    if needsIndexLookupRefresh {
      rebuildIndexLookup()
      needsIndexLookupRefresh = false
    }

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
      updateControlModeVisibility()
      if mode == .catalog {
        syncScrubberToCurrentOffset()
      } else {
        syncCurrentIndexLetter(for: tableView.contentOffset.y)
        setNeedsLayout()
      }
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
    if mode == .catalog {
      updateScrubberBarGeometry(fraction: 0)
      if let first = items.first {
        scrubberPillLabel.text = first.pillLabel
      }
    } else {
      syncCurrentIndexLetter(for: target.y)
    }
    lastSentHeaderY = -1
    emitHeaderScrollIfNeeded(for: target.y)
  }

  // MARK: - Typography, Index Lookup & Footer Helpers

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

    cachedIndiceMainHeaderFont = Self.makeSerifFont(size: 22 * fontScale, weight: .bold, italic: false, tabular: false)
    cachedIndiceLetterHeaderFont = Self.makeSerifFont(size: 18 * fontScale, weight: .bold, italic: false, tabular: false)
    cachedIndiceTitleFont = Self.makeSerifFont(size: 19 * fontScale, weight: .regular, italic: false, tabular: false)
    cachedIndiceNumberFont = Self.makeSerifFont(size: 19 * fontScale, weight: .bold, italic: false, tabular: true)
    cachedAlphabetBubbleFont = Self.makeSerifFont(size: 36, weight: .bold, italic: false, tabular: false)
    alphabetBubbleLabel.font = cachedAlphabetBubbleFont
  }

  private func heightForRow(_ item: HymnRowModel) -> CGFloat {
    if mode == .catalog {
      return rowHeight
    }
    switch item.kind {
    case .mainHeader:
      return 96 * fontScale
    case .letterHeader:
      return 54 * fontScale
    case .hymn:
      return 44 * fontScale
    }
  }

  private func rebuildIndexLookup() {
    guard mode == .index else {
      indexLetterRowMap = ["#": 0]
      indexLetterSections = []
      indexRowOffsets = []
      indexTotalRowsHeight = 0
      return
    }
    var map: [String: Int] = ["#": 0]
    var sections: [(offset: CGFloat, letter: String)] = []
    var offsets: [CGFloat] = []
    offsets.reserveCapacity(items.count)
    var y: CGFloat = 0
    for (idx, item) in items.enumerated() {
      offsets.append(y)
      if item.kind == .letterHeader {
        let key = item.pillLabel.uppercased()
        if !key.isEmpty && map[key] == nil {
          map[key] = idx
          sections.append((offset: y, letter: key))
        }
      }
      y += heightForRow(item)
    }
    indexLetterRowMap = map
    indexLetterSections = sections
    indexRowOffsets = offsets
    indexTotalRowsHeight = y
    if let firstLetter = sections.first?.letter {
      currentScrollLetter = firstLetter
      alphabetCurrentPillLabel.text = firstLetter
      alphabetCurrentPillControl.accessibilityValue = firstLetter
    }
    applyAlphabetLabelTheme()
  }

  private func resolvedIndexLetterColor() -> UIColor {
    if let indexLetterColor { return indexLetterColor }
    return isDarkMode
      ? UIColor(red: 0.992, green: 0.976, blue: 0.949, alpha: 1)
      : UIColor(red: 0.290, green: 0.208, blue: 0.200, alpha: 1)
  }

  private func resolvedIndexDotColor() -> UIColor {
    if let indexDotColor { return indexDotColor }
    return isDarkMode
      ? UIColor.white.withAlphaComponent(0.22)
      : UIColor(red: 0.796, green: 0.722, blue: 0.698, alpha: 1)
  }

  private func refreshVisibleCells() {
    let subtitleColor = onSurfaceVariantColor.withAlphaComponent(0.7)
    let letterColor = resolvedIndexLetterColor()
    let dotColor = resolvedIndexDotColor()

    for cell in tableView.visibleCells {
      guard let indexPath = tableView.indexPath(for: cell),
            indexPath.row < items.count else { continue }
      let item = items[indexPath.row]
      if let hymnCell = cell as? HymnTableViewCell {
        hymnCell.configure(
          item: item,
          numberFont: cachedNumberFont,
          titleFont: cachedTitleFont,
          subtitleFont: cachedSubtitleFont,
          numberWidth: cachedNumberWidth,
          primaryColor: primaryColor,
          onSurfaceColor: onSurfaceColor,
          subtitleColor: subtitleColor,
          dividerColor: dividerColor
        )
      } else if let mainCell = cell as? IndiceMainHeaderCell {
        mainCell.configure(
          title: item.title,
          font: cachedIndiceMainHeaderFont,
          textColor: onSurfaceColor
        )
      } else if let letterCell = cell as? IndiceLetterHeaderCell {
        letterCell.configure(
          title: item.title,
          font: cachedIndiceLetterHeaderFont,
          textColor: letterColor
        )
      } else if let idxHymnCell = cell as? IndiceHymnTableViewCell {
        idxHymnCell.configure(
          item: item,
          titleFont: cachedIndiceTitleFont,
          numberFont: cachedIndiceNumberFont,
          textColor: onSurfaceColor,
          dotColor: dotColor
        )
      }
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

  // MARK: - Synchronous Scrubber, A-Z Glass Sidebar & Scroll Sync

  private func updateControlModeVisibility() {
    let showCatalog = mode == .catalog && showScrubber && items.count > 10
    let showIndex = mode == .index && showScrubber && !items.isEmpty
    scrubberContainer.isHidden = !showCatalog
    alphabetCapsuleContainer.isHidden = !showIndex
    alphabetCurrentPillContainer.isHidden = !showIndex
    if !showIndex {
      alphabetBubbleContainer.isHidden = true
      alphabetBubbleContainer.alpha = 0
      activeAlphabetLetter = nil
    }
    if showCatalog, let first = items.first, (scrubberPillLabel.text ?? "").isEmpty {
      scrubberPillLabel.text = first.pillLabel
    }
  }

  private func revealScrubberBriefly() {
    guard mode == .catalog else { return }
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
    let estimatedRowsH = mode == .index ? indexTotalRowsHeight : CGFloat(items.count) * rowHeight
    let footerH = tableView.tableFooterView?.bounds.height ?? 0
    let contentH = tableView.contentSize.height > 0
      ? tableView.contentSize.height
      : estimatedRowsH + footerH
    let maxY = max(minY, contentH - tableView.bounds.height + tableView.contentInset.bottom)
    return (minY, maxY)
  }

  private func handleScrub(fraction: CGFloat, isBeginning: Bool, isEnding: Bool) {
    guard mode == .catalog, !items.isEmpty else { return }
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

  private func resolveNearestAlphabetLetter(for index: Int) -> String {
    let clampedIdx = min(kIndexAlphabet.count - 1, max(0, index))
    let raw = kIndexAlphabet[clampedIdx]
    if indexLetterRowMap[raw] != nil {
      return raw
    }
    for i in clampedIdx..<kIndexAlphabet.count {
      let candidate = kIndexAlphabet[i]
      if indexLetterRowMap[candidate] != nil {
        return candidate
      }
    }
    for i in stride(from: clampedIdx, through: 0, by: -1) {
      let candidate = kIndexAlphabet[i]
      if indexLetterRowMap[candidate] != nil {
        return candidate
      }
    }
    return "#"
  }

  private func handleAlphabetScrub(fraction: CGFloat, isBeginning: Bool, isEnding: Bool) {
    guard mode == .index, !items.isEmpty else { return }

    if isEnding {
      activeAlphabetLetter = nil
      applyAlphabetLabelTheme()
      alphabetBubbleFadeWorkItem?.cancel()
      let work = DispatchWorkItem { [weak self] in
        guard let self else { return }
        UIView.animate(withDuration: 0.18, animations: {
          self.alphabetBubbleContainer.alpha = 0
        }) { finished in
          if finished && self.activeAlphabetLetter == nil {
            self.alphabetBubbleContainer.isHidden = true
          }
        }
      }
      alphabetBubbleFadeWorkItem = work
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.12, execute: work)
      return
    }

    if isBeginning {
      selectionFeedback.prepare()
    }

    let clamped = min(0.9999, max(0, fraction))
    let rawIndex = min(kIndexAlphabet.count - 1, Int(floor(clamped * CGFloat(kIndexAlphabet.count))))
    let targetLetter = resolveNearestAlphabetLetter(for: rawIndex)

    if targetLetter != activeAlphabetLetter || isBeginning {
      activeAlphabetLetter = targetLetter
      applyAlphabetLabelTheme()
      selectionFeedback.selectionChanged()

      let (minY, maxY) = scrollBounds()
      let targetY: CGFloat
      if targetLetter == "#" {
        targetY = minY
      } else if let rowIdx = indexLetterRowMap[targetLetter], rowIdx < indexRowOffsets.count {
        targetY = min(maxY, max(minY, indexRowOffsets[rowIdx]))
      } else {
        targetY = minY
      }

      // Synchronous 120Hz jump with zero bridge round-trip and zero blanking
      tableView.setContentOffset(CGPoint(x: 0, y: targetY), animated: false)
      emitHeaderScrollIfNeeded(for: targetY)

      let displayLetter = targetLetter == "#" ? (indexLetterSections.first?.letter ?? "#") : targetLetter
      setCurrentScrollLetter(displayLetter)

      alphabetBubbleFadeWorkItem?.cancel()
      alphabetBubbleLabel.text = targetLetter
      alphabetTrackControl.accessibilityValue = targetLetter
      alphabetBubbleContainer.isHidden = false
      alphabetBubbleContainer.alpha = 1
    }
  }

  private func setCurrentScrollLetter(_ letter: String) {
    if letter != currentScrollLetter {
      currentScrollLetter = letter
      alphabetCurrentPillLabel.text = letter
      alphabetCurrentPillControl.accessibilityValue = letter
    }
  }

  private func syncCurrentIndexLetter(for offsetY: CGFloat) {
    guard mode == .index, !indexLetterSections.isEmpty else { return }
    let probeY = offsetY + 24
    // Binary search across ~24 letter headers (O(log N), zero allocations per frame)
    var lo = 0
    var hi = indexLetterSections.count - 1
    var found = 0
    while lo <= hi {
      let mid = (lo + hi) >> 1
      if indexLetterSections[mid].offset <= probeY {
        found = mid
        lo = mid + 1
      } else {
        hi = mid - 1
      }
    }
    setCurrentScrollLetter(indexLetterSections[found].letter)
  }

  @objc private func handleCurrentLetterPillTap() {
    guard mode == .index else { return }
    selectionFeedback.selectionChanged()
    let (minY, maxY) = scrollBounds()
    if let rowIdx = indexLetterRowMap[currentScrollLetter], rowIdx < indexRowOffsets.count {
      let headerY = min(maxY, max(minY, indexRowOffsets[rowIdx]))
      if abs(tableView.contentOffset.y - headerY) > 12 {
        tableView.setContentOffset(CGPoint(x: 0, y: headerY), animated: true)
        return
      }
    }
    scrollToTop(animated: true)
  }

  private func syncScrubberToCurrentOffset() {
    guard mode == .catalog, !items.isEmpty else { return }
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
    // Only dispatch to JS while the floating chips/section header is transitioning.
    // Once scrolled past the header, zero scroll events cross to JS across all rows.
    let cap: CGFloat = mode == .index ? 64 : 84
    let headerY = min(cap, max(0, offsetY + topInset))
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
    let item = items[indexPath.row]

    if mode == .index {
      switch item.kind {
      case .mainHeader:
        guard let cell = tableView.dequeueReusableCell(
          withIdentifier: IndiceMainHeaderCell.reuseId,
          for: indexPath
        ) as? IndiceMainHeaderCell else { return UITableViewCell() }
        cell.configure(
          title: item.title,
          font: cachedIndiceMainHeaderFont,
          textColor: onSurfaceColor
        )
        return cell

      case .letterHeader:
        guard let cell = tableView.dequeueReusableCell(
          withIdentifier: IndiceLetterHeaderCell.reuseId,
          for: indexPath
        ) as? IndiceLetterHeaderCell else { return UITableViewCell() }
        cell.configure(
          title: item.title,
          font: cachedIndiceLetterHeaderFont,
          textColor: resolvedIndexLetterColor()
        )
        return cell

      case .hymn:
        guard let cell = tableView.dequeueReusableCell(
          withIdentifier: IndiceHymnTableViewCell.reuseId,
          for: indexPath
        ) as? IndiceHymnTableViewCell else { return UITableViewCell() }
        cell.configure(
          item: item,
          titleFont: cachedIndiceTitleFont,
          numberFont: cachedIndiceNumberFont,
          textColor: onSurfaceColor,
          dotColor: resolvedIndexDotColor()
        )
        return cell
      }
    }

    guard let cell = tableView.dequeueReusableCell(withIdentifier: HymnTableViewCell.reuseId, for: indexPath) as? HymnTableViewCell else {
      return UITableViewCell()
    }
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

  public func tableView(_ tableView: UITableView, heightForRowAt indexPath: IndexPath) -> CGFloat {
    guard indexPath.row < items.count else { return rowHeight }
    return heightForRow(items[indexPath.row])
  }

  public func tableView(_ tableView: UITableView, estimatedHeightForRowAt indexPath: IndexPath) -> CGFloat {
    guard indexPath.row < items.count else { return rowHeight }
    return heightForRow(items[indexPath.row])
  }

  public func tableView(_ tableView: UITableView, willSelectRowAt indexPath: IndexPath) -> IndexPath? {
    guard indexPath.row < items.count, items[indexPath.row].kind == .hymn else {
      return nil
    }
    return indexPath
  }

  public func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
    tableView.deselectRow(at: indexPath, animated: true)
    guard indexPath.row < items.count else { return }
    let item = items[indexPath.row]
    guard item.kind == .hymn else { return }
    let now = CACurrentMediaTime()
    guard now - lastSelectTimestamp >= 0.42 else { return }
    lastSelectTimestamp = now
    impactFeedback.impactOccurred()
    onSelectHymn(["id": item.id])
  }

  public func tableView(
    _ tableView: UITableView,
    contextMenuConfigurationForRowAt indexPath: IndexPath,
    point: CGPoint
  ) -> UIContextMenuConfiguration? {
    guard indexPath.row < items.count else { return nil }
    let item = items[indexPath.row]
    guard item.kind == .hymn else { return nil }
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
    if mode == .catalog && !isScrubbing {
      syncScrubberToCurrentOffset()
      revealScrubberBriefly()
    } else if mode == .index && activeAlphabetLetter == nil {
      syncCurrentIndexLetter(for: scrollView.contentOffset.y)
    }
  }
}
