/**
 * AdminChurchPhotosModal — Direct-publish Admin pop-up for managing and
 * reordering a church's photos right inside the Admin Account (zero approval queue).
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { fonts } from "../../theme/theme";
import { useCommunityApi, communityError } from "../../utils/communityApi";
import { churchDisplayName } from "../../utils/churchName";
import {
  pickAndUploadChurchPhotos,
  type PendingLocalPhoto,
} from "../../utils/churchPhotoUpload";
import { showSuccessToast } from "../../utils/toast";
import * as Haptics from "../../utils/haptics";
import AppMenuIcon from "../AppMenuIcon";
import GlassCloseButton from "../GlassCloseButton";
import ChurchPhotoManager from "./ChurchPhotoManager";

export interface AdminPhotoEditableChurch {
  id: string;
  name: string;
  pastorName: string | null;
  address: string;
  city: string;
  state: string | null;
  country: string;
  postalCode?: string | null;
  lat?: number;
  lng?: number;
  serviceTimes?: string | null;
  publicPhone?: string | null;
  publicWhatsapp?: string | null;
  publicEmail?: string | null;
  publicWebsite?: string | null;
  contactInfo?: string | null;
  photoUrl?: string | null;
  photos?: string[];
  status: "pending" | "approved" | "rejected";
}

function extractPhotos(church: AdminPhotoEditableChurch | null): string[] {
  if (!church) return [];
  const out: string[] = [];
  if (Array.isArray(church.photos)) {
    for (const u of church.photos) {
      if (typeof u === "string" && u.trim() && !out.includes(u.trim())) {
        out.push(u.trim());
      }
    }
  }
  if (
    typeof church.photoUrl === "string" &&
    church.photoUrl.trim() &&
    !out.includes(church.photoUrl.trim())
  ) {
    out.unshift(church.photoUrl.trim());
  }
  return out;
}

export interface AdminChurchPhotosModalProps {
  church: AdminPhotoEditableChurch | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

export default function AdminChurchPhotosModal({
  church,
  onClose,
  onSaved,
}: AdminChurchPhotosModalProps) {
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const es = language !== "en";
  const insets = useSafeAreaInsets();
  const api = useCommunityApi();
  const isIOS = Platform.OS === "ios";

  const [photos, setPhotos] = useState<string[]>([]);
  const [pendingLocal, setPendingLocal] = useState<PendingLocalPhoto[]>([]);
  const [photoUrlDraft, setPhotoUrlDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgressLabel, setUploadProgressLabel] = useState<string | undefined>(
    undefined,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const initialPhotosRef = useRef<string[]>([]);
  const loadedChurchIdRef = useRef<string | null>(null);
  const churchId = church?.id ?? null;

  useEffect(() => {
    if (!church || !churchId) {
      loadedChurchIdRef.current = null;
      return;
    }
    if (loadedChurchIdRef.current === churchId) return;
    loadedChurchIdRef.current = churchId;
    const init = extractPhotos(church);
    initialPhotosRef.current = init;
    setPhotos(init);
    setPendingLocal([]);
    setPhotoUrlDraft("");
    setError("");
  }, [church, churchId]);

  const hasChanges =
    photos.length !== initialPhotosRef.current.length ||
    photos.some((u, idx) => u !== initialPhotosRef.current[idx]);

  const handlePickPhotos = useCallback(
    async (source: "camera" | "library") => {
      if (uploading || saving) return;
      const remaining = 10 - (photos.length + pendingLocal.length);
      if (remaining <= 0) {
        Alert.alert(
          t.churchPhotoLimit,
          es ? "Puedes adjuntar hasta 10 fotos." : "You can attach up to 10 photos.",
        );
        return;
      }
      Haptics.selectionAsync();
      setUploading(true);
      setUploadProgressLabel(undefined);
      setError("");
      try {
        const batch = await pickAndUploadChurchPhotos({
          source,
          remainingSlots: remaining,
          uploadBase64: async (b64) => {
            const res = await api<{ url: string }>("/churches/photos/upload", "POST", {
              base64: b64,
            });
            return res.url;
          },
          es,
          onLocalPicked: (items) => {
            setPendingLocal((prev) => [...prev, ...items]);
          },
          onProgress: (done, total) => {
            setUploadProgressLabel(
              total > 1
                ? t.churchUploadingPhotoProgress
                    .replace("{done}", String(done))
                    .replace("{total}", String(total))
                : undefined,
            );
          },
          onOneUploaded: (id, remoteUrl) => {
            setPendingLocal((prev) => prev.filter((x) => x.id !== id));
            setPhotos((prev) =>
              prev.includes(remoteUrl) || prev.length >= 10
                ? prev
                : [...prev, remoteUrl],
            );
          },
          onOneFailed: (id) => {
            setPendingLocal((prev) => prev.filter((x) => x.id !== id));
          },
        });
        if (batch.uploaded.length > 0) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        if (batch.failedCount > 0 && batch.firstError) {
          const errObj = batch.firstError as any;
          const rawMsg = typeof errObj?.message === "string" ? errObj.message.trim() : "";
          const isMachineOrNetworkErr =
            !rawMsg ||
            /^[a-z0-9_]+$/.test(rawMsg) ||
            /network request failed|aborted|abort|timed out|failed to fetch/i.test(rawMsg);
          const reason = isMachineOrNetworkErr ? communityError(batch.firstError, es) : rawMsg;
          setError(
            t.churchPhotosPartialError
              .replace("{uploaded}", String(batch.uploaded.length))
              .replace("{total}", String(batch.total))
              .replace("{reason}", reason),
          );
        }
      } catch (e: any) {
        const rawMsg = typeof e?.message === "string" ? e.message.trim() : "";
        const isMachineOrNetworkErr =
          !rawMsg ||
          /^[a-z0-9_]+$/.test(rawMsg) ||
          /network request failed|aborted|abort|timed out|failed to fetch/i.test(rawMsg);
        setError(isMachineOrNetworkErr ? communityError(e, es) : rawMsg);
      } finally {
        setPendingLocal([]);
        setUploadProgressLabel(undefined);
        setUploading(false);
      }
    },
    [
      api,
      es,
      pendingLocal.length,
      photos.length,
      saving,
      t.churchPhotoLimit,
      t.churchPhotosPartialError,
      t.churchUploadingPhotoProgress,
      uploading,
    ],
  );

  const handleAddPhotoUrl = useCallback(() => {
    const clean = photoUrlDraft.trim();
    if (!clean) return;
    if (!/^https:\/\/[^\s"'<>]+$/i.test(clean)) {
      setError(t.churchPhotoUrlMustStartWithHttps2);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPhotos((prev) =>
      prev.includes(clean) || prev.length >= 10 ? prev : [...prev, clean],
    );
    setPhotoUrlDraft("");
    setError("");
  }, [photoUrlDraft, t.churchPhotoUrlMustStartWithHttps2]);

  const handlePublishNow = useCallback(async () => {
    if (!church || saving || uploading) return;
    setSaving(true);
    setError("");
    try {
      await api(`/mod/churches/${encodeURIComponent(church.id)}`, "PUT", {
        name: church.name,
        pastorName: church.pastorName ?? null,
        address: church.address,
        city: church.city,
        state: church.state ?? null,
        country: church.country,
        postalCode: church.postalCode ?? null,
        lat: typeof church.lat === "number" ? church.lat : 0,
        lng: typeof church.lng === "number" ? church.lng : 0,
        serviceTimes: church.serviceTimes ?? null,
        publicPhone: church.publicPhone ?? null,
        publicWhatsapp: church.publicWhatsapp ?? null,
        publicEmail: church.publicEmail ?? null,
        publicWebsite: church.publicWebsite ?? null,
        contactInfo: church.contactInfo ?? null,
        photos,
        photoUrl: photos[0] || null,
        approve: church.status === "approved",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccessToast(t.churchAdminPhotosPublished);
      await onSaved();
      onClose();
    } catch (e) {
      setError(communityError(e, es));
    } finally {
      setSaving(false);
    }
  }, [api, church, es, onClose, onSaved, photos, saving, t.churchAdminPhotosPublished, uploading]);

  const sheetBg = isDarkMode ? "#141213" : "#F4EFE7";
  const cardBg = isDarkMode ? "#1F1C1D" : "#FFFFFF";
  const cardBorder = isDarkMode ? "rgba(255,255,255,0.10)" : "rgba(23,18,17,0.08)";
  const subtleBg = isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(23,18,17,0.045)";

  return (
    <Modal
      visible={Boolean(church)}
      transparent
      animationType="slide"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={saving ? undefined : onClose}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: sheetBg,
              borderColor: cardBorder,
              paddingBottom: Math.max(insets.bottom, 20),
            },
          ]}
        >
          <View
            style={[
              styles.grabber,
              {
                backgroundColor: isDarkMode
                  ? "rgba(255,255,255,0.24)"
                  : "rgba(23,18,17,0.20)",
              },
            ]}
          />

          <View style={[styles.header, { borderBottomColor: cardBorder }]}>
            <GlassCloseButton
              onPress={onClose}
              accessibilityLabel={t.close}
              size={34}
            />
            <View style={{ flex: 1, alignItems: "center", paddingHorizontal: 8 }}>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.onSurface,
                  ...(isIOS ? fonts.sansSemiBold : fonts.bold),
                  fontSize: 16.5,
                }}
              >
                {church ? churchDisplayName(church.name, church.city) : t.churchAdminPhotosTitle}
              </Text>
              <View style={styles.directBadge}>
                <AppMenuIcon
                  ios="checkmark.seal.fill"
                  android="verified"
                  color="#2E9E56"
                  size={11}
                />
                <Text style={styles.directBadgeText}>
                  {t.churchAdminPhotosReady}
                </Text>
              </View>
            </View>
            <View style={{ width: 34 }} />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.body}
          >
            <ChurchPhotoManager
              photos={photos}
              onChangePhotos={setPhotos}
              maxPhotos={10}
              disabled={saving}
              uploading={uploading}
              uploadingLabel={uploadProgressLabel}
              pendingLocal={pendingLocal}
              onPickPhotos={(src) => void handlePickPhotos(src)}
              photoUrlDraft={photoUrlDraft}
              onChangePhotoUrlDraft={setPhotoUrlDraft}
              onAddPhotoUrl={handleAddPhotoUrl}
              onToast={(msg) => showSuccessToast(msg)}
              surfaceBg={cardBg}
              subtleBg={subtleBg}
              borderColor={cardBorder}
            />

            {!!error && (
              <Text
                accessibilityRole="alert"
                style={{
                  color: theme.primary,
                  ...fonts.sansMedium,
                  fontSize: 13,
                }}
              >
                {error}
              </Text>
            )}

            <Pressable
              disabled={saving || uploading || !hasChanges}
              onPress={() => void handlePublishNow()}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.publishBtn,
                {
                  backgroundColor: theme.primary,
                  opacity:
                    saving || uploading || !hasChanges
                      ? 0.4
                      : pressed
                        ? 0.84
                        : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={theme.onPrimary} />
              ) : (
                <Text
                  style={{
                    color: theme.onPrimary,
                    ...fonts.sansSemiBold,
                    fontSize: 15.5,
                  }}
                >
                  {t.churchAdminPublishNow}
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.42)",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    maxHeight: "86%",
    overflow: "hidden",
  },
  grabber: {
    width: 38,
    height: 4.5,
    borderRadius: 999,
    alignSelf: "center",
    marginTop: 9,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  directBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  directBadgeText: {
    color: "#2E9E56",
    ...fonts.sansSemiBold,
    fontSize: 11,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
    gap: 12,
  },
  publishBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
