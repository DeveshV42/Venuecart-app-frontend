
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "../../lib/session";
import { apiRequest } from "../../lib/api";

const C = {
  navy: "#102A43",
  teal: "#0F766E",
  background: "#F5F8F8",
  white: "#FFFFFF",
  text: "#243B53",
  muted: "#82919D",
  border: "#E5ECEB",
  mint: "#F0FDFA",
  red: "#DC2626",
};

type ProfileData = {
  name: string;
  email: string;
  phone: string;
  role: "customer" | "owner" | "admin";
};

export default function ProfileScreen() {
  const { user } = useSession();

  const [profile, setProfile] = useState<ProfileData>({
    name: user?.name || "Venuecart User",
    email: user?.email || "No email available",
    phone: "",
    role: user?.role || "customer",
  });

  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isOwner = profile.role === "owner";

  // Fetch profile from backend
  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
      setLoading(true);

      const response = await apiRequest("/profile");

      if (response.user) {
        const data = response.user;

        setProfile({
          name: data.name || user?.name || "Venuecart User",
          email: data.email || user?.email || "",
          phone: data.phone || "",
          role: data.role || user?.role || "customer",
        });

        setPhone(data.phone || "");
      }
    } catch (error: any) {
      Alert.alert(
        "Profile Error",
        error.message || "Unable to load profile"
      );
    } finally {
      setLoading(false);
    }
  }

  async function savePhone() {
    const cleanPhone = phone.trim();

    if (isOwner && !cleanPhone) {
      Alert.alert(
        "Mobile Number Required",
        "A valid mobile number is mandatory for all venue owners. Please save your 10-digit mobile number in your profile to accept or reject booking requests.."
      );
      return;
    }

    if (
      cleanPhone &&
      !/^[6-9]\d{9}$/.test(cleanPhone)
    ) {
      Alert.alert(
        "Invalid Number",
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    try {
      setSaving(true);

      const response = await apiRequest("/profile", {
        method: "PATCH",
        body: JSON.stringify({
          phone: cleanPhone,
        }),
      });

      if (response.user) {
        setProfile((previous) => ({
          ...previous,
          phone: response.user.phone || "",
        }));

        setPhone(response.user.phone || "");
      }

      Alert.alert(
        "Success",
        "Mobile number saved successfully."
      );
    } catch (error: any) {
      Alert.alert(
        "Unable to Save",
        error.message || "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  const name = profile.name;
  const email = profile.email;
  const role = profile.role;
  const initial = name.charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={C.navy}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={22}
              color={C.white}
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>My Profile</Text>

          <Text style={styles.headerSubtitle}>
            Your personal account information
          </Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <Text style={styles.name}>{name}</Text>
          <Text style={styles.email}>{email}</Text>

          <View style={styles.roleBadge}>
            <Ionicons
              name="shield-checkmark"
              size={14}
              color={C.teal}
            />
            <Text style={styles.roleText}>
              {role.toUpperCase()}
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator
              size="large"
              color={C.teal}
            />
            <Text style={styles.loadingText}>
              Loading profile...
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.sectionTitle}>
              Personal Information
            </Text>

            <View style={styles.infoCard}>
              <InfoRow
                icon="person-outline"
                label="Full Name"
                value={name}
              />

              <InfoRow
                icon="mail-outline"
                label="Email Address"
                value={email}
              />

              <InfoRow
                icon="shield-checkmark-outline"
                label="Account Type"
                value={
                  role.charAt(0).toUpperCase() +
                  role.slice(1)
                }
                last
              />
            </View>

            <Text style={styles.sectionTitle}>
              Contact Information
            </Text>

            <View style={styles.phoneCard}>
              <View style={styles.phoneHeading}>
                <View style={styles.phoneIcon}>
                  <Ionicons
                    name="call-outline"
                    size={21}
                    color={C.teal}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.phoneTitle}>
                    Mobile Number
                  </Text>

                  <Text style={styles.phoneSubtitle}>
                    {isOwner
                      ? "Required for venue owners"
                      : "Optional contact number"}
                  </Text>
                </View>

                {isOwner && (
                  <Text style={styles.required}>
                    REQUIRED
                  </Text>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.countryCode}>+91</Text>

                <TextInput
                  style={styles.phoneInput}
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor="#A0AEC0"
                  keyboardType="number-pad"
                  maxLength={10}
                  value={phone}
                  onChangeText={(value) =>
                    setPhone(value.replace(/\D/g, "").slice(0, 10))
                  }
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  saving && styles.disabledButton,
                ]}
                onPress={savePhone}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <>
                    <Ionicons
                      name="save-outline"
                      size={19}
                      color={C.white}
                    />
                    <Text style={styles.saveButtonText}>
                      Save Mobile Number
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {isOwner && !profile.phone && (
                <View style={styles.warning}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color="#B45309"
                  />
                  <Text style={styles.warningText}>
                    Please save your mobile number to complete
                    your owner profile.
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.note}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={C.teal}
              />

              <Text style={styles.noteText}>
                Your profile information is linked to your
                Venuecart account.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({
  icon,
  label,
  value,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !last && styles.infoBorder]}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={20} color={C.teal} />
      </View>

      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },

  header: {
    backgroundColor: C.navy,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 45,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 17,
  },

  headerTitle: {
    color: C.white,
    fontSize: 27,
    fontWeight: "800",
  },

  headerSubtitle: {
    color: "#C3D3DF",
    fontSize: 12,
    marginTop: 6,
  },

  profileCard: {
    backgroundColor: C.white,
    marginHorizontal: 19,
    marginTop: -24,
    borderRadius: 20,
    alignItems: "center",
    padding: 22,
    elevation: 3,
  },

  avatar: {
    width: 82,
    height: 82,
    borderRadius: 27,
    backgroundColor: C.teal,
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    color: C.white,
    fontSize: 36,
    fontWeight: "800",
  },

  name: {
    color: C.navy,
    fontSize: 21,
    fontWeight: "800",
    marginTop: 14,
  },

  email: {
    color: C.muted,
    fontSize: 12,
    marginTop: 6,
  },

  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.mint,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 12,
  },

  roleText: {
    color: C.teal,
    fontSize: 10,
    fontWeight: "800",
  },

  sectionTitle: {
    color: C.navy,
    fontSize: 18,
    fontWeight: "800",
    marginHorizontal: 21,
    marginTop: 28,
    marginBottom: 13,
  },

  infoCard: {
    backgroundColor: C.white,
    marginHorizontal: 19,
    borderRadius: 18,
    paddingHorizontal: 16,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 17,
  },

  infoBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 13,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    color: C.muted,
    fontSize: 11,
  },

  infoValue: {
    color: C.text,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 5,
  },

  phoneCard: {
    backgroundColor: C.white,
    marginHorizontal: 19,
    borderRadius: 18,
    padding: 17,
    elevation: 2,
  },

  phoneHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  phoneIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
  },

  phoneTitle: {
    color: C.navy,
    fontSize: 14,
    fontWeight: "800",
  },

  phoneSubtitle: {
    color: C.muted,
    fontSize: 11,
    marginTop: 4,
  },

  required: {
    color: C.red,
    fontSize: 9,
    fontWeight: "800",
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    marginTop: 19,
    paddingHorizontal: 14,
    height: 53,
  },

  countryCode: {
    color: C.navy,
    fontSize: 15,
    fontWeight: "800",
    paddingRight: 12,
    borderRightWidth: 1,
    borderRightColor: C.border,
  },

  phoneInput: {
    flex: 1,
    color: C.text,
    fontSize: 14,
    paddingLeft: 12,
    height: "100%",
  },

  saveButton: {
    backgroundColor: C.teal,
    height: 51,
    borderRadius: 12,
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },

  disabledButton: {
    opacity: 0.65,
  },

  saveButtonText: {
    color: C.white,
    fontSize: 14,
    fontWeight: "800",
  },

  warning: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFBEB",
    padding: 11,
    borderRadius: 10,
    marginTop: 13,
    gap: 8,
  },

  warningText: {
    color: "#92400E",
    fontSize: 11,
    flex: 1,
    lineHeight: 17,
  },

  note: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.mint,
    margin: 19,
    padding: 14,
    borderRadius: 13,
    gap: 9,
  },

  noteText: {
    color: C.teal,
    fontSize: 11,
    flex: 1,
    lineHeight: 17,
  },

  loader: {
    padding: 40,
    alignItems: "center",
  },

  loadingText: {
    color: C.muted,
    marginTop: 10,
    fontSize: 12,
  },
});
