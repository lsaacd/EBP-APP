Pod::Spec.new do |s|
  s.name           = 'NativePdfKit'
  s.version        = '1.0.0'
  s.summary        = 'Native iOS PDFKit renderer, inline PDFView, QuickLook Markup, and AirPrint for Himnario El Buen Pastor'
  s.description    = 'Renders crisp vector PDF hymn sheets using Apple UIGraphicsPDFRenderer, previews inline via PDFKit.PDFView, and opens QuickLook / AirPrint.'
  s.author         = 'IDDV El Buen Pastor'
  s.homepage       = 'https://himnarioebp.com'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'PDFKit', 'QuickLook', 'UIKit', 'CoreGraphics', 'CoreImage'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
