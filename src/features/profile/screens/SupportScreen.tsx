import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../../../theme/tokens';
import { useLocalState } from '../../../state/LocalData';
import {
  SettingsLayout,
  SettingsHero,
  SettingsCard,
  SettingsRow,
  SectionLabel,
  styles,
} from '../components/SettingsLayout';

type SupportPage = 'Legal' | 'Safety' | 'Get help';
const content = {
  'Get help': {
    icon: 'lifebuoy',
    eyebrow: 'HERE FOR YOU',
    title: 'A little help.\nA better game.',
    description: 'Find answers and get back to doing what you love.',
    section: 'POPULAR QUESTIONS',
    rows: [
      {
        icon: 'calendar-check-outline',
        title: 'How do I plan a session?',
        body: 'Find a coach in Explore, choose a package, and select Plan training. Pick a future date and save your plan. In this demo, plans stay on your device and do not reserve a coach.',
      },
      {
        icon: 'wallet-outline',
        title: 'How do payment methods work?',
        body: 'Your demo wallet comes with sample cards. You can add another sample, choose a default, or remove one. No real payment details are collected.',
      },
      {
        icon: 'lock-outline',
        title: 'How do I change my app password?',
        body: 'Go to Account settings → Change Password. Enter your current six-digit password, then create and confirm a new one. Your password is required whenever you reopen the app.',
      },
    ],
  },
  Safety: {
    icon: 'shield-check-outline',
    eyebrow: 'PLAY WITH CONFIDENCE',
    title: 'Your peace of mind\ncomes first.',
    description: 'A thoughtful space to train, connect, and grow.',
    section: 'YOUR SAFETY TOOLKIT',
    rows: [
      {
        icon: 'map-marker-outline',
        title: 'Meet with confidence',
        body: 'For this sample training plan, choose a public sports facility and share the time and location with someone you trust.',
      },
      {
        icon: 'account-check-outline',
        title: 'Know your coach',
        body: 'Review a coach’s experience and discuss your goals before training. Coach listings and verification badges in this demo are sample data.',
      },
      {
        icon: 'hand-back-right-outline',
        title: 'Set your boundaries',
        body: 'You decide who you connect with. Use conversation options to block a conversation, then manage it in Blocked Users.',
      },
    ],
  },
  Legal: {
    icon: 'file-document-outline',
    eyebrow: 'CLEAR & SIMPLE',
    title: 'The details,\nwithout the guesswork.',
    description: 'Understand the guidelines behind your Whale experience.',
    section: 'POLICIES & AGREEMENTS',
    rows: [
      {
        icon: 'file-check-outline',
        title: 'Terms of use',
        body: 'Sample terms · This preview lets you explore coaching profiles and save personal training plans. It does not create bookings, process payments, or provide a live coaching service.',
      },
      {
        icon: 'shield-lock-outline',
        title: 'Privacy policy',
        body: 'Sample privacy summary · Profile edits, sample wallet choices, and training drafts are stored on this device. The app password is stored separately in device secure storage. These are mock policy details, not published legal terms.',
      },
      {
        icon: 'cash-refund',
        title: 'Payments & cancellations',
        body: 'Sample policy · No charges are made in this preview. Removing a plan or sample card only changes your local demo data.',
      },
      {
        icon: 'account-group-outline',
        title: 'Community guidelines',
        body: 'Sample guidelines · Be respectful, communicate clearly, and respect personal boundaries when discussing training.',
      },
    ],
  },
};
export function SupportScreen({
  page,
  onBack,
  onBlocked,
}: {
  page: SupportPage;
  onBack: () => void;
  onBlocked: () => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [composing, setComposing] = useState(false);
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useLocalState<
    { id: string; message: string }[]
  >('mock-support-tickets', []);
  const [saved, setSaved] = useState(false);
  const data = content[page];
  const rows = data.rows.filter(row =>
    `${row.title} ${row.body}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <SettingsLayout
      title={page === 'Get help' ? 'Get Help' : page}
      onBack={onBack}
    >
      <SettingsHero {...data} />
      {page === 'Get help' ? (
        <TextInput
          accessibilityLabel="Search help articles"
          placeholder="Search for an answer"
          placeholderTextColor={colors.textSubtle}
          value={search}
          onChangeText={setSearch}
          style={styles.input}
        />
      ) : null}
      <SectionLabel>{data.section}</SectionLabel>
      <SettingsCard>
        {rows.map(row => (
          <View key={row.title}>
            <SettingsRow
              icon={row.icon}
              title={row.title}
              detail={
                page === 'Legal'
                  ? 'Sample document · September 2026'
                  : undefined
              }
              trailing={expanded === row.title ? 'minus' : 'plus'}
              onPress={() =>
                setExpanded(current =>
                  current === row.title ? null : row.title,
                )
              }
            />
            {expanded === row.title ? (
              <Text style={local.article}>{row.body}</Text>
            ) : null}
          </View>
        ))}
        {!rows.length ? (
          <Text style={local.article}>
            No articles found. Try “password” or “payment”.
          </Text>
        ) : null}
      </SettingsCard>
      {page === 'Safety' ? (
        <SettingsCard>
          <SettingsRow
            icon="account-cancel-outline"
            title="Manage blocked users"
            detail="Stay in control of your connections"
            onPress={onBlocked}
          />
        </SettingsCard>
      ) : null}
      {page === 'Get help' ? (
        <>
          <SectionLabel>NEED A HAND?</SectionLabel>
          <SettingsCard>
            <SettingsRow
              icon="message-text-outline"
              title="Contact support"
              detail="Try a mock support request"
              onPress={() => {
                setComposing(value => !value);
                setSaved(false);
              }}
            />
            {composing ? (
              <View style={local.form}>
                <TextInput
                  accessibilityLabel="Support message"
                  placeholder="How can we help?"
                  placeholderTextColor={colors.textSubtle}
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  style={[styles.input, local.message]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save mock support request"
                  disabled={!message.trim()}
                  accessibilityState={{ disabled: !message.trim() }}
                  style={local.button}
                  onPress={() => {
                    setTickets(current => [
                      ...current,
                      { id: String(Date.now()), message: message.trim() },
                    ]);
                    setMessage('');
                    setSaved(true);
                    setComposing(false);
                  }}
                >
                  <Text style={local.buttonText}>Save mock request</Text>
                </Pressable>
              </View>
            ) : null}
          </SettingsCard>
          {saved ? (
            <Text accessibilityRole="alert" style={styles.body}>
              Mock request saved on this device. It has not been sent.
            </Text>
          ) : null}
          {tickets.length ? (
            <Text style={styles.note}>
              {tickets.length} mock request{tickets.length === 1 ? '' : 's'}{' '}
              saved
            </Text>
          ) : null}
        </>
      ) : null}
      <Text style={styles.note}>
        {page === 'Legal'
          ? 'Mock documents for design preview · Whale v1.0'
          : 'Whale demo · sample content'}
      </Text>
    </SettingsLayout>
  );
}
const local = StyleSheet.create({
  article: {
    paddingHorizontal: 18,
    paddingBottom: 20,
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 23,
  },
  form: { padding: 14, gap: 12 },
  message: { minHeight: 100, textAlignVertical: 'top' },
  button: {
    padding: 16,
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  buttonText: { color: colors.surface, fontWeight: '600' },
});
