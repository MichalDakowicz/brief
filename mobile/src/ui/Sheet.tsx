import { Modal, Pressable, View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, AccessibilityInfo } from 'react-native';
import { useEffect, type ReactNode } from 'react';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function Sheet({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  useEffect(() => { AccessibilityInfo.announceForAccessibility(title); }, [title]);
  return <Modal transparent animationType="slide" onRequestClose={onClose} visible statusBarTranslucent><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
    <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="keep" accessibilityRole="button" />
    <View accessibilityViewIsModal style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 24) }]}><View style={styles.grabber} /><Text accessibilityRole="header" size={17} weight="semibold" style={{ marginBottom: 18 }}>{title}</Text><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>{children}</ScrollView></View>
  </KeyboardAvoidingView></Modal>;
}
const styles = StyleSheet.create({ overlay: { flex: 1, backgroundColor: '#00000099', justifyContent: 'flex-end' }, panel: { maxHeight: '90%', padding: 24, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1, borderColor: colors.edge, backgroundColor: colors.panel }, grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.edge, alignSelf: 'center', marginTop: -12, marginBottom: 22 } });
