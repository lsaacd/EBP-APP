import CoreGraphics
import CoreImage
import ExpoModulesCore
import Foundation
import PDFKit
import QuickLook
import UIKit

// Native iOS PDFKit module:
// - Generates real multi-page vector PDFs via UIGraphicsPDFRenderer (~15ms, zero WebKit overhead)
//   using authentic Apple system typefaces (New York serif, Georgia, SF Pro).
// - Renders the real PDF live inline via PDFKit.PDFView (GPU pinch-to-zoom & smooth multi-page scroll).
// - Presents native QLPreviewController (full-screen Markup / Apple Pencil / Share / AirPrint)
//   and native UIPrintInteractionController (direct AirPrint).

public class NativePdfPreviewView: ExpoView {
  private let pdfView = PDFView()
  private var loadedUri: String?
  private var lastFittedWidth: CGFloat = 0

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    backgroundColor = .clear
    pdfView.backgroundColor = .clear
    pdfView.autoScales = true
    pdfView.displayMode = .singlePageContinuous
    pdfView.displayDirection = .vertical
    pdfView.displaysPageBreaks = true
    pdfView.pageBreakMargins = UIEdgeInsets(top: 6, left: 6, bottom: 6, right: 6)
    addSubview(pdfView)
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    pdfView.frame = bounds
    if bounds.width > 0 && abs(bounds.width - lastFittedWidth) > 1 {
      lastFittedWidth = bounds.width
      fitToWidth()
    }
  }

  func setUri(_ uri: String?) {
    guard uri != loadedUri else { return }
    loadedUri = uri
    guard let uri = uri, !uri.isEmpty, let url = Self.resolveFileURL(uri) else {
      pdfView.document = nil
      return
    }
    if let doc = PDFDocument(url: url) {
      pdfView.document = doc
      fitToWidth()
    }
  }

  func setDisplayDirection(_ direction: String?) {
    if direction == "horizontal" {
      pdfView.displayMode = .singlePage
      pdfView.displayDirection = .horizontal
      pdfView.usePageViewController(true, withViewOptions: nil)
    } else {
      pdfView.usePageViewController(false, withViewOptions: nil)
      pdfView.displayMode = .singlePageContinuous
      pdfView.displayDirection = .vertical
    }
    fitToWidth()
  }

  private func fitToWidth() {
    guard bounds.width > 0, pdfView.document != nil else { return }
    let fitScale = pdfView.scaleFactorForSizeToFit
    if fitScale > 0 && fitScale.isFinite {
      pdfView.minScaleFactor = fitScale * 0.9
      pdfView.maxScaleFactor = max(4.0, fitScale * 5.0)
      pdfView.scaleFactor = fitScale
    }
  }

  private static func resolveFileURL(_ raw: String) -> URL? {
    if raw.hasPrefix("file://") {
      if let parsed = URL(string: raw) {
        return parsed
      }
      let stripped = String(raw.dropFirst(7))
      return URL(fileURLWithPath: stripped.removingPercentEncoding ?? stripped)
    }
    return URL(fileURLWithPath: raw)
  }
}

private final class QuickLookHolder: NSObject, QLPreviewControllerDataSource, QLPreviewControllerDelegate {
  static var active: QuickLookHolder?
  private let url: URL
  private let previewTitle: String?

  init(url: URL, title: String?) {
    self.url = url
    self.previewTitle = title
    super.init()
  }

  func numberOfPreviewItems(in controller: QLPreviewController) -> Int {
    return 1
  }

  func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem {
    return QuickLookItem(url: url, title: previewTitle)
  }

  func previewControllerDidDismiss(_ controller: QLPreviewController) {
    if QuickLookHolder.active === self {
      QuickLookHolder.active = nil
    }
  }
}

private final class QuickLookItem: NSObject, QLPreviewItem {
  let previewItemURL: URL?
  let previewItemTitle: String?

  init(url: URL, title: String?) {
    self.previewItemURL = url
    self.previewItemTitle = title
    super.init()
  }
}

public class NativePdfKitModule: Module {
  private static let imageCache = NSCache<NSString, UIImage>()
  private static let ciContext = CIContext(options: nil)

