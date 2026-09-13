import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useLocalState } from '../../../state/LocalData';
import { colors } from '../../../theme/tokens';
import {
  SettingsLayout,
  SettingsHero,
  SettingsCard,
  SettingsRow,
  SectionLabel,
  styles,
} from '../components/SettingsLayout';

type MockCard = {
  id: string;
  brand: string;
  lastFour: string;
  expiry: string;
  name: string;
};
export const mockCards: MockCard[] = [
  {
    id: 'demo-visa',
    brand: 'Visa',
    lastFour: '4242',
    expiry: '12/29',
    name: 'Personal',
  },
  {
    id: 'demo-mastercard',
    brand: 'Mastercard',
    lastFour: '8891',
    expiry: '08/30',
    name: 'Training',
  },
];
const additionalCard = {
  id: 'demo-travel',
  brand: 'Visa',
  lastFour: '1234',
  expiry: '06/30',
  name: 'Travel',
};
export function PaymentMethodsScreen({ onBack }: { onBack: () => void }) {
  const [wallet, setWallet] = useLocalState('mock-wallet', {
    cards: mockCards,
    defaultId: mockCards[0].id,
  });
  const [adding, setAdding] = useState(false);
  const choices = [...mockCards, additionalCard].filter(
    card => !wallet.cards.some(saved => saved.id === card.id),
  );
  const remove = (card: MockCard) =>
    Alert.alert(
      'Remove mock card?',
      `${card.brand} ending in ${card.lastFour}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () =>
            setWallet(current => {
              const cards = current.cards.filter(item => item.id !== card.id);
              return {
                cards,
                defaultId:
                  current.defaultId === card.id
                    ? cards[0]?.id ?? ''
                    : current.defaultId,
              };
            }),
        },
      ],
    );
  return (
    <SettingsLayout title="Payment Methods" onBack={onBack}>
      <SettingsHero
        icon="wallet-outline"
        eyebrow="YOUR WALLET"
        title="Ready for your next session."
        description="Keep your preferred way to pay in one place."
      />
      <SectionLabel>SAVED PAYMENT METHODS</SectionLabel>
      {wallet.cards.map(card => (
        <View
          key={card.id}
          style={[
            cardStyles.card,
            card.id === wallet.defaultId && cardStyles.primary,
          ]}
        >
          <View style={cardStyles.top}>
            <Text style={cardStyles.brand}>{card.brand.toUpperCase()}</Text>
            <View style={cardStyles.badge}>
              <Text style={cardStyles.badgeText}>
                {card.id === wallet.defaultId ? 'DEFAULT' : 'DEMO'}
              </Text>
            </View>
          </View>
          <Text style={cardStyles.number}>•••• •••• •••• {card.lastFour}</Text>
          <View style={cardStyles.top}>
            <View>
              <Text style={styles.body}>{card.name}</Text>
              <Text style={styles.body}>Expires {card.expiry}</Text>
            </View>
            <Icon
              name="contactless-payment"
              size={30}
              color={colors.secondary}
            />
          </View>
          <View style={cardStyles.actions}>
            {card.id !== wallet.defaultId ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Make ${card.lastFour} default`}
                onPress={() =>
                  setWallet(current => ({ ...current, defaultId: card.id }))
                }
              >
                <Text style={cardStyles.link}>Make default</Text>
              </Pressable>
            ) : (
              <Text style={cardStyles.link}>Preferred payment method</Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${card.lastFour}`}
              onPress={() => remove(card)}
            >
              <Icon
                name="trash-can-outline"
                color={colors.textSubtle}
                size={20}
              />
            </Pressable>
          </View>
        </View>
      ))}
      {!wallet.cards.length ? (
        <Text style={styles.body}>
          Your wallet is empty. Add a demo card to try it out.
        </Text>
      ) : null}
      <SettingsCard>
        <SettingsRow
          icon="plus"
          title={adding ? 'Close card selection' : 'Add mock payment method'}
          detail="Choose a sample card"
          onPress={() => setAdding(value => !value)}
          trailing={adding ? 'minus' : 'plus'}
        />
        {adding ? (
          choices.length ? (
            choices.map(card => (
              <SettingsRow
                key={card.id}
                icon="credit-card-outline"
                title={`Add ${card.brand} ${card.lastFour}`}
                detail={`${card.name} · ${card.expiry}`}
                onPress={() => {
                  setWallet(current => ({
                    cards: [...current.cards, card],
                    defaultId: current.defaultId || card.id,
                  }));
                  setAdding(false);
                }}
              />
            ))
          ) : (
            <Text style={cardStyles.empty}>
              All sample cards have been added.
            </Text>
          )
        ) : null}
      </SettingsCard>
      <Text style={styles.note}>
        Demo wallet · sample cards only. No real card details or charges.
      </Text>
    </SettingsLayout>
  );
}
const cardStyles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 22,
    gap: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  primary: { backgroundColor: '#EBF1FF', borderColor: colors.accent },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: '800',
    fontStyle: 'italic',
  },
  badge: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  number: { color: colors.primary, fontSize: 22, letterSpacing: 2 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: colors.divider,
    paddingTop: 16,
  },
  link: { color: colors.link, fontWeight: '600', fontSize: 12 },
  empty: { padding: 16, color: colors.textMuted },
});
