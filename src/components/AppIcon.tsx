import { Ionicons } from "@expo/vector-icons";

import { useAppTheme } from "@/theme";

const icons = {
  home: "home-outline",
  calendar: "calendar-outline",
  calendarClock: "calendar-number-outline",
  folder: "folder-open-outline",
  user: "person-outline",
  users: "people-outline",
  shield: "shield-checkmark-outline",
  qr: "qr-code-outline",
  camera: "camera-outline",
  lock: "lock-closed-outline",
  languages: "language-outline",
  close: "close",
  closeCircle: "close-circle-outline",
  refresh: "refresh-outline",
  check: "checkmark",
  checkCircle: "checkmark-circle-outline",
  checkCheck: "checkmark-done-outline",
  chevronLeft: "chevron-back",
  chevronRight: "chevron-forward",
  chevronUp: "chevron-up",
  arrowLeft: "arrow-back",
  arrowRight: "arrow-forward",
  flask: "flask-outline",
  file: "document-text-outline",
  clipboard: "clipboard-outline",
  pill: "medical-outline",
  scan: "scan-outline",
  attach: "attach-outline",
  upload: "cloud-upload-outline",
  download: "cloud-download-outline",
  cloudOff: "cloud-offline-outline",
  wifiOff: "cloud-offline-outline",
  heart: "heart-outline",
  building: "business-outline",
  mapPin: "location-outline",
  ticket: "ticket-outline",
  trash: "trash-outline",
  image: "image-outline",
  info: "information-circle-outline",
  alert: "alert-circle-outline",
  zap: "flash-outline",
  stethoscope: "medkit-outline",
  settings: "settings-outline",
  bell: "notifications-outline",
  search: "search-outline",
  phone: "call-outline",
  mail: "mail-outline",
  plus: "add",
  activity: "pulse-outline",
  gitBranch: "git-network-outline",
  medkit: "medkit-outline",
  circle: "ellipse-outline",
  clock: "time-outline",
  sun: "sunny-outline",
  moon: "moon-outline",
  monitor: "phone-portrait-outline",
} as const satisfies Record<string, keyof typeof Ionicons.glyphMap>;

export type AppIconName = keyof typeof icons;

export function AppIcon({
  name,
  size = 20,
  color,
  muted = false,
  tone,
  filled = false,
}: {
  name: AppIconName;
  size?: number;
  color?: string;
  muted?: boolean;
  tone?: "success" | "warning" | "danger";
  strokeWidth?: number;
  filled?: boolean;
}) {
  const theme = useAppTheme();
  const toneColor =
    tone === "success"
      ? theme.colors.success
      : tone === "warning"
        ? theme.colors.warning
        : tone === "danger"
          ? theme.colors.danger
          : undefined;
  const outline = icons[name];
  const glyph =
    filled && outline.endsWith("-outline")
      ? (outline.slice(0, -8) as keyof typeof Ionicons.glyphMap)
      : outline;

  return (
    <Ionicons
      name={glyph}
      size={size}
      color={
        color ??
        toneColor ??
        (muted ? theme.colors.iconMuted : theme.colors.icon)
      }
    />
  );
}