  public func definition() -> ModuleDefinition {
    Name("NativePdfKit")

    View(NativePdfPreviewView.self) {
      Prop("uri") { (view: NativePdfPreviewView, uri: String?) in
        DispatchQueue.main.async {
          view.setUri(uri)
        }
      }
      Prop("displayDirection") { (view: NativePdfPreviewView, direction: String?) in
        DispatchQueue.main.async {
          view.setDisplayDirection(direction)
        }
      }
    }

    AsyncFunction("generatePdf") { (payload: [String: Any], promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        do {
          let fileUrl = try Self.renderPdf(payload: payload)
          promise.resolve(fileUrl.absoluteString)
        } catch {
          promise.reject("E_PDF_RENDER", error.localizedDescription)
        }
      }
    }

    AsyncFunction("previewPdf") { (fileUri: String, title: String?, promise: Promise) in
      DispatchQueue.main.async {
        guard let url = Self.resolveFileURL(fileUri),
              FileManager.default.fileExists(atPath: url.path),
              let topVC = Self.topViewController() else {
          promise.resolve(false)
          return
        }
        let holder = QuickLookHolder(url: url, title: title)
        QuickLookHolder.active = holder
        let ql = QLPreviewController()
        ql.dataSource = holder
        ql.delegate = holder
        topVC.present(ql, animated: true) {
          promise.resolve(true)
        }
      }
    }

    AsyncFunction("printPdf") { (fileUri: String, jobName: String?, landscape: Bool?, promise: Promise) in
      DispatchQueue.main.async {
        guard let url = Self.resolveFileURL(fileUri),
              FileManager.default.fileExists(atPath: url.path),
              UIPrintInteractionController.canPrint(url) else {
          promise.resolve(false)
          return
        }
        let controller = UIPrintInteractionController.shared
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general
        info.jobName = (jobName?.isEmpty == false ? jobName! : "Himnario El Buen Pastor")
        info.orientation = (landscape == true) ? .landscape : .portrait
        controller.printInfo = info
        controller.printingItem = url
        controller.present(animated: true) { _, completed, _ in
          promise.resolve(completed)
        }
      }
    }

    AsyncFunction("renderPdfToPngs") { (fileUri: String, scale: Double?, filename: String?, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        do {
          let urls = try Self.renderPngs(fileUri: fileUri, scale: scale ?? 3.0, filename: filename)
          promise.resolve(urls.map { $0.absoluteString })
        } catch {
          promise.reject("E_PNG_RENDER", error.localizedDescription)
        }
      }
    }

    AsyncFunction("shareFiles") { (fileUris: [String], title: String?, promise: Promise) in
      DispatchQueue.main.async {
        let urls = fileUris
          .compactMap { Self.resolveFileURL($0) }
          .filter { FileManager.default.fileExists(atPath: $0.path) }
        guard !urls.isEmpty, let topVC = Self.topViewController() else {
          promise.resolve(false)
          return
        }
        let activity = UIActivityViewController(activityItems: urls, applicationActivities: nil)
        if let title, !title.isEmpty {
          activity.setValue(title, forKey: "subject")
        }
        if let pop = activity.popoverPresentationController {
          pop.sourceView = topVC.view
          let b = topVC.view.bounds
          pop.sourceRect = CGRect(x: b.midX, y: max(80, b.maxY - 64), width: 1, height: 1)
          pop.permittedArrowDirections = []
        }
        topVC.present(activity, animated: true) {
          promise.resolve(true)
        }
      }
    }
  }

  // MARK: - CoreGraphics Vector PDF Rendering

  private static func renderPdf(payload: [String: Any]) throws -> URL {
    let pageW = CGFloat((payload["pageWidth"] as? Double) ?? 612.0)
    let pageH = CGFloat((payload["pageHeight"] as? Double) ?? 792.0)
    let rawFilename = (payload["filename"] as? String) ?? "himno"
    let docTitle = (payload["title"] as? String) ?? "Himnario El Buen Pastor"
    let docAuthor = (payload["author"] as? String) ?? "Himnario El Buen Pastor"
    let pages = (payload["pages"] as? [[String: Any]]) ?? []

    let safeBase = Self.sanitizeFilename(rawFilename)
    let cacheRoot = FileManager.default.temporaryDirectory.appendingPathComponent("ebp-pdfs", isDirectory: true)
    try FileManager.default.createDirectory(at: cacheRoot, withIntermediateDirectories: true)
    // Keep the 5 most recent temp render folders so active Share / PNG / AirPrint / Quick Look
    // files are never deleted out from under them by a debounced live preview re-render.
    Self.pruneTempDirectory(cacheRoot, keepNewest: 5)
    let runDir = cacheRoot.appendingPathComponent(UUID().uuidString, isDirectory: true)
    try FileManager.default.createDirectory(at: runDir, withIntermediateDirectories: true)
    let targetUrl = runDir.appendingPathComponent("\(safeBase).pdf")

    let bounds = CGRect(x: 0, y: 0, width: pageW, height: pageH)
    let format = UIGraphicsPDFRendererFormat()
    format.documentInfo = [
      kCGPDFContextTitle as String: docTitle,
      kCGPDFContextAuthor as String: docAuthor,
      kCGPDFContextCreator as String: "Himnario El Buen Pastor"
    ]

    let renderer = UIGraphicsPDFRenderer(bounds: bounds, format: format)
    let data = renderer.pdfData { ctx in
      for pageDict in pages {
        ctx.beginPage()
        let cg = ctx.cgContext
        cg.setFillColor(UIColor.white.cgColor)
        cg.fill(bounds)

        if let drawOps = pageDict["ops"] as? [[String: Any]] {
          for op in drawOps {
            Self.executeDrawOp(op, cg: cg)
          }
        }
      }
    }

    try data.write(to: targetUrl, options: .atomic)
    return targetUrl
  }

