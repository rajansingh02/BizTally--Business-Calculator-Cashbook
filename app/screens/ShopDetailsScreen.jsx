import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  getShopCashbookSummary,
  listEntriesForShop,
} from '../db/cashEntriesRepo';
import { getShopById, updateShop, syncShopToCashEntries, deleteShop } from '../db/shopsRepo';

import { useTheme } from '../theme';

export default function ShopDetailsScreen({ navigation, route }) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  const insets = useSafeAreaInsets();

  const { shopId, shopName } = route.params || {};

  const [summary, setSummary] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [shopRecord, setShopRecord] = useState(null);
  const [shopNameValue, setShopNameValue] = useState('');
  const [contactNameValue, setContactNameValue] = useState('');
  const [phoneValue, setPhoneValue] = useState('');
  const [locationValue, setLocationValue] = useState('');
  const [gstValue, setGstValue] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function load() {
        if (!shopId) return;

        setLoading(true);

        const [summaryResult, entriesResult, shopRec] = await Promise.all([
          getShopCashbookSummary(shopId),
          listEntriesForShop(shopId),
          getShopById(shopId),
        ]);

        if (active) {
          setSummary(summaryResult);
          setEntries(entriesResult);
          setShopRecord(shopRec);
          setShopNameValue(shopRec?.name || '');
          setContactNameValue(shopRec?.contact_name || shopRec?.name || '');
          setPhoneValue(shopRec?.phone || '');
          setLocationValue(shopRec?.location || '');
          setGstValue(shopRec?.gst || '');
          setLoading(false);
        }
      }

      load();

      return () => {
        active = false;
      };
    }, [shopId])
  );

  if (!shopId) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Shop Details</Text>
        <Text style={styles.emptyText}>No shop selected.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{shopRecord?.name || shopRecord?.contact_name || summary?.shopName || shopName || 'Shop'}</Text>
        {editing ? (
          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity style={[styles.actionButton, { marginRight: 8 }]} onPress={() => setEditing(false)}>
              <Text style={styles.actionButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.green }]}
              onPress={async () => {
                try {
                  const updated = await updateShop(shopId, {
                    name: shopNameValue,
                    contactName: contactNameValue,
                    phone: phoneValue,
                    location: locationValue,
                    gst: gstValue,
                  });

                  await syncShopToCashEntries(shopId, { name: shopNameValue || contactNameValue, phone: phoneValue });

                  const [summaryResult, entriesResult, shopRec] = await Promise.all([
                    getShopCashbookSummary(shopId),
                    listEntriesForShop(shopId),
                    getShopById(shopId),
                  ]);

                  setSummary(summaryResult);
                  setEntries(entriesResult);
                  setShopRecord(shopRec);
                  setShopNameValue(shopRec?.name || '');
                  setContactNameValue(shopRec?.contact_name || shopRec?.name || '');
                  setPhoneValue(shopRec?.phone || '');
                  setLocationValue(shopRec?.location || '');
                  setGstValue(shopRec?.gst || '');

                  setEditing(false);
                  Alert.alert('Saved', 'Shop details updated');
                } catch (err) {
                  console.error('[updateShop]', err);
                  Alert.alert('Error', err.message || 'Failed to update shop');
                }
              }}
            >
              <Text style={styles.actionButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity style={[styles.actionButton, { marginRight: 8 }]} onPress={() => setEditing(true)}>
              <Text style={styles.actionButtonText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.red }]}
              onPress={() => {
                Alert.alert('Delete shop', 'Are you sure you want to delete this shop?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        await deleteShop(shopId);
                        Alert.alert('Deleted', 'Shop deleted');
                        navigation.goBack();
                      } catch (err) {
                        console.error('[deleteShop]', err);
                        Alert.alert('Error', err?.message || 'Failed to delete shop');
                      }
                    },
                  },
                ]);
              }}
            >
              <Text style={styles.actionButtonText}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {summary?.phone ? <Text style={styles.subtitle}>{summary.phone}</Text> : null}

      {!editing ? (
        <View style={styles.summaryGrid}>
        <SummaryBox
          label="Collected"
          value={`₹${summary?.totalCollected || 0}`}
          color={theme.green}
          styles={styles}
        />
        <SummaryBox
          label="Orders"
          value={`₹${summary?.totalOrders || 0}`}
          color={theme.primary}
          styles={styles}
        />
        <SummaryBox
          label="Fulfilled"
          value={`₹${summary?.totalFulfilled || 0}`}
          color={theme.orange}
          styles={styles}
        />
        <SummaryBox
          label="Expenses"
          value={`₹${summary?.totalExpenses || 0}`}
          color={theme.red}
          styles={styles}
        />
        </View>
      ) : null}

      {editing ? (
        <View style={[styles.card, { marginTop: 18 }]}> 
          <Text style={styles.label}>Contact Name</Text>
          <TextInput value={contactNameValue} onChangeText={setContactNameValue} style={styles.input} placeholder="Contact name" placeholderTextColor={theme.muted} />

          <Text style={styles.label}>Shop Name</Text>
          <TextInput value={shopNameValue} onChangeText={setShopNameValue} style={styles.input} placeholder="Shop name" placeholderTextColor={theme.muted} />

          <Text style={styles.label}>Phone</Text>
          <TextInput value={phoneValue} onChangeText={setPhoneValue} style={styles.input} placeholder="Phone" placeholderTextColor={theme.muted} keyboardType="phone-pad" />

          <Text style={styles.label}>Location</Text>
          <TextInput value={locationValue} onChangeText={setLocationValue} style={styles.input} placeholder="Location" placeholderTextColor={theme.muted} />

          <Text style={styles.label}>GST</Text>
          <TextInput value={gstValue} onChangeText={setGstValue} style={styles.input} placeholder="GST/VAT" placeholderTextColor={theme.muted} />
        </View>
      ) : (
        <Text style={styles.sectionTitle}>History</Text>
      )}

      <FlatList
        data={entries}
        keyExtractor={item => String(item.id)}
        refreshing={loading}
        onRefresh={() => {}}
        contentContainerStyle={[styles.listContent, { paddingBottom: 24 + insets.bottom }]}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No entries for this shop yet.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.entryCard}>
            <View style={styles.entryRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryType}>{formatType(item.type)}</Text>
                <Text style={styles.entryDate}>{formatDate(item.created_at)}</Text>
              </View>

              <Text style={styles.amount}>₹{item.amount}</Text>
            </View>

            {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function SummaryBox({ label, value, color, styles }) {
  return (
    <View style={styles.summaryBox}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
    </View>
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
    title: {
      color: theme.text,
      fontSize: 28,
      fontWeight: '900',
    },
    titleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    actionButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
    },
    card: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      padding: 12,
      marginBottom: 12,
    },
    label: {
      color: theme.muted,
      fontWeight: '700',
      marginTop: 8,
    },
    input: {
      backgroundColor: theme.bg,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 10,
      color: theme.text,
      paddingHorizontal: 10,
      paddingVertical: 8,
      marginTop: 6,
    },
    subtitle: {
      color: theme.muted,
      marginTop: 4,
      marginBottom: 16,
    },
    summaryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginTop: 16,
    },
    summaryBox: {
      width: '48%',
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 18,
      padding: 14,
    },
    summaryLabel: {
      color: theme.muted,
      fontSize: 13,
    },
    summaryValue: {
      fontSize: 18,
      fontWeight: '900',
      marginTop: 6,
    },
    sectionTitle: {
      color: theme.text,
      fontSize: 20,
      fontWeight: '900',
      marginTop: 24,
      marginBottom: 12,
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
      padding: 14,
      marginBottom: 10,
    },
    entryRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    entryType: {
      color: theme.text,
      fontWeight: '800',
      fontSize: 15,
    },
    entryDate: {
      color: theme.muted,
      marginTop: 4,
      fontSize: 12,
    },
    amount: {
      color: theme.green,
      fontWeight: '900',
      fontSize: 18,
      marginLeft: 10,
    },
    note: {
      color: theme.text,
      marginTop: 10,
    },
  });
}