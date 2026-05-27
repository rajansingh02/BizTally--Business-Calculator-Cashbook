import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../theme';

const DEFAULT_KEYS = [
  'C', '⌫', '%', '÷',
  '7', '8', '9', '×',
  '4', '5', '6', '-',
  '1', '2', '3', '+',
  '0', '.', '=',
];


export default function CalculatorPad({
  keys = DEFAULT_KEYS,
  onPress,
  disabled = false,
}) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  return (
    <View style={styles.keypad}>
      {keys.map(key => {
        const isOperator = ['+', '-', '×', '÷', '%'].includes(key);
        const isEqual = key === '=';
        const isClear = key === 'C';

        return (
          <TouchableOpacity
            key={key}
            style={[
              styles.keyButton,
              isOperator && styles.operatorButton,
              isEqual && styles.equalButton,
              isClear && styles.clearButton,
              disabled && styles.disabled,
            ]}
            onPress={() => onPress?.(key)}
            disabled={disabled}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.keyText,
                (isOperator || isEqual || isClear) && styles.whiteKeyText,
              ]}
            >
              {key}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    keypad: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    keyButton: {
      width: '22.8%',
      aspectRatio: 1.2,
      backgroundColor: theme.key,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    keyText: {
      color: theme.text,
      fontSize: 22,
      fontWeight: '900',
    },
    whiteKeyText: {
      color: '#FFFFFF',
    },
    operatorButton: {
      backgroundColor: theme.operator,
    },
    equalButton: {
      backgroundColor: theme.success,
    },
    saveButton: {
      backgroundColor: theme.primary,
    },
    clearButton: {
      backgroundColor: theme.danger,
    },
    disabled: {
      opacity: 0.55,
    },
  });
}