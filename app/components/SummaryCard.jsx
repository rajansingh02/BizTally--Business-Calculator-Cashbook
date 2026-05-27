import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';

export default function SummaryCard({
  label,
  value,
  color = '#2563EB',
  style,
}) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  return (
    <View style={[styles.card, style]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color }]}>{value}</Text>
    </View>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 18,
      padding: 16,
    },
    label: {
      color: theme.muted,
      fontSize: 13,
      marginBottom: 8,
      fontWeight: '600',
    },
    value: {
      fontSize: 22,
      fontWeight: '900',
    },
  });
}