import { useNetInfo } from '@react-native-community/netinfo';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type ScrollViewProps,
  type TextInputProps,
  type ViewStyle
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { BrandMark } from '@/components/BrandLoader';
import { PersistentBottomNav } from '@/components/BottomTabBar';
import { DoctorBottomTabBar } from '@/components/DoctorBottomTabBar';
import { doctorPortalEnabled } from '@/config/development';
import { useI18n } from '@/i18n';
import { apiMessage } from '@/lib/apiMessage';
import { initials } from '@/lib/format';
import { useDoctorSessionStore } from '@/store/doctor-session';
import { useSessionStore } from '@/store/session';
import { MA3N, glassShadow, useAppTheme } from '@/theme';

export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
  contentClassName = '',
  ...scrollProps
}: PropsWithChildren<
  {
    scroll?: boolean;
    refreshing?: boolean;
    onRefresh?: () => void;
    contentClassName?: string;
  } & ScrollViewProps
>) {
  const theme = useAppTheme();
  const accessToken = useSessionStore((state) => state.accessToken);
  const identityConfirmationPending = useSessionStore(
    (state) => state.identityConfirmationPending
  );
  const doctorProfile = useDoctorSessionStore((state) => state.profile);
  const showDoctorBottomNav = doctorPortalEnabled && Boolean(doctorProfile);
  const showPatientBottomNav = Boolean(
    accessToken && !identityConfirmationPending && !(doctorPortalEnabled && doctorProfile)
  );
  const content = (
    <View className={`px-5 ${scroll ? 'pb-8' : 'flex-1 pb-3'} ${contentClassName}`}>
      <SignatureBackdrop />
      {children}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(refreshing)}
                onRefresh={onRefresh}
                colors={[theme.colors.brand]}
                tintColor={theme.colors.brand}
              />
            ) : undefined
          }
          {...scrollProps}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
      <ConnectivityBanner />
      {showDoctorBottomNav ? <DoctorBottomTabBar /> : null}
      {showPatientBottomNav ? <PersistentBottomNav /> : null}
    </SafeAreaView>
  );
}

export function ConnectivityBanner() {
  const network = useNetInfo();
  const { t } = useI18n();
  const theme = useAppTheme();
  const offline =
    network.isConnected === false || network.isInternetReachable === false;

  if (!offline) return null;

  return (
    <View
      accessibilityRole="alert"
      className="mx-4 mb-2 flex-row items-center justify-center gap-2 rounded-control border border-warning-100 bg-warning-50 px-3 py-2">
      <AppIcon name="cloudOff" size={17} color={theme.colors.warning} />
      <Text className="font-alexandria-medium text-[12px] text-warning-800">
        {t('offline')}
      </Text>
    </View>
  );
}

export function SignatureBackdrop() {
  const theme = useAppTheme();
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      <LinearGradient
        colors={
          theme.dark
            ? ['rgba(12,52,78,0.55)', 'transparent']
            : ['rgba(232,244,250,0.95)', 'transparent']
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.45 }}
        style={StyleSheet.absoluteFillObject}
      />
      {/* Soft misty teal orbs — cool brand mist, not green */}
      <View
        className="absolute -right-28 -top-32 h-80 w-80 rounded-full"
        style={{ backgroundColor: theme.dark ? 'rgba(23,128,176,0.18)' : 'rgba(23,128,176,0.12)' }}
      />
      <View
        className="absolute -left-24 top-[42%] h-64 w-64 rounded-full"
        style={{ backgroundColor: theme.dark ? 'rgba(43,150,196,0.14)' : 'rgba(167,212,232,0.45)' }}
      />
      <View
        className="absolute -right-8 bottom-[12%] h-40 w-40 rounded-full"
        style={{ backgroundColor: theme.dark ? 'rgba(6,49,91,0.35)' : 'rgba(232,244,250,0.7)' }}
      />
    </View>
  );
}

export function ClinicHero({
  children,
  className = '',
  style
}: PropsWithChildren<{ className?: string; style?: ViewStyle }>) {
  const theme = useAppTheme();
  return (
    <LinearGradient
      colors={
        theme.dark
          ? [MA3N.navy, '#0A4A73', '#1780B0']
          : [MA3N.navy, '#0F6A96', MA3N.blue]
      }
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      className={`relative overflow-hidden rounded-card p-5 ${className}`}
      style={[
        {
          shadowColor: MA3N.navy,
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: theme.dark ? 0.5 : 0.2,
          shadowRadius: 28,
          elevation: 8
        },
        style
      ]}>
      <View
        pointerEvents="none"
        className="absolute -right-10 -top-14 h-44 w-44 rounded-full border-[18px] border-white/10"
      />
      <View
        pointerEvents="none"
        className="absolute -bottom-16 -left-8 h-36 w-36 rounded-full bg-white/5"
      />
      {children}
    </LinearGradient>
  );
}

