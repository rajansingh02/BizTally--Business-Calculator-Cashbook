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

import { createOrder } from '../db/ordersRepo';

import { useTheme } from '../theme';

export default function AddOrderScreen({ navigation, route }) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const [shopName, setShopName] = useState('');
  const [shop, setShop] = useState(null);
  const [phone, setPhone] = useState(null);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const params = route?.params || {};

    if (params.shopName) setShopName(params.shopName);
    if (params.phone) setPhone(params.phone);
    if (params.shopId) setShop({ id: params.shopId });
    if (params.amount !== undefined) setAmount(params.amount == null ? '' : String(params.amount));
  }, [route?.params]);

  async function handleSave() {
    try {
      if (!description || !String(description).trim()) {
        Alert.alert('Validation', 'Description is required');
        return;
      }

      setSaving(true);

      await createOrder({
        shopId: shop?.id ?? null,
        shopName: shopName || '',
        phone,
        description: String(description).trim(),
        amount: amount ? Number(amount) : null,
      });

      Alert.alert('Order saved', 'Order created successfully.');
      navigation.goBack();
    } catch (err) {
      console.warn(err);
      Alert.alert('Error', err?.message || 'Failed to save order');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: 36 + insets.bottom }]}>
        <Text style={styles.title}>Add Order</Text>

        <View style={styles.card}>
        <Text style={styles.label}>Shop / Customer</Text>
        <TouchableOpacity
          style={[styles.input, { justifyContent: 'center' }]}
          onPress={() =>
            navigation.navigate('AddContacts', {
              returnTo: 'AddOrder',
              amount: amount ? Number(amount) : undefined,
              note: description || undefined,
            })
          }
        >
          <Text style={{ color: shopName ? theme.text : theme.muted }}>
            {shopName || 'Select / Add Contact'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>Description</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Order details"
          placeholderTextColor={theme.muted}
          multiline
          style={[styles.input, styles.noteInput]}
        />

        <Text style={styles.label}>Amount (optional)</Text>
        <TouchableOpacity
          style={styles.input}
          onPress={() =>
            navigation.navigate('Calculator', {
              transient: true,
              // serializable reference to this route so Calculator can set params on it
              targetKey: route?.key,
              returnTo: 'AddOrder',
              initialValue: amount ? String(amount) : undefined,
            })
          }
        >
          <Text style={{ color: amount ? theme.text : theme.muted }}>
            {amount || '0'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.disabledButton]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save Order'}</Text>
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
  });
}
