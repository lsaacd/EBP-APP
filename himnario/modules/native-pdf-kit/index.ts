import React from 'react';
import { Platform, type ViewProps } from 'react-native';
import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';

export type NativePdfDrawOp =
  | {
      kind: 'line';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      width?: number;
      color: string;
      dashed?: boolean;
    }
  | {
      kind: 'text';
      text: string;
      x: number;
      y: number;
      boxWidth: number;
      size: number;
      family: 'editorial' | 'classic' | 'modern' | 'ui';
      bold?: boolean;
      italic?: boolean;
      align: 'left' | 'center' | 'right';
      letterSpacing?: number;
      color: string;
    }
  | {
      kind: 'image';
      uri: string;
      x: number;
      y: number;
      width: number;
      height: number;
      grayscale?: boolean;
    };

export interface NativePdfPayload {
  pageWidth: number;
  pageHeight: number;
  filename: string;
  title: string;
  author?: string;
  pages: { ops: NativePdfDrawOp[] }[];
}

interface NativePdfKitModuleType {
  generatePdf(payload: NativePdfPayload): Promise<string>;
  previewPdf(fileUri: string, title?: string | null): Promise<boolean>;
  printPdf(fileUri: string, jobName?: string | null, landscape?: boolean): Promise<boolean>;
  renderPdfToPngs?(fileUri: string, scale?: number | null, filename?: string | null): Promise<string[]>;
  shareFiles?(fileUris: string[], title?: string | null): Promise<boolean>;
}

const nativeModule =
  Platform.OS === 'ios'
    ? requireOptionalNativeModule<NativePdfKitModuleType>('NativePdfKit')
    : null;

export interface NativePdfPreviewViewProps extends ViewProps {
  uri?: string | null;
  displayDirection?: 'vertical' | 'horizontal';
}

let cachedNativeView: React.ComponentType<NativePdfPreviewViewProps> | null = null;
let viewChecked = false;

export function getNativePdfPreviewView(): React.ComponentType<NativePdfPreviewViewProps> | null {
  if (Platform.OS !== 'ios' || !nativeModule) return null;
  if (viewChecked) return cachedNativeView;
  viewChecked = true;
  try {
    cachedNativeView = requireNativeViewManager<NativePdfPreviewViewProps>('NativePdfKit');
  } catch {
    cachedNativeView = null;
  }
  return cachedNativeView;
}

export function isNativePdfKitAvailable(): boolean {
  return Boolean(nativeModule);
}

export async function generateNativePdf(payload: NativePdfPayload): Promise<string | null> {
  if (!nativeModule?.generatePdf) return null;
  return await nativeModule.generatePdf(payload);
}

export async function openNativeQuickLook(
  fileUri: string,
  title?: string | null,
): Promise<boolean> {
  if (!nativeModule?.previewPdf) return false;
  try {
    return await nativeModule.previewPdf(fileUri, title ?? null);
  } catch {
    return false;
  }
}

export async function printNativePdf(
  fileUri: string,
  jobName?: string | null,
  landscape = false,
): Promise<boolean> {
  if (!nativeModule?.printPdf) return false;
  try {
    return await nativeModule.printPdf(fileUri, jobName ?? null, landscape);
  } catch {
    return false;
  }
}

export function isNativePdfPngAvailable(): boolean {
  return Boolean(nativeModule?.renderPdfToPngs);
}

export async function renderNativePdfToPngs(
  fileUri: string,
  scale = 3.0,
  filename?: string | null,
): Promise<string[] | null> {
  if (!nativeModule?.renderPdfToPngs) return null;
  return await nativeModule.renderPdfToPngs(fileUri, scale, filename ?? null);
}

export async function shareNativeFiles(
  fileUris: string[],
  title?: string | null,
): Promise<boolean> {
  if (!nativeModule?.shareFiles || !fileUris.length) return false;
  try {
    return await nativeModule.shareFiles(fileUris, title ?? null);
  } catch {
    return false;
  }
}
