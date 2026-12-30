Pod::Spec.new do |s|
  s.name           = 'NativeMusicPlayer'
  s.version        = '1.1.0'
  s.summary        = 'Native iOS 26/27 SwiftUI Liquid Glass Music Player for Himnario El Buen Pastor'
  s.description    = 'Renders the full-screen portrait, 2-pane sideways landscape, and iPhone Duo adaptive Music Player natively in SwiftUI with iOS 26 Liquid Glass surfaces, inline hymn lyrics, embedded Up Next queue, MPVolumeView hardware volume, AVRoutePickerView AirPlay, and iOS 27.1 ArrangementView fold support.'
  s.author         = 'IDDV El Buen Pastor'
  s.homepage       = 'https://himnarioebp.com'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'UIKit', 'SwiftUI', 'AVKit', 'MediaPlayer'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule',
    'SWIFT_ACTIVE_COMPILATION_CONDITIONS[sdk=iphoneos27.1*]' => '$(inherited) HAS_ARRANGEMENT_VIEW',
    'SWIFT_ACTIVE_COMPILATION_CONDITIONS[sdk=iphonesimulator27.1*]' => '$(inherited) HAS_ARRANGEMENT_VIEW',
    'SWIFT_ACTIVE_COMPILATION_CONDITIONS[sdk=iphoneos27.2*]' => '$(inherited) HAS_ARRANGEMENT_VIEW',
    'SWIFT_ACTIVE_COMPILATION_CONDITIONS[sdk=iphonesimulator27.2*]' => '$(inherited) HAS_ARRANGEMENT_VIEW',
    'SWIFT_ACTIVE_COMPILATION_CONDITIONS[sdk=iphoneos28*]' => '$(inherited) HAS_ARRANGEMENT_VIEW',
    'SWIFT_ACTIVE_COMPILATION_CONDITIONS[sdk=iphonesimulator28*]' => '$(inherited) HAS_ARRANGEMENT_VIEW'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
