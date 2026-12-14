
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  ImageBackground,
  Linking,
} from "react-native";

import { Link, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "../lib/session";

const COLORS = {
  navy: "#102A43",
  teal: "#0F766E",
  mint: "#CCFBF1",
  white: "#FFFFFF",
  text: "#243B53",
  muted: "#8293A5",
  border: "#E5EEEE",
};

const VENUE_BACKGROUND =
  "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1600&q=85";

export default function LoginScreen() {
  const { login } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert(
        "Missing Details",
        "Please enter your email address and password."
      );
      return;
    }

    try {
      setLoading(true);
      await login(email.trim().toLowerCase(), password);
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert(
        "Login Failed",
        error?.message || "Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  }

  async function openWebsite() {
    try {
      await Linking.openURL("https://venuecart.in");
    } catch {
      Alert.alert(
        "Unable to Open",
        "Please visit https://venuecart.in in your browser."
      );
    }
  }

  return (
    <ImageBackground
      source={{ uri: VENUE_BACKGROUND }}
      style={styles.background}
      resizeMode="cover"
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={COLORS.navy}
        translucent={false}
      />

      <View style={styles.overlay} />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.mainContent}>
            {/* Brand */}
            <View style={styles.header}>
              <View style={styles.logoBox}>
                <Ionicons
                  name="business"
                  size={32}
                  color={COLORS.white}
                />
                <View style={styles.logoDot} />
              </View>

              <Text style={styles.logo}>
                Venue<Text style={styles.logoHighlight}>cart</Text>
              </Text>

              <Text style={styles.tagline}>
                Celebrate beautifully. Book effortlessly.
              </Text>

              <View style={styles.headerBadge}>
                <Ionicons
                  name="sparkles"
                  size={13}
                  color={COLORS.mint}
                />
                <Text style={styles.headerBadgeText}>
                  YOUR CELEBRATION STARTS HERE
                </Text>
              </View>
            </View>

            {/* Login Card */}
            <View style={styles.card}>
              <View style={styles.cardTopRow}>
                <View>
                  <Text style={styles.welcome}>Welcome Back</Text>
                  <Text style={styles.description}>
                    Sign in to continue your journey.
                  </Text>
                </View>

                <View style={styles.welcomeIcon}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={23}
                    color={COLORS.teal}
                  />
                </View>
              </View>

              {/* Email */}
              <Text style={styles.label}>EMAIL ADDRESS</Text>

              <View style={styles.inputContainer}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={COLORS.teal}
                  style={styles.inputIcon}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Enter your email"
                  placeholderTextColor="#9AA8B5"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  value={email}
                  onChangeText={setEmail}
                  editable={!loading}
                  returnKeyType="next"
                />
              </View>

              {/* Password */}
              <Text style={styles.label}>PASSWORD</Text>

              <View style={styles.inputContainer}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={COLORS.teal}
                  style={styles.inputIcon}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor="#9AA8B5"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="current-password"
                  value={password}
                  onChangeText={setPassword}
                  editable={!loading}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />

                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                  activeOpacity={0.7}
                  accessibilityLabel={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={21}
                    color={COLORS.muted}
                  />
                </TouchableOpacity>
              </View>

              {/* Sign In */}
              <TouchableOpacity
                style={[
                  styles.loginButton,
                  loading && styles.disabledButton,
                ]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Text style={styles.loginButtonText}>Sign In</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={20}
                      color={COLORS.white}
                    />
                  </>
                )}
              </TouchableOpacity>

              {/* Website Button - Just Below Sign In */}
              <TouchableOpacity
                style={styles.websiteButton}
                onPress={openWebsite}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="globe-outline"
                  size={18}
                  color={COLORS.teal}
                />
                <Text style={styles.websiteText}>
                  Visit Our Website
                </Text>
                <Text style={styles.websiteUrl}>
                  venuecart.in
                </Text>
                <Ionicons
                  name="open-outline"
                  size={15}
                  color={COLORS.teal}
                />
              </TouchableOpacity>

              {/* Security Note */}
              <View style={styles.securityNote}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={16}
                  color={COLORS.teal}
                />
                <Text style={styles.securityText}>
                  Your account is protected and secure
                </Text>
              </View>

              {/* Divider */}
              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.orText}>NEW TO VENUECART?</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Register */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  Don't have an account?
                </Text>

                <Link href="/register" asChild>
                  <TouchableOpacity activeOpacity={0.7}>
                    <Text style={styles.registerLink}>
                      Create Account
                    </Text>
                  </TouchableOpacity>
                </Link>
              </View>
            </View>

            {/* Bottom Features */}
            <View style={styles.bottomSection}>
              <View style={styles.bottomFeature}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={COLORS.mint}
                />
                <Text style={styles.bottomFeatureText}>
                  Discover Venues
                </Text>
              </View>

              <View style={styles.featureSeparator} />

              <View style={styles.bottomFeature}>
                <Ionicons
                  name="calendar"
                  size={16}
                  color={COLORS.mint}
                />
                <Text style={styles.bottomFeatureText}>
                  Easy Booking
                </Text>
              </View>
            </View>

            <Text style={styles.copyright}>
              © Venuecart. All rights reserved.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: COLORS.navy,
  },

  keyboard: {
    flex: 1,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8, 31, 48, 0.78)",
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingTop: 35,
    paddingBottom: 35,
  },

  mainContent: {
    width: "100%",
    maxWidth: 470,
    alignSelf: "center",
  },

  header: {
    alignItems: "center",
    marginBottom: 28,
  },

  logoBox: {
    width: 65,
    height: 65,
    borderRadius: 21,
    backgroundColor: COLORS.teal,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.55)",
    elevation: 9,
    shadowColor: COLORS.teal,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },

  logoDot: {
    position: "absolute",
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#FBBF24",
    top: 9,
    right: 9,
    borderWidth: 2,
    borderColor: COLORS.teal,
  },

  logo: {
    fontSize: 37,
    fontWeight: "900",
    color: COLORS.white,
    letterSpacing: -1.5,
  },

  logoHighlight: {
    color: "#5EEAD4",
  },

  tagline: {
    color: "#D9E8ED",
    fontSize: 13,
    marginTop: 7,
    textAlign: "center",
    letterSpacing: 0.3,
  },

  headerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(15,118,110,0.35)",
    borderWidth: 1,
    borderColor: "rgba(153,246,228,0.35)",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 30,
    marginTop: 17,
  },

  headerBadgeText: {
    color: COLORS.mint,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },

  card: {
    backgroundColor: COLORS.white,
    padding: 25,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.8)",
    elevation: 14,
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 9 },
  },

  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 27,
  },

  welcome: {
    color: COLORS.navy,
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: -0.7,
  },

  description: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 7,
  },

  welcomeIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#E6FFFA",
    alignItems: "center",
    justifyContent: "center",
  },

  label: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 9,
  },

  inputContainer: {
    minHeight: 55,
    borderRadius: 13,
    backgroundColor: "#F7FAFA",
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    marginBottom: 21,
  },

  inputIcon: {
    marginRight: 11,
  },

  input: {
    flex: 1,
    height: 53,
    fontSize: 14,
    color: COLORS.navy,
  },

  eyeButton: {
    padding: 7,
    marginLeft: 5,
  },

  loginButton: {
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.teal,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 3,
    elevation: 5,
    shadowColor: COLORS.teal,
    shadowOpacity: 0.25,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 4 },
  },

  disabledButton: {
    opacity: 0.65,
  },

  loginButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 0.4,
  },

  websiteButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 14,
    marginBottom: 5,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: "#E6FFFA",
    borderWidth: 1,
    borderColor: "#99F6E4",
  },

  websiteText: {
    color: COLORS.teal,
    fontSize: 12,
    fontWeight: "800",
  },

  websiteUrl: {
    color: COLORS.teal,
    fontSize: 13,
    fontWeight: "900",
    textDecorationLine: "underline",
  },

  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 17,
  },

  securityText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "600",
  },

  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 24,
    gap: 10,
  },

  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },

  orText: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 5,
  },

  footerText: {
    color: COLORS.muted,
    fontSize: 13,
  },

  registerLink: {
    color: COLORS.teal,
    fontSize: 13,
    fontWeight: "900",
  },

  bottomSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 15,
    marginTop: 27,
  },

  bottomFeature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  bottomFeatureText: {
    color: "#E2F5F2",
    fontSize: 11,
    fontWeight: "700",
  },

  featureSeparator: {
    width: 1,
    height: 15,
    backgroundColor: "rgba(255,255,255,0.35)",
  },

  copyright: {
    color: "#C6D8DF",
    fontSize: 10,
    textAlign: "center",
    marginTop: 19,
  },
});
