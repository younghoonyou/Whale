import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { colors } from '../../../theme/tokens';

interface MyReviewsScreenProps {
  onBack: () => void;
}

const reviews = [
  {
    id: 'marcus',
    coach: 'Marcus Vance',
    sport: 'Fitness',
    date: 'Aug 12, 2026',
    rating: 5,
    text: 'Marcus made every exercise approachable and gave me a clear plan to keep progressing.',
    image: require('../../../assets/images/marcus-vance.png'),
  },
  {
    id: 'sarah',
    coach: 'Sarah Miller',
    sport: 'Tennis',
    date: 'Jul 28, 2026',
    rating: 4,
    text: 'A focused session with practical feedback on my footwork and consistency.',
    image: require('../../../assets/images/sarah-miller.png'),
  },
];

export function MyReviewsScreen({ onBack }: MyReviewsScreenProps) {
  return (
    <View className="flex-1 bg-background">
      <TaskHeader onBack={onBack} title="My Reviews" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6 px-5 py-6">
          <View className="flex-row items-center justify-between rounded-xl bg-primary p-5">
            <View>
              <Text className="text-sm leading-5 text-white/80">
                Your average rating
              </Text>
              <Text className="mt-1 text-[32px] font-bold leading-10 text-white">
                4.5
              </Text>
            </View>
            <View className="items-end">
              <View className="flex-row gap-1">
                {[1, 2, 3, 4, 5].map(star => (
                  <MaterialCommunityIcons
                    key={star}
                    color={colors.accent}
                    name={star <= 4 ? 'star' : 'star-half-full'}
                    size={20}
                  />
                ))}
              </View>
              <Text className="mt-1 text-xs leading-4 text-white/80">
                2 reviews
              </Text>
            </View>
          </View>

          <Text
            accessibilityRole="header"
            className="text-xl font-semibold leading-7 text-text-brand"
          >
            Reviews you’ve written
          </Text>
          {reviews.map(review => (
            <View
              key={review.id}
              className="gap-4 rounded-xl bg-surface p-4"
              style={styles.card}
            >
              <View className="flex-row items-center gap-3">
                <Image
                  accessibilityLabel={review.coach}
                  className="h-12 w-12 rounded-full"
                  source={review.image}
                />
                <View className="min-w-0 flex-1">
                  <Text className="text-base font-semibold leading-6 text-text-primary">
                    {review.coach}
                  </Text>
                  <Text className="text-xs leading-4 text-text-muted">
                    {review.sport} • {review.date}
                  </Text>
                </View>
                <View className="flex-row">
                  {Array.from({ length: review.rating }).map((_, index) => (
                    <MaterialCommunityIcons
                      key={index}
                      color={colors.rating}
                      name="star"
                      size={15}
                    />
                  ))}
                </View>
              </View>
              <Text className="text-sm leading-5 text-text-muted">
                {review.text}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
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