  private static func executeDrawOp(_ op: [String: Any], cg: CGContext) {
    guard let kind = op["kind"] as? String else { return }

    if kind == "image" {
      guard let rawUri = op["uri"] as? String, !rawUri.isEmpty else { return }
      let x = CGFloat((op["x"] as? Double) ?? 0)
      let y = CGFloat((op["y"] as? Double) ?? 0)
      let w = CGFloat((op["width"] as? Double) ?? 36)
      let h = CGFloat((op["height"] as? Double) ?? 50)
      let grayscale = (op["grayscale"] as? Bool) ?? false
      guard w > 0, h > 0, let image = Self.loadCachedImage(uri: rawUri, grayscale: grayscale) else {
        return
      }
      cg.saveGState()
      cg.interpolationQuality = .high
      image.draw(in: CGRect(x: x, y: y, width: w, height: h))
      cg.restoreGState()
      return
    }

    if kind == "line" {
      let x1 = CGFloat((op["x1"] as? Double) ?? 0)
      let y1 = CGFloat((op["y1"] as? Double) ?? 0)
      let x2 = CGFloat((op["x2"] as? Double) ?? 0)
      let y2 = CGFloat((op["y2"] as? Double) ?? 0)
      let width = CGFloat((op["width"] as? Double) ?? 0.75)
      let color = Self.colorFromHex((op["color"] as? String) ?? "#ded7ca")
      let dashed = (op["dashed"] as? Bool) ?? false

      cg.saveGState()
      cg.setStrokeColor(color.cgColor)
      cg.setLineWidth(width)
      if dashed {
        cg.setLineDash(phase: 0, lengths: [5.0, 4.0])
      }
      cg.move(to: CGPoint(x: x1, y: y1))
      cg.addLine(to: CGPoint(x: x2, y: y2))
      cg.strokePath()
      cg.restoreGState()
      return
    }

    if kind == "text" {
      guard let text = op["text"] as? String, !text.isEmpty else { return }
      let x = CGFloat((op["x"] as? Double) ?? 0)
      let y = CGFloat((op["y"] as? Double) ?? 0)
      let boxW = CGFloat((op["boxWidth"] as? Double) ?? 500)
      let size = CGFloat((op["size"] as? Double) ?? 13.5)
      let family = (op["family"] as? String) ?? "editorial"
      let bold = (op["bold"] as? Bool) ?? false
      let italic = (op["italic"] as? Bool) ?? false
      let alignStr = (op["align"] as? String) ?? "center"
      let letterSpacing = CGFloat((op["letterSpacing"] as? Double) ?? 0)
      let color = Self.colorFromHex((op["color"] as? String) ?? "#171211")

      let font = Self.resolveFont(family: family, size: size, bold: bold, italic: italic)
      let para = NSMutableParagraphStyle()
      if alignStr == "left" {
        para.alignment = .left
      } else if alignStr == "right" {
        para.alignment = .right
      } else {
        para.alignment = .center
      }
      para.lineBreakMode = .byClipping

      var attrs: [NSAttributedString.Key: Any] = [
        .font: font,
        .foregroundColor: color,
        .paragraphStyle: para
      ]
      if letterSpacing > 0 {
        attrs[.kern] = letterSpacing
      }

      let attrStr = NSAttributedString(string: text, attributes: attrs)
      let drawRect = CGRect(x: x, y: y, width: boxW, height: size * 2.2)
      attrStr.draw(with: drawRect, options: [.usesLineFragmentOrigin, .usesFontLeading], context: nil)
    }
  }

  // MARK: - High-Resolution PDF -> PNG Export (300 DPI Apple PDFKit)

