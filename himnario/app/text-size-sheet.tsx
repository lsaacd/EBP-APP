/**
 * TextSizeSheet Route (`/text-size-sheet`) — Fallback route delegating cleanly
 * to the compact floating Liquid Glass `TextSizeSheet` popover.
 */
import React from 'react';
import { useRouter } from 'expo-router';
import TextSizeSheet from '../components/TextSizeSheet';

export default function TextSizeSheetScreen() {
  const router = useRouter();
  return <TextSizeSheet visible onClose={() => router.back()} />;
}
