
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  Platform,
  type ColorValue,
} from "react-native";

import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type TabIconProps = {
  name: keyof typeof Ionicons.glyphMap;
  focused: boolean;
  color?: ColorValue | null;
};

function AnimatedTabIcon({
  name,
  focused,
  color,
}: TabIconProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!focused) {
      scale.stopAnimation();
      rotate.stopAnimation();
      scale.setValue(1);
      rotate.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 1.12,
            duration: 650,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(rotate, {
            toValue: 1,
            duration: 650,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 1,
            duration: 650,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(rotate, {
            toValue: 0,
            duration: 650,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [focused, scale, rotate]);

  const rotation = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "8deg"],
  });

  return (
    <Animated.View
      style={[
        styles.iconContainer,
        {
          transform: [{ scale }, { rotate: rotation }],
        },
      ]}
    >
      <Ionicons
        name={name}
        size={25}
        color={typeof color === "string" ? color : "#94A3B8"}
      />
    </Animated.View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  const bottomInset =
    Platform.OS === "android"
      ? Math.max(insets.bottom, 8)
      : insets.bottom;

  const tabBarHeight = 62 + bottomInset;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor: "#0F766E",
        tabBarInactiveTintColor: "#94A3B8",

        tabBarHideOnKeyboard: true,

        sceneStyle: {
          backgroundColor: "#F0F7F8",
        },

        tabBarStyle: {
          height: tabBarHeight,
          paddingTop: 8,
          paddingBottom: bottomInset,
          backgroundColor: "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: "#DCE9E9",
          elevation: 12,
          shadowColor: "#102A43",
          shadowOpacity: 0.08,
          shadowRadius: 10,
          shadowOffset: {
            width: 0,
            height: -4,
          },
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
          marginTop: 3,
        },

        tabBarItemStyle: {
          paddingVertical: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Explore",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name={focused ? "business" : "business-outline"}
              color={color}
              focused={focused}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="bookings"
        options={{
          title: "Bookings",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name={focused ? "ticket" : "ticket-outline"}
              color={color}
              focused={focused}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name={
                focused
                  ? "person-circle"
                  : "person-circle-outline"
              }
              color={color}
              focused={focused}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
});
