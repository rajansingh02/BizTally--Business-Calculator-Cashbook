import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { listCalculationHistory, deleteCalculation, clearCalculationHistory } from '../db/calculatorRepo';
import { formatDateTime } from '../utils/dateUtils';


import { getTheme } from '../theme';

export default function CalculatorHistoryScreen({ navigation }) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' = newest first, 'asc' = oldest first

  async function loadHistory() {
    setLoading(true);

    try {
      const items = await listCalculationHistory({ limit: 200, offset: 0 });
      const list = items || [];

      list.sort((a, b) => {
        const ta = new Date(a.created_at).getTime() || 0;
        const tb = new Date(b.created_at).getTime() || 0;
        return sortOrder === 'asc' ? ta - tb : tb - ta;
      });

      setHistory(list);
    } catch (error) {
      console.error('[CalculatorHistoryScreen] loadHistory', error);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const unsub = navigation.addListener('focus', loadHistory);
    loadHistory();
    return unsub;
  }, [navigation, sortOrder]);

  function toggleSort() {
    setSortOrder(prev => (prev === 'desc' ? 'asc' : 'desc'));
  }

  function confirmClearAll() {
    Alert.alert('Clear history', 'Delete all calculation history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          try {
            await clearCalculationHistory();
            setHistory([]);
          } catch (err) {
            console.error('[CalculatorHistoryScreen] clearAll', err);
            Alert.alert('Error', 'Failed to clear history.');
          }
        },
      },
    ]);
  }

  function confirmDelete(id) {
    Alert.alert('Delete entry', 'Are you sure you want to delete this calculation?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteCalculation(id);
            setHistory(prev => prev.filter(i => i.id !== id));
          } catch (err) {
            console.error('[CalculatorHistoryScreen] delete', err);
            Alert.alert('Error', 'Failed to delete entry.');
          }
        },
      },
    ]);
  }

  function renderItem({ item }) {
    return (
      <View style={styles.row}>
        <View style={styles.rowLeft}>
          <Text style={styles.expression}>{item.expression}</Text>
          <Text style={styles.result}>= {item.result}</Text>
        </View>

        <View style={styles.rowRight}>
          <Text style={styles.date}>{formatDateTime(item.created_at)}</Text>
          <TouchableOpacity style={styles.deleteButton} onPress={() => confirmDelete(item.id)}>
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={[styles.sortButton, { marginRight: 8 }]} onPress={toggleSort}>
          <Text style={styles.sortButtonText}>
            {sortOrder === 'desc' ? 'Sort: Newest' : 'Sort: Oldest'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.sortButton} onPress={confirmClearAll}>
          <Text style={styles.sortButtonText}>Clear All</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 32 }} />
      ) : history.length === 0 ? (
        <Text style={styles.empty}>No calculation history</Text>
      ) : (
        <FlatList
          data={history}
          keyExtractor={i => String(i.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12, paddingBottom: 12 + insets.bottom }}
        />
      )}
    </SafeAreaView>
  );
}



function makeStyles(theme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.bg,
    },
    empty: {
      color: theme.muted,
      textAlign: 'center',
      marginTop: 40,
    },
    header: {
      padding: 12,
      flexDirection: 'row',
      justifyContent: 'flex-end',
    },
    sortButton: {
      backgroundColor: theme.primary,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
    },
    sortButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      backgroundColor: theme.card,
      borderRadius: 12,
      marginBottom: 10,
      borderColor: theme.border,
      borderWidth: 1,
    },
    rowLeft: {
      flex: 1,
    },
    rowRight: {
      alignItems: 'flex-end',
      marginLeft: 8,
    },
    expression: {
      color: theme.text,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: 4,
    },
    result: {
      color: theme.primary,
      fontSize: 18,
      fontWeight: '900',
    },
    date: {
      color: theme.muted,
      fontSize: 12,
      marginLeft: 8,
    },
    deleteButton: {
      marginTop: 6,
      backgroundColor: 'transparent',
      paddingVertical: 6,
      paddingHorizontal: 8,
    },
    deleteButtonText: {
      color: theme.danger,
      fontWeight: '700',
    },
  });
}
