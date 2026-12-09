import { BottomTabBarHeightContext } from "expo-router/js-tabs";
import { MessageCircle, Plus } from "lucide-react-native";
import { useContext, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedKeyboard,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useServices } from "@/composition/ServicesProvider";
import { useApiQuery } from "@/composition/useApiQuery";
import { StateMessage } from "@/shared/components/StateMessage";
import { MOTION } from "@/shared/motion/motion";
import { usePressScale } from "@/shared/motion/usePressScale";
import { useNativeColors } from "@/shared/theme/useNativeColors";

import { Composer } from "../Composer";
import { ConsentCard } from "../ConsentCard";
import { MessageBubble } from "../MessageBubble";
import { Suggestions } from "../Suggestions";
import { Thinking } from "../Thinking";
import type { ModelConsent, Thread, ThreadSummary } from "../types";
import { useAssistantChat } from "../useAssistantChat";
import { useThreads } from "../useAssistantOn";

/** How many earlier conversations are offered before the first question. */
const EARLIER = 5;

/**
 * Asking about your records, as on the web: suggestions to start, the conversation as it
 * goes, and the box to ask in just above the navigation, which rides up with the keyboard.
 * Nothing goes to a model until the person agrees (decision 0026).
 */
export function AskScreen() {
  const { api } = useServices();
  const threads = useThreads();
  const consent = useApiQuery<ModelConsent>("/v1/account/model-consent");
  const [agreed, setAgreed] = useState<ModelConsent | null>(null);
  const [opened, setOpened] = useState<{ key: number; thread: Thread | null }>({
    key: 0,
    thread: null,
  });
  const [problem, setProblem] = useState<string | null>(null);
  const current = agreed ?? consent.data;

  async function open(summary: ThreadSummary) {
    setProblem(null);
    try {
      const thread = await api.get<Thread>(
        `/v1/assistant/threads/${encodeURIComponent(summary.id)}`,
      );
      setOpened(({ key }) => ({ key: key + 1, thread }));
    } catch {
      setProblem("Could not open that conversation. Try again.");
    }
  }

  if (!current) {
    return (
      <Frame>
        <Title />
        <StateMessage
          loading={consent.loading}
          problem={consent.problem}
          empty=""
        />
      </Frame>
    );
  }
  if (current.required && !current.given) {
    return (
      <Frame>
        <Title />
        <Animated.View
          entering={FadeInDown.duration(MOTION.slow).easing(MOTION.arrive)}
        >
          <ConsentCard consent={current} place="ask" onChange={setAgreed} />
        </Animated.View>
      </Frame>
    );
  }
  return (
    <Conversation
      // A new key starts a fresh conversation.
      key={opened.key}
      initial={opened.thread}
      earlier={(threads.data ?? []).slice(0, EARLIER)}
      problem={problem}
      onOpen={(summary) => void open(summary)}
      onNew={() => setOpened(({ key }) => ({ key: key + 1, thread: null }))}
      onAnswered={() => void threads.refresh()}
    />
  );
}

