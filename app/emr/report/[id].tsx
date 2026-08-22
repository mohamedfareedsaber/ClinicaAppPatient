import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

import { emrService } from '@/api/services';
import { AppHeader, Screen, StateView } from '@/components/ui';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';
import { useAppTheme } from '@/theme';

export function sanitizeReportHtml(content: string) {
  return content
    .replace(
      /<\s*(script|style|iframe|object|embed|link|meta|form|input|button|video|audio|source)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      ''
    )
    .replace(
      /<\s*(script|style|iframe|object|embed|link|meta|form|input|button|video|audio|source)\b[^>]*\/?\s*>/gi,
      ''
    )
    .replace(/\s+on[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\s+(href|src)\s*=\s*(['"])(.*?)\2/gi, (_, attribute, quote, url) => {
      const value = String(url).trim();
      const allowed =
        (attribute.toLowerCase() === 'src' && /^data:image\/(png|jpe?g|webp);base64,/i.test(value)) ||
        (attribute.toLowerCase() === 'href' && value.startsWith('#'));
      return allowed ? ` ${attribute}=${quote}${value}${quote}` : '';
    })
    .replace(/url\s*\([^)]*\)/gi, '');
}

function reportHtml(content: string, dark: boolean, rtl: boolean) {
  const background = dark ? '#091C2F' : '#FFFFFF';
  const text = dark ? '#EBF6FF' : '#163E68';
  const line = dark ? '#26455B' : '#DDE8EF';
  return `<!doctype html><html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  *{box-sizing:border-box}body{margin:0;padding:20px;background:${background};color:${text};font-family:Arial,sans-serif;line-height:1.9;font-size:15px}
  h1,h2,h3{color:${text}}table{width:100%;border-collapse:collapse}td,th{border:1px solid ${line};padding:8px}
  img{max-width:100%;height:auto}a{color:#1780B0;text-decoration:none}
  </style></head><body>${sanitizeReportHtml(content)}</body></html>`;
}

export default function ReportDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const reportId = Number(id);
  const { t, rtl } = useI18n();
  const theme = useAppTheme();
  const query = useQuery({
    queryKey: ['report', reportId],
    queryFn: () => emrService.report(reportId),
    enabled: Number.isFinite(reportId)
  });
  return (
    <Screen scroll={false} contentClassName="flex-1">
      <AppHeader title={t('reports')} subtitle={query.data ? formatDate(query.data.visitDate) : undefined} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        {query.data ? (
          <View className="flex-1 overflow-hidden rounded-card border border-line bg-surface">
            <WebView
              source={{ html: reportHtml(query.data.contentHtml, theme.dark, rtl), baseUrl: 'about:blank' }}
              style={{ backgroundColor: theme.colors.surface }}
              javaScriptEnabled={false}
              domStorageEnabled={false}
              originWhitelist={['about:blank']}
              onShouldStartLoadWithRequest={(request) => request.url === 'about:blank'}
              setSupportMultipleWindows={false}
            />
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}
