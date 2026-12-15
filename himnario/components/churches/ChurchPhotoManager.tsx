/**
 * ChurchPhotoManager — Reusable photo uploader & organizer for Churches.
 *
 * Features:
 * - Parallel local preview placeholders while uploading (zero dead wait)
 * - Numbered order pills ("★ 1", "2", "3"...) + inline 1-tap ← / ★ / → controls
 * - Native iOS Expo SDK 58 drag-and-drop reorder sheet (`@expo/ui/swift-ui`
 *   `<List>` + `<List.ForEach onMove>` with `editMode="active"`) with Android fallback
 */
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { fonts } from "../../theme/theme";
import * as Haptics from "../../utils/haptics";
import { getExpoSwiftUI } from "../../utils/expoSwiftUI";
import {
  applySwiftUIMove,
  movePhotoByDelta,
  promotePhotoToCover,
} from "../../utils/churchPhotoOrder";
import type { PendingLocalPhoto } from "../../utils/churchPhotoUpload";
import AppMenuIcon from "../AppMenuIcon";
import GlassCloseButton from "../GlassCloseButton";

export interface ChurchPhotoManagerProps {
  photos: string[];
  onChangePhotos: (next: string[]) => void;
  maxPhotos: number;
  disabled?: boolean;
  uploading?: boolean;
  uploadingLabel?: string;
  pendingLocal?: PendingLocalPhoto[];
  onPickPhotos: (source: "camera" | "library") => void;
  photoUrlDraft: string;
  onChangePhotoUrlDraft: (text: string) => void;
  onAddPhotoUrl: () => void;
  onToast?: (title: string) => void;
  surfaceBg: string;
  subtleBg: string;
  borderColor: string;
  /** Optional header element such as the Conservar/Agregar/Reemplazar selector. */
  headerExtra?: React.ReactNode;
  /** When set, shows existing photos read-only (e.g. `photosMode === "keep"`). */
  readOnlyPreviewPhotos?: string[];
  /** Hide the default card wrapper when embedded inside an already-styled modal. */
  bare?: boolean;
}

