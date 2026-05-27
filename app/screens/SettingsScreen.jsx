import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

export default function SettingsScreen() {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={[styles.container, { paddingBottom: 16 + insets.bottom }]}> 
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>App settings and preferences will appear here.</Text>
    </SafeAreaView>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.bg,
      padding: 16,
    },
    title: {
      color: theme.text,
      fontSize: 28,
      fontWeight: '900',
      marginBottom: 8,
    },
    subtitle: {
      color: theme.muted,
    },
  });
}
