import { useColorScheme } from 'react-native';

export function getTheme(isDark) {
  return {
    bg: isDark ? '#0B0F14' : '#F5F7FA',
    card: isDark ? '#121821' : '#FFFFFF',
    text: isDark ? '#F2F5F8' : '#111827',
    muted: isDark ? '#9CA3AF' : '#6B7280',
    border: isDark ? '#273244' : '#E5E7EB',
    primary: '#2563EB',
    green: '#16A34A',
    success: '#16A34A',
    danger: '#DC2626',
    key: isDark ? '#1F2937' : '#E5E7EB',
    operator: '#2563EB',
    chip: isDark ? '#1F2937' : '#F1F5F9',
    secondaryBg: isDark ? '#101827' : '#E5E7EB',
    secondaryText: isDark ? '#F2F5F8' : '#111827',
  };
}

export function useTheme() {
  const isDark = useColorScheme() === 'dark';
  return getTheme(isDark);
}

export default useTheme;
