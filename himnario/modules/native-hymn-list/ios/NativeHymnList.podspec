Pod::Spec.new do |s|
  s.name           = 'NativeHymnList'
  s.version        = '1.0.0'
  s.summary        = 'Native iOS 120Hz UITableView hymn list for Himnario El Buen Pastor'
  s.description    = 'Renders the Hymns and Estribillos catalog using UIKit UITableView cell recycling, a synchronous 120Hz right-edge scrubber, and lazy UIContextMenuConfiguration menus with zero fast-scroll blanking.'
  s.author         = 'IDDV El Buen Pastor'
  s.homepage       = 'https://himnarioebp.com'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'UIKit', 'CoreText'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
