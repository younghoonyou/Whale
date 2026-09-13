import { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalState } from '../../../state/LocalData';
import { colors } from '../../../theme/tokens';
import {
  SettingsLayout,
  SettingsHero,
  SettingsCard,
  SectionLabel,
  styles,
} from '../components/SettingsLayout';
export const mockBlockedUsers = ['Jordan Lee', 'Alex Rivera'];
export function BlockedUsersScreen({ onBack }: { onBack: () => void }) {
  const [blocked, setBlocked] = useLocalState<string[]>(
    'blocked',
    mockBlockedUsers,
  );
  const [query, setQuery] = useState('');
  const visible = blocked.filter(name =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <SettingsLayout title="Blocked Users" onBack={onBack}>
      <SettingsHero
        icon="account-lock-outline"
        eyebrow="YOUR SPACE, YOUR RULES"
        title="Better boundaries.\nBetter connections."
        description="Manage who can reach you. You can unblock someone whenever you’re ready."
      />
      <TextInput
        style={styles.input}
        accessibilityLabel="Search blocked users"
        placeholder="Search blocked users"
        placeholderTextColor={colors.textSubtle}
        value={query}
        onChangeText={setQuery}
      />
      <SectionLabel>{`${blocked.length} BLOCKED CONNECTION${
        blocked.length === 1 ? '' : 'S'
      }`}</SectionLabel>
      <SettingsCard>
        {visible.map(name => (
          <View key={name} style={local.row}>
            <View style={local.avatar}>
              <Text style={local.initials}>
                {name
                  .split(' ')
                  .map(part => part[0])
                  .join('')
                  .slice(0, 2)}
              </Text>
            </View>
            <View style={styles.grow}>
              <Text style={styles.rowTitle}>{name}</Text>
              <Text style={styles.body}>
                {mockBlockedUsers.includes(name)
                  ? 'Sample profile'
                  : 'Blocked conversation'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Unblock ${name}`}
              style={local.unblock}
              onPress={() =>
                Alert.alert(
                  `Unblock ${name}?`,
                  'You will be able to save drafts in this conversation again.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Unblock',
                      onPress: () =>
                        setBlocked(current =>
                          current.filter(item => item !== name),
                        ),
                    },
                  ],
                )
              }
            >
              <Text style={local.link}>Unblock</Text>
            </Pressable>
          </View>
        ))}
        {!visible.length ? (
          <View style={local.empty}>
            <Text style={styles.rowTitle}>
              {blocked.length ? 'No matching users' : 'All clear'}
            </Text>
            <Text style={styles.body}>
              {blocked.length
                ? 'Try a different name.'
                : 'You have no blocked connections.'}
            </Text>
          </View>
        ) : null}
      </SettingsCard>
      <Text style={styles.note}>
        Includes sample profiles. Changes are saved on this device.
      </Text>
    </SettingsLayout>
  );
}
const local = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.ambient,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: colors.primary, fontWeight: '700', fontSize: 16 },
  unblock: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderColor: colors.divider,
    borderWidth: 1,
  },
  link: { color: colors.link, fontSize: 12, fontWeight: '600' },
  empty: { padding: 24, gap: 8, alignItems: 'center' },
});
