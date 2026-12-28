Pod::Spec.new do |s|
  s.name           = 'AirplayRoutePicker'
  s.version        = '1.0.0'
  s.summary        = 'Native iOS AVRoutePickerView for Himnario El Buen Pastor'
  s.description    = 'Exposes Apple AVKit AVRoutePickerView so listeners can route hymn audio directly to AirPods, Bluetooth speakers, HomePod, or AirPlay receivers.'
  s.author         = 'IDDV El Buen Pastor'
  s.homepage       = 'https://himnarioebp.com'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'UIKit', 'AVKit'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
