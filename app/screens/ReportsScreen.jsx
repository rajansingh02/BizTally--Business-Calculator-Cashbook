import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useCashbookStore } from '../store/useCashbookStore';

import { useTheme } from '../theme';

export default function ReportsScreen() {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const totals = useCashbookStore(state => state.totals);
  const loadTotals = useCashbookStore(state => state.loadTotals);

  useFocusEffect(
    useCallback(() => {
      loadTotals();
    }, [loadTotals])
  );

  const netCash = totals.totalCollected - totals.totalExpenses;
  const pendingOrders = totals.totalOrders - totals.totalFulfilled;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}>
      <Text style={styles.title}>Reports</Text>
      <Text style={styles.subtitle}>Business summary from your cashbook</Text>

      <ReportCard
        label="Total Cash Collected"
        value={`₹${totals.totalCollected}`}
        color={theme.green}
        styles={styles}
      />

      <ReportCard
        label="Total Orders Received"
        value={`₹${totals.totalOrders}`}
        color={theme.primary}
        styles={styles}
      />

      <ReportCard
        label="Total Orders Fulfilled"
        value={`₹${totals.totalFulfilled}`}
        color={theme.orange}
        styles={styles}
      />

      <ReportCard
        label="Pending Order Value"
        value={`₹${pendingOrders}`}
        color={pendingOrders >= 0 ? theme.primary : theme.red}
        styles={styles}
      />

      <ReportCard
        label="Total Expenses"
        value={`₹${totals.totalExpenses}`}
        color={theme.red}
        styles={styles}
      />

      <ReportCard
        label="Net Cash"
        value={`₹${netCash}`}
        color={netCash >= 0 ? theme.green : theme.red}
        styles={styles}
      />

      <ReportCard
        label="Total Entries"
        value={String(totals.totalEntries)}
        color={theme.text}
        styles={styles}
      />
      </ScrollView>
    </SafeAreaView>
  );
}

function ReportCard({ label, value, color, styles }) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color }]}>{value}</Text>
    </View>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.bg,
    },
    content: {
      padding: 16,
      paddingBottom: 32,
    },
    title: {
      color: theme.text,
      fontSize: 28,
      fontWeight: '900',
    },
    subtitle: {
      color: theme.muted,
      marginTop: 4,
      marginBottom: 18,
    },
    card: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
    },
    label: {
      color: theme.muted,
      fontSize: 14,
      marginBottom: 8,
    },
    value: {
      fontSize: 26,
      fontWeight: '900',
    },
  });
}