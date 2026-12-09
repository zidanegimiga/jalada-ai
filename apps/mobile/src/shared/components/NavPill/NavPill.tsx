import type { BottomTabBarProps } from "expo-router/js-tabs";
import { BottomTabBarHeightCallbackContext } from "expo-router/js-tabs";
import { useContext, useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedKeyboard,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { MOTION } from "@/shared/motion/motion";
import type { Place } from "@/shared/navigation/places";
import type { NativeColors } from "@/shared/theme/colors";
import { useNativeColors } from "@/shared/theme/useNativeColors";

/** The pill's own padding, matching the web's p-1.5. */
const INSET = 6;
const TAB_HEIGHT = 56;
/** The pill floats this far above the bottom edge, after the phone's own safe area. */
const LIFT = 12;

/**
 * The navigation as on the web app: a floating pill at the bottom, within reach of a thumb,
 * with a pumpkin highlight that glides to the current place and overshoots a little.
 * `badges` puts a count on a place, such as what waits under Needs a look.
 */
export function NavPill({
  state,
  emitter,
  navigateToTab,
  insets,
  places,
  badges = {},
}: BottomTabBarProps & { places: Place[]; badges?: Record<string, number> }) {
  const colors = useNativeColors();
  const reduce = useReducedMotion();
  const setHeight = useContext(BottomTabBarHeightCallbackContext);
  // The pill steps aside while the keyboard is up, so only what is typed into shows.
  const keyboard = useAnimatedKeyboard();
  const away = useAnimatedStyle(() => {
    const up = Math.min(keyboard.height.get() / 80, 1);
    return {
      opacity: 1 - up,
      transform: [{ translateY: 24 * up }],
    };
  });
  const shown = places.flatMap((place) => {
    const route = state.routes.find((r) => r.name === place.name);
    return route ? [{ place, route }] : [];
  });
  const focusedName = state.routes[state.index]?.name;
  const current = shown.findIndex(({ route }) => route.name === focusedName);
  // Four places are narrower, so the pill still fits a 360-point phone.
  const width = shown.length > 3 ? 80 : 96;

  const x = useSharedValue(Math.max(current, 0) * width);
  useEffect(() => {
    const to = Math.max(current, 0) * width;
    x.set(
      reduce
        ? to
        : withTiming(to, { duration: MOTION.highlight, easing: MOTION.glide }),
    );
  }, [current, width, reduce, x]);
  const highlight = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }],
  }));

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.frame, away]}
      onLayout={() =>
        // The screens leave this much room, so nothing hides under the pill.
        setHeight?.(TAB_HEIGHT + INSET * 2 + LIFT + insets.bottom)
      }
    >
      <Fade colors={colors} />
      <View
        pointerEvents="box-none"
        style={{ alignItems: "center", paddingBottom: insets.bottom + LIFT }}
      >
        <View
          accessibilityRole="tablist"
          style={[
            styles.pill,
            { backgroundColor: colors.pill, borderColor: colors.pillRing },
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.highlight,
              { width, backgroundColor: colors.primary },
              current < 0 && { opacity: 0 },
              highlight,
            ]}
          />
          {shown.map(({ place, route }, index) => {
            const focused = index === current;
            return (
              <NavTab
                key={route.key}
                place={place}
                focused={focused}
                width={width}
                badge={badges[place.name] ?? 0}
                colors={colors}
                reduce={reduce}
                onPress={() => {
                  const event = emitter.emit({
                    type: "tabPress",
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) {
                    navigateToTab(route.key);
                  }
                }}
                onLongPress={() =>
                  emitter.emit({ type: "tabLongPress", target: route.key })
                }
              />
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
}

function NavTab({
  place: { label, Icon },
  focused,
  width,
  badge,
  colors,
  reduce,
  onPress,
  onLongPress,
}: {
  place: Place;
  focused: boolean;
  width: number;
  badge: number;
  colors: NativeColors;
  reduce: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  // Leaving the highlight turns light at once; arriving waits for it to glide in.
  const lit = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    const to = focused ? 1 : 0;
    lit.set(
      reduce || !focused
        ? withTiming(to, { duration: reduce ? 0 : MOTION.fast })
        : withDelay(220, withTiming(to, { duration: MOTION.fast })),
    );
  }, [focused, reduce, lit]);
  const press = useSharedValue(1);

  const pressed = useAnimatedStyle(() => ({
    transform: [{ scale: press.get() }, { translateY: -2 * lit.get() }],
  }));
  const onLight = useAnimatedStyle(() => ({ opacity: 0.75 * (1 - lit.get()) }));
  const onHighlight = useAnimatedStyle(() => ({ opacity: lit.get() }));

  const waiting = badge > 99 ? "99+" : String(badge);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge > 0 ? `${label}, ${badge} waiting` : label}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        if (!reduce) press.set(withTiming(0.94, { duration: 90 }));
      }}
      onPressOut={() => {
        press.set(withSpring(1, { damping: 12, stiffness: 320, mass: 0.6 }));
      }}
      style={{ width, height: TAB_HEIGHT }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, pressed]}>
        {/* The same icon and label twice, light over the pill and dark over the
            highlight, crossfading as the highlight arrives. */}
        <Animated.View style={[styles.face, onLight]}>
          <Icon color={colors.onPill} size={22} />
          <Text style={[styles.label, { color: colors.onPill }]}>{label}</Text>
        </Animated.View>
        <Animated.View style={[styles.face, onHighlight]}>
          <Icon color={colors.onPrimary} size={22} />
          <Text style={[styles.label, { color: colors.onPrimary }]}>
            {label}
          </Text>
        </Animated.View>
        {badge > 0 && (
          <Animated.View
            entering={reduce ? undefined : ZoomIn.duration(MOTION.normal)}
            style={[
              styles.badge,
              { backgroundColor: colors.flax, borderColor: colors.pill },
            ]}
          >
            <Text style={styles.badgeText}>{waiting}</Text>
          </Animated.View>
        )}
      </Animated.View>
    </Pressable>
  );
}

/** The screen fades out just above the pill, so nothing runs into it edge to edge. */
function Fade({ colors }: { colors: NativeColors }) {
  return (
    <View pointerEvents="none" style={styles.fade}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="fade" x1="0" y1="1" x2="0" y2="0">
            <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
            <Stop offset="0.3" stopColor={colors.background} stopOpacity={1} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { position: "absolute", left: 0, right: 0, bottom: 0 },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 144 },
  pill: {
    flexDirection: "row",
    padding: INSET,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 14 },
    elevation: 14,
  },
  highlight: {
    position: "absolute",
    top: INSET,
    bottom: INSET,
    left: INSET,
    borderRadius: 999,
  },
  face: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  label: { fontFamily: "Onest_500Medium", fontSize: 12, lineHeight: 16 },
  badge: {
    position: "absolute",
    top: 4,
    right: 14,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontFamily: "Onest_700Bold",
    fontSize: 11,
    lineHeight: 14,
    color: "#000000",
  },
});
