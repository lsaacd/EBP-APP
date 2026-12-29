Pod::Spec.new do |s|
  s.name           = 'NativeMusicPlayer'
  s.version        = '1.0.0'
  s.summary        = 'Native iOS 26 SwiftUI Liquid Glass Music Player for Himnario El Buen Pastor'
  s.description    = 'Renders the full-screen portrait and 2-column landscape Music Player natively in SwiftUI with iOS 26 Liquid Glass surfaces, native Menu popovers, elastic hairline scrubbing, horizontal artwork swipe-to-skip, AVRoutePickerView AirPlay, and a native Up Next queue sheet.'
  s.author         = 'IDDV El Buen Pastor'
  s.homepage       = 'https://himnarioebp.com'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'UIKit', 'SwiftUI', 'AVKit'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
