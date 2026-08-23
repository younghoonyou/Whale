import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../../theme/tokens';

interface ChatScreenProps {
  onBack: () => void;
  onCall: () => void;
  onMore: () => void;
  onAddAttachment: () => void;
}

const initialMessages = [
  {
    id: 'coach-1',
    from: 'coach' as const,
    text: 'Sure, Court 3 works for me.\nSee you at 5:00 PM.',
    time: '1:42 PM',
  },
  {
    id: 'learner-1',
    from: 'learner' as const,
    text: "Great! I'll bring my own racket.",
    time: '1:45 PM',
  },
  {
    id: 'coach-2',
    from: 'coach' as const,
    text: "Perfect. I'll have the balls ready. Any specific area you want to focus on today?",
    time: '1:46 PM',
  },
];

export function ChatScreen({
  onBack,
  onCall,
  onMore,
  onAddAttachment,
}: ChatScreenProps) {
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState(initialMessages);

  const sendMessage = () => {
    const text = draft.trim();
    if (!text) {
      return;
    }

    setMessages(current => [
      ...current,
      {
        id: `learner-${Date.now()}`,
        from: 'learner',
        text,
        time: 'Now',
      },
    ]);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-surface"
    >
      <ChatHeader onBack={onBack} onCall={onCall} onMore={onMore} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center gap-6 px-5 py-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-full bg-subtle px-4 py-2">
          <Text className="text-xs leading-4 text-text-muted">Today</Text>
        </View>
        <View className="w-full max-w-content gap-6">
          {messages.map(message =>
            message.from === 'coach' ? (
              <CoachMessage
                key={message.id}
                text={message.text}
                time={message.time}
              />
            ) : (
              <LearnerMessage
                key={message.id}
                text={message.text}
                time={message.time}
              />
            ),
          )}
        </View>
      </ScrollView>
      <View className="flex-row items-center gap-3 border-t border-border-light/30 bg-background px-5 py-3">
        <Pressable
          accessibilityLabel="Add attachment"
          accessibilityRole="button"
          className="h-11 w-11 items-center justify-center rounded-full bg-subtle"
          onPress={onAddAttachment}
        >
          <MaterialCommunityIcons
            color={colors.textMuted}
            name="plus"
            size={24}
          />
        </Pressable>
        <TextInput
          accessibilityLabel="Message Daniel"
          className="min-h-12 min-w-0 flex-1 rounded-full border border-border-light/50 bg-subtle px-4 text-base text-text-primary"
          onChangeText={setDraft}
          onSubmitEditing={sendMessage}
          placeholder="Message Daniel..."
          placeholderTextColor={colors.textSubtle}
          returnKeyType="send"
          value={draft}
        />
        <Pressable
          accessibilityLabel="Send message"
          accessibilityRole="button"
          className="h-12 w-12 items-center justify-center rounded-full bg-primary"
          onPress={sendMessage}
        >
          <MaterialCommunityIcons
            color={colors.surface}
            name="send"
            size={21}
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

interface ChatHeaderProps {
  onBack: () => void;
  onCall: () => void;
  onMore: () => void;
}

function ChatHeader({ onBack, onCall, onMore }: ChatHeaderProps) {
  return (
    <View className="min-h-[78px] flex-row items-center justify-between bg-background px-5 py-3">
      <View className="min-w-0 flex-1 flex-row items-center gap-2">
        <HeaderButton
          accessibilityLabel="Back to inbox"
          icon="arrow-left"
          onPress={onBack}
        />
        <Image
          accessibilityLabel="Daniel Park"
          className="h-10 w-10 rounded-full border border-divider"
          source={require('../../../assets/images/chat-daniel.png')}
        />
        <View className="min-w-0 flex-1">
          <Text
            className="text-xl font-semibold leading-7 text-text-primary"
            numberOfLines={1}
          >
            Daniel Park
          </Text>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full bg-success" />
            <Text className="text-xs leading-4 text-text-muted">Online</Text>
          </View>
        </View>
      </View>
      <View className="flex-row">
        <HeaderButton
          accessibilityLabel="Call Daniel"
          icon="phone-outline"
          onPress={onCall}
        />
        <HeaderButton
          accessibilityLabel="More conversation options"
          icon="dots-vertical"
          onPress={onMore}
        />
      </View>
    </View>
  );
}

interface HeaderButtonProps {
  accessibilityLabel: string;
  icon: string;
  onPress: () => void;
}

function HeaderButton({
  accessibilityLabel,
  icon,
  onPress,
}: HeaderButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className="h-11 w-11 items-center justify-center rounded-full"
      onPress={onPress}
    >
      <MaterialCommunityIcons
        color={colors.textMuted}
        name={icon}
        size={22}
      />
    </Pressable>
  );
}

function CoachMessage({ text, time }: { text: string; time: string }) {
  return (
    <View className="max-w-[88%] flex-row items-end gap-2 self-start">
      <Image
        accessibilityLabel="Daniel Park"
        className="mb-5 h-8 w-8 rounded-full"
        source={require('../../../assets/images/chat-daniel-small.png')}
      />
      <View className="min-w-0 flex-1 items-start gap-1">
        <View className="rounded-2xl rounded-bl-sm bg-subtle px-4 py-3">
          <Text className="text-base leading-6 text-text-primary">{text}</Text>
        </View>
        <Text className="pl-1 text-xs leading-4 text-text-muted">{time}</Text>
      </View>
    </View>
  );
}

function LearnerMessage({ text, time }: { text: string; time: string }) {
  return (
    <View className="max-w-[88%] items-end gap-1 self-end">
      <View className="rounded-2xl rounded-br-sm bg-primary px-4 py-3">
        <Text className="text-base leading-6 text-white">{text}</Text>
      </View>
      <View className="flex-row items-center gap-1 pr-1">
        <Text className="text-xs leading-4 text-text-muted">{time}</Text>
        <MaterialCommunityIcons
          color={colors.textMuted}
          name="check-all"
          size={14}
        />
      </View>
    </View>
  );
}
