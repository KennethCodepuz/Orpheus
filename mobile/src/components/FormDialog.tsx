import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '../theme';

type Props = {
  title: string;
  fields: { label: string; initialValue?: string }[];
  confirmLabel: string;
  onConfirm: (values: string[]) => void;
  onDismiss: () => void;
};

export function FormDialog({ title, fields, confirmLabel, onConfirm, onDismiss }: Props) {
  const [values, setValues] = useState(fields.map((f) => f.initialValue ?? ''));

  return (
    <Modal transparent animationType="fade" onRequestClose={onDismiss}>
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
            />
          ))}
          <View style={styles.buttons}>
            <Pressable onPress={onDismiss}>
              <Text style={styles.button}>Cancel</Text>
            </Pressable>
            <Pressable onPress={() => onConfirm(values)}>
              <Text style={styles.button}>{confirmLabel}</Text>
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
});
