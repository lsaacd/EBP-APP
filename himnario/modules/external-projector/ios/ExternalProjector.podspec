Pod::Spec.new do |s|
  s.name           = 'ExternalProjector'
  s.version        = '1.0.0'
  s.summary        = 'Native iOS AirPlay and HDMI External Display presenter for Himnario El Buen Pastor'
  s.description    = 'Renders clean lyrics-only hymn slides on connected external displays while the iPhone/iPad acts as an operator remote.'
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
