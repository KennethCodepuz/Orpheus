import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '../theme';

type Props = {
  title: string;
  fields: { label: string; initialValue?: string, maxLength?: number }[];
  confirmLabel: string;
  onConfirm: (values: string[]) => void;
  onDismiss: () => void;
  disabled?: boolean;
  errorMessage?: string;
};


export function FormDialog({ title, fields, confirmLabel, onConfirm, onDismiss, disabled = false, errorMessage }: Props) {
  const [values, setValues] = useState(fields.map((f) => f.initialValue ?? ''));

  const isValid = values.every(value => value.trim().length >= 1);

  const handleClose = () => {
    if(disabled) return;
    onDismiss();
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          {fields.map((field, i) => (
            <TextInput
              key={field.label}
              placeholder={field.label}
              placeholderTextColor={colors.textMuted}
              value={values[i]}
              onChangeText={(text) => setValues(values.map((v, j) => (j === i ? text : v)))}
              style={styles.input}
              maxLength={field.maxLength}
            />
          ))}
          {/* A ternary, not &&: `'' && <Text/>` renders a bare '' outside <Text>, which crashes React Native. */}
          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          <View style={styles.buttons}>
             <Pressable onPress={onDismiss} disabled={disabled}>
              <Text style={[styles.button, disabled && styles.buttonDisabled]}>Cancel</Text>
            </Pressable>
            <Pressable onPress={() => onConfirm(values.map(value => value.trim()))} disabled={disabled || !isValid}>
              <Text style={[styles.button, (disabled || !isValid) && styles.buttonDisabled]}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: colors.surfaceRaised, borderRadius: 12, padding: 20, gap: 12 },
  title: { color: colors.textPrimary, fontSize: 20, fontWeight: 'bold' },
  input: {
    color: colors.textPrimary,
    borderColor: colors.textMuted,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24, marginTop: 8 },
  button: { color: colors.accent, fontSize: 16, fontWeight: '600' },
  buttonDisabled: { opacity: 0.4 },
  error: { color: colors.error, fontSize: 14 },
});