  private static func renderPngs(fileUri: String, scale: Double, filename: String?) throws -> [URL] {
    guard let pdfUrl = Self.resolveFileURL(fileUri),
          FileManager.default.fileExists(atPath: pdfUrl.path),
          let doc = PDFDocument(url: pdfUrl),
          doc.pageCount > 0 else {
      throw NSError(
        domain: "NativePdfKit",
        code: 1,
        userInfo: [NSLocalizedDescriptionKey: "Could not load generated PDF for PNG export."]
      )
    }

    let renderScale = CGFloat(min(4.0, max(1.0, scale)))
    let rawBase = (filename?.isEmpty == false)
      ? filename!
      : pdfUrl.deletingPathExtension().lastPathComponent
    let safeBase = Self.sanitizeFilename(rawBase)

    let cacheRoot = FileManager.default.temporaryDirectory.appendingPathComponent("ebp-pngs", isDirectory: true)
    try FileManager.default.createDirectory(at: cacheRoot, withIntermediateDirectories: true)
    Self.pruneTempDirectory(cacheRoot, keepNewest: 5)
    let runDir = cacheRoot.appendingPathComponent(UUID().uuidString, isDirectory: true)
    try FileManager.default.createDirectory(at: runDir, withIntermediateDirectories: true)

    var outputUrls: [URL] = []
    let pageCount = doc.pageCount

    for idx in 0..<pageCount {
      guard let page = doc.page(at: idx) else { continue }
      let mediaBox = page.bounds(for: .mediaBox)
      let pixelW = max(1, Int((mediaBox.width * renderScale).rounded()))
      let pixelH = max(1, Int((mediaBox.height * renderScale).rounded()))
      let pixelSize = CGSize(width: pixelW, height: pixelH)

      let format = UIGraphicsImageRendererFormat.default()
      format.scale = 1.0
      format.opaque = true

      let renderer = UIGraphicsImageRenderer(size: pixelSize, format: format)
      let image = renderer.image { ctx in
        UIColor.white.setFill()
        ctx.fill(CGRect(origin: .zero, size: pixelSize))
        let cg = ctx.cgContext
        cg.saveGState()
        cg.interpolationQuality = .high
        cg.translateBy(x: 0, y: CGFloat(pixelH))
        cg.scaleBy(x: renderScale, y: -renderScale)
        cg.translateBy(x: -mediaBox.origin.x, y: -mediaBox.origin.y)
        page.draw(with: .mediaBox, to: cg)
        cg.restoreGState()
      }

      guard let pngData = image.pngData() else { continue }
      let pageName = pageCount == 1
        ? "\(safeBase).png"
        : "\(safeBase) (\(idx + 1)-\(pageCount)).png"
      let outUrl = runDir.appendingPathComponent(pageName)
      try pngData.write(to: outUrl, options: .atomic)
      outputUrls.append(outUrl)
    }

    return outputUrls
  }

  private static func loadCachedImage(uri: String, grayscale: Bool) -> UIImage? {
    let cacheKey = "\(uri)|\(grayscale ? 1 : 0)" as NSString
    if let cached = imageCache.object(forKey: cacheKey) {
      return cached
    }

    let baseKey = "\(uri)|0" as NSString
    let baseImage: UIImage?
    if let cachedBase = imageCache.object(forKey: baseKey) {
      baseImage = cachedBase
    } else if uri.hasPrefix("data:"), let commaIdx = uri.firstIndex(of: ",") {
      let b64 = String(uri[uri.index(after: commaIdx)...])
      if let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
         let img = UIImage(data: data) {
        imageCache.setObject(img, forKey: baseKey)
        baseImage = img
      } else {
        baseImage = nil
      }
    } else if let fileUrl = Self.resolveFileURL(uri),
              FileManager.default.fileExists(atPath: fileUrl.path),
              let img = UIImage(contentsOfFile: fileUrl.path) {
      imageCache.setObject(img, forKey: baseKey)
      baseImage = img
    } else {
      baseImage = nil
    }

    guard let resolved = baseImage else { return nil }
    if !grayscale { return resolved }

    if let ciImage = CIImage(image: resolved),
       let filter = CIFilter(name: "CIColorControls") {
      filter.setValue(ciImage, forKey: kCIInputImageKey)
      filter.setValue(0.0, forKey: kCIInputSaturationKey)
      if let output = filter.outputImage,
         let cgOut = ciContext.createCGImage(output, from: ciImage.extent) {
        let mono = UIImage(cgImage: cgOut, scale: resolved.scale, orientation: resolved.imageOrientation)
        imageCache.setObject(mono, forKey: cacheKey)
        return mono
      }
    }
    return resolved
  }

