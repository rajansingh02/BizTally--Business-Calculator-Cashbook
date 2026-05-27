import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { listOrders, markOrderCompleted } from '../db/ordersRepo';

import { useTheme } from '../theme';

export default function OrdersScreen({ navigation }) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  const insets = useSafeAreaInsets();

  const [orders, setOrders] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentModalOrder, setPaymentModalOrder] = useState(null);
  const [modalProcessing, setModalProcessing] = useState(false);
  const [search, setSearch] = useState('');

  async function load() {
    setLoading(true);
    try {
      const rows = await listOrders({ limit: 200, search: search && String(search).trim() ? String(search).trim() : '' });
      setOrders(sortOrders(rows || []));
    } catch (err) {
      console.warn('[load orders]', err);
    } finally {
      setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 300);

    return () => clearTimeout(t);
  }, [search]);

  function sortOrders(list) {
    return (list || []).slice().sort((a, b) => {
      function priority(o) {
        if (!o) return 3;
        if (o.status !== 'completed') return 0; // uncompleted (open)
        if (o.payment_status !== 'paid') return 1; // completed but unpaid/pending
        return 2; // paid
      }

      const pa = priority(a);
      const pb = priority(b);
      if (pa !== pb) return pa - pb;

      const ta = a?.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b?.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
  }

  function renderItem({ item }) {
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('EditOrder', { orderId: item.id })}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.shopName}>{item.shop_name}</Text>
            <Text style={styles.meta}>{item.description || ''}</Text>
          </View>

          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.amount}>{item.amount != null ? `₹${item.amount}` : '—'}</Text>
            <Text style={styles.status}>{item.status}{item.payment_status ? ` • ${item.payment_status}` : ''}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          {item.payment_status === 'paid' ? null : (
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={() => {
                if (item.payment_status === 'pending') {
                  handleMarkPaid(item);
                } else {
                  openPaymentModal(item);
                }
              }}
            >
              <Text style={[styles.actionText, { color: '#fff' }]}> 
                {item.payment_status === 'pending' ? 'Mark Paid' : 'Mark Completed'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  function openPaymentModal(item) {
    if (!item) return;

    // require a valid amount before creating cashbook entry
    if (!item.amount || Number(item.amount) <= 0) {
      Alert.alert(
        'Amount required',
        'This order does not have a valid amount. Open order to set amount?',
        [
          { text: 'Open order', onPress: () => navigation.navigate('EditOrder', { orderId: item.id }) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    setPaymentModalOrder(item);
    setPaymentModalVisible(true);
  }

  async function handleSelectPayment(paymentDone) {
    if (!paymentModalOrder) return;

    try {
      setModalProcessing(true);
      const updated = await markOrderCompleted(paymentModalOrder.id, { paymentDone });

      // update local list
      setOrders(prev => (prev || []).map(o => (o.id === updated.id ? updated : o)));
    } catch (err) {
      console.warn('[markOrderCompleted]', err);
      Alert.alert('Error', err?.message || 'Failed to update order');
    } finally {
      setModalProcessing(false);
      setPaymentModalVisible(false);
      setPaymentModalOrder(null);
    }
  }

  async function handleMarkPaid(item) {
    if (!item) return;

    try {
      // immediate mark paid for pending orders
      const updated = await markOrderCompleted(item.id, { paymentDone: true });
      setOrders(prev => (prev || []).map(o => (o.id === updated.id ? updated : o)));
    } catch (err) {
      console.warn('[markPaid]', err);
      Alert.alert('Error', err?.message || 'Failed to mark paid');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.title}>Orders</Text>

        <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('AddContacts', { returnTo: 'AddOrder' })}>
          <Text style={styles.addButtonText}>+ Add Order</Text>
        </TouchableOpacity>
      </View>

      <View style={{ marginBottom: 12 }}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search shop, phone or description"
          placeholderTextColor={theme.muted}
          style={styles.searchInput}
        />
      </View>

      <FlatList
        data={orders}
        keyExtractor={item => String(item.id)}
        refreshing={loading}
        onRefresh={load}
        contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
        ListEmptyComponent={<Text style={styles.empty}>No orders yet.</Text>}
        renderItem={renderItem}
      />

      <Modal
        visible={paymentModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPaymentModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setPaymentModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Mark Completed</Text>
                <Text style={styles.modalMessage}>Choose payment status</Text>

                <TouchableOpacity
                  style={[styles.modalButton, styles.primaryButton, modalProcessing && styles.disabledButton]}
                  onPress={() => handleSelectPayment(true)}
                  disabled={modalProcessing}
                >
                  <Text style={[styles.modalButtonText, { color: '#fff' }]}>Payment Done</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.border }, modalProcessing && styles.disabledButton]}
                  onPress={() => handleSelectPayment(false)}
                  disabled={modalProcessing}
                >
                  <Text style={[styles.modalButtonText, { color: theme.primary }]}>Payment Pending</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.bg, padding: 16 },
    topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
    title: { color: theme.text, fontSize: 28, fontWeight: '900' },
    addButton: { backgroundColor: theme.primary, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14 },
    addButtonText: { color: '#FFFFFF', fontWeight: '800' },
    card: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, borderRadius: 16, padding: 12, marginBottom: 12 },
    shopName: { color: theme.text, fontWeight: '800', fontSize: 16 },
    meta: { color: theme.muted, marginTop: 6 },
    amount: { color: theme.green, fontWeight: '900', fontSize: 16 },
    status: { color: theme.muted, marginTop: 6, fontSize: 12 },
    actionButton: { borderWidth: 1, borderColor: theme.border, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
    actionText: { color: theme.text, fontWeight: '800' },
    primaryButton: { backgroundColor: theme.primary, borderColor: theme.primary },
    searchInput: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, color: theme.text, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 8 },
    empty: { color: theme.muted, textAlign: 'center', marginTop: 40 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 24 },
    modalContent: { width: '100%', maxWidth: 420, backgroundColor: theme.card, borderRadius: 12, padding: 18, borderWidth: 1, borderColor: theme.border },
    modalTitle: { color: theme.text, fontSize: 18, fontWeight: '900', marginBottom: 6 },
    modalMessage: { color: theme.muted, marginBottom: 12 },
    modalButton: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 10, alignItems: 'center' },
    modalButtonText: { fontWeight: '900' },
    disabledButton: { opacity: 0.6 },
  });
}
