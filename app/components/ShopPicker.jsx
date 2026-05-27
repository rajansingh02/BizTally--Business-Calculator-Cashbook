import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { useTheme } from '../theme';
import { searchShops } from '../db/shopsRepo';


export default function ShopPicker({
  value = '',
  onChangeText,
  onSelectShop,
  placeholder = 'Search or type shop name',
}) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  const [shops, setShops] = useState([]);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      const results = await searchShops(value || '');

      if (active) {
        setShops(results);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [value]);

  function handleSelect(shop) {
    onSelectShop?.(shop);
    onChangeText?.(shop.name);
    setFocused(false);
  }

  return (
    <View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        style={styles.input}
      />

      {focused && shops.length > 0 ? (
        <View style={styles.dropdown}>
          <FlatList
            keyboardShouldPersistTaps="handled"
            data={shops}
            keyExtractor={item => String(item.id)}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.shopRow}
                onPress={() => handleSelect(item)}
              >
                <Text style={styles.shopName}>{item.name}</Text>
                {item.phone ? (
                  <Text style={styles.phone}>{item.phone}</Text>
                ) : null}
              </TouchableOpacity>
            )}
          />
        </View>
      ) : null}
    </View>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    input: {
      backgroundColor: theme.bg,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      color: theme.text,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    dropdown: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      marginTop: 8,
      maxHeight: 220,
      overflow: 'hidden',
    },
    shopRow: {
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    shopName: {
      color: theme.text,
      fontWeight: '800',
      fontSize: 15,
    },
    phone: {
      color: theme.muted,
      marginTop: 4,
      fontSize: 13,
    },
  });
}