export function AppHeader({
  title,
  subtitle,
  back = true,
  right
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}) {
  const { rtl, t } = useI18n();
  return (
    <View className="relative z-10 min-h-[68px] flex-row items-center justify-between pb-4 pt-1">
      <View className="z-10 w-12 items-start">
        {back ? (
          <IconButton
            icon={rtl ? 'arrowRight' : 'arrowLeft'}
            label={t('back')}
            onPress={() => router.back()}
            variant="surface"
          />
        ) : (
          <BrandMark size={44} radius={22} />
        )}
      </View>
      <View className="absolute inset-x-14 items-center justify-center pb-4 pt-1">
        <Text
          className="text-center font-alexandria-bold text-title text-ink-primary"
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            className="mt-0.5 text-center font-alexandria-medium text-caption text-ink-secondary"
            numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="z-10 min-w-12 items-end">
        {right ??
          (back ? (
            <BrandMark size={36} radius={18} />
          ) : (
            <View className="h-11 w-11" />
          ))}
      </View>
    </View>
  );
}

export function Surface({
  children,
  className = '',
  onPress,
  accessibilityLabel
}: PropsWithChildren<{
  className?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
}>) {
  const theme = useAppTheme();
  const content = (
    <View
      className={`rounded-card border p-5 ${className}`}
      style={{
        backgroundColor: theme.colors.glass,
        borderColor: theme.dark ? 'rgba(75,175,212,0.16)' : 'rgba(255,255,255,0.88)',
        ...glassShadow(theme.dark)
      }}>
      {children}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}>
      {({ pressed }) => (
        <Animated.View style={{ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }}>
          {content}
        </Animated.View>
      )}
    </Pressable>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  loading,
  icon,
  variant = 'primary',
  containerStyle
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: AppIconName;
  variant?: 'primary' | 'outline' | 'danger' | 'soft';
  /** @deprecated Use containerStyle instead */
  className?: string;
  containerStyle?: ViewStyle;
}) {
  const theme = useAppTheme();
  const disabledState = Boolean(disabled || loading);
  const variantStyle = primaryButtonVariantStyle(variant, disabledState, theme);

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      disabled={disabledState}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabledState, busy: loading }}
      style={({ pressed }) => (pressed ? { opacity: 0.82 } : undefined)}>
      <View style={[styles.primaryButton, variantStyle.container, containerStyle]}>
        {loading ? (
          <ActivityIndicator color={variantStyle.spinnerColor} />
        ) : icon ? (
          <AppIcon name={icon} size={19} color={variantStyle.iconColor} />
        ) : null}
        <Text style={[styles.primaryButtonText, { color: variantStyle.textColor }]}>{title}</Text>
      </View>
    </Pressable>
  );
}

function primaryButtonVariantStyle(
  variant: 'primary' | 'outline' | 'danger' | 'soft',
  disabledState: boolean,
  theme: ReturnType<typeof useAppTheme>
) {
  const brand = theme.colors.brand;
  switch (variant) {
    case 'outline':
      return {
        container: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line
        },
        textColor: brand,
        iconColor: theme.colors.icon,
        spinnerColor: brand
      };
    case 'danger':
      return {
        container: {
          backgroundColor: theme.dark ? '#421C28' : '#FFF2F4',
          borderColor: theme.dark ? '#5E2736' : '#FFDCE1'
        },
        textColor: theme.colors.danger,
        iconColor: theme.colors.danger,
        spinnerColor: theme.colors.danger
      };
    case 'soft':
      return {
        container: {
          backgroundColor: theme.dark ? '#06315B' : '#E8F4FA',
          borderColor: theme.dark ? '#0A4A73' : '#A7D4E8'
        },
        textColor: brand,
        iconColor: brand,
        spinnerColor: brand
      };
    default:
      return {
        container: {
          backgroundColor: disabledState ? (theme.dark ? '#0F6A96' : '#A7D4E8') : brand,
          borderColor: disabledState ? (theme.dark ? '#0F6A96' : '#A7D4E8') : brand,
          ...(disabledState
            ? {}
            : {
                shadowColor: brand,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.28,
                shadowRadius: 4,
                elevation: 3
              })
        },
        textColor: disabledState ? (theme.dark ? '#7EC8E6' : '#FFFFFF') : '#FFFFFF',
        iconColor: '#FFFFFF',
        spinnerColor: '#FFFFFF'
      };
  }
}

