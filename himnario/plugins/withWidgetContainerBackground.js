const { withXcodeProject } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Ensures the iOS 17+ `.containerBackground(for: .widget)` modifier is always
 * present on every generated `ExpoWidgetsTarget/*.swift` widget entry (e.g.
 * `DailyVerseWidget.swift`, `DailyHymnWidget.swift`) — workaround for
 * expo/expo#46200 where JS-declared containerBackground can be omitted.
 *
 * - `DailyHymnWidget.swift`: Signature warm linen paper (#F2EFE7) across light & dark
 *   Home Screens for a calm printed-stationery card feel.
 * - Other widgets (`DailyVerseWidget.swift`): Sacred Ink adaptive light (#FAF5EE) /
 *   dark (#121214).
 */
const ENTRY = 'WidgetsEntryView(entry: entry)';

const PATCHED_ADAPTIVE = `if #available(iOS 17.0, *) {
        WidgetsEntryView(entry: entry)
          .containerBackground(for: .widget) {
            Color(UIColor { traits in
              traits.userInterfaceStyle == .dark
                ? UIColor(red: 18 / 255, green: 18 / 255, blue: 20 / 255, alpha: 1)
                : UIColor(red: 250 / 255, green: 245 / 255, blue: 238 / 255, alpha: 1)
            })
          }
      } else {
        WidgetsEntryView(entry: entry)
      }`;

const PATCHED_WARM_PAPER = `if #available(iOS 17.0, *) {
        WidgetsEntryView(entry: entry)
          .containerBackground(for: .widget) {
            Color(red: 242 / 255, green: 239 / 255, blue: 231 / 255)
          }
      } else {
        WidgetsEntryView(entry: entry)
      }`;

function patchWidgetSwiftDir(widgetsDir) {
  if (!fs.existsSync(widgetsDir)) return [];
  const patched = [];
  for (const name of fs.readdirSync(widgetsDir)) {
    if (!name.endsWith('.swift')) continue;
    const file = path.join(widgetsDir, name);
    const source = fs.readFileSync(file, 'utf8');
    if (source.includes(ENTRY) && !source.includes('containerBackground')) {
      const replacement =
        name === 'DailyHymnWidget.swift' ? PATCHED_WARM_PAPER : PATCHED_ADAPTIVE;
      fs.writeFileSync(file, source.replace(ENTRY, replacement));
      patched.push(name);
    }
  }
  return patched;
}

module.exports = function withWidgetContainerBackground(config) {
  return withXcodeProject(config, (modConfig) => {
    const widgetsDir = path.join(
      modConfig.modRequest.platformProjectRoot,
      'ExpoWidgetsTarget',
    );
    patchWidgetSwiftDir(widgetsDir);
    return modConfig;
  });
};
module.exports.patchWidgetSwiftDir = patchWidgetSwiftDir;
