import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { colors } from '../../../theme/tokens';

interface PaymentMethodsScreenProps {
  onBack: () => void;
  onAddMethod: () => void;
}

export function PaymentMethodsScreen({
  onBack,
  onAddMethod,
}: PaymentMethodsScreenProps) {
  return (
    <View className="flex-1 bg-background">
      <TaskHeader onBack={onBack} title="Payment Methods" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6 px-5 py-4">
          <Text
            accessibilityRole="header"
            className="text-xl font-semibold leading-7 text-text-brand"
          >
            Saved Cards
          </Text>
          <View className="gap-4">
            <PaymentCard
              brand="VISA"
              expiry="12/25"
              lastFour="4242"
              primary
            />
            <PaymentCard
              brand="Mastercard"
              expiry="08/26"
              lastFour="8891"
            />
          </View>

          <Pressable
            accessibilityRole="button"
            className="min-h-[92px] flex-row items-center gap-4 rounded-xl border-2 border-dashed border-border-light p-5"
            onPress={onAddMethod}
          >
            <View className="h-12 w-12 items-center justify-center rounded-full bg-icon-surface">
              <MaterialCommunityIcons
                color={colors.primary}
                name="plus"
                size={22}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-base font-medium leading-6 text-text-brand">
                Add Payment Method
              </Text>
              <Text className="text-xs leading-4 text-text-muted">
                Credit, Debit, or Bank Account
              </Text>
            </View>
          </Pressable>

          <View className="flex-row items-center justify-center gap-2 pt-6">
            <MaterialCommunityIcons
              color={colors.textMuted}
              name="lock-outline"
              size={16}
            />
            <Text className="text-xs leading-4 text-text-muted">
              Payments are secure and encrypted
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

interface PaymentCardProps {
  brand: string;
  lastFour: string;
  expiry: string;
  primary?: boolean;
}

function PaymentCard({
  brand,
  lastFour,
  expiry,
  primary = false,
}: PaymentCardProps) {
  return (
    <View
      className="min-h-[84px] flex-row items-center gap-4 rounded-xl bg-surface p-5"
      style={styles.card}
    >
      <View className="h-8 w-12 items-center justify-center rounded bg-icon-surface">
        {brand === 'VISA' ? (
          <Text className="text-sm font-black italic text-text-brand">VISA</Text>
        ) : (
          <View className="flex-row">
            <View className="h-5 w-5 rounded-full bg-alert" />
            <View className="-ml-2 h-5 w-5 rounded-full bg-rating/80" />
          </View>
        )}
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-base font-medium leading-6 text-text-primary">
          {brand} ending in {lastFour}
        </Text>
        <Text className="text-xs leading-4 text-text-muted">
          Expires {expiry}
        </Text>
      </View>
      {primary ? (
        <View className="rounded bg-primary px-2 py-1">
          <Text className="text-[10px] font-bold leading-[15px] tracking-[0.5px] text-white">
            PRIMARY
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
});
