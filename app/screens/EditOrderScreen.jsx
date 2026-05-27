import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
// Select contact via AddContacts screen to avoid nested VirtualizedLists
import { getOrderById, updateOrder, markOrderCompleted, deleteOrder } from '../db/ordersRepo';

import { useTheme } from '../theme';

export default function EditOrderScreen({ navigation, route }) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  const orderId = route?.params?.orderId;

  const [order, setOrder] = useState(null);
  const [shopName, setShopName] = useState('');
  const [shop, setShop] = useState(null);
  const [phone, setPhone] = useState(null);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();

  const original = React.useRef({ description: '', amount: '', phone: null, shopId: null });

  useEffect(() => {
    if (orderId) load();
  }, [orderId]);


  async function load() {
    const o = await getOrderById(orderId);

    setOrder(o);
    setShopName(o?.shop_name || '');
    setPhone(o?.phone || null);
    setDescription(o?.description || '');
    setAmount(o?.amount != null ? String(o.amount) : '');
    if (o?.shop_id) setShop({ id: o.shop_id });
    // capture original values so we can detect edits
    original.current = {
      description: o?.description || '',
      amount: o?.amount != null ? String(o.amount) : '',
      phone: o?.phone || null,
      shopId: o?.shop_id || null,
    };
  }

  async function handleSave() {
    try {
      setSaving(true);
      await updateOrder(orderId, {
        phone,
        description,
        amount: amount ? Number(amount) : null,
      });

      Alert.alert('Saved', 'Order updated successfully.');
      navigation.goBack();
    } catch (err) {
      console.warn(err);
      Alert.alert('Error', err?.message || 'Failed to update order');
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkCompleted(paymentDone) {
    try {
      setSaving(true);

      const numeric = amount ? Number(amount) : null;

      const updated = await markOrderCompleted(orderId, { paymentDone, amount: numeric });

      // update local state so UI reflects new payment status immediately
      if (updated) {
        setOrder(updated);
        setShopName(updated?.shop_name || '');
        setPhone(updated?.phone || null);
        setDescription(updated?.description || '');
        setAmount(updated?.amount != null ? String(updated.amount) : '');
      }

      Alert.alert('Done', 'Order updated and cashbook synced.');
    } catch (err) {
      console.warn(err);
      Alert.alert('Error', err?.message || 'Failed to mark completed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    Alert.alert('Delete order', 'Are you sure you want to delete this order?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteOrder(orderId);
            Alert.alert('Deleted', 'Order deleted successfully');
            navigation.goBack();
          } catch (err) {
            console.error('[deleteOrder]', err);
            Alert.alert('Error', err?.message || 'Failed to delete order');
          }
        },
      },
    ]);
  }

  if (!order) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: theme.muted }}>Loading...</Text>
      </View>
    );
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: 36 + insets.bottom }]}>
        <Text style={styles.title}>Edit Order</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Shop / Customer</Text>
          <View style={[styles.input, { justifyContent: 'center' }]}> 
            <Text style={{ color: shopName ? theme.text : theme.muted }}>{shopName || 'Select / Add Contact'}</Text>
          </View>

          <Text style={styles.label}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Order details"
            placeholderTextColor={theme.muted}
            multiline
            style={[styles.input, styles.noteInput]}
          />

          <Text style={styles.label}>Amount</Text>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={theme.muted}
            keyboardType="numeric"
            style={styles.input}
          />

          {(() => {
            const hasChanged = description !== original.current.description || amount !== original.current.amount || phone !== original.current.phone;
            if (hasChanged) {
              return (
                <TouchableOpacity
                  style={[styles.saveButton, saving && styles.disabledButton]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
                </TouchableOpacity>
              );
            }
            return null;
          })()}

          <View style={{ height: 12 }} />

          <Text style={styles.label}>Payment Status</Text>

          {order?.payment_status === 'paid' ? (
            <Text style={{ color: theme.green, fontWeight: '800', marginBottom: 8 }}>Payment received</Text>
          ) : order?.payment_status === 'pending' ? (
            <>
              <Text style={{ color: theme.muted, marginBottom: 8 }}>Payment pending</Text>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={[styles.secondaryButton]} onPress={() => handleMarkCompleted(true)} disabled={saving}>
                  <Text style={styles.secondaryButtonText}>Payment Done</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={{ color: theme.muted, marginBottom: 8 }}>Choose payment status to sync with cashbook</Text>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={[styles.secondaryButton]} onPress={() => handleMarkCompleted(true)} disabled={saving}>
                  <Text style={styles.secondaryButtonText}>Payment Done</Text>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.secondaryButton, { borderColor: theme.danger }]} onPress={() => handleMarkCompleted(false)} disabled={saving}>
                  <Text style={[styles.secondaryButtonText, { color: theme.danger }]}>Payment Pending</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <View style={{ height: 12 }} />

          <TouchableOpacity style={[styles.saveButton, { backgroundColor: theme.danger }]} onPress={handleDelete}>
            <Text style={styles.saveButtonText}>Delete Order</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.bg },
    content: { padding: 16, paddingBottom: 36 },
    title: { color: theme.text, fontSize: 28, fontWeight: '900', marginBottom: 16 },
    card: { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1, borderRadius: 20, padding: 16 },
    label: { color: theme.text, fontWeight: '800', marginBottom: 8, marginTop: 12 },
    input: { backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.border, borderRadius: 14, color: theme.text, paddingHorizontal: 14, paddingVertical: 12 },
    noteInput: { minHeight: 90, textAlignVertical: 'top' },
    saveButton: { backgroundColor: theme.primary, borderRadius: 16, padding: 16, marginTop: 18 },
    saveButtonText: { color: '#FFFFFF', textAlign: 'center', fontWeight: '900', fontSize: 16 },
    disabledButton: { opacity: 0.6 },
    secondaryButton: { borderWidth: 1, borderColor: theme.primary, borderRadius: 14, padding: 12 },
    secondaryButtonText: { color: theme.primary, textAlign: 'center', fontWeight: '800' },
  });
}
