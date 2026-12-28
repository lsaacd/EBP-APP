import React from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';

export interface AirplayRoutePickerProps {
  style?: StyleProp<ViewStyle>;
  tintColor?: string;
  activeTintColor?: string;
  prioritizesVideoDevices?: boolean;
  accessibilityLabelText?: string;
}

const nativeModule =
  Platform.OS === 'ios' ? requireOptionalNativeModule('AirplayRoutePicker') : null;

const NativeAirplayView: React.ComponentType<AirplayRoutePickerProps> | null =
  nativeModule
    ? requireNativeView<AirplayRoutePickerProps>('AirplayRoutePicker', 'AirplayRoutePickerView')
    : null;

/**
 * Returns true on iOS binaries containing the native AVRoutePickerView module
 * (Build #57+). Returns false on Android, Web, and older iOS builds.
 */
export function isAirplayRoutePickerAvailable(): boolean {
  return Boolean(NativeAirplayView);
}

export function AirplayRoutePicker(props: AirplayRoutePickerProps): React.ReactElement | null {
  if (!NativeAirplayView) {
    return null;
  }
  return React.createElement(NativeAirplayView, {
    prioritizesVideoDevices: false,
    ...props,
  });
}