export default function ChurchPhotoManager({
  photos,
  onChangePhotos,
  maxPhotos,
  disabled = false,
  uploading = false,
  uploadingLabel,
  pendingLocal = [],
  onPickPhotos,
  photoUrlDraft,
  onChangePhotoUrlDraft,
  onAddPhotoUrl,
  onToast,
  surfaceBg,
  subtleBg,
  borderColor,
  headerExtra,
  readOnlyPreviewPhotos,
  bare = false,
}: ChurchPhotoManagerProps) {
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === "ios";
  const swiftUI = isIOS ? getExpoSwiftUI() : null;

  const [showUrlInput, setShowUrlInput] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);

  const mutedText = isDarkMode
    ? "rgba(235,235,245,0.60)"
    : theme.onSurfaceVariant;
  const totalCount = photos.length + pendingLocal.length;
  const canAddMore = !disabled && !uploading && totalCount < maxPhotos;
  const isReadOnly = Array.isArray(readOnlyPreviewPhotos);

  const handleMakeCover = useCallback(
    (idx: number) => {
      if (idx <= 0 || disabled) return;
      Haptics.selectionAsync();
      onChangePhotos(promotePhotoToCover(photos, idx));
      onToast?.(t.churchCoverUpdatedToast);
    },
    [disabled, onChangePhotos, onToast, photos, t.churchCoverUpdatedToast],
  );

  const handleNudge = useCallback(
    (idx: number, delta: -1 | 1) => {
      if (disabled) return;
      const next = movePhotoByDelta(photos, idx, delta);
      if (next.every((u, i) => u === photos[i])) return;
      Haptics.selectionAsync();
      onChangePhotos(next);
    },
    [disabled, onChangePhotos, photos],
  );

  const handleDelete = useCallback(
    (idx: number) => {
      if (disabled) return;
      Haptics.selectionAsync();
      onChangePhotos(photos.filter((_, i) => i !== idx));
    },
    [disabled, onChangePhotos, photos],
  );

  const handleSwiftUIMove = useCallback(
    (sourceIndices: number[], destination: number) => {
      Haptics.selectionAsync();
      onChangePhotos(applySwiftUIMove(photos, sourceIndices, destination));
    },
    [onChangePhotos, photos],
  );

  const handleSwiftUIDelete = useCallback(
    (indices: number[]) => {
      const delSet = new Set(indices);
      Haptics.selectionAsync();
      onChangePhotos(photos.filter((_, i) => !delSet.has(i)));
    },
    [onChangePhotos, photos],
  );

  const sheetBg = isDarkMode ? "#141213" : "#F4EFE7";
  const rowCardBg = isDarkMode ? "#1F1C1D" : "#FFFFFF";

  const canUseSwiftUIReorder = Boolean(
    swiftUI &&
      typeof swiftUI.ui.Host === "function" &&
      typeof swiftUI.ui.List === "function" &&
      typeof swiftUI.ui.List.ForEach === "function" &&
      typeof swiftUI.ui.RNHostView === "function" &&
      typeof swiftUI.modifiers.environment === "function",
  );

  const body = (
    <>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text
            style={{
              color: theme.onSurface,
              ...fonts.sansSemiBold,
              fontSize: 13.5,
            }}
          >
            {t.churchPhotosLabel}
          </Text>
          {!isReadOnly && (
            <View
              style={[
                styles.countBadge,
                {
                  backgroundColor:
                    totalCount > 0 ? "rgba(52, 199, 89, 0.16)" : subtleBg,
                },
              ]}
            >
              <Text
                style={{
                  ...fonts.sansSemiBold,
                  fontSize: 11.5,
                  fontVariant: ["tabular-nums"],
                  color: totalCount > 0 ? "#2E9E56" : mutedText,
                }}
              >
                {totalCount}/{maxPhotos}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.headerRight}>
          {uploading ? (
            <View style={styles.uploadingBadge}>
              <ActivityIndicator size="small" color={theme.primary} />
              <Text
                style={{
                  color: theme.primary,
                  ...fonts.sansSemiBold,
                  fontSize: 12,
                }}
              >
                {uploadingLabel || t.churchUploadingPhoto}
              </Text>
            </View>
          ) : !isReadOnly && photos.length >= 2 && !disabled ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setReorderOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={t.churchPhotosReorderTitle}
              style={({ pressed }) => [
                styles.reorderPill,
                {
                  backgroundColor: isDarkMode
                    ? "rgba(255,255,255,0.10)"
                    : theme.primary + "14",
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <AppMenuIcon
                ios="arrow.up.arrow.down"
                android="swap-vert"
                color={theme.primary}
                size={12}
                weight="semibold"
              />
              <Text
                style={{
                  color: theme.primary,
                  ...fonts.sansSemiBold,
                  fontSize: 12,
                }}
              >
                {t.churchPhotosReorderAction}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {headerExtra}

      {isReadOnly ? (
        readOnlyPreviewPhotos.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbStrip}
          >
            {readOnlyPreviewPhotos.map((uri, idx) => (
              <View
                key={uri}
                style={[
                  styles.readonlyThumb,
                  { borderColor: idx === 0 ? theme.primary : borderColor },
                ]}
              >
                <Image
                  source={{ uri }}
                  style={styles.fillImg}
                  resizeMode="cover"
                />
              </View>
            ))}
          </ScrollView>
        ) : null
      ) : (
        <>
          {Platform.OS !== "web" && (
            <View style={styles.pickerRow}>
              <Pressable
                disabled={!canAddMore}
                onPress={() => onPickPhotos("camera")}
                style={({ pressed }) => [
                  styles.pickerBtn,
                  {
                    backgroundColor: theme.primary + "16",
                    opacity: !canAddMore ? 0.42 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <AppMenuIcon
                  ios="camera.fill"
                  android="photo-camera"
                  color={theme.primary}
                  size={15}
                />
                <Text
                  style={{
                    color: theme.primary,
                    ...fonts.sansSemiBold,
                    fontSize: 13,
                  }}
                >
                  {t.churchTakePhoto}
                </Text>
              </Pressable>

              <Pressable
                disabled={!canAddMore}
                onPress={() => onPickPhotos("library")}
                style={({ pressed }) => [
                  styles.pickerBtn,
                  {
                    backgroundColor: subtleBg,
                    opacity: !canAddMore ? 0.42 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <AppMenuIcon
                  ios="photo.on.rectangle.angled"
                  android="photo-library"
                  color={theme.onSurface}
                  size={15}
                />
                <Text
                  style={{
                    color: theme.onSurface,
                    ...fonts.sansSemiBold,
                    fontSize: 13,
                  }}
                >
                  {t.churchGallery}
                </Text>
              </Pressable>

              <Pressable
                disabled={!canAddMore}
                onPress={() => {
                  Haptics.selectionAsync();
                  setShowUrlInput((v) => !v);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded: showUrlInput }}
                style={({ pressed }) => [
                  styles.linkBtn,
                  {
                    backgroundColor: showUrlInput
                      ? theme.primary + "22"
                      : subtleBg,
                    opacity: !canAddMore ? 0.42 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <AppMenuIcon
                  ios="link"
                  android="link"
                  color={showUrlInput ? theme.primary : theme.onSurface}
                  size={14}
                />
                <Text
                  style={{
                    color: showUrlInput ? theme.primary : theme.onSurface,
                    ...fonts.sansSemiBold,
                    fontSize: 13,
                  }}
                >
                  {t.churchPastePhotoUrlAction}
                </Text>
              </Pressable>
            </View>
          )}

          {(photos.length > 0 || pendingLocal.length > 0) && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbStrip}
            >
              {photos.map((uri, idx) => (
                <View
                  key={uri}
                  style={[
                    styles.thumbCard,
                    {
                      borderWidth: idx === 0 ? 2 : 1,
                      borderColor: idx === 0 ? theme.primary : borderColor,
                    },
                  ]}
                >
                  <Image
                    source={{ uri }}
                    style={styles.fillImg}
                    resizeMode="cover"
                  />

                  {/* Order badge: ★ 1 / 2 / 3 */}
                  <View
                    style={[
                      styles.orderBadge,
                      {
                        backgroundColor:
                          idx === 0 ? theme.primary : "rgba(0,0,0,0.66)",
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: idx === 0 ? theme.onPrimary : "#FFFFFF",
                        ...fonts.sansSemiBold,
                        fontSize: 10,
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {idx === 0 ? `★ 1` : String(idx + 1)}
                    </Text>
                  </View>

                  {/* Delete X */}
                  <Pressable
                    hitSlop={6}
                    disabled={disabled}
                    onPress={() => handleDelete(idx)}
                    accessibilityRole="button"
                    accessibilityLabel={t.delete}
                    style={styles.deleteBtn}
                  >
                    <AppMenuIcon
                      ios="xmark"
                      android="close"
                      color="#FFFFFF"
                      size={10}
                      weight="bold"
                    />
                  </Pressable>

                  {/* Bottom quick-order bar: ←  Portada/★  → */}
                  <View style={styles.thumbControls}>
                    {photos.length > 1 && idx > 0 ? (
                      <Pressable
                        hitSlop={4}
                        disabled={disabled}
                        onPress={() => handleNudge(idx, -1)}
                        accessibilityRole="button"
                        accessibilityLabel={t.churchPhotosMoveLeft}
                        style={styles.nudgeBtn}
                      >
                        <AppMenuIcon
                          ios="chevron.left"
                          android="chevron-left"
                          color="#FFFFFF"
                          size={10}
                          weight="bold"
                        />
                      </Pressable>
                    ) : null}

                    <Pressable
                      hitSlop={4}
                      disabled={disabled || idx === 0}
                      onPress={() => handleMakeCover(idx)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        idx === 0 ? t.churchCover : t.churchMakeCover
                      }
                      style={[
                        styles.coverChip,
                        {
                          backgroundColor:
                            idx === 0 ? theme.primary : "rgba(0,0,0,0.68)",
                        },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          color: idx === 0 ? theme.onPrimary : "#FFFFFF",
                          ...fonts.sansSemiBold,
                          fontSize: 9.5,
                        }}
                      >
                        {idx === 0 ? t.churchCover : "★"}
                      </Text>
                    </Pressable>

                    {photos.length > 1 && idx < photos.length - 1 ? (
                      <Pressable
                        hitSlop={4}
                        disabled={disabled}
                        onPress={() => handleNudge(idx, 1)}
                        accessibilityRole="button"
                        accessibilityLabel={t.churchPhotosMoveRight}
                        style={styles.nudgeBtn}
                      >
                        <AppMenuIcon
                          ios="chevron.right"
                          android="chevron-right"
                          color="#FFFFFF"
                          size={10}
                          weight="bold"
                        />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))}

              {/* Instant local upload placeholders */}
              {pendingLocal.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.thumbCard,
                    { borderWidth: 1, borderColor: theme.primary + "60" },
                  ]}
                >
                  <Image
                    source={{ uri: item.localUri }}
                    style={[styles.fillImg, { opacity: 0.6 }]}
                    resizeMode="cover"
                  />
                  <View style={styles.uploadOverlay}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                </View>
              ))}
            </ScrollView>
          )}

          {totalCount < maxPhotos && (showUrlInput || Platform.OS === "web") && (
            <View style={styles.urlRow}>
              <TextInput
                value={photoUrlDraft}
                onChangeText={onChangePhotoUrlDraft}
                placeholder={t.churchOrPasteCloudPhotoHttpsUrl}
                placeholderTextColor={mutedText}
                maxLength={300}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!disabled && !uploading}
                style={[
                  styles.urlInput,
                  {
                    backgroundColor: subtleBg,
                    borderColor,
                    color: theme.onSurface,
                  },
                ]}
              />
              {!!photoUrlDraft.trim() && (
                <Pressable
                  onPress={() => {
                    onAddPhotoUrl();
                    setShowUrlInput(false);
                  }}
                  style={[styles.urlAddBtn, { backgroundColor: theme.primary }]}
                >
                  <Text
                    style={{
                      color: theme.onPrimary,
                      ...fonts.sansSemiBold,
                      fontSize: 13,
                    }}
                  >
                    {t.churchAdd}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </>
      )}

      {/* ── Dedicated Native SDK 58 Drag-to-Reorder Photos Modal ─────────────── */}
      <Modal
        visible={reorderOpen}
        animationType="slide"
        presentationStyle={isIOS ? "pageSheet" : "overFullScreen"}
        onRequestClose={() => setReorderOpen(false)}
      >
        <View
          style={[
            styles.reorderRoot,
            {
              backgroundColor: sheetBg,
              paddingTop: isIOS ? 14 : Math.max(insets.top, 16),
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View
            style={[
              styles.reorderHeader,
              { borderBottomColor: borderColor },
            ]}
          >
            <GlassCloseButton
              onPress={() => setReorderOpen(false)}
              accessibilityLabel={t.close}
              size={34}
            />
            <Text
              style={{
                color: theme.onSurface,
                ...fonts.sansSemiBold,
                fontSize: 17,
              }}
            >
              {t.churchPhotosReorderTitle}
            </Text>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setReorderOpen(false);
                onToast?.(t.churchPhotosOrderSaved);
              }}
              style={[styles.donePill, { backgroundColor: theme.primary }]}
            >
              <Text
                style={{
                  color: theme.onPrimary,
                  ...fonts.sansSemiBold,
                  fontSize: 13.5,
                }}
              >
                {t.done}
              </Text>
            </Pressable>
          </View>

          <Text
            style={{
              color: mutedText,
              ...fonts.sansRegular,
              fontSize: 13,
              paddingHorizontal: 18,
              paddingTop: 12,
              paddingBottom: 6,
            }}
          >
            {t.churchPhotosReorderHint}
          </Text>

          {canUseSwiftUIReorder && swiftUI ? (
            (() => {
              const {
                Host,
                List,
                HStack,
                VStack,
                Text: SwiftText,
                RNHostView,
              } = swiftUI.ui;
              const {
                environment,
                font,
                foregroundStyle,
                padding,
                scrollContentBackground,
              } = swiftUI.modifiers;
              const secondaryStyle = {
                type: "color" as const,
                color: mutedText,
              };
              return (
                <Host
                  style={{ flex: 1 }}
                  colorScheme={isDarkMode ? "dark" : "light"}
                  seedColor={theme.primary}
                >
                  <List
                    modifiers={[
                      environment("editMode", "active"),
                      ...(typeof scrollContentBackground === "function"
                        ? [scrollContentBackground("hidden")]
                        : []),
                    ]}
                  >
                    <List.ForEach
                      data={photos}
                      keyExtractor={(uri) => uri}
                      recycling={false}
                      onMove={handleSwiftUIMove}
                      onDelete={handleSwiftUIDelete}
                    >
                      {({ item: uri, index }) => (
                        <HStack
                          alignment="center"
                          spacing={12}
                          modifiers={[padding({ vertical: 4 })]}
                        >
                          <RNHostView matchContents>
                            <Image
                              source={{ uri }}
                              style={[
                                styles.reorderThumb,
                                {
                                  borderColor:
                                    index === 0 ? theme.primary : borderColor,
                                  borderWidth: index === 0 ? 2 : 1,
                                },
                              ]}
                              resizeMode="cover"
                            />
                          </RNHostView>
                          <VStack alignment="leading" spacing={2}>
                            <SwiftText
                              modifiers={[
                                font({
                                  textStyle: "body",
                                  weight: index === 0 ? "semibold" : "medium",
                                }),
                                ...(index === 0
                                  ? [
                                      foregroundStyle({
                                        type: "color",
                                        color: theme.primary,
                                      }),
                                    ]
                                  : []),
                              ]}
                            >
                              {index === 0
                                ? `★ 1 · ${t.churchCover}`
                                : `#${index + 1}`}
                            </SwiftText>
                            {index === 0 ? (
                              <SwiftText
                                modifiers={[
                                  font({ textStyle: "caption" }),
                                  foregroundStyle(secondaryStyle),
                                ]}
                              >
                                {t.churchPhotosLabel}
                              </SwiftText>
                            ) : null}
                          </VStack>
                        </HStack>
                      )}
                    </List.ForEach>
                  </List>
                </Host>
              );
            })()
          ) : (
            <ScrollView
              contentContainerStyle={{ padding: 16, gap: 10 }}
              showsVerticalScrollIndicator={false}
            >
              {photos.map((uri, idx) => (
                <View
                  key={uri}
                  style={[
                    styles.fallbackRow,
                    { backgroundColor: rowCardBg, borderColor },
                  ]}
                >
                  <Image
                    source={{ uri }}
                    style={[
                      styles.reorderThumb,
                      {
                        borderColor: idx === 0 ? theme.primary : borderColor,
                        borderWidth: idx === 0 ? 2 : 1,
                      },
                    ]}
                    resizeMode="cover"
                  />
                  <Text
                    style={{
                      flex: 1,
                      color: idx === 0 ? theme.primary : theme.onSurface,
                      ...(idx === 0 ? fonts.sansSemiBold : fonts.sansMedium),
                      fontSize: 15,
                    }}
                  >
                    {idx === 0 ? `★ 1 · ${t.churchCover}` : `#${idx + 1}`}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    {idx > 0 && (
                      <Pressable
                        onPress={() => handleMakeCover(idx)}
                        style={[styles.fbBtn, { backgroundColor: subtleBg }]}
                      >
                        <Text
                          style={{
                            color: theme.primary,
                            ...fonts.sansSemiBold,
                            fontSize: 12,
                          }}
                        >
                          ★
                        </Text>
                      </Pressable>
                    )}
                    <Pressable
                      disabled={idx === 0}
                      onPress={() => handleNudge(idx, -1)}
                      style={[
                        styles.fbBtn,
                        { backgroundColor: subtleBg, opacity: idx === 0 ? 0.35 : 1 },
                      ]}
                    >
                      <AppMenuIcon
                        ios="chevron.up"
                        android="keyboard-arrow-up"
                        color={theme.onSurface}
                        size={16}
                      />
                    </Pressable>
                    <Pressable
                      disabled={idx === photos.length - 1}
                      onPress={() => handleNudge(idx, 1)}
                      style={[
                        styles.fbBtn,
                        {
                          backgroundColor: subtleBg,
                          opacity: idx === photos.length - 1 ? 0.35 : 1,
                        },
                      ]}
                    >
                      <AppMenuIcon
                        ios="chevron.down"
                        android="keyboard-arrow-down"
                        color={theme.onSurface}
                        size={16}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => handleDelete(idx)}
                      style={[styles.fbBtn, { backgroundColor: subtleBg }]}
                    >
                      <AppMenuIcon
                        ios="trash"
                        android="delete-outline"
                        color="#D64545"
                        size={15}
                      />
                    </Pressable>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </Modal>
    </>
  );

  if (bare) {
    return <View style={{ gap: 10 }}>{body}</View>;
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: surfaceBg, borderColor },
      ]}
    >
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 13,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  uploadingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  reorderPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pickerRow: {
    flexDirection: "row",
    gap: 8,
  },
  pickerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 11,
  },
  thumbStrip: {
    gap: 10,
    paddingVertical: 2,
  },
  readonlyThumb: {
    width: 86,
    height: 64,
    borderRadius: 11,
    overflow: "hidden",
    borderWidth: 1,
    opacity: 0.9,
  },
  thumbCard: {
    width: 118,
    height: 92,
    borderRadius: 13,
    overflow: "hidden",
    position: "relative",
  },
  fillImg: {
    width: "100%",
    height: "100%",
  },
  orderBadge: {
    position: "absolute",
    top: 5,
    left: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  deleteBtn: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.68)",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbControls: {
    position: "absolute",
    left: 4,
    right: 4,
    bottom: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  nudgeBtn: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: "rgba(0,0,0,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  coverChip: {
    flex: 1,
    height: 22,
    borderRadius: 7,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.34)",
    alignItems: "center",
    justifyContent: "center",
  },
  urlRow: {
    flexDirection: "row",
    gap: 8,
  },
  urlInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    ...fonts.sansRegular,
    fontSize: 13.5,
  },
  urlAddBtn: {
    paddingHorizontal: 13,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  reorderRoot: {
    flex: 1,
  },
  reorderHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  donePill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  reorderThumb: {
    width: 68,
    height: 50,
    borderRadius: 9,
  },
  fallbackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  fbBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
