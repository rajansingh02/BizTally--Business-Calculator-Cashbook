import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, Platform } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { useCalculatorStore } from '../store/useCalculatorStore';
import { useTheme } from '../theme';

const ROWS = [
  ['SAVE', 'HIST', '⌫'],
  ['C', '()', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '+'],
  ['+/-', '0', '.', '='],
];

export default function CalculatorScreen({ navigation, route }) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  const insets = useSafeAreaInsets();

  const expression = useCalculatorStore(state => state.expression);
  const result = useCalculatorStore(state => state.result);
  const error = useCalculatorStore(state => state.error);
  const pressKey = useCalculatorStore(state => state.pressKey);
  const calculate = useCalculatorStore(state => state.calculate);
  const setExpression = useCalculatorStore(state => state.setExpression);

  const exprScrollRef = useRef(null);

  useEffect(() => {
    try {
      exprScrollRef.current?.scrollToEnd?.({ animated: true });
    } catch (e) {
      // ignore
    }
  }, [expression]);

  useEffect(() => {

    if (route?.params?.transient) {
      try {
        useCalculatorStore.getState().setTransientMode(true);
        if (route?.params?.initialValue) {
          try {
            setExpression(String(route.params.initialValue));
          } catch {}
        }
      } catch {}
    }

    return () => {
      if (route?.params?.transient) {
        try {
          useCalculatorStore.getState().setTransientMode(false);
        } catch {}
      }
    };
  }, [route?.params?.transient]);

  function handlePress(key) {

    if (key === '=' && route?.params?.returnTo) {
      const calculated = calculate();

      if (!calculated || calculated === 'Error') {
        Alert.alert('No valid result', 'Calculate something first.');
        return;
      }

      try {

        if (route?.params?.returnTo) {
          navigation.popTo(route.params.returnTo, { amount: calculated });
          return;
        }
      } catch {}

      return;
    }

    pressKey(key);
  }

  function handleSaveToCashbook() {
    if (!result || result === 'Error') {
      Alert.alert('No valid result', 'Calculate something first.');
      return;
    }

    if (route?.params?.returnTo) {
      try {
        navigation.popTo(route.params.returnTo, { amount: result });
      } catch {}

      return;
    }

    navigation.navigate('AddContacts', {
      amount: result,
      note: expression,
    });
  }

  return (
  <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
  <View style={styles.container}>
      <View style={styles.top}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>BizTally</Text>

          <View style={styles.headerIcons}>
            <TouchableOpacity
              style={styles.shopButton}
              onPress={() => navigation.navigate('ShopList')}
            >
              <Text style={styles.shopIcon}>🏪</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => navigation.navigate('Settings')}
            >
              <Text style={styles.settingsIcon}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.topActionButton}
            onPress={() => navigation.navigate('Orders')}
          >
            <Text style={styles.topActionText}>Orders</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.topActionButton}
            onPress={() => navigation.navigate('Cashbook')}
          >
            <Text style={styles.topActionText}>View CashBook</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.topActionButton} onPress={() => {}}>
            <Text style={styles.topActionText}>{' '}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.displayCard}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}
            ref={exprScrollRef}
          >
            <Text style={styles.expressionText}>{expression || '0'}</Text>
          </ScrollView>

          <Text style={styles.resultText}>{result ? `= ${result}` : ''}</Text>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      </View>

      <View style={[styles.keypad, { paddingBottom: insets.bottom + 20 }]}>
        {ROWS.map((row, rIdx) => (
          <View key={`row-${rIdx}`} style={styles.keyRow}>
            {row.map(key => {
              const isOperator = ['+', '-', '×', '÷', '%'].includes(key);
              const isClear = key === 'C';
              const rowWidth = row.length === 3 ? '32%' : '23%';
              const aspect = rIdx === 0 ? 1.6 : 1.15;

              if (key === 'HIST') {
                return (
                  <TouchableOpacity
                    key={key}
                    style={[styles.keyButton, { width: rowWidth, aspectRatio: aspect }]}
                    onPress={() => navigation.navigate('CalculatorHistory')}
                  >
                    <View style={styles.keyInner}>
                      <Text style={styles.keyText}>🕘</Text>
                    </View>
                  </TouchableOpacity>
                );
              }

              if (key === 'SAVE') {
                return (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.keyButton,
                      {
                        backgroundColor: theme.success,
                        width: rowWidth,
                        aspectRatio: aspect,
                      },
                    ]}
                    onPress={handleSaveToCashbook}
                  >
                    <View style={styles.keyInner}>
                      <Text style={[styles.keyText, styles.whiteKeyText]}>Save</Text>
                    </View>
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.keyButton,
                    { width: rowWidth, aspectRatio: aspect },
                    isOperator && styles.operatorButton,
                    isClear && styles.clearButton,
                  ]}
                  onPress={() => handlePress(key)}
                >
                  <View style={styles.keyInner}>
                    <Text style={[styles.keyText, isOperator && styles.whiteKeyText]}>
                      {key}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  </SafeAreaView>
);
}


function makeStyles(theme) {
  return StyleSheet.create({
    safe: {
  flex: 1,
  backgroundColor: theme.bg,
},

container: {
  flex: 1,
  backgroundColor: theme.bg,
  paddingHorizontal: 16,
  paddingTop: 16,
  justifyContent: 'space-between',
},
    top: {

    },
    displayCard: {
      backgroundColor: theme.card,
      borderColor: theme.border,
      borderWidth: 1,
      borderRadius: 20,
      padding: 18,
      height: 170,
      justifyContent: 'flex-end',
      marginBottom: 6,
    },
    expressionText: {
      color: theme.text,
      fontSize: 30,
      fontWeight: '700',
      textAlign: 'right',
      flexWrap: 'wrap',
      width: '100%',
    },
    resultText: {
      color: theme.primary,
      fontSize: 34,
      fontWeight: '900',
      textAlign: 'right',
      marginTop: 8,
    },
    errorText: {
      color: theme.danger,
      textAlign: 'right',
      marginTop: 8,
    },
    cashbookButton: {
      backgroundColor: theme.success,
      borderRadius: 16,
      padding: 14,
      marginBottom: 12,
    },
    cashbookButtonText: {
      color: '#FFFFFF',
      textAlign: 'center',
      fontWeight: '800',
      fontSize: 15,
    },
    keypad: {
  flexDirection: 'column',
  justifyContent: 'flex-end',
},
    keyRow: {
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 5,
    },
    keyButton: {
      aspectRatio: 1.15,
      backgroundColor: theme.key,
      borderRadius: 18,
    },
    keyInner: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
    },
    keyText: {
      color: theme.text,
      fontSize: 22,
      fontWeight: '800',
      textAlign: 'center',
    },
    whiteKeyText: {
      color: '#FFFFFF',
    },
    operatorButton: {
      backgroundColor: theme.operator,
    },
    equalButton: {
      backgroundColor: theme.success,
      width: '48%',
      aspectRatio: 2.3,
      borderRadius: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      margin: '1%'
    },
    equalMain: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    historyIcon: {
      width: 42,
      height: 42,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
    },
    historyIconText: {
      color: '#FFFFFF',
      fontSize: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 5,
    },
    headerTitle: {
      color: theme.text,
      fontSize: 26,
      fontWeight: '900',
    },
    settingsButton: {
      padding: 8,
    },
    settingsIcon: {
      fontSize: 20,
    },
    headerIcons: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    shopButton: {
      padding: 8,
      marginRight: 8,
    },
    shopIcon: {
      fontSize: 20,
    },
    topActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    topActionButton: {
      flex: 1,
      backgroundColor: theme.primary,
      paddingVertical: 12,
      marginHorizontal: 4,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    topActionText: {
      color: '#FFFFFF',
      fontWeight: '800',
    },
    saveButton: {
      backgroundColor: theme.primary,
    },
    clearButton: {
      backgroundColor: theme.danger,
    },
  });
}