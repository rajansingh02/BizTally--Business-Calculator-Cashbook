import React, { useEffect } from 'react';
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
import {
  CASH_ENTRY_TYPES,
  PAYMENT_MODES,
} from '../db/cashEntriesRepo';
import { useCashbookStore } from '../store/useCashbookStore';

import { useTheme } from '../theme';

const ENTRY_OPTIONS = [
  { label: 'Cash Collected', value: CASH_ENTRY_TYPES.CASH_COLLECTED },
  { label: 'Pending', value: CASH_ENTRY_TYPES.PENDING_PAYMENT },
];

const PAYMENT_OPTIONS = [
  { label: 'Cash', value: PAYMENT_MODES.CASH },
  { label: 'UPI', value: PAYMENT_MODES.UPI },
  { label: 'Bank', value: PAYMENT_MODES.BANK },
  { label: 'Credit', value: PAYMENT_MODES.CREDIT },
  { label: 'Other', value: PAYMENT_MODES.OTHER },
];

export default function AddCashEntryScreen({ navigation, route }) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();



  const draft = useCashbookStore(state => state.draft);
  const error = useCashbookStore(state => state.error);
  const isSaving = useCashbookStore(state => state.isSaving);
  const setDraftField = useCashbookStore(state => state.setDraftField);
  const setDraft = useCashbookStore(state => state.setDraft);
  const saveDraftEntry = useCashbookStore(state => state.saveDraftEntry);

  useEffect(() => {
    const params = route?.params || {};

    const updates = {};

    if (params.amount) updates.amount = String(params.amount);
    if (params.note) updates.note = String(params.note);
    if (params.shopName) updates.shopName = params.shopName;
    if (params.phone) updates.phone = params.phone;
    if (params.shopId) updates.shopId = params.shopId;
    if (params.contactRef) updates.contactRef = params.contactRef;

    if (Object.keys(updates).length) {
      setDraft(updates);
    }
  }, [route?.params]);

  async function handleSave() {
    const saved = await saveDraftEntry();

    if (saved) {
      Alert.alert('Saved', 'Cashbook entry saved successfully.');
      navigation.goBack();
    }
  }


  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: 36 + insets.bottom }]}>
        <Text style={styles.title}>Add Cash Entry</Text>

        <View style={styles.card}>
        <Text style={styles.label}>Shop / Customer Name</Text>
        <View style={[styles.input, { justifyContent: 'center' }]}>
          <Text style={{ color: draft.shopName ? theme.text : theme.muted }}>
            {draft.shopName || 'No shop selected'}
          </Text>
        </View>


        <Text style={styles.label}>Phone Number</Text>
        <View style={[styles.input, { justifyContent: 'center' }]}>
          <Text style={{ color: draft.phone ? theme.text : theme.muted }}>
            {draft.phone || 'No phone selected'}
          </Text>
        </View>

        <Text style={styles.label}>Amount</Text>
        <TextInput
          value={String(draft.amount)}
          onChangeText={value => setDraftField('amount', value)}
          placeholder="0"
          placeholderTextColor={theme.muted}
          keyboardType="numeric"
          style={styles.input}
        />

        <Text style={styles.label}>Entry Type</Text>
        <View style={styles.chipWrap}>
          {ENTRY_OPTIONS.map(option => (
            <Chip
              key={option.value}
              label={option.label}
              selected={draft.type === option.value}
              onPress={() => setDraftField('type', option.value)}
              styles={styles}
            />
          ))}
        </View>

        <Text style={styles.label}>Payment Mode</Text>
        <View style={styles.chipWrap}>
          {PAYMENT_OPTIONS.map(option => (
            <Chip
              key={option.value}
              label={option.label}
              selected={draft.paymentMode === option.value}
              onPress={() => setDraftField('paymentMode', option.value)}
              styles={styles}
            />
          ))}
        </View>

        <Text style={styles.label}>Note</Text>
        <TextInput
          value={draft.note}
          onChangeText={value => setDraftField('note', value)}
          placeholder="Details about this entry"
          placeholderTextColor={theme.muted}
          multiline
          style={[styles.input, styles.noteInput]}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.disabledButton]}
          onPress={handleSave}
          disabled={isSaving}
        >
          <Text style={styles.saveButtonText}>
            {isSaving ? 'Saving...' : 'Save Entry'}
          </Text>
        </TouchableOpacity>
      </View>

      

      </ScrollView>
    </SafeAreaView>
  );
}

function Chip({ label, selected, onPress, styles }) {
  return (
    <TouchableOpacity
      style={[styles.chip, selected && styles.selectedChip]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, selected && styles.selectedChipText]}>
        {label}
      </Text>
    </TouchableOpacity>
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
    noteInput: {
      minHeight: 90,
      textAlignVertical: 'top',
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
    chipWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 4,
    },
    chip: {
      backgroundColor: theme.chip,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 999,
    },
    selectedChip: {
      backgroundColor: theme.primary,
    },
    chipText: {
      color: theme.text,
      fontWeight: '700',
      fontSize: 13,
    },
    selectedChipText: {
      color: '#FFFFFF',
    },
    errorText: {
      color: theme.danger,
      marginTop: 12,
      fontWeight: '700',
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
      fontSize: 16,
    },
    disabledButton: {
      opacity: 0.6,
    },
    
  });
}