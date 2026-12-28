Pod::Spec.new do |s|
  s.name           = 'HomeQuickActions'
  s.version        = '1.0.0'
  s.summary        = 'Native iOS Home Screen Quick Actions for Himnario El Buen Pastor'
  s.description    = 'Registers localized iOS Home Screen icon long-press quick actions (Search Hymn, Favorites, Churches, Daily Verse) and dispatches both cold-launch and warm triggers safely to JS.'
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
