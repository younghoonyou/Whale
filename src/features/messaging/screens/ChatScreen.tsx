import { mockBlockedUsers } from '../../profile/screens/BlockedUsersScreen';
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

import { coaches } from '../../../state/catalog';
import { useLocalState } from '../../../state/LocalData';
import { colors } from '../../../theme/tokens';

interface ChatScreenProps {
  name: string;
  onBack: () => void;
  onCall: () => void;
  onMore: () => void;
  onAddAttachment: () => void;
}

type Message = {
  id: string;
  from: 'coach' | 'learner';
  text: string;
  time: string;
};

export function ChatScreen({
  name,
  onBack,
  onCall,
  onMore,
  onAddAttachment,
}: ChatScreenProps) {
  const [draft, setDraft] = useLocalState(`draft:${name}`, '');
  const [messages, setMessages] = useLocalState<Message[]>(
    `messages:${name}`,
    [],
  );
  const [blocked] = useLocalState<string[]>('blocked', mockBlockedUsers);

  const sendMessage = () => {
    const text = draft.trim();
    if (!text || blocked.includes(name)) {
      return;
    }

    setMessages(current => [
      ...current,
      {
        id: `learner-${Date.now()}`,
        from: 'learner',
        text,
        time: 'Saved on this device',
      },
    ]);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-surface"
    >
      <ChatHeader name={name} onBack={onBack} onCall={onCall} onMore={onMore} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center gap-6 px-5 py-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-full bg-subtle px-4 py-2">
          <Text className="text-xs leading-4 text-text-muted">
            Local drafts · delivery, calls, and attachments unavailable
          </Text>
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
          accessibilityLabel="Attachments unavailable"
          disabled
          accessibilityState={{ disabled: true }}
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
          accessibilityLabel={`Message ${name}`}
          editable={!blocked.includes(name)}
          className="min-h-12 min-w-0 flex-1 rounded-full border border-border-light/50 bg-subtle px-4 text-base text-text-primary"
          onChangeText={setDraft}
          onSubmitEditing={sendMessage}
          placeholder={
            blocked.includes(name)
              ? 'Conversation blocked'
              : `Draft a message to ${name}...`
          }
          placeholderTextColor={colors.textSubtle}
          returnKeyType="send"
          value={draft}
        />
        <Pressable
          accessibilityLabel="Save message draft"
          disabled={!draft.trim() || blocked.includes(name)}
          accessibilityState={{
            disabled: !draft.trim() || blocked.includes(name),
          }}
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
  name: string;
  onBack: () => void;
  onCall: () => void;
  onMore: () => void;
}

function ChatHeader({ name, onBack, onCall, onMore }: ChatHeaderProps) {
  return (
    <View className="min-h-[78px] flex-row items-center justify-between bg-background px-5 py-3">
      <View className="min-w-0 flex-1 flex-row items-center gap-2">
        <HeaderButton
          accessibilityLabel="Back to inbox"
          icon="arrow-left"
          onPress={onBack}
        />
        <Image
          accessibilityLabel="Coach profile image"
          className="h-10 w-10 rounded-full border border-divider"
          source={
            coaches.find(coach => coach.name === name)?.image ??
            require('../../../assets/images/chat-daniel.png')
          }
        />
        <View className="min-w-0 flex-1">
          <Text
            className="text-xl font-semibold leading-7 text-text-primary"
            numberOfLines={1}
          >
            {name}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full bg-success" />
            <Text className="text-xs leading-4 text-text-muted">
              Draft conversation
            </Text>
          </View>
        </View>
      </View>
      <View className="flex-row">
        <HeaderButton
          disabled
          accessibilityLabel={`Calls unavailable for ${name}`}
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
  disabled?: boolean;
}

function HeaderButton({
  accessibilityLabel,
  icon,
  onPress,
  disabled = false,
}: HeaderButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled }}
      className="h-11 w-11 items-center justify-center rounded-full"
      onPress={onPress}
    >
      <MaterialCommunityIcons color={colors.textMuted} name={icon} size={22} />
    </Pressable>
  );
}

function CoachMessage({ text, time }: { text: string; time: string }) {
  return (
    <View className="max-w-[88%] flex-row items-end gap-2 self-start">
      <Image
        accessibilityLabel="Coach profile image"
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
          name="content-save-outline"
          size={14}
        />
      </View>
    </View>
  );
}