export function IconButton({
  icon,
  onPress,
  label,
  variant = 'surface',
  badge
}: {
  icon: AppIconName;
  onPress: () => void;
  label: string;
  variant?: 'surface' | 'ghost' | 'brand';
  badge?: number;
}) {
  const theme = useAppTheme();
  const shellStyle =
    variant === 'brand'
      ? {
          backgroundColor: theme.colors.brand,
          borderColor: theme.colors.brand,
          shadowColor: theme.colors.brand,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.2,
          shadowRadius: 4,
          elevation: 2
        }
      : variant === 'ghost'
        ? { backgroundColor: 'transparent', borderColor: 'transparent' }
        : {
            backgroundColor: theme.dark ? 'rgba(14,28,40,0.85)' : 'rgba(255,255,255,0.82)',
            borderColor: theme.dark ? 'rgba(75,175,212,0.2)' : 'rgba(255,255,255,0.9)',
            shadowColor: theme.dark ? '#000' : MA3N.navy,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: theme.dark ? 0.3 : 0.06,
            shadowRadius: 10,
            elevation: 2
          };
  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <View style={[styles.iconButton, shellStyle]}>
        <AppIcon name={icon} size={20} color={variant === 'brand' ? '#FFFFFF' : theme.colors.icon} />
        {badge ? (
          <View style={styles.iconBadge}>
            <Text style={styles.iconBadgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export function InitialAvatar({ name, size = 48 }: { name?: string; size?: number }) {
  const theme = useAppTheme();
  return (
    <LinearGradient
      colors={theme.dark ? ['#0A4A73', '#1780B0'] : ['#E8F4FA', '#C7E4F2']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: theme.dark ? 'rgba(75,175,212,0.35)' : 'rgba(23,128,176,0.2)'
      }}>
      <Text
        className="font-alexandria-bold text-brand"
        style={{ fontSize: Math.max(13, size * 0.36), color: theme.colors.brand }}>
        {initials(name)}
      </Text>
    </LinearGradient>
  );
}

export function StatusBadge({
  text,
  tone = 'info'
}: {
  text?: string;
  tone?: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
}) {
  const shell = {
    info: 'bg-brand-50 border-brand-100',
    success: 'bg-clinical-50 border-clinical-100',
    warning: 'bg-warning-50 border-warning-100',
    danger: 'bg-danger-50 border-danger-100',
    neutral: 'bg-elevated border-line'
  }[tone];
  const label = {
    info: 'text-brand',
    success: 'text-clinical-700',
    warning: 'text-warning-700',
    danger: 'text-danger',
    neutral: 'text-ink-secondary'
  }[tone];
  const dot = {
    info: 'bg-brand',
    success: 'bg-clinical-500',
    warning: 'bg-warning',
    danger: 'bg-danger',
    neutral: 'bg-ink-muted'
  }[tone];
  return (
    <View className={`self-start flex-row items-center gap-1.5 rounded-full border px-3 py-1 ${shell}`}>
      <View className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      <Text className={`font-alexandria-semibold text-[11px] ${label}`}>{text || '—'}</Text>
    </View>
  );
}

export function FormField({
  label,
  error,
  icon,
  keyboardType,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
  icon?: AppIconName;
  keyboardType?: KeyboardTypeOptions;
}) {
  const { rtl } = useI18n();
  const theme = useAppTheme();
  return (
    <View className="gap-1.5">
      {label ? <Text className="font-alexandria-medium text-[12px] text-ink-secondary">{label}</Text> : null}
      <View className={`min-h-[54px] flex-row items-center gap-2.5 rounded-control border px-4 ${error ? 'border-danger' : 'border-line/50'}`}
        style={{
          backgroundColor: theme.colors.glass
        }}>
        {icon ? <AppIcon name={icon} size={19} color={theme.colors.iconMuted} /> : null}
        <TextInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
          keyboardType={keyboardType}
          className="flex-1 font-alexandria text-[14px] text-ink-primary"
          placeholderTextColor={theme.colors.iconMuted}
          textAlign={rtl ? 'right' : 'left'}
          style={{ writingDirection: rtl ? 'rtl' : 'ltr' }}
        />
      </View>
      {error ? <Text className="font-alexandria text-[11px] text-danger px-1">{error}</Text> : null}
    </View>
  );
}

export function SectionHeading({
  title,
  action
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <View className="mb-2 mt-2 flex-row items-center justify-between px-0.5">
      <Text className="font-alexandria-bold text-headline text-ink-primary">{title}</Text>
      {action}
    </View>
  );
}

export function PastelStat({
  icon,
  label,
  value,
  tone = 'mint',
  onPress
}: {
  icon: AppIconName;
  label: string;
  value?: string | number;
  tone?: 'mint' | 'sky' | 'peach' | 'mist';
  onPress?: () => void;
}) {
  const theme = useAppTheme();
  const palette = {
    mint: {
      iconBg: theme.dark ? 'rgba(23,128,176,0.22)' : '#E8F4FA',
      iconColor: theme.colors.brand,
      ring: theme.dark ? 'rgba(75,175,212,0.28)' : 'rgba(23,128,176,0.16)'
    },
    sky: {
      iconBg: theme.dark ? 'rgba(43,150,196,0.22)' : '#EAF6FB',
      iconColor: theme.dark ? '#4BAFD4' : MA3N.teal,
      ring: theme.dark ? 'rgba(75,175,212,0.28)' : 'rgba(43,150,196,0.18)'
    },
    peach: {
      iconBg: theme.dark ? '#4A3010' : '#FFF7EB',
      iconColor: theme.colors.warning,
      ring: theme.dark ? 'rgba(255,176,60,0.25)' : 'rgba(230,150,40,0.18)'
    },
    mist: {
      iconBg: theme.dark ? '#1A3050' : '#EEF2F8',
      iconColor: theme.dark ? '#8EB4D4' : '#4A6378',
      ring: theme.dark ? 'rgba(142,180,212,0.25)' : 'rgba(74,99,120,0.14)'
    }
  }[tone];
  const inner = (
    <View
      className="min-h-[128px] items-center justify-center rounded-card border px-3 py-4"
      style={{
        backgroundColor: theme.colors.glass,
        borderColor: theme.dark ? 'rgba(75,175,212,0.14)' : 'rgba(255,255,255,0.7)',
        ...glassShadow(theme.dark)
      }}>
      <View
        className="h-12 w-12 items-center justify-center rounded-full"
        style={{ backgroundColor: palette.iconBg, borderWidth: 1, borderColor: palette.ring }}>
        <AppIcon name={icon} size={20} color={palette.iconColor} />
      </View>
      <Text
        className="mt-3 text-center font-alexandria-medium text-[12px] text-ink-secondary"
        numberOfLines={2}>
        {label}
      </Text>
      {value !== undefined ? (
        <Text className="mt-1.5 text-center font-alexandria-bold text-[24px] text-ink-primary">
          {value}
        </Text>
      ) : null}
    </View>
  );
  if (!onPress) return <View className="flex-1">{inner}</View>;
  return (
    <Pressable
      style={{ flex: 1 }}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}>
      {({ pressed }) => (
        <Animated.View style={{ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }}>
          {inner}
        </Animated.View>
      )}
    </Pressable>
  );
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  className = 'mb-4'
}: {
  value: T;
  options: { value: T; label: string; icon?: AppIconName }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const theme = useAppTheme();
  return (
    <View
      className={`flex-row rounded-full p-1.5 ${className}`}
      style={{
        backgroundColor: theme.dark ? 'rgba(32,52,70,0.65)' : 'rgba(226,236,243,0.65)',
        borderWidth: 1,
        borderColor: theme.dark ? 'rgba(75,175,212,0.12)' : 'rgba(255,255,255,0.6)'
      }}>
      {options.map((item) => {
        const selected = value === item.value;
        return (
          <Pressable
            key={item.value}
            style={{ flex: 1 }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(item.value)}>
            <View
              className="min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full"
              style={
                selected
                  ? {
                      backgroundColor: theme.colors.glass,
                      ...glassShadow(theme.dark),
                      shadowRadius: 12,
                      elevation: 2
                    }
                  : { backgroundColor: 'transparent' }
              }>
              {item.icon ? (
                <AppIcon
                  name={item.icon}
                  size={15}
                  color={selected ? theme.colors.icon : theme.colors.iconMuted}
                />
              ) : null}
              <Text
                className={`font-alexandria-bold text-[12px] ${
                  selected ? 'text-ink-primary' : 'text-ink-muted'
                }`}>
                {item.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function BookingStepper({ step }: { step: 1 | 2 | 3 | 4 }) {
  const { t } = useI18n();
  const theme = useAppTheme();
  const labels = [t('doctor'), t('branch'), t('appointment'), t('confirmation')];
  return (
    <View
      className="mb-5 rounded-card border px-5 py-4"
      style={{
        backgroundColor: theme.colors.glass,
        borderColor: theme.dark ? 'rgba(75,175,212,0.16)' : 'rgba(255,255,255,0.85)',
        ...glassShadow(theme.dark)
      }}>
      <View className="flex-row items-center justify-between">
        <Text className="font-alexandria-semibold text-caption text-accent">{labels[step - 1]}</Text>
        <Text className="font-alexandria-bold text-micro text-ink-muted">{step} / 4</Text>
      </View>
      <View className="mt-3.5 flex-row items-center gap-2">
        {labels.map((label, index) => {
          const done = index < step;
          const current = index === step - 1;
          return (
            <View key={label} className="flex-1 items-center gap-1.5">
              <View
                className={`h-1.5 w-full rounded-full ${done ? 'bg-brand' : 'bg-muted'}`}
                style={
                  current
                    ? {
                        shadowColor: theme.colors.brand,
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.45,
                        shadowRadius: 4
                      }
                    : undefined
                }
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function StateView({
  loading,
  error,
  empty,
  emptyText,
  onRetry,
  children
}: PropsWithChildren<{
  loading?: boolean;
  error?: unknown;
  empty?: boolean;
  emptyText?: string;
  onRetry?: () => void;
}>) {
  const { t } = useI18n();
  const theme = useAppTheme();
  if (loading) return <SkeletonList />;
  if (error) {
    const message = apiMessage(error, t);
    const networkLike =
      error instanceof ApiError &&
      (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT');
    return (
      <View className="flex-1 items-center justify-center gap-4 px-8 py-16">
        <View
          className={`h-16 w-16 items-center justify-center rounded-bubble ${
            networkLike ? "bg-warning-50" : "bg-danger-50"
          }`}
        >
          <AppIcon
            name={networkLike ? "wifiOff" : "cloudOff"}
            size={28}
            color={networkLike ? theme.colors.warning : theme.colors.danger}
          />
        </View>
        <Text className="text-center font-alexandria-semibold text-[15px] leading-6 text-ink-primary">
          {message}
        </Text>
        {onRetry ? (
          <PrimaryButton
            title={t('retry')}
            variant="outline"
            onPress={onRetry}
            containerStyle={{ minWidth: 150 }}
          />
        ) : null}
      </View>
    );
  }
  if (empty) {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-8 py-16">
        <View className="h-20 w-20 items-center justify-center rounded-bubble border border-brand-100 bg-brand-50">
          <AppIcon name="folder" size={30} color={theme.colors.brand} />
        </View>
        <Text className="text-center font-alexandria-semibold text-[15px] text-ink-primary">
          {emptyText ?? t('empty')}
        </Text>
      </View>
    );
  }
  return children;
}

export function SkeletonList() {
  return (
    <View className="gap-3 py-4">
      {[0, 1, 2, 3].map((item) => (
        <View key={item} className="h-24 overflow-hidden rounded-card border border-line/70 bg-surface p-4.5">
          <View className="h-3 w-2/3 rounded-full bg-brand-100" />
          <View className="mt-3 h-2.5 w-1/2 rounded-full bg-muted" />
          <View className="mt-5 h-2.5 w-4/5 rounded-full bg-muted" />
        </View>
      ))}
    </View>
  );
}

export function TimelineStep({
  title,
  subtitle,
  done,
  last = false
}: {
  title: string;
  subtitle?: string;
  done: boolean;
  last?: boolean;
}) {
  const theme = useAppTheme();
  return (
    <View className="flex-row">
      <View className="w-10 items-center">
        <View className={`h-8 w-8 items-center justify-center rounded-full border ${done ? 'border-clinical-500 bg-clinical-500' : 'border-line bg-surface'}`}>
          <AppIcon name={done ? 'check' : 'circle'} size={17} color={done ? '#FFFFFF' : theme.colors.iconMuted} />
        </View>
        {!last ? <View className={`min-h-[34px] w-0.5 flex-1 ${done ? 'bg-clinical-500' : 'bg-line'}`} /> : null}
      </View>
      <View className="flex-1 pb-5 pt-1">
        <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{title}</Text>
        {subtitle ? <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  primaryButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 24
  },
  primaryButtonText: {
    fontFamily: 'AlexandriaBold',
    fontSize: 14,
    letterSpacing: 0.1
  },
  iconButton: {
    position: 'relative',
    height: 44,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1
  },
  iconBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: '#DC4052',
    paddingHorizontal: 4
  },
  iconBadgeText: {
    textAlign: 'center',
    fontFamily: 'AlexandriaBold',
    fontSize: 10,
    color: '#FFFFFF'
  }
});
