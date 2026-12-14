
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
} from "react-native";

import { Link, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "../lib/session";

const COLORS = {
  navy: "#102A43",
  teal: "#0F766E",
  tealLight: "#14B8A6",
  mint: "#CCFBF1",
  white: "#FFFFFF",
  text: "#243B53",
  muted: "#8293A5",
  border: "#E5EEEE",
};

const VENUE_BACKGROUND =
  "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1600&q=85";

export default function RegisterScreen() {
  const { register } = useSession();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "owner">("customer");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert("Required", "Please complete all fields.");
      return;
    }

    if (name.trim().length < 2) {
      Alert.alert("Invalid Name", "Name must be at least 2 characters.");
      return;
    }

    if (password.length < 8) {
      Alert.alert("Weak Password", "Password must be at least 8 characters.");
      return;
    }

    if (password.length > 100) {
      Alert.alert("Password", "Password cannot exceed 100 characters.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      await register(
        name.trim(),
        normalizedEmail,
        password,
        role
      );

      Alert.alert(
        "Welcome to Venuecart!",
        "Your account has been created successfully."
      );

      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert(
        "Registration Failed",
        error?.message || "Unable to create account. Please try again."
      );
    } finally {
      setLoading(false);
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
            {/* Brand Header */}
            <View style={styles.header}>
              <View style={styles.logoBox}>
                <Ionicons
                  name="business"
                  size={31}
                  color={COLORS.white}
                />
                <View style={styles.logoDot} />
              </View>

              <Text style={styles.logo}>
                Venue<Text style={styles.logoHighlight}>cart</Text>
              </Text>

              <Text style={styles.tagline}>
                Your celebration journey starts here
              </Text>

              <View style={styles.headerBadge}>
                <Ionicons
                  name="sparkles"
                  size={13}
                  color={COLORS.mint}
                />
                <Text style={styles.headerBadgeText}>
                  JOIN THE VENUECART COMMUNITY
                </Text>
              </View>
            </View>

            {/* Registration Card */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.heading}>Create Account</Text>
                  <Text style={styles.subtitle}>
                    Let's get you started!
                  </Text>
                </View>

                <View style={styles.headingIcon}>
                  <Ionicons
                    name="person-add-outline"
                    size={23}
                    color={COLORS.teal}
                  />
                </View>
              </View>

              {/* Full Name */}
              <Text style={styles.label}>FULL NAME</Text>

              <View style={styles.inputContainer}>
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={COLORS.teal}
                  style={styles.inputIcon}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#9AA8B5"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={80}
                  editable={!loading}
                  returnKeyType="next"
                />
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
                  placeholder="Minimum 8 characters"
                  placeholderTextColor="#9AA8B5"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  value={password}
                  onChangeText={setPassword}
                  maxLength={100}
                  editable={!loading}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                />

                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={21}
                    color={COLORS.muted}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.passwordHint}>
                <Ionicons
                  name="information-circle-outline"
                  size={13}
                  color={COLORS.muted}
                />
                {" "}Use at least 8 characters for your password.
              </Text>

              {/* Role Selection */}
              <Text style={[styles.label, styles.roleLabel]}>
                I WANT TO JOIN AS
              </Text>

              <View style={styles.roles}>
                <TouchableOpacity
                  style={[
                    styles.roleCard,
                    role === "customer" && styles.selectedRole,
                  ]}
                  onPress={() => setRole("customer")}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.roleIcon,
                      role === "customer" && styles.selectedRoleIcon,
                    ]}
                  >
                    <Ionicons
                      name="heart-outline"
                      size={24}
                      color={
                        role === "customer" ? COLORS.white : COLORS.teal
                      }
                    />
                  </View>

                  <Text
                    style={[
                      styles.roleTitle,
                      role === "customer" && styles.selectedRoleText,
                    ]}
                  >
                    Customer
                  </Text>

                  <Text
                    style={[
                      styles.roleDescription,
                      role === "customer" && styles.selectedRoleSubtext,
                    ]}
                  >
                    Book venues
                  </Text>

                  {role === "customer" && (
                    <View style={styles.selectedCheck}>
                      <Ionicons
                        name="checkmark-circle"
                        size={19}
                        color={COLORS.white}
                      />
                    </View>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.roleCard,
                    role === "owner" && styles.selectedRole,
                  ]}
                  onPress={() => setRole("owner")}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.roleIcon,
                      role === "owner" && styles.selectedRoleIcon,
                    ]}
                  >
                    <Ionicons
                      name="business-outline"
                      size={24}
                      color={
                        role === "owner" ? COLORS.white : COLORS.teal
                      }
                    />
                  </View>

                  <Text
                    style={[
                      styles.roleTitle,
                      role === "owner" && styles.selectedRoleText,
                    ]}
                  >
                    Venue Owner
                  </Text>

                  <Text
                    style={[
                      styles.roleDescription,
                      role === "owner" && styles.selectedRoleSubtext,
                    ]}
                  >
                    List your venue
                  </Text>

                  {role === "owner" && (
                    <View style={styles.selectedCheck}>
                      <Ionicons
                        name="checkmark-circle"
                        size={19}
                        color={COLORS.white}
                      />
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              {/* Create Account */}
              <TouchableOpacity
                style={[
                  styles.button,
                  loading && styles.disabledButton,
                ]}
                onPress={handleRegister}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Text style={styles.buttonText}>
                      Create My Account
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={20}
                      color={COLORS.white}
                    />
                  </>
                )}
              </TouchableOpacity>

              {/* Security */}
              <View style={styles.securityNote}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={16}
                  color={COLORS.teal}
                />
                <Text style={styles.securityText}>
                  Your information is safe with us
                </Text>
              </View>

              {/* Login Link */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  Already have an account?
                </Text>

                <Link href="/login" asChild>
                  <TouchableOpacity activeOpacity={0.7}>
                    <Text style={styles.loginLink}>Sign In</Text>
                  </TouchableOpacity>
                </Link>
              </View>
            </View>

            {/* Bottom Features */}
            <View style={styles.bottomFeatures}>
              <View style={styles.feature}>
                <Ionicons
                  name="search-outline"
                  size={16}
                  color={COLORS.mint}
                />
                <Text style={styles.featureText}>Explore</Text>
              </View>

              <View style={styles.featureDivider} />

              <View style={styles.feature}>
                <Ionicons
                  name="calendar-outline"
                  size={16}
                  color={COLORS.mint}
                />
                <Text style={styles.featureText}>Book</Text>
              </View>

              <View style={styles.featureDivider} />

              <View style={styles.feature}>
                <Ionicons
                  name="gift-outline"
                  size={16}
                  color={COLORS.mint}
                />
                <Text style={styles.featureText}>Celebrate</Text>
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
    backgroundColor: "rgba(8, 31, 48, 0.79)",
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 35,
  },

  mainContent: {
    width: "100%",
    maxWidth: 470,
    alignSelf: "center",
  },

  header: {
    alignItems: "center",
    marginBottom: 25,
  },

  logoBox: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: COLORS.teal,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
    elevation: 8,
    shadowColor: COLORS.teal,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },

  logoDot: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FBBF24",
    top: 8,
    right: 8,
    borderWidth: 2,
    borderColor: COLORS.teal,
  },

  logo: {
    fontSize: 35,
    fontWeight: "900",
    color: COLORS.white,
    letterSpacing: -1.5,
  },

  logoHighlight: {
    color: "#5EEAD4",
  },

  tagline: {
    color: "#D9E8ED",
    fontSize: 12,
    marginTop: 6,
    textAlign: "center",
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
    marginTop: 14,
  },

  headerBadgeText: {
    color: COLORS.mint,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },

  card: {
    backgroundColor: COLORS.white,
    padding: 23,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.8)",
    elevation: 14,
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 9 },
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },

  heading: {
    color: COLORS.navy,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: -0.6,
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 6,
  },

  headingIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#E6FFFA",
    alignItems: "center",
    justifyContent: "center",
  },

  label: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 8,
  },

  inputContainer: {
    minHeight: 53,
    borderRadius: 13,
    backgroundColor: "#F7FAFA",
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    marginBottom: 17,
  },

  inputIcon: {
    marginRight: 10,
  },

  input: {
    flex: 1,
    height: 52,
    fontSize: 13,
    color: COLORS.navy,
    outlineStyle: "none" as any,
  },

  eyeButton: {
    padding: 7,
    marginLeft: 4,
  },

  passwordHint: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: -10,
    marginBottom: 17,
  },

  roleLabel: {
    marginBottom: 11,
  },

  roles: {
    flexDirection: "row",
    gap: 11,
    marginBottom: 22,
  },

  roleCard: {
    flex: 1,
    minHeight: 120,
    padding: 13,
    borderRadius: 15,
    backgroundColor: "#F7FAFA",
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },

  selectedRole: {
    backgroundColor: COLORS.teal,
    borderColor: COLORS.teal,
  },

  roleIcon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: "#E6FFFA",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },

  selectedRoleIcon: {
    backgroundColor: "rgba(255,255,255,0.18)",
  },

  roleTitle: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "900",
    textAlign: "center",
  },

  selectedRoleText: {
    color: COLORS.white,
  },

  roleDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
    textAlign: "center",
  },

  selectedRoleSubtext: {
    color: "#D5F5EF",
  },

  selectedCheck: {
    position: "absolute",
    top: 7,
    right: 7,
  },

  button: {
    height: 55,
    borderRadius: 14,
    backgroundColor: COLORS.teal,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 11,
    elevation: 5,
    shadowColor: COLORS.teal,
    shadowOpacity: 0.25,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 4 },
  },

  disabledButton: {
    opacity: 0.65,
  },

  buttonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.3,
  },

  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 16,
  },

  securityText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "600",
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 20,
  },

  footerText: {
    color: COLORS.muted,
    fontSize: 12,
  },

  loginLink: {
    color: COLORS.teal,
    fontSize: 13,
    fontWeight: "900",
  },

  bottomFeatures: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 13,
    marginTop: 24,
  },

  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  featureText: {
    color: "#E2F5F2",
    fontSize: 11,
    fontWeight: "700",
  },

  featureDivider: {
    width: 1,
    height: 14,
    backgroundColor: "rgba(255,255,255,0.35)",
  },

  copyright: {
    color: "#C6D8DF",
    fontSize: 10,
    textAlign: "center",
    marginTop: 17,
  },
});