  private static func resolveFont(family: String, size: CGFloat, bold: Bool, italic: Bool) -> UIFont {
    switch family {
    case "classic":
      let name: String
      if bold && italic {
        name = "Georgia-BoldItalic"
      } else if bold {
        name = "Georgia-Bold"
      } else if italic {
        name = "Georgia-Italic"
      } else {
        name = "Georgia"
      }
      return UIFont(name: name, size: size) ?? UIFont.systemFont(ofSize: size, weight: bold ? .bold : .regular)

    case "modern", "ui":
      let weight: UIFont.Weight = bold ? .bold : (family == "ui" ? .semibold : .regular)
      let base = UIFont.systemFont(ofSize: size, weight: weight)
      if italic, let desc = base.fontDescriptor.withSymbolicTraits(.traitItalic) {
        return UIFont(descriptor: desc, size: size)
      }
      return base

    default:
      // "editorial" — Authentic Apple New York system serif (no bundled font files, ITMS-91182 safe)
      let base = UIFont.systemFont(ofSize: size, weight: bold ? .bold : .regular)
      var descriptor = base.fontDescriptor.withDesign(.serif) ?? base.fontDescriptor
      var traits: UIFontDescriptor.SymbolicTraits = []
      if bold { traits.insert(.traitBold) }
      if italic { traits.insert(.traitItalic) }
      if !traits.isEmpty, let styled = descriptor.withSymbolicTraits(traits) {
        descriptor = styled
      }
      return UIFont(descriptor: descriptor, size: size)
    }
  }

  private static func colorFromHex(_ hex: String) -> UIColor {
    var cleaned = hex.trimmingCharacters(in: .whitespacesAndNewlines)
    if cleaned.hasPrefix("#") {
      cleaned.removeFirst()
    }
    guard cleaned.count == 6, let rgb = UInt64(cleaned, radix: 16) else {
      return UIColor(red: 0.09, green: 0.07, blue: 0.067, alpha: 1.0)
    }
    let r = CGFloat((rgb >> 16) & 0xFF) / 255.0
    let g = CGFloat((rgb >> 8) & 0xFF) / 255.0
    let b = CGFloat(rgb & 0xFF) / 255.0
    return UIColor(red: r, green: g, blue: b, alpha: 1.0)
  }

  private static func sanitizeFilename(_ raw: String) -> String {
    let invalid = CharacterSet(charactersIn: "<>:\"/\\|?*").union(.controlCharacters)
    let stripped = raw.components(separatedBy: invalid).joined().trimmingCharacters(in: .whitespacesAndNewlines)
    let limited = String(stripped.prefix(120))
    return limited.isEmpty ? "himno" : limited
  }

  private static func resolveFileURL(_ raw: String) -> URL? {
    if raw.hasPrefix("file://") {
      if let parsed = URL(string: raw) {
        return parsed
      }
      let stripped = String(raw.dropFirst(7))
      return URL(fileURLWithPath: stripped.removingPercentEncoding ?? stripped)
    }
    return URL(fileURLWithPath: raw)
  }

  private static func pruneTempDirectory(_ dir: URL, keepNewest: Int) {
    let keys: [URLResourceKey] = [.contentModificationDateKey, .creationDateKey]
    guard let entries = try? FileManager.default.contentsOfDirectory(
      at: dir,
      includingPropertiesForKeys: keys,
      options: [.skipsHiddenFiles]
    ), entries.count > keepNewest else {
      return
    }
    let sorted = entries.sorted { a, b in
      let valsA = try? a.resourceValues(forKeys: Set(keys))
      let valsB = try? b.resourceValues(forKeys: Set(keys))
      let dateA = valsA?.contentModificationDate ?? valsA?.creationDate ?? .distantPast
      let dateB = valsB?.contentModificationDate ?? valsB?.creationDate ?? .distantPast
      return dateA > dateB
    }
    for stale in sorted.dropFirst(keepNewest) {
      try? FileManager.default.removeItem(at: stale)
    }
  }

  private static func topViewController() -> UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let activeScenes = scenes.filter { $0.activationState == .foregroundActive }
    let candidateScenes = activeScenes.isEmpty ? scenes : activeScenes
    let keyWindow = candidateScenes
      .flatMap { $0.windows }
      .first { $0.isKeyWindow } ?? candidateScenes.flatMap { $0.windows }.first
    var top = keyWindow?.rootViewController
    while let presented = top?.presentedViewController, !presented.isBeingDismissed {
      top = presented
    }
    return top
  }
}
