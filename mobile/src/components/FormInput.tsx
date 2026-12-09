import React from 'react';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { colors, radii, spacing } from '../theme/tokens';

interface FormInputProps<T extends FieldValues> extends TextInputProps {
  control: Control<T>;
  name: Path<T>;
  label: string;
  error?: string;
}

export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  error,
  multiline,
  style,
  ...rest
}: FormInputProps<T>) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[
              styles.input,
              multiline && styles.multiline,
              error ? styles.inputError : null,
              style,
            ]}
            placeholderTextColor={colors.muted}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value != null ? String(value) : ''}
            multiline={multiline}
            accessibilityLabel={error ? `${label}, erro: ${error}` : label}
            accessibilityHint={error ? `Erro: ${error}` : undefined}
            textAlignVertical={multiline ? 'top' : 'center'}
            {...rest}
          />
        )}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs + 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
    color: colors.ink,
  },
  multiline: {
    minHeight: 96,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '500',
  },
});
