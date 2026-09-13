import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { colors } from '../../../theme/tokens';

export function SettingsLayout({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <View style={styles.page}>
      <TaskHeader title={title} onBack={onBack} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}
export function SettingsHero({
  icon,
  eyebrow,
  title,
  description,
}: {
  icon: string;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroIcon}>
        <Icon name={icon} size={28} color={colors.primary} />
      </View>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={styles.heroBody}>{description}</Text>
    </View>
  );
}
export function SettingsCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}
export function SettingsRow({
  icon,
  title,
  detail,
  onPress,
  trailing = 'chevron-right',
}: {
  icon: string;
  title: string;
  detail?: string;
  onPress: () => void;
  trailing?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.rowIcon}>
        <Icon name={icon} size={22} color={colors.primary} />
      </View>
      <View style={styles.grow}>
        <Text style={styles.rowTitle}>{title}</Text>
        {detail ? <Text style={styles.body}>{detail}</Text> : null}
      </View>
      <Icon name={trailing} size={22} color={colors.textSubtle} />
    </Pressable>
  );
}
export function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.section}>{children}</Text>;
}
export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 20,
    width: '100%',
    maxWidth: 488,
    alignSelf: 'center',
  },
  hero: {
    padding: 24,
    backgroundColor: colors.primary,
    borderRadius: 28,
    gap: 12,
    overflow: 'hidden',
  },
  heroIcon: {
    height: 52,
    width: 52,
    borderRadius: 18,
    backgroundColor: colors.ambient,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  heroTitle: {
    color: colors.surface,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.7,
  },
  heroBody: { color: colors.ambient, fontSize: 14, lineHeight: 22 },
  card: {
    borderRadius: 22,
    backgroundColor: colors.surface,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
    minHeight: 76,
  },
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  rowTitle: {
    color: colors.textBrand,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 3,
  },
  grow: { flex: 1 },
  body: { color: colors.textMuted, fontSize: 13, lineHeight: 20 },
  section: {
    color: colors.textSubtle,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: 4,
  },
  pressed: { opacity: 0.65 },
  note: {
    color: colors.textSubtle,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: 16,
    backgroundColor: colors.surface,
    padding: 16,
    color: colors.textPrimary,
    fontSize: 15,
  },
});
