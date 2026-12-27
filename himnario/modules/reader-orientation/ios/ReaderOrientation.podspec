Pod::Spec.new do |s|
  s.name           = 'ReaderOrientation'
  s.version        = '1.0.0'
  s.summary        = 'Native iOS per-screen orientation controller for Himnario El Buen Pastor'
  s.description    = 'Locks iPhone to portrait globally while safely unlocking native landscape rotation on focused hymn and projector screens using UIWindowScene.requestGeometryUpdate.'
  s.author         = 'IDDV El Buen Pastor'
  s.homepage       = 'https://himnarioebp.com'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'UIKit'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
