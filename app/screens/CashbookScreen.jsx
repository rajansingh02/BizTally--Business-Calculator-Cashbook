import React, { useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useCashbookStore } from '../store/useCashbookStore';
import { CASH_ENTRY_TYPES } from '../db/cashEntriesRepo';

import { useTheme } from '../theme';

export default function CashbookScreen({ navigation }) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const entries = useCashbookStore(state => state.entries);
  const totals = useCashbookStore(state => state.totals);
  const filters = useCashbookStore(state => state.filters);
  const isLoading = useCashbookStore(state => state.isLoading);
  const error = useCashbookStore(state => state.error);
  const setFilter = useCashbookStore(state => state.setFilter);
  const refreshCashbook = useCashbookStore(state => state.refreshCashbook);
  const removeEntry = useCashbookStore(state => state.removeEntry);
  const clearPendingPayment = useCashbookStore(state => state.clearPendingPayment);

  useFocusEffect(
    useCallback(() => {
      refreshCashbook();
    }, [refreshCashbook])
  );

  useEffect(() => {
    const t = setTimeout(() => {
      refreshCashbook();
    }, 350);

    return () => clearTimeout(t);
  }, [filters.search, refreshCashbook]);

  function confirmDelete(id) {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this cashbook entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeEntry(id),
        },
      ]
    );
  }

  function confirmClearPending(id) {
    Alert.alert(
      'Clear Pending Payment',
      'Mark this pending payment as collected?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          onPress: () => clearPendingPayment(id),
        },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.title}>Cashbook</Text>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity
            style={[styles.secondaryButton, { marginRight: 8 }]}
            onPress={() => navigation.navigate('Reports')}
          >
            <Text style={styles.secondaryButtonText}>Reports</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddContacts')}
          >
            <Text style={styles.addButtonText}>+ Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.todayRow}>
        <Text style={styles.todayLabel}>Cash Collected today</Text>
        <Text style={styles.todayAmount}>₹{totals?.totalCollected ?? 0}</Text>
      </View>

      <TextInput
        placeholder="Search shop, phone or note"
        placeholderTextColor={theme.muted}
        value={filters.search}
        onChangeText={value => setFilter('search', value)}
        onSubmitEditing={refreshCashbook}
        style={styles.searchInput}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <FlatList
        data={entries}
        keyExtractor={item => String(item.id)}
        refreshing={isLoading}
        onRefresh={refreshCashbook}
        contentContainerStyle={[styles.listContent, { paddingBottom: 24 + insets.bottom }]}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No cashbook entries yet.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.entryCard}
            onPress={() =>
              navigation.navigate('ShopDetails', {
                shopId: item.shop_id,
                shopName: item.shop_name,
              })
            }
          >
            <View style={styles.entryHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.shopName}>{item.shop_name}</Text>
                <Text style={styles.entryMeta}>
                  {formatType(item.type)} • {item.payment_mode || 'N/A'}
                </Text>
              </View>

              <Text style={styles.amount}>₹{item.amount}</Text>
            </View>

            {item.note ? <Text style={styles.note}>{item.note}</Text> : null}

            <View style={styles.entryFooter}>
              <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {item.type === CASH_ENTRY_TYPES.PENDING_PAYMENT ? (
                  <TouchableOpacity
                    onPress={() => confirmClearPending(item.id)}
                    style={[styles.actionButton, styles.clearButton, { marginRight: 8 }]}
                  >
                    <Text style={styles.actionButtonText}>Clear</Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  onPress={() => confirmDelete(item.id)}
                  style={[styles.actionButton, styles.deleteButton]}
                >
                  <Text style={styles.actionButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

function formatType(type) {
  return String(type || '')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
}

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleString();
}

function makeStyles(theme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.bg,
      padding: 16,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    title: {
      color: theme.text,
      fontSize: 28,
      fontWeight: '900',
    },
    todayRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 12,
      borderRadius: 12,
      marginBottom: 12,
    },
    todayLabel: {
      color: theme.muted,
      fontSize: 14,
    },
    todayAmount: {
      color: theme.green,
      fontSize: 18,
      fontWeight: '900',
    },
    addButton: {
      backgroundColor: theme.primary,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 14,
    },
    addButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
    },
    actionButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 13,
    },
    deleteButton: {
      backgroundColor: theme.danger,
    },
    clearButton: {
      backgroundColor: theme.primary,
    },
    secondaryButton: {
      borderWidth: 1,
      borderColor: theme.primary,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    secondaryButtonText: {
      color: theme.primary,
      fontWeight: '800',
    },
    searchInput: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      color: theme.text,
      borderRadius: 16,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 12,
    },
    errorText: {
      color: theme.danger,
      marginBottom: 10,
    },
    listContent: {
      paddingBottom: 24,
    },
    emptyText: {
      color: theme.muted,
      textAlign: 'center',
      marginTop: 40,
    },
    entryCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
    },
    entryHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    shopName: {
      color: theme.text,
      fontSize: 17,
      fontWeight: '800',
    },
    entryMeta: {
      color: theme.muted,
      marginTop: 4,
      fontSize: 13,
    },
    amount: {
      color: theme.green,
      fontSize: 20,
      fontWeight: '900',
      marginLeft: 8,
    },
    note: {
      color: theme.text,
      marginTop: 10,
      fontSize: 14,
    },
    entryFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 12,
    },
    dateText: {
      color: theme.muted,
      fontSize: 12,
    },
    deleteText: {
      color: theme.danger,
      fontWeight: '700',
    },
    clearText: {
      color: theme.primary,
      fontWeight: '700',
    },
  });
}