import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../theme';


export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
}) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  const buttonStyle = [
    styles.button,
    variant === 'primary' && styles.primary,
    variant === 'secondary' && styles.secondary,
    variant === 'success' && styles.success,
    variant === 'danger' && styles.danger,
    disabled && styles.disabled,
    style,
  ];

  const labelStyle = [
    styles.text,
    variant === 'secondary' && styles.secondaryText,
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? theme.secondaryText : '#FFFFFF'} />
      ) : (
        <Text style={labelStyle}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    button: {
      borderRadius: 16,
      paddingVertical: 14,
      paddingHorizontal: 18,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 50,
    },
    primary: {
      backgroundColor: theme.primary,
    },
    secondary: {
      backgroundColor: theme.secondaryBg,
      borderWidth: 1,
      borderColor: theme.border,
    },
    success: {
      backgroundColor: theme.success,
    },
    danger: {
      backgroundColor: theme.danger,
    },
    disabled: {
      opacity: 0.55,
    },
    text: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '800',
    },
    secondaryText: {
      color: theme.secondaryText,
    },
  });
}