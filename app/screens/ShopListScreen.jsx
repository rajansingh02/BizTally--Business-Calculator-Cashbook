import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { listShops } from '../db/shopsRepo';

import { useTheme } from '../theme';

export default function ShopListScreen({ navigation }) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const [shops, setShops] = useState([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function load() {
        const items = await listShops();
        if (active) setShops(items || []);
      }

      load();

      return () => { active = false; };
    }, [])
  );

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Shops</Text>

      <FlatList
        data={shops}
        keyExtractor={item => String(item.id)}
        ListEmptyComponent={<Text style={styles.emptyText}>No shops created yet.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('ShopDetails', { shopId: item.id, shopName: item.name })}>
            <View style={styles.rowLeft}>
              <Text style={styles.shopName}>{item.name}</Text>
              {item.phone ? <Text style={styles.phone}>{item.phone}</Text> : null}
            </View>
            <Text style={styles.goto}>›</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
      />
    </SafeAreaView>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.bg, padding: 16 },
    title: { color: theme.text, fontSize: 28, fontWeight: '900', marginBottom: 12 },
    emptyText: { color: theme.muted, textAlign: 'center', marginTop: 40 },
    row: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, borderRadius: 12, padding: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    rowLeft: { flex: 1 },
    shopName: { color: theme.text, fontWeight: '800' },
    phone: { color: theme.muted, marginTop: 4 },
    goto: { color: theme.muted, fontSize: 20 },
  });
}
