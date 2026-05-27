import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../theme';


export default function CashEntryCard({
  entry,
  onPress,
  onDelete,
  showDelete = true,
}) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  if (!entry) return null;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.header}>
        <View style={styles.left}>
          <Text style={styles.shopName} numberOfLines={1}>
            {entry.shop_name || entry.shopName || 'Unknown Shop'}
          </Text>

          <Text style={styles.meta}>
            {formatType(entry.type)} • {entry.payment_mode || entry.paymentMode || 'N/A'}
          </Text>
        </View>

        <Text style={styles.amount}>
          ₹{Number(entry.amount || 0).toLocaleString('en-IN')}
        </Text>
      </View>

      {entry.phone ? (
        <Text style={styles.phone}>{entry.phone}</Text>
      ) : null}

      {entry.note ? (
        <Text style={styles.note}>{entry.note}</Text>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.date}>
          {formatDate(entry.created_at || entry.createdAt)}
        </Text>

        {showDelete && onDelete ? (
          <TouchableOpacity onPress={onDelete}>
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

function formatType(type) {
  if (!type) return 'Entry';

  return String(type)
    .replaceAll('_', ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
}

function formatDate(value) {
  if (!value) return '';

  try {
    return new Date(value).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(value);
  }
}

function makeStyles(theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
    },
    left: {
      flex: 1,
    },
    shopName: {
      color: theme.text,
      fontSize: 17,
      fontWeight: '900',
    },
    meta: {
      color: theme.muted,
      marginTop: 4,
      fontSize: 13,
      fontWeight: '600',
    },
    amount: {
      color: theme.green,
      fontSize: 20,
      fontWeight: '900',
    },
    phone: {
      color: theme.primary,
      marginTop: 8,
      fontSize: 13,
      fontWeight: '700',
    },
    note: {
      color: theme.text,
      marginTop: 10,
      fontSize: 14,
      lineHeight: 20,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 12,
    },
    date: {
      color: theme.muted,
      fontSize: 12,
    },
    deleteText: {
      color: theme.danger,
      fontWeight: '800',
    },
  });
}