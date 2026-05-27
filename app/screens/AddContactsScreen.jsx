import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Contacts from 'react-native-contacts';
import { useFocusEffect } from '@react-navigation/native';
import { getOrCreateShop } from '../db/shopsRepo';
import { useTheme } from '../theme';

export default function AddContactsScreen({ navigation, route }) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const incoming = route?.params || {};

  const [contactsLoading, setContactsLoading] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const mountedRef = useRef(false);
  const inputRef = useRef(null);

  async function loadPhoneContacts() {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
          {
            title: 'Contacts',
            message: 'BizTally needs access to your contacts to pick a shop or customer',
            buttonPositive: 'OK',
          }
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          if (mountedRef.current) Alert.alert('Permission denied', 'Cannot access contacts without permission.');
          return;
        }
      } else {
        const perm = await Contacts.checkPermission();
        if (perm === 'denied') {
          if (mountedRef.current) Alert.alert('Permission denied', 'Please enable contacts permission in settings.');
          return;
        }
      }

      if (mountedRef.current) setContactsLoading(true);
      const all = await Contacts.getAll();
      const mapped = (all || [])
        .filter(c => c.phoneNumbers && c.phoneNumbers.length > 0)
        .map(c => ({
          recordID: c.recordID,
          name: (c.givenName || '') + (c.familyName ? ` ${c.familyName}` : '') || c.displayName || c.company || '',
          phone: c.phoneNumbers[0].number,
        }));

      if (mountedRef.current) setContacts(mapped);
    } catch (e) {
      console.warn('[loadPhoneContacts]', e);
      if (mountedRef.current) Alert.alert('Error', 'Failed to load contacts');
    } finally {
      if (mountedRef.current) setContactsLoading(false);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      // small delay to let the Activity attach
      const t = setTimeout(() => {
        if (mountedRef.current) {
          loadPhoneContacts();
          inputRef.current?.focus?.();
        }
      }, 50);

      return () => clearTimeout(t);
    }, [])
  );

  async function selectContact(contact) {
    try {
      const shop = await getOrCreateShop({
        name: contact.name,
        contactName: contact.name,
        phone: contact.phone,
        contactRef: contact.recordID,
      });

      const target = incoming.returnTo || 'AddCashEntry';
      const paramsOut = {
        shopId: shop.id,
        shopName: shop.name,
        phone: shop.phone,
        contactRef: shop.contact_ref,
        amount: incoming.amount,
        note: incoming.note,
      };

      if (incoming.orderId) paramsOut.orderId = incoming.orderId;

      navigation.replace(target, paramsOut);
    } catch (e) {
      console.error('[selectContact]', e);
      Alert.alert('Error', 'Failed to save contact');
    }
  }

  async function addTypedName(name) {
    if (!name || !name.trim()) return;

    try {
      const shop = await getOrCreateShop({ name: name.trim(), phone: null });

      const target = incoming.returnTo || 'AddCashEntry';
      const paramsOut = {
        shopId: shop.id,
        shopName: shop.name,
        phone: shop.phone,
        contactRef: shop.contact_ref,
        amount: incoming.amount,
        note: incoming.note,
      };

      if (incoming.orderId) paramsOut.orderId = incoming.orderId;

      navigation.replace(target, paramsOut);
    } catch (e) {
      console.error('[addTypedName]', e);
      Alert.alert('Error', 'Failed to create shop');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.content, { paddingBottom: 36 + insets.bottom }]}> 
        <Text style={styles.title}>Select / Add Contact</Text>

        <View style={styles.card}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search contacts or type new name"
          placeholderTextColor={theme.muted}
          style={styles.input}
          ref={inputRef}
        />

        <TouchableOpacity style={[styles.secondaryButton, { marginTop: 8 }]} onPress={loadPhoneContacts}>
          <Text style={styles.secondaryButtonText}>Refresh Contacts</Text>
        </TouchableOpacity>

        {contactsLoading ? (
          <View style={{ paddingVertical: 20 }}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : null}

          {(() => {
          const q = (search || '').trim().toLowerCase();
          const norm = q.replace(/\D/g, '');
          const filtered = q
            ? contacts.filter(c => {
                const name = (c.name || '').toLowerCase();
                const phone = (c.phone || '').replace(/\D/g, '');
                // Only check phone match when the query contained digits,
                // otherwise phone.includes('') would always return true.
                const phoneMatches = norm ? phone.includes(norm) : false;
                return name.includes(q) || phoneMatches;
              })
            : contacts;

          if (filtered.length > 0) {
            return (
              <FlatList
                style={{ marginTop: 8 }}
                data={filtered}
                keyExtractor={item => item.recordID || item.phone}
                renderItem={({ item }) => (
                  <TouchableOpacity onPress={() => selectContact(item)} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border }}>
                    <Text style={{ color: theme.text, fontWeight: '700' }}>{item.name}</Text>
                    <Text style={{ color: theme.muted }}>{item.phone}</Text>
                  </TouchableOpacity>
                )}
                contentContainerStyle={{ paddingBottom: 8 + insets.bottom }}
              />
            );
          }

          return (
            <View style={{ paddingVertical: 12 }}>
              <Text style={{ color: theme.muted }}>{q ? 'No matching contacts' : 'No contacts found'}</Text>
              {q ? (
                <TouchableOpacity style={[styles.saveButton, { marginTop: 10 }]} onPress={() => addTypedName(search)}>
                  <Text style={styles.saveButtonText}>Add "{search}"</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          );
        })()}
        </View>
      </View>
    </SafeAreaView>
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
      paddingBottom: 36,
    },
    title: {
      color: theme.text,
      fontSize: 28,
      fontWeight: '900',
      marginBottom: 16,
    },
    card: {
      backgroundColor: theme.card,
      borderColor: theme.border,
      borderWidth: 1,
      borderRadius: 20,
      padding: 16,
    },
    label: {
      color: theme.text,
      fontWeight: '800',
      marginBottom: 8,
      marginTop: 12,
    },
    input: {
      backgroundColor: theme.bg,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      color: theme.text,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    secondaryButton: {
      borderWidth: 1,
      borderColor: theme.primary,
      borderRadius: 14,
      padding: 12,
      marginTop: 10,
    },
    secondaryButtonText: {
      color: theme.primary,
      textAlign: 'center',
      fontWeight: '800',
    },
    saveButton: {
      backgroundColor: theme.green,
      borderRadius: 16,
      padding: 16,
      marginTop: 18,
    },
    saveButtonText: {
      color: '#FFFFFF',
      textAlign: 'center',
      fontWeight: '900',
    },
    disabledButton: { opacity: 0.6 },
  });
}