function Title({ onNew }: { onNew?: () => void }) {
  const colors = useNativeColors();
  const press = usePressScale(0.94);
  return (
    <View className="min-h-tap flex-row items-center justify-between">
      <Text
        accessibilityRole="header"
        className="font-bold text-display text-foreground"
      >
        Ask
      </Text>
      {onNew && (
        <Animated.View
          entering={FadeIn.duration(MOTION.normal)}
          style={press.style}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New conversation"
            onPress={onNew}
            onPressIn={press.onPressIn}
            onPressOut={press.onPressOut}
            className="min-h-tap flex-row items-center gap-1.5 rounded-full border border-border bg-card px-4"
          >
            <Plus color={colors.text} size={18} />
            <Text className="font-medium text-small text-foreground">New</Text>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

/** The column for the screens before a conversation can start. */
function Frame({ children }: { children: React.ReactNode }) {
  const pill = useContext(BottomTabBarHeightContext) ?? 0;
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-section px-gutter pt-4"
      contentContainerStyle={{ paddingBottom: pill + 32 }}
    >
      {children}
    </ScrollView>
  );
}

function Conversation({
  initial,
  earlier,
  problem,
  onOpen,
  onNew,
  onAnswered,
}: {
  initial: Thread | null;
  earlier: ThreadSummary[];
  problem: string | null;
  onOpen: (summary: ThreadSummary) => void;
  onNew: () => void;
  onAnswered: () => void;
}) {
  const { messages, progress, lookups, error, send } = useAssistantChat(
    initial,
    onAnswered,
  );
  const scroll = useRef<ScrollViewInstance>(null);
  const busy = progress !== null;
  const started = messages.length > 0;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        ref={scroll}
        className="flex-1"
        contentContainerClassName="grow gap-4 px-gutter pb-4 pt-4"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        // New messages and progress keep the latest in view.
        onContentSizeChange={() =>
          scroll.current?.scrollToEnd({ animated: true })
        }
      >
        <Title onNew={started && !busy ? onNew : undefined} />
        {started ? (
          // Messages gather at the bottom, above the box, as in any chat.
          <View accessibilityLabel="Conversation" className="mt-auto gap-3">
            {messages.map((message, index) => (
              <MessageBubble key={index} message={message} />
            ))}
          </View>
        ) : (
          <View className="flex-1 justify-center gap-section">
            <Suggestions onPick={(q) => void send(q)} disabled={busy} />
            {earlier.length > 0 && (
              <Earlier threads={earlier} onOpen={onOpen} />
            )}
          </View>
        )}
        <Thinking progress={progress} lookups={lookups} />
        {(error ?? problem) && (
          <Animated.Text
            entering={FadeIn.duration(MOTION.normal)}
            accessibilityRole="alert"
            className="text-body text-destructive"
          >
            {error ?? problem}
          </Animated.Text>
        )}
      </ScrollView>
      <Pinned>
        <Composer onSend={send} busy={busy} />
      </Pinned>
    </View>
  );
}

/**
 * Keeps the box to ask in just above the navigation pill, and just above the keyboard while
 * it is open, following it frame by frame as it slides.
 */
function Pinned({ children }: { children: React.ReactNode }) {
  const pill = useContext(BottomTabBarHeightContext) ?? 0;
  const insets = useSafeAreaInsets();
  const keyboard = useAnimatedKeyboard();
  const resting = Math.max(pill, insets.bottom) + 8;
  const style = useAnimatedStyle(() => ({
    paddingBottom: Math.max(resting, keyboard.height.get() + 12),
  }));
  return (
    <Animated.View
      entering={FadeInDown.duration(MOTION.slow).easing(MOTION.arrive)}
      style={style}
      className="bg-background px-gutter pt-2"
    >
      {children}
    </Animated.View>
  );
}

function Earlier({
  threads,
  onOpen,
}: {
  threads: ThreadSummary[];
  onOpen: (summary: ThreadSummary) => void;
}) {
  const colors = useNativeColors();
  return (
    <View className="gap-2">
      <Text
        accessibilityRole="header"
        className="font-medium text-small text-muted-foreground"
      >
        Earlier conversations
      </Text>
      <View className="overflow-hidden rounded-card border border-border bg-card">
        {threads.map((thread, index) => (
          <Animated.View
            key={thread.id}
            entering={FadeIn.duration(MOTION.normal).delay(200 + index * 40)}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpen(thread)}
              className={`min-h-tap flex-row items-center gap-3 px-4 py-3 active:bg-muted ${
                index > 0 ? "border-t border-border" : ""
              }`}
            >
              <MessageCircle color={colors.muted} size={18} />
              <Text
                numberOfLines={1}
                className="flex-1 text-body text-foreground"
              >
                {thread.title}
              </Text>
            </Pressable>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}
