import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useCashbookStore } from '../store/useCashbookStore';

import { useTheme } from '../theme';

export default function HomeScreen({ navigation }) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const totals = useCashbookStore(state => state.totals);
  const refreshCashbook = useCashbookStore(state => state.refreshCashbook);

  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function load() {
        setLoading(true);
        await refreshCashbook();
        if (active) setLoading(false);
      }

      load();

      return () => {
        active = false;
      };
    }, [refreshCashbook])
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}>
      <Text style={styles.title}>BizTally</Text>
      <Text style={styles.subtitle}>Business Calculator & Cashbook</Text>

      <View style={styles.grid}>
        <SummaryCard
          label="Total Collected"
          value={`₹${totals.totalCollected}`}
          color={theme.green}
          styles={styles}
        />
        <SummaryCard
          label="Orders"
          value={`₹${totals.totalOrders}`}
          color={theme.primary}
          styles={styles}
        />
        <SummaryCard
          label="Fulfilled"
          value={`₹${totals.totalFulfilled}`}
          color={theme.orange}
          styles={styles}
        />
        <SummaryCard
          label="Expenses"
          value={`₹${totals.totalExpenses}`}
          color={theme.red}
          styles={styles}
        />
      </View>

      {loading ? <Text style={styles.loadingText}>Loading...</Text> : null}

      <View style={styles.actions}>
        <ActionButton
          title="Open Calculator"
          onPress={() => navigation.navigate('Calculator')}
          styles={styles}
        />
        <ActionButton
          title="Add Cash Entry"
          onPress={() => navigation.navigate('AddCashEntry')}
          styles={styles}
        />
        <ActionButton
          title="View Cashbook"
          onPress={() => navigation.navigate('Cashbook')}
          styles={styles}
        />
        <ActionButton
          title="Reports"
          onPress={() => navigation.navigate('Reports')}
          styles={styles}
        />
      </View>
    </ScrollView>
    </SafeAreaView>
  );
}

function SummaryCard({ label, value, color, styles }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
    </View>
  );
}

function ActionButton({ title, onPress, styles }) {
  return (
    <TouchableOpacity style={styles.actionButton} onPress={onPress}>
      <Text style={styles.actionButtonText}>{title}</Text>
    </TouchableOpacity>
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
      fontSize: 32,
      fontWeight: '800',
      marginTop: 12,
    },
    subtitle: {
      color: theme.muted,
      fontSize: 15,
      marginTop: 4,
      marginBottom: 20,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    summaryCard: {
      width: '48%',
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 18,
      padding: 16,
    },
    summaryLabel: {
      color: theme.muted,
      fontSize: 13,
      marginBottom: 8,
    },
    summaryValue: {
      fontSize: 20,
      fontWeight: '800',
    },
    loadingText: {
      color: theme.muted,
      marginTop: 16,
    },
    actions: {
      marginTop: 24,
      gap: 12,
    },
    actionButton: {
      backgroundColor: theme.primary,
      borderRadius: 16,
      paddingVertical: 16,
      paddingHorizontal: 18,
    },
    actionButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
      textAlign: 'center',
    },
  });
}