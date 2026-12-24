import React from 'react';
import Svg, { Path } from 'react-native-svg';

export interface ProjectorIconProps {
  size?: number;
  color: string;
}

/** Shared AirPlay / sanctuary-screen projection icon used in MusicPlayer and the reader Cloud popover. */
export default function ProjectorIcon({ size = 24, color }: ProjectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5.6 17.5H4.4C3.07 17.5 2 16.43 2 15.1V6.4C2 5.07 3.07 4 4.4 4H19.6C20.93 4 22 5.07 22 6.4V15.1C22 16.43 20.93 17.5 19.6 17.5H18.4"
        stroke={color}
        strokeWidth={2.05}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M12 13.5L7.6 19.6H16.4L12 13.5Z" fill={color} />
    </Svg>
  );
}
