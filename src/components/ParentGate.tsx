import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, View } from 'react-native';

import { checkGateAnswer, makeGateQuestion } from '@/core/parentGate';
import { TextField } from './TextField';
import { C, S, T } from './theme';
import { Button, Card } from './ui';

/**
 * Veli kapısı penceresi: yetişkin işlemlerinden (veli paneli, çıkış, silme) önce bir çarpma sorar.
 * Yalnızca gösterileceği zaman bağlanmalı ({gate ? <ParentGate/> : null}) → her açılışta yeni soru.
 */
export function ParentGate({ onPass, onCancel }: { onPass: () => void; onCancel: () => void }) {
  const [question, setQuestion] = useState(() => makeGateQuestion(Math.random));
  const [input, setInput] = useState('');
  const [wrong, setWrong] = useState(false);

  const submit = () => {
    if (checkGateAnswer(question, input)) return onPass();
    setQuestion(makeGateQuestion(Math.random)); // tahminle geçilmesin: her yanlışta yeni soru
    setInput('');
    setWrong(true);
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Card style={styles.card}>
          <Text style={styles.title}>Veli onayı</Text>
          <Text style={styles.lead}>Bu bölüm veliler içindir. Devam etmek için işlemin sonucunu yazın.</Text>
          <Text style={styles.question} accessibilityLabel={`${question.a} çarpı ${question.b} kaç eder?`}>
            {question.text}
          </Text>
          <TextField
            label="Sonuç"
            value={input}
            onChangeText={setInput}
            keyboardType="number-pad"
            returnKeyType="done"
            autoFocus
            onSubmitEditing={submit}
          />
          {wrong ? (
            <Text style={styles.wrong} accessibilityRole="alert">
              Sonuç doğru değil. Yeni işlemi deneyin.
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button title="Devam et" onPress={submit} />
            <Button title="Vazgeç" variant="ghost" onPress={onCancel} />
          </View>
        </Card>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.lg,
    backgroundColor: 'rgba(36, 31, 54, 0.55)',
  },
  card: { width: '100%', maxWidth: 420, gap: S.sm },
  title: { ...T.heading },
  lead: { ...T.caption },
  question: { ...T.title, textAlign: 'center', marginVertical: S.sm },
  wrong: { ...T.caption, color: C.danger, fontWeight: '600', textAlign: 'center' },
  actions: { gap: S.xs, marginTop: S.xs },
});
