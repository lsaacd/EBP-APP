/** Main tabs: continuous adjacent-scene paging with platform-specific bar artwork. */
import { fonts } from '../../theme/theme';
import React from 'react';
import { NativeTabs } from 'expo-router/native-tabs';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { withLayoutContext } from 'expo-router';
import type { ParamListBase, TabNavigationState } from 'expo-router/react-navigation';
import type { BottomTabNavigationOptions, BottomTabNavigationEventMap } from 'expo-router/js-tabs';
import { createSwipeTabsNavigator } from '../../components/SwipeTabsNavigator';
import * as Haptics from '../../utils/haptics';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ANDROID_BOTTOM_BAR_HEIGHT } from '../../components/androidBottomLayout';
import HomeTabIcon from '../../components/HomeTabIcon';
import { useTheme } from '../../theme/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { useFriends } from '../../utils/friendsStore';
import { useNotifications } from '../../utils/notificationsStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MiniPlayer from '../../components/MiniPlayer';

const SwipeTabs = createSwipeTabsNavigator();
const Tabs = withLayoutContext<BottomTabNavigationOptions, typeof SwipeTabs.Navigator, TabNavigationState<ParamListBase>, BottomTabNavigationEventMap>(SwipeTabs.Navigator);

// Android bottom bar used by the shared gesture-driven scene pager.
function PlatformBottomBar({ state, descriptors, navigation }: any) {
  const { isDarkMode } = useTheme();
  const { user } = useAuth();
  const { badgeCount: friendsBadge } = useFriends();
  const { unreadCount: notificationsUnread } = useNotifications();
  const communityBadge = user ? friendsBadge + notificationsUnread : 0;
  const insets = useSafeAreaInsets();
  const barHeight = ANDROID_BOTTOM_BAR_HEIGHT;
  const activeColor = isDarkMode ? '#ffffff' : '#6e1619';
  const inactiveColor = isDarkMode ? '#8e8e93' : '#747366';

  return (
    <View
      style={[
        navStyles.bar,
        {
          backgroundColor: isDarkMode ? '#0d0d0d' : '#fcf9f2',
          paddingBottom: insets.bottom,
          height: barHeight + insets.bottom,
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          navStyles.topBorder,
          { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.10)' : '#e3dfd3' },
        ]}
      />
      <View style={[navStyles.row, { height: barHeight }]}>
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          if (options.href === null) return null;
          const selected = state.index === index;
          const itemColor = selected ? activeColor : inactiveColor;

          return (
            <Pressable
              key={route.key}
              style={[navStyles.tab, { height: barHeight }]}
              accessibilityRole="tab"
              accessibilityLabel={options.title}
              accessibilityState={{ selected }}
              onLongPress={() =>
                navigation.emit({ type: 'tabLongPress', target: route.key })
              }
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!selected && !event.defaultPrevented) {
                  Haptics.selectionAsync().catch(() => {});
                  navigation.navigate(route.name);
                }
              }}
            >
              <View style={navStyles.itemStack}>
                {route.name === 'home' ? (
                  <HomeTabIcon
                    selected={selected}
                    size={28}
                    color={itemColor}
                  />
                ) : (
                  <View style={navStyles.iconBadgeWrap}>
                    <Ionicons
                      name={androidTabIcon(route.name, selected)}
                      size={28}
                      color={itemColor}
                    />
                    {route.name === 'community' && communityBadge > 0 ? (
                      <View style={navStyles.androidBadge}>
                        <Text style={navStyles.androidBadgeText}>
                          {communityBadge > 99 ? '99+' : String(communityBadge)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                )}
                <Text
                  style={[
                    navStyles.tabLabel,
                    {
                      color: itemColor,
                      ...fonts.sansBold,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {options.title}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function AndroidPagerTabs() {
  const { t } = useLanguage();

  return (
    <Tabs
      tabBar={(props: any) => <PlatformBottomBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          elevation: 0,
          borderTopWidth: 0,
          height: 0,
        },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t.tabHome }} />
      <Tabs.Screen name="hymns" options={{ title: t.tabHymns }} />
      <Tabs.Screen name="favorites" options={{ title: t.tabFavorites }} />
      <Tabs.Screen name="community" options={{ title: t.tabChurch }} />
    </Tabs>
  );
}

const TAB_ICONS: Record<
  string,
  [
    ComponentProps<typeof Ionicons>['name'],
    ComponentProps<typeof Ionicons>['name'],
  ]
> = {
  home: ['home-outline', 'home'],
  hymns: ['book-outline', 'book'],
  favorites: ['bookmark-outline', 'bookmark'],
  community: ['business-outline', 'business'],
};

function androidTabIcon(route: string, selected: boolean) {
  return (TAB_ICONS[route] ?? TAB_ICONS.home)[selected ? 1 : 0];
}

const navStyles = StyleSheet.create({
  bar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  topBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  row: {
    height: ANDROID_BOTTOM_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  tab: {
    flex: 1,
    height: ANDROID_BOTTOM_BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemStack: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  iconBadgeWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  androidBadge: {
    position: 'absolute',
    top: -3,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: '#D64545',
    alignItems: 'center',
    justifyContent: 'center',
  },
  androidBadgeText: {
    ...fonts.sansBold,
    fontSize: 9.5,
    color: '#FFFFFF',
    lineHeight: 11,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: -0.1,
    lineHeight: 13.5,
    marginTop: 1,
    includeFontPadding: false,
    textAlign: 'center',
  },
});

function isIOS26OrLater(): boolean {
  if (Platform.OS !== 'ios') return false;
  return parseInt(String(Platform.Version), 10) >= 26;
}

function NativeTabAccessoryMiniPlayer() {
  const placement = NativeTabs.BottomAccessory.usePlacement();
  return (
    <MiniPlayer
      variant="accessory"
      accessoryPlacement={placement}
      showWhileExpanded
    />
  );
}

function IOSTabs() {
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { currentHymnId } = useNowPlaying();
  const { badgeCount: friendsBadge } = useFriends();
  const { unreadCount: notificationsUnread } = useNotifications();
  const communityBadge = user ? friendsBadge + notificationsUnread : 0;
  const useBottomAccessory = isIOS26OrLater() && Boolean(currentHymnId);

  const activeColor = isDarkMode ? '#ffffff' : theme.primary;
  const inactiveColor = isDarkMode ? '#8e8e93' : '#5c5b52';

  return (
    <NativeTabs
      tintColor={activeColor}
      iconColor={{
        default: inactiveColor,
        selected: activeColor,
      }}
      minimizeBehavior={useBottomAccessory ? 'onScrollDown' : 'never'}
      titlePositionAdjustment={{ vertical: -2 }}
      screenListeners={{
        tabPress: () => Haptics.haptic.selection(),
      }}
      labelStyle={{
        default: {
          fontSize: 10.5,
          fontWeight: '700',
          color: inactiveColor,
        },
        selected: {
          fontSize: 10.5,
          fontWeight: '700',
          color: activeColor,
        },
      }}
      disableTransparentOnScrollEdge={true}
    >
      <NativeTabs.Trigger
        name="home"
        disableTransparentOnScrollEdge
        // Home positions its content manually below the large "Inicio" header,
        // so disable automatic scroll-view content inset adjustment on iOS.
        disableAutomaticContentInsets
      >
        <NativeTabs.Trigger.Icon
          src={{
            default: require('../../assets/images/ios-tabs/tab-home-outline.png'),
            selected: require('../../assets/images/ios-tabs/tab-home-filled.png'),
          }}
        />
        <NativeTabs.Trigger.Label>{t.tabHome}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {/* iOS-only 32pt template PNGs share identical frames so UIKit lays out
          every label at the same baseline from the very first render. */}
      <NativeTabs.Trigger name="hymns" disableTransparentOnScrollEdge>
        <NativeTabs.Trigger.Icon
          src={{
            default: require('../../assets/images/ios-tabs/tab-hymns-outline.png'),
            selected: require('../../assets/images/ios-tabs/tab-hymns-filled.png'),
          }}
        />
        <NativeTabs.Trigger.Label>{t.tabHymns}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="favorites"
        disableTransparentOnScrollEdge
        // Favorites positions its content manually below the large header,
        // so disable automatic scroll-view content inset adjustment on iOS.
        disableAutomaticContentInsets
      >
        <NativeTabs.Trigger.Icon
          src={{
            default: require('../../assets/images/ios-tabs/tab-favorites-outline.png'),
            selected: require('../../assets/images/ios-tabs/tab-favorites-filled.png'),
          }}
        />
        <NativeTabs.Trigger.Label>{t.tabFavorites}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="community"
        disableTransparentOnScrollEdge
        // CommunityHub bleeds its Templo Mayor SVG hero behind the status bar,
        // so disable automatic scroll-view content inset adjustment on iOS.
        disableAutomaticContentInsets
      >
        <NativeTabs.Trigger.Icon
          src={{
            default: require('../../assets/images/ios-tabs/tab-church-outline.png'),
            selected: require('../../assets/images/ios-tabs/tab-church-filled.png'),
          }}
        />
        <NativeTabs.Trigger.Label>{t.tabChurch}</NativeTabs.Trigger.Label>
        {communityBadge > 0 ? (
          <NativeTabs.Trigger.Badge>
            {communityBadge > 99 ? '99+' : String(communityBadge)}
          </NativeTabs.Trigger.Badge>
        ) : null}
      </NativeTabs.Trigger>

      {useBottomAccessory ? (
        <NativeTabs.BottomAccessory>
          <NativeTabAccessoryMiniPlayer />
        </NativeTabs.BottomAccessory>
      ) : null}
    </NativeTabs>
  );
}


export default function TabLayout() {
  return Platform.OS === 'ios' ? <IOSTabs /> : <AndroidPagerTabs />;
}
