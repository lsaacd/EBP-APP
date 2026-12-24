/**
 * ProfileSubPages (iOS 26 Native SwiftUI Forms) — Native `@expo/ui/swift-ui`
 * implementations for Ministry, Choir (including full Admin Edit/Delete/Add),
 * My Church (native Liquid Glass Country menu Picker + Toggle), Account Details,
 * and Blocked Users.
 *
 * Keeps 100% parity with backend APIs, cross-free SF Symbols, Sacred Ink Light/Dark
 * tokens, bilingual `LanguageContext` strings, and `churchDisplayName` / `choirDisplayName`.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import type { TextFieldRef } from '@expo/ui/swift-ui';
import type { SFSymbol } from 'sf-symbols-typescript';
import * as Haptics from '../../utils/haptics';
import { useTheme } from '../../theme/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth, computeUserInitials } from '../../context/AuthContext';
import { useAvatarPicker } from '../../utils/useAvatarPicker';
import UserAvatar from '../UserAvatar';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { MINISTRIES, CHOIRS, choirDisplayName, ministryDisplayName } from '../../data/communityRules';
import { useApprovedChoirs } from '../../utils/choirsStore';
import { useApprovedMinistries } from '../../utils/ministriesStore';
import { churchDisplayName } from '../../utils/churchName';
import { communityError, useCommunityApi } from '../../utils/communityApi';
import { getExpoSwiftUI } from '../../utils/expoSwiftUI';
import { showInfoToast, showSuccessToast } from '../../utils/toast';

export type NativeProfileSubPage =
  | 'ministry'
  | 'choir'
  | 'church-location'
  | 'account-edit'
  | 'blocks';

export interface ProfileSubPagesProps {
  section: NativeProfileSubPage;
  onBack: () => void;
  onOpenSection?: (section: NativeProfileSubPage) => void;
  onOpenChurchesMap: () => void;
  onConfirmDeleteAccount: () => void;
}

const COUNTRY_OPTIONS: { id: string; es: string; en: string }[] = [
  { id: 'us', es: 'Estados Unidos', en: 'United States' },
  { id: 'mx', es: 'México', en: 'Mexico' },
  { id: 'gt', es: 'Guatemala', en: 'Guatemala' },
  { id: 'sv', es: 'El Salvador', en: 'El Salvador' },
  { id: 'hn', es: 'Honduras', en: 'Honduras' },
  { id: 'ca', es: 'Canadá', en: 'Canada' },
  { id: 'co', es: 'Colombia', en: 'Colombia' },
  { id: 'es', es: 'España', en: 'Spain' },
  { id: 'other', es: 'Otro', en: 'Other' },
];

function parseStoredLocation(loc: string | null | undefined): {
  countryId: string;
  region: string;
} {
  const raw = (loc || '').trim();
  if (!raw) return { countryId: 'none', region: '' };
  const parts = raw
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean);
  const first = parts[0] || '';
  const match = COUNTRY_OPTIONS.find(
    (c) =>
      c.es.toLowerCase() === first.toLowerCase() ||
      c.en.toLowerCase() === first.toLowerCase(),
  );
  if (match) {
    return {
      countryId: match.id,
      region: parts.slice(1).join(' · '),
    };
  }
  return { countryId: 'none', region: raw };
}

function cleanCitySubtitle(loc: string | null | undefined): string {
  const raw = (loc || '').trim();
  if (!raw) return '';
  const parts = raw
    .split('·')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 1) {
    const first = parts[0].toLowerCase();
    if (first === 'united states' || first === 'estados unidos' || first === 'usa' || first === 'us') {
      return parts.slice(1).join(' · ');
    }
  }
  return raw;
}

export default function ProfileSubPagesIOS({
  section,
  onBack,
  onOpenSection,
  onOpenChurchesMap,
  onConfirmDeleteAccount,
}: ProfileSubPagesProps) {
  const swiftUI = getExpoSwiftUI();
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const {
    user,
    updateProfile,
    updateProfileName,
    requestEmailVerification,
    refreshUser,
  } = useAuth();
  const { currentHymnId, showFullPlayer } = useNowPlaying();
  const {
    choirs: approvedChoirs,
    bySlug: choirsBySlug,
    refresh: refreshApprovedChoirs,
  } = useApprovedChoirs();
  const {
    ministries: approvedMinistries,
    bySlug: ministriesBySlug,
    refresh: refreshApprovedMinistries,
  } = useApprovedMinistries();
  const api = useCommunityApi();
  const { updatingAvatar, openAvatarMenu } = useAvatarPicker();

  const es = language !== 'en';
  const isAdminUser =
    user?.role === 'admin' &&
    user.email.toLowerCase() === 'isaacduran167@gmail.com';
  const hasMiniPlayer = Boolean(currentHymnId) && !showFullPlayer;

  // ── Shared / Optimistic state for Ministry & Choir ──
  const [optimistic, setOptimistic] = useState<{
    ministry?: string | null;
    choir?: string | null;
  }>({});
  const saveSeqRef = useRef<{ ministry: number; choir: number }>({
    ministry: 0,
    choir: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [infoBanner, setInfoBanner] = useState<{
    title: string;
    subtitle?: string;
    tone?: 'success' | 'warning';
  } | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Choir Admin Edit & Suggest/Add Form state ──
  const [choirFormOpen, setChoirFormOpen] = useState(false);
  const [choirNameDraft, setChoirNameDraft] = useState('');
  const [choirSubmitting, setChoirSubmitting] = useState(false);
  const [choirSubmitError, setChoirSubmitError] = useState<string | null>(null);
  const [deletingChoirSlug, setDeletingChoirSlug] = useState<string | null>(null);
  const [editingChoirSlug, setEditingChoirSlug] = useState<string | null>(null);
  const [editChoirEs, setEditChoirEs] = useState('');
  const [editChoirEn, setEditChoirEn] = useState('');
  const [savingChoirEdit, setSavingChoirEdit] = useState(false);
  const editChoirEsRef = useRef<TextFieldRef>(null);
  const editChoirEnRef = useRef<TextFieldRef>(null);
  const addChoirNameRef = useRef<TextFieldRef>(null);

  // ── Ministry Suggest/Add Form state (single-box, mirrors Choir) ──
  const [ministryFormOpen, setMinistryFormOpen] = useState(false);
  const [ministryNameDraft, setMinistryNameDraft] = useState('');
  const [ministrySubmitting, setMinistrySubmitting] = useState(false);
  const [ministrySubmitError, setMinistrySubmitError] = useState<string | null>(null);
  const [deletingMinistrySlug, setDeletingMinistrySlug] = useState<string | null>(null);
  const addMinistryNameRef = useRef<TextFieldRef>(null);

  // ── Church & Location state ──
  const [churchDraft, setChurchDraft] = useState(user?.churchName || '');
  const [countryDraft, setCountryDraft] = useState<string>(
    () => parseStoredLocation(user?.location).countryId,
  );
  const [regionDraft, setRegionDraft] = useState<string>(
    () => parseStoredLocation(user?.location).region,
  );
  const [showPublicDraft, setShowPublicDraft] = useState<boolean>(
    user?.showChurchLocation === true,
  );
  const [manualLocationExpanded, setManualLocationExpanded] = useState<boolean>(
    !user?.churchId,
  );
  const [savingVisibilityKey, setSavingVisibilityKey] = useState<string | null>(null);
  const [savingChurch, setSavingChurch] = useState(false);
  const regionInputRef = useRef<TextFieldRef>(null);
  const churchInputRef = useRef<TextFieldRef>(null);

  // ── Account Edit state ──
  const [nameDraft, setNameDraft] = useState(user?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [emailAction, setEmailAction] = useState<'verification' | 'refresh' | null>(null);
  const nameInputRef = useRef<TextFieldRef>(null);

  // ── Blocked Users state ──
  const [blocks, setBlocks] = useState<{ id: string; name: string }[] | null>(null);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const flashBanner = useCallback(
    (title: string, subtitle?: string, tone: 'success' | 'warning' = 'success') => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      setInfoBanner({ title, subtitle, tone });
      if (tone === 'warning') {
        showInfoToast(title, subtitle);
      } else {
        showSuccessToast(title, subtitle);
      }
      bannerTimerRef.current = setTimeout(() => {
        setInfoBanner(null);
        bannerTimerRef.current = null;
      }, 3500);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setError(null);
    setInfoBanner(null);
  }, [section, user?.id]);

  // Sync Church & Location fields on mount / user update
  useEffect(() => {
    if (section !== 'church-location' || !user) return;
    const parsed = parseStoredLocation(user.location);
    setChurchDraft(user.churchName || '');
    setCountryDraft(parsed.countryId);
    setRegionDraft(parsed.region);
    setShowPublicDraft(user.showChurchLocation === true);
    setManualLocationExpanded(!user.churchId);
    const tId = setTimeout(() => {
      regionInputRef.current?.setText(parsed.region).catch(() => {});
      churchInputRef.current?.setText(user.churchName || '').catch(() => {});
    }, 40);
    return () => clearTimeout(tId);
  }, [section, user]);

  // Populate native SwiftUI TextFields when the user expands manual location editing
  useEffect(() => {
    if (section !== 'church-location' || !manualLocationExpanded) return;
    const tId = setTimeout(() => {
      regionInputRef.current?.setText(regionDraft).catch(() => {});
      churchInputRef.current?.setText(churchDraft).catch(() => {});
    }, 40);
    return () => clearTimeout(tId);
    // Intentionally hydrate refs when disclosure opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualLocationExpanded, section]);

  // Sync Account Edit display name field
  useEffect(() => {
    if (section !== 'account-edit' || !user) return;
    const nextName = user.displayName || '';
    setNameDraft(nextName);
    const tId = setTimeout(() => {
      nameInputRef.current?.setText(nextName).catch(() => {});
    }, 40);
    return () => clearTimeout(tId);
  }, [section, user]);

  // Sync Admin inline choir edit inputs when switching choir
  useEffect(() => {
    if (!editingChoirSlug) return;
    const tId = setTimeout(() => {
      editChoirEsRef.current?.setText(editChoirEs).catch(() => {});
      editChoirEnRef.current?.setText(editChoirEn).catch(() => {});
    }, 40);
    return () => clearTimeout(tId);
    // Intentionally sync only when opening editor for a new choir slug
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingChoirSlug]);

  // Load Blocked Users
  const loadBlocks = useCallback(async () => {
    if (!user) return;
    setLoadingBlocks(true);
    setError(null);
    try {
      const res = await api<{ users: { id: string; name: string }[] }>('/users/blocks');
      setBlocks(res.users || []);
    } catch (e) {
      setError(communityError(e, es));
    } finally {
      setLoadingBlocks(false);
    }
  }, [api, es, user]);

  useEffect(() => {
    if (section === 'blocks' && user) {
      void loadBlocks();
    }
  }, [loadBlocks, section, user]);

  // Group ministries into their 3 canonical sections + any approved custom ministries
  const ministryGroups = useMemo(() => {
    const groups: { title: string; items: { key: string; label: string; custom?: boolean }[] }[] = [];
    let current: { title: string; items: { key: string; label: string; custom?: boolean }[] } | null = null;
    for (const [k, pair] of Object.entries(MINISTRIES)) {
      if (k === 'obispo') {
        current = { title: t.profilePastoralMinistry, items: [] };
        groups.push(current);
      } else if (k === 'secretario') {
        current = { title: t.profileLocalServiceTeaching, items: [] };
        groups.push(current);
      } else if (k === 'hermano') {
        current = { title: t.profileMembership, items: [] };
        groups.push(current);
      } else if (!current) {
        current = { title: t.profileMinistry, items: [] };
        groups.push(current);
      }
      current.items.push({ key: k, label: pair[es ? 0 : 1] });
    }
    const customItems = approvedMinistries
      .filter((m) => !Object.prototype.hasOwnProperty.call(MINISTRIES, m.slug))
      .map((m) => ({
        key: m.slug,
        label: es ? m.nameEs : m.nameEn,
        custom: true,
      }));
    if (customItems.length > 0) {
      groups.push({ title: t.ministryOtherGroupTitle, items: customItems });
    }
    return groups;
  }, [
    approvedMinistries,
    es,
    t.ministryOtherGroupTitle,
    t.profileLocalServiceTeaching,
    t.profileMembership,
    t.profileMinistry,
    t.profilePastoralMinistry,
  ]);

  const handleSaveSelection = useCallback(
    async (field: 'ministry' | 'choir', value: string | null) => {
      if (!user) return;
      const currentVal =
        field in optimistic ? (optimistic[field] ?? null) : user[field] || null;
      if (currentVal === value) {
        Haptics.selectionAsync().catch(() => {});
        return;
      }
      Haptics.selectionAsync().catch(() => {});
      const seq = ++saveSeqRef.current[field];
      setOptimistic((prev) => ({ ...prev, [field]: value }));
      setError(null);
      try {
        await updateProfile({ [field]: value });
        if (seq === saveSeqRef.current[field]) {
          setOptimistic((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
          });
        }
      } catch (e) {
        if (seq === saveSeqRef.current[field]) {
          setOptimistic((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
          });
          setError(communityError(e, es));
        }
      }
    },
    [es, optimistic, updateProfile, user],
  );

  const handleStartEditChoir = useCallback(
    (slug: string) => {
      if (!isAdminUser || savingChoirEdit) return;
      Haptics.selectionAsync().catch(() => {});
      if (editingChoirSlug === slug) {
        setEditingChoirSlug(null);
        return;
      }
      const existing = choirsBySlug[slug];
      setEditChoirEs(existing?.nameEs || '');
      setEditChoirEn(existing?.nameEn || '');
      setError(null);
      setEditingChoirSlug(slug);
    },
    [choirsBySlug, editingChoirSlug, isAdminUser, savingChoirEdit],
  );

  const handleSaveEditChoir = useCallback(
    async (slug: string) => {
      if (!isAdminUser || savingChoirEdit) return;
      const cleanEs = editChoirEs.trim();
      const cleanEn = (editChoirEn.trim() || cleanEs).trim();
      if (cleanEs.length < 2 || cleanEn.length < 2) {
        setError(communityError(new Error('invalid_choir'), es));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }
      setSavingChoirEdit(true);
      setError(null);
      try {
        await api(`/mod/choirs/${encodeURIComponent(slug)}`, 'PUT', {
          nameEs: cleanEs,
          nameEn: cleanEn,
        });
        await refreshApprovedChoirs();
        setEditingChoirSlug(null);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        flashBanner(t.choirSavedToast, es ? cleanEs : cleanEn);
      } catch (e) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError(communityError(e, es));
      } finally {
        setSavingChoirEdit(false);
      }
    },
    [
      api,
      editChoirEn,
      editChoirEs,
      es,
      flashBanner,
      isAdminUser,
      refreshApprovedChoirs,
      savingChoirEdit,
      t.choirSavedToast,
    ],
  );

  const handleDeleteChoir = useCallback(
    (slug: string, label: string) => {
      if (!isAdminUser || deletingChoirSlug) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert(
        t.choirRemoveTitle,
        t.choirRemoveBody.replace('{name}', label),
        [
          { text: t.cancel, style: 'cancel' },
          {
            text: t.choirRemoveAction,
            style: 'destructive',
            onPress: () => {
              void (async () => {
                setDeletingChoirSlug(slug);
                setError(null);
                try {
                  await api(`/mod/choirs/${encodeURIComponent(slug)}`, 'DELETE');
                  if (editingChoirSlug === slug) setEditingChoirSlug(null);
                  if (user?.choir === slug) {
                    setOptimistic((prev) => {
                      const next = { ...prev };
                      delete next.choir;
                      return next;
                    });
                    await Promise.all([refreshApprovedChoirs(), refreshUser()]);
                  } else {
                    await refreshApprovedChoirs();
                  }
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  flashBanner(t.choirRemovedToast, label);
                } catch (e) {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                  setError(communityError(e, es));
                } finally {
                  setDeletingChoirSlug(null);
                }
              })();
            },
          },
        ],
      );
    },
    [
      api,
      deletingChoirSlug,
      editingChoirSlug,
      es,
      flashBanner,
      isAdminUser,
      refreshApprovedChoirs,
      refreshUser,
      t.cancel,
      t.choirRemoveAction,
      t.choirRemoveBody,
      t.choirRemoveTitle,
      t.choirRemovedToast,
      user?.choir,
    ],
  );

  const handleOpenChoirForm = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    if (!user) return;
    if (!isAdminUser && !user.emailVerified) {
      Alert.alert(t.churchVerifyYourEmail, t.choirVerifyEmailNote);
      return;
    }
    setChoirNameDraft('');
    setChoirSubmitError(null);
    setChoirFormOpen(true);
  }, [isAdminUser, t.choirVerifyEmailNote, t.churchVerifyYourEmail, user]);

  const handleOpenMinistryForm = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    if (!user) return;
    if (!isAdminUser && !user.emailVerified) {
      Alert.alert(t.churchVerifyYourEmail, t.ministryVerifyEmailNote);
      return;
    }
    setMinistryNameDraft('');
    setMinistrySubmitError(null);
    setMinistryFormOpen(true);
  }, [isAdminUser, t.churchVerifyYourEmail, t.ministryVerifyEmailNote, user]);

  const handleSubmitMinistry = useCallback(async () => {
    if (ministrySubmitting) return;
    const cleanName = ministryNameDraft.trim();
    if (cleanName.length < 2) {
      setMinistrySubmitError(communityError(new Error('invalid_ministry'), es));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setMinistrySubmitting(true);
    setMinistrySubmitError(null);
    try {
      const res = await api<{
        ok: boolean;
        status: 'approved' | 'pending';
        ministry: { slug: string; nameEs: string; nameEn: string };
      }>('/ministries/submit', 'POST', { name: cleanName });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const displayName = es ? res.ministry.nameEs : res.ministry.nameEn;
      setMinistryNameDraft('');
      setMinistryFormOpen(false);
      if (res.status === 'approved') {
        await refreshApprovedMinistries();
        flashBanner(t.ministryPublishedToast, displayName);
      } else {
        flashBanner(t.ministrySubmittedToast, displayName);
      }
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setMinistrySubmitError(communityError(e, es));
    } finally {
      setMinistrySubmitting(false);
    }
  }, [
    api,
    es,
    flashBanner,
    ministryNameDraft,
    ministrySubmitting,
    refreshApprovedMinistries,
    t.ministryPublishedToast,
    t.ministrySubmittedToast,
  ]);

  const handleDeleteMinistry = useCallback(
    (slug: string, label: string) => {
      if (!isAdminUser || deletingMinistrySlug) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      Alert.alert(
        t.ministryRemoveTitle,
        t.ministryRemoveBody.replace('{name}', label),
        [
          { text: t.cancel, style: 'cancel' },
          {
            text: t.ministryRemoveAction,
            style: 'destructive',
            onPress: () => {
              void (async () => {
                setDeletingMinistrySlug(slug);
                setError(null);
                try {
                  await api(`/mod/ministries/${encodeURIComponent(slug)}`, 'DELETE');
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  await refreshApprovedMinistries();
                  if (user?.ministry === slug) {
                    setOptimistic((prev) => ({ ...prev, ministry: null }));
                    await refreshUser();
                  }
                  flashBanner(t.ministryRemovedToast, label);
                } catch (e) {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                  setError(communityError(e, es));
                } finally {
                  setDeletingMinistrySlug(null);
                }
              })();
            },
          },
        ],
      );
    },
    [
      api,
      deletingMinistrySlug,
      es,
      flashBanner,
      isAdminUser,
      refreshApprovedMinistries,
      refreshUser,
      t.cancel,
      t.ministryRemoveAction,
      t.ministryRemoveBody,
      t.ministryRemoveTitle,
      t.ministryRemovedToast,
      user?.ministry,
    ],
  );

  const handleSubmitChoir = useCallback(async () => {
    if (choirSubmitting) return;
    const cleanName = choirNameDraft.trim();
    if (cleanName.length < 2) {
      setChoirSubmitError(communityError(new Error('invalid_choir'), es));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setChoirSubmitting(true);
    setChoirSubmitError(null);
    try {
      const res = await api<{
        ok: boolean;
        status: 'approved' | 'pending';
        choir: { slug: string; nameEs: string; nameEn: string };
      }>('/choirs/submit', 'POST', {
        name: cleanName,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const displayName = es ? res.choir.nameEs : res.choir.nameEn;
      setChoirNameDraft('');
      setChoirFormOpen(false);
      if (res.status === 'approved') {
        await refreshApprovedChoirs();
        flashBanner(t.choirPublishedToast, displayName);
      } else {
        flashBanner(t.choirSubmittedToast, displayName);
      }
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setChoirSubmitError(communityError(e, es));
    } finally {
      setChoirSubmitting(false);
    }
  }, [
    api,
    choirNameDraft,
    choirSubmitting,
    es,
    flashBanner,
    refreshApprovedChoirs,
    t.choirPublishedToast,
    t.choirSubmittedToast,
  ]);

  const handleToggleAccountPrivacy = useCallback(
    async (
      key: 'churchVisibility' | 'shareFavoritesWithFriends' | 'showFriendsList',
      nextOn: boolean,
    ) => {
      if (!user || savingVisibilityKey) return;
      Haptics.selectionAsync().catch(() => {});
      setSavingVisibilityKey(key);
      setError(null);
      try {
        const payload =
          key === 'churchVisibility'
            ? {
                showChurchLocation: nextOn,
                suggestToChurchMembers: nextOn,
                directoryVisibleToAll: nextOn,
              }
            : { [key]: nextOn };
        await updateProfile(payload);
        showSuccessToast(t.profileVisibilitySaved);
      } catch (e) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError(communityError(e, es));
      } finally {
        setSavingVisibilityKey(null);
      }
    },
    [es, savingVisibilityKey, t.profileVisibilitySaved, updateProfile, user],
  );

  const handleSaveChurchLocation = useCallback(async () => {
    if (!user || savingChurch) return;
    setSavingChurch(true);
    setError(null);
    try {
      const selectedCountry = COUNTRY_OPTIONS.find((c) => c.id === countryDraft);
      const countryLabel =
        selectedCountry && selectedCountry.id !== 'other'
          ? es
            ? selectedCountry.es
            : selectedCountry.en
          : '';
      const cleanRegion = regionDraft.trim();
      const combinedLocation =
        countryLabel && cleanRegion
          ? `${countryLabel} · ${cleanRegion}`.slice(0, 80)
          : countryLabel || cleanRegion || null;
      const cleanChurch = churchDraft.trim().slice(0, 80) || null;
      const nextChurchId =
        cleanChurch && cleanChurch === (user.churchName || null)
          ? user.churchId
          : null;
      await updateProfile({
        churchId: nextChurchId,
        churchName: cleanChurch,
        location: combinedLocation,
        showChurchLocation: showPublicDraft,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onBack();
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(communityError(e, es));
    } finally {
      setSavingChurch(false);
    }
  }, [
    churchDraft,
    countryDraft,
    es,
    onBack,
    regionDraft,
    savingChurch,
    showPublicDraft,
    updateProfile,
    user,
  ]);

  const handleSaveName = useCallback(async () => {
    if (!user || savingName) return;
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === (user.displayName || '').trim()) return;
    setSavingName(true);
    setError(null);
    try {
      await updateProfileName(trimmed);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      flashBanner(t.authProfileSaved);
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err?.message || t.churchError);
    } finally {
      setSavingName(false);
    }
  }, [flashBanner, nameDraft, savingName, t.authProfileSaved, t.churchError, updateProfileName, user]);

  const handleEmailVerification = useCallback(
    async (kind: 'verification' | 'refresh') => {
      if (!user || emailAction) return;
      setEmailAction(kind);
      setError(null);
      try {
        if (kind === 'verification') {
          await requestEmailVerification();
          flashBanner(t.authVerificationRequested, undefined, 'success');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          const refreshed = await refreshUser();
          if (refreshed.emailVerified) {
            flashBanner(t.authEmailVerified, undefined, 'success');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } else {
            flashBanner(t.authVerificationPending, undefined, 'warning');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
        }
      } catch (err: any) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError(err?.message || t.churchError);
      } finally {
        setEmailAction(null);
      }
    },
    [
      emailAction,
      flashBanner,
      refreshUser,
      requestEmailVerification,
      t.authEmailVerified,
      t.authVerificationPending,
      t.authVerificationRequested,
      t.churchError,
      user,
    ],
  );

  const handleUnblock = useCallback(
    async (blockedId: string) => {
      if (unblockingId) return;
      Haptics.selectionAsync().catch(() => {});
      setUnblockingId(blockedId);
      setError(null);
      try {
        await api(`/users/${blockedId}/block`, 'DELETE');
        setBlocks((prev) => prev?.filter((x) => x.id !== blockedId) || []);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (e) {
        setError(communityError(e, es));
      } finally {
        setUnblockingId(null);
      }
    },
    [api, es, unblockingId],
  );

  if (!swiftUI || !user) return null;

  const {
    Button,
    DisclosureGroup,
    Form,
    Host,
    HStack,
    Image: SwiftUIImage,
    Label,
    LabeledContent,
    Picker,
    ProgressView,
    RNHostView,
    Section,
    Spacer,
    Text,
    TextField,
    Toggle,
    VStack,
    ZStack,
  } = swiftUI.ui;

  const {
    accessibilityLabel,
    buttonBorderShape,
    buttonStyle,
    contentShape,
    controlSize,
    disabled,
    font,
    foregroundStyle,
    frame,
    lineLimit,
    listRowBackground,
    listRowInsets,
    listSectionMargins,
    listSectionSpacing,
    multilineTextAlignment,
    padding,
    pickerStyle,
    refreshable,
    scrollDismissesKeyboard,
    scrollEdgeEffectStyle,
    shapes,
    submitLabel,
    tag,
    textContentType,
    textInputAutocapitalization,
    tint,
    truncationMode,
  } = swiftUI.modifiers;

  const scheme = isDarkMode ? 'dark' : 'light';
  const symbolTint = isDarkMode ? '#FFFFFF' : theme.primary;
  const prominentFill = isDarkMode ? '#fdf9f2' : '#6e1619';
  const prominentInk = isDarkMode ? '#010101' : '#FFFFFF';
  const toggleTint = isDarkMode ? theme.surfaceVariants.containerHighest : theme.primary;
  const primaryStyle = { type: 'hierarchical' as const, style: 'primary' as const };
  const secondaryStyle = { type: 'hierarchical' as const, style: 'secondary' as const };
  const tertiaryStyle = { type: 'hierarchical' as const, style: 'tertiary' as const };
  const bottomPad = hasMiniPlayer ? 92 : 28;

  const chevron = (
    <SwiftUIImage
      systemName="chevron.right"
      size={13}
      modifiers={[foregroundStyle(tertiaryStyle)]}
    />
  );

  const renderTintedIcon = (systemImage: SFSymbol, size = 17) => (
    <SwiftUIImage
      systemName={systemImage}
      size={size}
      modifiers={[
        foregroundStyle({ type: 'color', color: symbolTint }),
        frame({ width: 22, alignment: 'center' }),
      ]}
    />
  );

  const renderLeadingFieldIcon = (systemImage: SFSymbol) => (
    <SwiftUIImage
      systemName={systemImage}
      size={16}
      modifiers={[
        foregroundStyle(secondaryStyle),
        frame({ width: 22, alignment: 'center' }),
      ]}
    />
  );

  const renderStatusBanner = () =>
    infoBanner ? (
      <Section>
        <HStack alignment="center" spacing={10}>
          <SwiftUIImage
            systemName={
              infoBanner.tone === 'warning'
                ? 'exclamationmark.circle.fill'
                : 'checkmark.circle.fill'
            }
            size={18}
            modifiers={[
              foregroundStyle({
                type: 'color',
                color: infoBanner.tone === 'warning' ? '#D9822B' : '#2E9E56',
              }),
            ]}
          />
          <VStack alignment="leading" spacing={2}>
            <Text modifiers={[font({ textStyle: 'subheadline', weight: 'semibold' })]}>
              {infoBanner.title}
            </Text>
            {infoBanner.subtitle ? (
              <Text
                modifiers={[
                  font({ textStyle: 'footnote' }),
                  foregroundStyle(secondaryStyle),
                ]}
              >
                {infoBanner.subtitle}
              </Text>
            ) : null}
          </VStack>
        </HStack>
      </Section>
    ) : null;

  const renderErrorSection = () =>
    error ? (
      <Section>
        <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle('#D64545')]}>
          {error}
        </Text>
      </Section>
    ) : null;

  // ── 1. MINISTRY SUB-PAGE ──────────────────────────────────────────────────
  if (section === 'ministry') {
    const activeMinistry =
      'ministry' in optimistic ? (optimistic.ministry ?? null) : user.ministry || null;

    const renderMinistryRow = (key: string | null, label: string, isCustom = false) => {
      const checked = activeMinistry === key;
      if (isAdminUser && isCustom && key) {
        const isDeletingThis = deletingMinistrySlug === key;
        return (
          <HStack key={key} alignment="center" spacing={10}>
            <Button
              modifiers={[
                buttonStyle('borderless'),
                foregroundStyle(primaryStyle),
                disabled(Boolean(deletingMinistrySlug)),
              ]}
              onPress={() => void handleSaveSelection('ministry', key)}
            >
              <HStack
                alignment="center"
                spacing={8}
                modifiers={[contentShape(shapes.rectangle())]}
              >
                <Text
                  modifiers={[
                    font({ textStyle: 'body', weight: checked ? 'semibold' : 'regular' }),
                    lineLimit(1),
                    truncationMode('tail'),
                  ]}
                >
                  {label}
                </Text>
                {checked ? (
                  <SwiftUIImage
                    systemName="checkmark"
                    size={14}
                    modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
                  />
                ) : null}
                <Spacer />
              </HStack>
            </Button>
            <Button
              modifiers={[
                buttonStyle('borderless'),
                disabled(Boolean(deletingMinistrySlug)),
                accessibilityLabel(`${t.ministryRemoveAction} ${label}`),
              ]}
              onPress={() => handleDeleteMinistry(key, label)}
            >
              {isDeletingThis ? (
                <ProgressView />
              ) : (
                <SwiftUIImage
                  systemName="trash"
                  size={15}
                  modifiers={[foregroundStyle({ type: 'color', color: '#D64545' })]}
                />
              )}
            </Button>
          </HStack>
        );
      }
      return (
        <Button
          key={key || 'none'}
          modifiers={[foregroundStyle(primaryStyle)]}
          onPress={() => void handleSaveSelection('ministry', key)}
        >
          <HStack
            alignment="center"
            spacing={10}
            modifiers={[contentShape(shapes.rectangle())]}
          >
            <Text
              modifiers={[
                font({ textStyle: 'body', weight: checked ? 'semibold' : 'regular' }),
              ]}
            >
              {label}
            </Text>
            <Spacer />
            {checked ? (
              <SwiftUIImage
                systemName="checkmark"
                size={15}
                modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
              />
            ) : null}
          </HStack>
        </Button>
      );
    };

    return (
      <Host style={{ flex: 1 }} colorScheme={scheme} seedColor={symbolTint}>
        <Form
          modifiers={[
            tint(symbolTint),
            listSectionSpacing('compact'),
            scrollDismissesKeyboard('interactively'),
            scrollEdgeEffectStyle('soft', 'all'),
          ]}
        >
          {renderStatusBanner()}

          <Section
            modifiers={[listSectionMargins({ edges: 'top', length: 6 })]}
            footer={<Text>{t.profileChooseYourMinistryOrMembershipTo}</Text>}
          >
            {renderMinistryRow(null, t.profilePreferNotToShow)}
          </Section>

          {ministryGroups.map((group) => (
            <Section key={group.title} title={group.title}>
              {group.items.map((item) => renderMinistryRow(item.key, item.label, item.custom))}
            </Section>
          ))}

          {/* ── Add Ministry (Admin) / Suggest Ministry (Member) — single-box form ── */}
          {!ministryFormOpen ? (
            <Section
              footer={
                <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                  <Text> </Text>
                </VStack>
              }
            >
              <Button
                modifiers={[foregroundStyle(primaryStyle)]}
                onPress={handleOpenMinistryForm}
              >
                <HStack
                  alignment="center"
                  spacing={10}
                  modifiers={[contentShape(shapes.rectangle())]}
                >
                  <Label icon={renderTintedIcon('plus.circle.fill', 20)}>
                    <VStack alignment="leading" spacing={2}>
                      <Text modifiers={[font({ textStyle: 'body', weight: 'semibold' })]}>
                        {isAdminUser ? t.ministryAdminAddTitle : t.ministrySuggestTitle}
                      </Text>
                      <Text
                        modifiers={[
                          font({ textStyle: 'footnote' }),
                          foregroundStyle(secondaryStyle),
                        ]}
                      >
                        {isAdminUser ? t.ministryAdminAddSubtitle : t.ministrySuggestSubtitle}
                      </Text>
                    </VStack>
                  </Label>
                  <Spacer />
                  {chevron}
                </HStack>
              </Button>
            </Section>
          ) : (
            <Section
              title={isAdminUser ? t.ministryAdminAddTitle : t.ministrySuggestTitle}
              footer={
                <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                  {ministrySubmitError ? (
                    <Text modifiers={[foregroundStyle('#D64545')]}>
                      {ministrySubmitError}
                    </Text>
                  ) : (
                    <Text>
                      {isAdminUser ? t.ministryAdminAddSubtitle : t.ministrySuggestSubtitle}
                    </Text>
                  )}
                </VStack>
              }
            >
              <TextField
                ref={addMinistryNameRef}
                placeholder={t.ministryNamePlaceholder}
                onTextChange={setMinistryNameDraft}
                modifiers={[
                  textInputAutocapitalization('words'),
                  submitLabel('done'),
                  disabled(ministrySubmitting),
                ]}
              />
              <HStack alignment="center" spacing={12}>
                <Button
                  modifiers={[
                    buttonStyle('borderedProminent'),
                    buttonBorderShape('capsule'),
                    tint(prominentFill),
                    disabled(ministrySubmitting),
                  ]}
                  onPress={() => void handleSubmitMinistry()}
                >
                  <HStack alignment="center" spacing={6}>
                    <Spacer />
                    {ministrySubmitting ? (
                      <ProgressView />
                    ) : (
                      <Text
                        modifiers={[
                          font({ textStyle: 'subheadline', weight: 'semibold' }),
                          foregroundStyle({ type: 'color', color: prominentInk }),
                        ]}
                      >
                        {isAdminUser ? t.ministryPublishBtn : t.ministrySubmitBtn}
                      </Text>
                    )}
                    <Spacer />
                  </HStack>
                </Button>
                <Button
                  modifiers={[
                    buttonStyle('bordered'),
                    buttonBorderShape('capsule'),
                    disabled(ministrySubmitting),
                  ]}
                  onPress={() => {
                    setMinistryFormOpen(false);
                    setMinistrySubmitError(null);
                  }}
                >
                  <Text modifiers={[font({ textStyle: 'subheadline' })]}>{t.cancel}</Text>
                </Button>
              </HStack>
            </Section>
          )}

          {renderErrorSection()}
        </Form>
      </Host>
    );
  }

  // ── 2. CHOIR SUB-PAGE (WITH FULL ADMIN EDIT / DELETE / ADD ACCESS) ────────
  if (section === 'choir') {
    const activeChoir =
      'choir' in optimistic ? (optimistic.choir ?? null) : user.choir || null;
    const otherLabel = CHOIRS.otro[es ? 0 : 1];

    return (
      <Host style={{ flex: 1 }} colorScheme={scheme} seedColor={symbolTint}>
        <Form
          modifiers={[
            tint(symbolTint),
            listSectionSpacing('compact'),
            scrollDismissesKeyboard('interactively'),
            scrollEdgeEffectStyle('soft', 'all'),
          ]}
        >
          {renderStatusBanner()}

          <Section
            modifiers={[listSectionMargins({ edges: 'top', length: 6 })]}
            footer={<Text>{t.profileChooseYourChoirToShowNext}</Text>}
          >
            <Button
              modifiers={[foregroundStyle(primaryStyle)]}
              onPress={() => void handleSaveSelection('choir', null)}
            >
              <HStack
                alignment="center"
                spacing={10}
                modifiers={[contentShape(shapes.rectangle())]}
              >
                <Text
                  modifiers={[
                    font({
                      textStyle: 'body',
                      weight: activeChoir === null ? 'semibold' : 'regular',
                    }),
                  ]}
                >
                  {t.profilePreferNotToShow}
                </Text>
                <Spacer />
                {activeChoir === null ? (
                  <SwiftUIImage
                    systemName="checkmark"
                    size={15}
                    modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
                  />
                ) : null}
              </HStack>
            </Button>

            {approvedChoirs.map((c) => {
              const label = es ? c.nameEs : c.nameEn;
              const checked = activeChoir === c.slug;
              const isDeletingThis = deletingChoirSlug === c.slug;
              const isEditingThis = isAdminUser && editingChoirSlug === c.slug;

              if (!isAdminUser) {
                return (
                  <Button
                    key={c.slug}
                    modifiers={[foregroundStyle(primaryStyle)]}
                    onPress={() => void handleSaveSelection('choir', c.slug)}
                  >
                    <HStack
                      alignment="center"
                      spacing={10}
                      modifiers={[contentShape(shapes.rectangle())]}
                    >
                      <Text
                        modifiers={[
                          font({
                            textStyle: 'body',
                            weight: checked ? 'semibold' : 'regular',
                          }),
                        ]}
                      >
                        {label}
                      </Text>
                      <Spacer />
                      {checked ? (
                        <SwiftUIImage
                          systemName="checkmark"
                          size={15}
                          modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
                        />
                      ) : null}
                    </HStack>
                  </Button>
                );
              }

              return (
                <HStack key={c.slug} alignment="center" spacing={10}>
                  <Button
                    modifiers={[
                      buttonStyle('borderless'),
                      foregroundStyle(primaryStyle),
                      disabled(Boolean(deletingChoirSlug || savingChoirEdit)),
                    ]}
                    onPress={() => void handleSaveSelection('choir', c.slug)}
                  >
                    <HStack
                      alignment="center"
                      spacing={8}
                      modifiers={[contentShape(shapes.rectangle())]}
                    >
                      <Text
                        modifiers={[
                          font({
                            textStyle: 'body',
                            weight: checked ? 'semibold' : 'regular',
                          }),
                          lineLimit(1),
                          truncationMode('tail'),
                        ]}
                      >
                        {label}
                      </Text>
                      {checked ? (
                        <SwiftUIImage
                          systemName="checkmark"
                          size={14}
                          modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
                        />
                      ) : null}
                      <Spacer />
                    </HStack>
                  </Button>

                  <Button
                    modifiers={[
                      buttonStyle('borderless'),
                      disabled(Boolean(deletingChoirSlug || savingChoirEdit)),
                      accessibilityLabel(`${t.choirEditAction} ${label}`),
                    ]}
                    onPress={() => handleStartEditChoir(c.slug)}
                  >
                    <SwiftUIImage
                      systemName={isEditingThis ? 'pencil.circle.fill' : 'pencil'}
                      size={16}
                      modifiers={[
                        foregroundStyle(
                          isEditingThis
                            ? { type: 'color', color: symbolTint }
                            : secondaryStyle,
                        ),
                      ]}
                    />
                  </Button>

                  <Button
                    modifiers={[
                      buttonStyle('borderless'),
                      disabled(Boolean(deletingChoirSlug || savingChoirEdit)),
                      accessibilityLabel(`${t.choirRemoveAction} ${label}`),
                    ]}
                    onPress={() => handleDeleteChoir(c.slug, label)}
                  >
                    {isDeletingThis ? (
                      <ProgressView />
                    ) : (
                      <SwiftUIImage
                        systemName="trash"
                        size={15}
                        modifiers={[
                          foregroundStyle({
                            type: 'color',
                            color: isDarkMode ? '#FF6B6B' : '#D64545',
                          }),
                        ]}
                      />
                    )}
                  </Button>
                </HStack>
              );
            })}

            <Button
              modifiers={[foregroundStyle(primaryStyle)]}
              onPress={() => void handleSaveSelection('choir', 'otro')}
            >
              <HStack
                alignment="center"
                spacing={10}
                modifiers={[contentShape(shapes.rectangle())]}
              >
                <Text
                  modifiers={[
                    font({
                      textStyle: 'body',
                      weight: activeChoir === 'otro' ? 'semibold' : 'regular',
                    }),
                  ]}
                >
                  {otherLabel}
                </Text>
                <Spacer />
                {activeChoir === 'otro' ? (
                  <SwiftUIImage
                    systemName="checkmark"
                    size={15}
                    modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
                  />
                ) : null}
              </HStack>
            </Button>
          </Section>

          {/* ── Admin Inline Choir Name Editor ── */}
          {isAdminUser && editingChoirSlug ? (
            <Section title={t.profileChoirEditTitle}>
              <HStack alignment="center" spacing={10}>
                {renderLeadingFieldIcon('music.note')}
                <TextField
                  ref={editChoirEsRef}
                  placeholder={t.choirNameLabel}
                  onTextChange={setEditChoirEs}
                  modifiers={[
                    textInputAutocapitalization('words'),
                    submitLabel('next'),
                    disabled(savingChoirEdit),
                  ]}
                />
              </HStack>
              <HStack alignment="center" spacing={10}>
                {renderLeadingFieldIcon('globe')}
                <TextField
                  ref={editChoirEnRef}
                  placeholder={t.choirNameEnLabel}
                  onTextChange={setEditChoirEn}
                  modifiers={[
                    textInputAutocapitalization('words'),
                    submitLabel('done'),
                    disabled(savingChoirEdit),
                  ]}
                />
              </HStack>
              <HStack alignment="center" spacing={12}>
                <Button
                  modifiers={[
                    buttonStyle('borderedProminent'),
                    buttonBorderShape('capsule'),
                    tint(prominentFill),
                    disabled(savingChoirEdit),
                  ]}
                  onPress={() => void handleSaveEditChoir(editingChoirSlug)}
                >
                  <HStack alignment="center" spacing={6}>
                    <Spacer />
                    {savingChoirEdit ? (
                      <ProgressView />
                    ) : (
                      <Text
                        modifiers={[
                          font({ textStyle: 'subheadline', weight: 'semibold' }),
                          foregroundStyle({ type: 'color', color: prominentInk }),
                        ]}
                      >
                        {t.choirSaveAction}
                      </Text>
                    )}
                    <Spacer />
                  </HStack>
                </Button>
                <Button
                  modifiers={[
                    buttonStyle('bordered'),
                    buttonBorderShape('capsule'),
                    disabled(savingChoirEdit),
                  ]}
                  onPress={() => setEditingChoirSlug(null)}
                >
                  <Text modifiers={[font({ textStyle: 'subheadline' })]}>{t.cancel}</Text>
                </Button>
              </HStack>
            </Section>
          ) : null}

          {/* ── Add Choir (Admin) / Suggest Choir (Member) ── */}
          {!choirFormOpen ? (
            <Section
              footer={
                <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                  <Text> </Text>
                </VStack>
              }
            >
              <Button
                modifiers={[foregroundStyle(primaryStyle)]}
                onPress={handleOpenChoirForm}
              >
                <HStack
                  alignment="center"
                  spacing={10}
                  modifiers={[contentShape(shapes.rectangle())]}
                >
                  <Label icon={renderTintedIcon('plus.circle.fill', 20)}>
                    <VStack alignment="leading" spacing={2}>
                      <Text modifiers={[font({ textStyle: 'body', weight: 'semibold' })]}>
                        {isAdminUser ? t.choirAdminAddTitle : t.choirSuggestTitle}
                      </Text>
                      <Text
                        modifiers={[
                          font({ textStyle: 'footnote' }),
                          foregroundStyle(secondaryStyle),
                        ]}
                      >
                        {isAdminUser ? t.choirAdminAddSubtitle : t.choirSuggestSubtitle}
                      </Text>
                    </VStack>
                  </Label>
                  <Spacer />
                  {chevron}
                </HStack>
              </Button>
            </Section>
          ) : (
            <Section
              title={isAdminUser ? t.choirAdminAddTitle : t.choirSuggestTitle}
              footer={
                <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                  {choirSubmitError ? (
                    <Text modifiers={[foregroundStyle('#D64545')]}>
                      {choirSubmitError}
                    </Text>
                  ) : (
                    <Text>
                      {isAdminUser ? t.choirAdminAddSubtitle : t.choirSuggestSubtitle}
                    </Text>
                  )}
                </VStack>
              }
            >
              <TextField
                ref={addChoirNameRef}
                placeholder={t.choirNamePlaceholder}
                onTextChange={setChoirNameDraft}
                modifiers={[
                  textInputAutocapitalization('words'),
                  submitLabel('done'),
                  disabled(choirSubmitting),
                ]}
              />
              <HStack alignment="center" spacing={12}>
                <Button
                  modifiers={[
                    buttonStyle('borderedProminent'),
                    buttonBorderShape('capsule'),
                    tint(prominentFill),
                    disabled(choirSubmitting),
                  ]}
                  onPress={() => void handleSubmitChoir()}
                >
                  <HStack alignment="center" spacing={6}>
                    <Spacer />
                    {choirSubmitting ? (
                      <ProgressView />
                    ) : (
                      <Text
                        modifiers={[
                          font({ textStyle: 'subheadline', weight: 'semibold' }),
                          foregroundStyle({ type: 'color', color: prominentInk }),
                        ]}
                      >
                        {isAdminUser ? t.choirPublishBtn : t.choirSubmitBtn}
                      </Text>
                    )}
                    <Spacer />
                  </HStack>
                </Button>
                <Button
                  modifiers={[
                    buttonStyle('bordered'),
                    buttonBorderShape('capsule'),
                    disabled(choirSubmitting),
                  ]}
                  onPress={() => {
                    setChoirFormOpen(false);
                    setChoirSubmitError(null);
                  }}
                >
                  <Text modifiers={[font({ textStyle: 'subheadline' })]}>{t.cancel}</Text>
                </Button>
              </HStack>
            </Section>
          )}

          {renderErrorSection()}
        </Form>
      </Host>
    );
  }

  // ── 3. MY CHURCH & LOCATION SUB-PAGE ──────────────────────────────────────
  if (section === 'church-location') {
    const storedParsed = parseStoredLocation(user.location);
    const hasLinkedVerifiedChurch = Boolean(user.churchId && user.churchName);
    const hasManualLocationChanges =
      countryDraft !== storedParsed.countryId ||
      regionDraft.trim() !== storedParsed.region.trim() ||
      churchDraft.trim() !== (user.churchName || '').trim();

    const manualLocationFields = (
      <>
        <Picker
          label={
            <Label
              title={t.profileCountry}
              icon={renderTintedIcon('globe')}
            />
          }
          selection={countryDraft}
          onSelectionChange={(next) => {
            if (typeof next === 'string') {
              Haptics.selectionAsync().catch(() => {});
              setCountryDraft(next);
            }
          }}
          modifiers={[pickerStyle('menu'), disabled(savingChurch)]}
        >
          <Text modifiers={[tag('none')]}>{t.profileNone}</Text>
          {COUNTRY_OPTIONS.map((c) => (
            <Text key={c.id} modifiers={[tag(c.id)]}>
              {es ? c.es : c.en}
            </Text>
          ))}
        </Picker>

        <HStack alignment="center" spacing={10}>
          {renderLeadingFieldIcon('mappin.and.ellipse')}
          <TextField
            ref={regionInputRef}
            placeholder={t.profileEGRiverbankCa}
            onTextChange={setRegionDraft}
            modifiers={[
              textInputAutocapitalization('words'),
              submitLabel('next'),
              disabled(savingChurch),
            ]}
          />
        </HStack>

        <HStack alignment="center" spacing={10}>
          {renderLeadingFieldIcon('building.columns')}
          <TextField
            ref={churchInputRef}
            placeholder={t.profileEGElBuenPastor}
            onTextChange={setChurchDraft}
            modifiers={[
              textInputAutocapitalization('words'),
              submitLabel('done'),
              disabled(savingChurch),
            ]}
          />
        </HStack>
      </>
    );

    const cleanCity = cleanCitySubtitle(user.location);

    return (
      <Host style={{ flex: 1 }} colorScheme={scheme} seedColor={symbolTint}>
        <Form
          modifiers={[
            tint(symbolTint),
            listSectionSpacing('compact'),
            scrollDismissesKeyboard('interactively'),
            scrollEdgeEffectStyle('soft', 'all'),
          ]}
        >
          {/* ── Concise Church Picker Card (Zero boilerplate paragraphs) ── */}
          <Section
            modifiers={[listSectionMargins({ edges: 'top', length: 6 })]}
            footer={
              !hasManualLocationChanges ? (
                <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                  <Text> </Text>
                </VStack>
              ) : undefined
            }
          >
            <Button
              modifiers={[foregroundStyle(primaryStyle)]}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onOpenChurchesMap();
              }}
            >
              <HStack
                alignment="center"
                spacing={10}
                modifiers={[contentShape(shapes.rectangle())]}
              >
                <Label icon={renderTintedIcon('map.fill')}>
                  <VStack alignment="leading" spacing={2}>
                    <HStack alignment="center" spacing={6}>
                      <Text
                        modifiers={[
                          font({ textStyle: 'body', weight: 'semibold' }),
                          lineLimit(1),
                          truncationMode('tail'),
                        ]}
                      >
                        {hasLinkedVerifiedChurch
                          ? churchDisplayName(user.churchName!)
                          : t.profilePickMyChurchOnTheMap}
                      </Text>
                      {hasLinkedVerifiedChurch ? (
                        <SwiftUIImage
                          systemName="checkmark.seal.fill"
                          size={14}
                          modifiers={[foregroundStyle({ type: 'color', color: '#34C759' })]}
                        />
                      ) : null}
                    </HStack>
                    {hasLinkedVerifiedChurch && cleanCity ? (
                      <Text
                        modifiers={[
                          font({ textStyle: 'footnote' }),
                          foregroundStyle(secondaryStyle),
                          lineLimit(1),
                          truncationMode('tail'),
                        ]}
                      >
                        {cleanCity}
                      </Text>
                    ) : null}
                  </VStack>
                </Label>
                <Spacer />
                {chevron}
              </HStack>
            </Button>

            {hasLinkedVerifiedChurch ? (
              <DisclosureGroup
                label={t.profileManualLocationShort}
                isExpanded={manualLocationExpanded}
                onIsExpandedChange={setManualLocationExpanded}
              >
                {manualLocationFields}
              </DisclosureGroup>
            ) : null}
          </Section>

          {/* ── Unlinked fallback: direct Country + City + Local Church entry ── */}
          {!hasLinkedVerifiedChurch ? (
            <Section title={t.profileManualLocationShort}>
              {manualLocationFields}
            </Section>
          ) : null}

          {renderErrorSection()}

          {/* ── Smart Save CTA — only shown when manual text fields have unsaved edits ── */}
          {hasManualLocationChanges ? (
            <Section
              footer={
                <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                  <Text> </Text>
                </VStack>
              }
            >
              <Button
                onPress={() => void handleSaveChurchLocation()}
                modifiers={[
                  buttonStyle('borderedProminent'),
                  buttonBorderShape('capsule'),
                  controlSize('large'),
                  tint(prominentFill),
                  disabled(savingChurch),
                  listRowBackground('clear'),
                  listRowInsets({ top: 2, leading: 0, bottom: 2, trailing: 0 }),
                ]}
              >
                <HStack alignment="center" spacing={8}>
                  <Spacer />
                  {savingChurch ? (
                    <ProgressView />
                  ) : (
                    <Text
                      modifiers={[
                        font({ textStyle: 'body', weight: 'semibold' }),
                        foregroundStyle({ type: 'color', color: prominentInk }),
                      ]}
                    >
                      {t.save}
                    </Text>
                  )}
                  <Spacer />
                </HStack>
              </Button>
            </Section>
          ) : null}
        </Form>
      </Host>
    );
  }

  // ── 4. UNIFIED EDIT PROFILE SUB-PAGE ──────────────────────────────────────
  if (section === 'account-edit') {
    const nameChanged =
      nameDraft.trim().length > 0 &&
      nameDraft.trim() !== (user.displayName || '').trim();
    const avatarInitials =
      user.initials || computeUserInitials(user.displayName, user.email);
    const avatarBg = isDarkMode ? '#F3EEE8' : '#6e1619';
    const avatarText = isDarkMode ? '#1A1A1A' : '#FFFFFF';
    const churchRowValue = user.churchName
      ? churchDisplayName(user.churchName)
      : t.accountNotSet;
    const ministryRowValue =
      (user.ministry && ministryDisplayName(user.ministry, es, ministriesBySlug)) ||
      t.accountNotSet;
    const choirRowValue =
      (user.choir && choirDisplayName(user.choir, es, choirsBySlug)) || t.accountNotSet;
    const churchVisibilityOn = Boolean(
      user.showChurchLocation || user.suggestToChurchMembers || user.directoryVisibleToAll,
    );

    return (
      <Host style={{ flex: 1 }} colorScheme={scheme} seedColor={symbolTint}>
        <Form
          modifiers={[
            tint(symbolTint),
            listSectionSpacing('compact'),
            scrollDismissesKeyboard('interactively'),
            scrollEdgeEffectStyle('soft', 'all'),
          ]}
        >
          {renderStatusBanner()}

          {/* Compact Photo + Name */}
          <Section modifiers={[listSectionMargins({ edges: 'top', length: 6 })]}>
            {typeof RNHostView === 'function' ? (
              <HStack alignment="center">
                <Spacer />
                <VStack
                  alignment="center"
                  spacing={8}
                  modifiers={[padding({ vertical: 8 })]}
                >
                  <Button
                    modifiers={[buttonStyle('plain'), disabled(updatingAvatar)]}
                    onPress={openAvatarMenu}
                  >
                    <ZStack
                      alignment="center"
                      modifiers={[frame({ width: 78, height: 78 })]}
                    >
                      <RNHostView matchContents>
                        <UserAvatar
                          uri={user.avatarUrl}
                          initials={avatarInitials}
                          size={76}
                          fontSize={28}
                          backgroundColor={avatarBg}
                          textColor={avatarText}
                          showEditBadge
                          editBadgeBg={prominentFill}
                          editBadgeIconColor={prominentInk}
                          editBadgeBorderColor={isDarkMode ? '#1C1C1E' : '#FFFFFF'}
                        />
                      </RNHostView>
                    </ZStack>
                  </Button>
                  <Button
                    modifiers={[buttonStyle('plain'), disabled(updatingAvatar)]}
                    onPress={openAvatarMenu}
                  >
                    <Text
                      modifiers={[
                        font({ textStyle: 'subheadline', weight: 'semibold' }),
                        foregroundStyle({ type: 'color', color: symbolTint }),
                      ]}
                    >
                      {updatingAvatar ? t.avatarUpdating : t.avatarChangeAction}
                    </Text>
                  </Button>
                </VStack>
                <Spacer />
              </HStack>
            ) : (
              <Button
                modifiers={[foregroundStyle(primaryStyle), disabled(updatingAvatar)]}
                onPress={openAvatarMenu}
              >
                <HStack
                  alignment="center"
                  spacing={10}
                  modifiers={[contentShape(shapes.rectangle())]}
                >
                  <Label
                    title={updatingAvatar ? t.avatarUpdating : t.avatarChangeAction}
                    icon={renderTintedIcon('camera')}
                  />
                  <Spacer />
                  {updatingAvatar ? <ProgressView /> : chevron}
                </HStack>
              </Button>
            )}

            <HStack alignment="center" spacing={10}>
              {renderLeadingFieldIcon('person')}
              <TextField
                ref={nameInputRef}
                placeholder={t.authNamePlaceholder}
                onTextChange={setNameDraft}
                modifiers={[
                  textContentType('name'),
                  textInputAutocapitalization('words'),
                  submitLabel('done'),
                  disabled(savingName),
                ]}
              />
            </HStack>

            {nameChanged ? (
              <Button
                modifiers={[
                  buttonStyle('borderedProminent'),
                  buttonBorderShape('capsule'),
                  tint(prominentFill),
                  disabled(savingName),
                ]}
                onPress={() => void handleSaveName()}
              >
                <HStack alignment="center" spacing={8}>
                  <Spacer />
                  {savingName ? (
                    <ProgressView />
                  ) : (
                    <Text
                      modifiers={[
                        font({ textStyle: 'body', weight: 'semibold' }),
                        foregroundStyle({ type: 'color', color: prominentInk }),
                      ]}
                    >
                      {t.save}
                    </Text>
                  )}
                  <Spacer />
                </HStack>
              </Button>
            ) : null}
          </Section>

          {/* Consolidated Profile Details (My Church · Ministry · Choir) */}
          {onOpenSection ? (
            <Section>
              <Button
                modifiers={[foregroundStyle(primaryStyle)]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onOpenSection('church-location');
                }}
              >
                <HStack alignment="center" spacing={10} modifiers={[contentShape(shapes.rectangle())]}>
                  <Label title={t.profileMyChurch} icon={renderTintedIcon('building.columns')} />
                  <Spacer />
                  <Text
                    modifiers={[
                      font({ textStyle: 'subheadline' }),
                      foregroundStyle(secondaryStyle),
                      lineLimit(1),
                      truncationMode('tail'),
                    ]}
                  >
                    {churchRowValue}
                  </Text>
                  {chevron}
                </HStack>
              </Button>

              <Button
                modifiers={[foregroundStyle(primaryStyle)]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onOpenSection('ministry');
                }}
              >
                <HStack alignment="center" spacing={10} modifiers={[contentShape(shapes.rectangle())]}>
                  <Label title={t.profileMinistry} icon={renderTintedIcon('person.text.rectangle')} />
                  <Spacer />
                  <Text
                    modifiers={[
                      font({ textStyle: 'subheadline' }),
                      foregroundStyle(secondaryStyle),
                      lineLimit(1),
                      truncationMode('tail'),
                    ]}
                  >
                    {ministryRowValue}
                  </Text>
                  {chevron}
                </HStack>
              </Button>

              <Button
                modifiers={[foregroundStyle(primaryStyle)]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onOpenSection('choir');
                }}
              >
                <HStack alignment="center" spacing={10} modifiers={[contentShape(shapes.rectangle())]}>
                  <Label title={t.profileChoir} icon={renderTintedIcon('music.note.list')} />
                  <Spacer />
                  <Text
                    modifiers={[
                      font({ textStyle: 'subheadline' }),
                      foregroundStyle(secondaryStyle),
                      lineLimit(1),
                      truncationMode('tail'),
                    ]}
                  >
                    {choirRowValue}
                  </Text>
                  {chevron}
                </HStack>
              </Button>
            </Section>
          ) : null}

          {/* Concise Privacy Switches + Blocked Users */}
          <Section
            title={t.friendsPrivacyTitle}
            footer={
              user.emailVerified ? (
                <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                  <Text> </Text>
                </VStack>
              ) : undefined
            }
          >
            <Toggle
              isOn={churchVisibilityOn}
              onIsOnChange={(nextOn) =>
                void handleToggleAccountPrivacy('churchVisibility', nextOn)
              }
              modifiers={[tint(toggleTint), disabled(savingVisibilityKey !== null)]}
            >
              <Text modifiers={[font({ textStyle: 'body' })]}>
                {t.profileVisibilityUnifiedTitle}
              </Text>
            </Toggle>

            <Toggle
              isOn={user.shareFavoritesWithFriends}
              onIsOnChange={(nextOn) =>
                void handleToggleAccountPrivacy('shareFavoritesWithFriends', nextOn)
              }
              modifiers={[tint(toggleTint), disabled(savingVisibilityKey !== null)]}
            >
              <Text modifiers={[font({ textStyle: 'body' })]}>
                {t.friendsShareFavorites}
              </Text>
            </Toggle>

            <Toggle
              isOn={user.showFriendsList}
              onIsOnChange={(nextOn) =>
                void handleToggleAccountPrivacy('showFriendsList', nextOn)
              }
              modifiers={[tint(toggleTint), disabled(savingVisibilityKey !== null)]}
            >
              <Text modifiers={[font({ textStyle: 'body' })]}>
                {t.friendsShowList}
              </Text>
            </Toggle>

            {onOpenSection ? (
              <Button
                modifiers={[foregroundStyle(primaryStyle)]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onOpenSection('blocks');
                }}
              >
                <HStack alignment="center" spacing={10} modifiers={[contentShape(shapes.rectangle())]}>
                  <Label title={t.profileBlocked} icon={renderTintedIcon('hand.raised')} />
                  <Spacer />
                  {chevron}
                </HStack>
              </Button>
            ) : null}
          </Section>

          {!user.emailVerified ? (
            <Section
              title={t.accountStatus}
              footer={
                <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                  <Text> </Text>
                </VStack>
              }
            >
              <Button
                modifiers={[foregroundStyle(primaryStyle), disabled(Boolean(emailAction))]}
                onPress={() => void handleEmailVerification('verification')}
              >
                <HStack
                  alignment="center"
                  spacing={10}
                  modifiers={[contentShape(shapes.rectangle())]}
                >
                  <Label
                    title={t.authSendVerification}
                    icon={renderTintedIcon('envelope')}
                  />
                  <Spacer />
                  {emailAction === 'verification' ? <ProgressView /> : null}
                </HStack>
              </Button>

              <Button
                modifiers={[foregroundStyle(primaryStyle), disabled(Boolean(emailAction))]}
                onPress={() => void handleEmailVerification('refresh')}
              >
                <HStack
                  alignment="center"
                  spacing={10}
                  modifiers={[contentShape(shapes.rectangle())]}
                >
                  <Label
                    title={t.authRefreshVerification}
                    icon={renderTintedIcon('arrow.clockwise')}
                  />
                  <Spacer />
                  {emailAction === 'refresh' ? <ProgressView /> : null}
                </HStack>
              </Button>
            </Section>
          ) : null}

          {renderErrorSection()}
        </Form>
      </Host>
    );
  }

  // ── 5. BLOCKED USERS SUB-PAGE ─────────────────────────────────────────────
  return (
    <Host style={{ flex: 1 }} colorScheme={scheme} seedColor={symbolTint}>
      <Form
        modifiers={[
          refreshable(loadBlocks),
          tint(symbolTint),
          listSectionSpacing('compact'),
          scrollEdgeEffectStyle('soft', 'all'),
        ]}
      >
        <Section
          modifiers={[listSectionMargins({ edges: 'top', length: 6 })]}
          footer={
            <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
              <Text> </Text>
            </VStack>
          }
        >
          {loadingBlocks && !blocks ? (
            <HStack alignment="center">
              <Spacer />
              <ProgressView />
              <Spacer />
            </HStack>
          ) : !blocks?.length ? (
            <HStack alignment="center">
              <Spacer />
              <VStack
                alignment="center"
                spacing={8}
                modifiers={[padding({ vertical: 18, horizontal: 12 })]}
              >
                <SwiftUIImage
                  systemName="hand.raised.slash"
                  size={28}
                  modifiers={[foregroundStyle(secondaryStyle)]}
                />
                <Text
                  modifiers={[
                    font({ textStyle: 'subheadline' }),
                    foregroundStyle(secondaryStyle),
                    multilineTextAlignment('center'),
                  ]}
                >
                  {t.profileNoBlockedUsers}
                </Text>
              </VStack>
              <Spacer />
            </HStack>
          ) : (
            blocks.map((b) => (
              <HStack key={b.id} alignment="center" spacing={10}>
                <Text modifiers={[font({ textStyle: 'body', weight: 'medium' })]}>
                  {b.name}
                </Text>
                <Spacer />
                <Button
                  modifiers={[
                    buttonStyle('bordered'),
                    buttonBorderShape('capsule'),
                    controlSize('small'),
                    tint(symbolTint),
                    disabled(Boolean(unblockingId)),
                  ]}
                  onPress={() => void handleUnblock(b.id)}
                >
                  {unblockingId === b.id ? (
                    <ProgressView />
                  ) : (
                    <Text modifiers={[font({ textStyle: 'footnote', weight: 'semibold' })]}>
                      {t.profileUnblock}
                    </Text>
                  )}
                </Button>
              </HStack>
            ))
          )}
        </Section>

        {renderErrorSection()}
      </Form>
    </Host>
  );
}
