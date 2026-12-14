
import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  StatusBar,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "../../lib/session";

const C = {
  navy: "#102A43",
  teal: "#0F766E",
  mint: "#F0FDFA",
  background: "#F5F8F8",
  white: "#FFFFFF",
  text: "#243B53",
  muted: "#82919D",
  border: "#E5ECEB",
  red: "#D64545",
  redBg: "#FDECEC",
};

export default function AccountScreen() {
  const { user, logout } = useSession();

  async function performLogout() {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      console.error("Logout failed:", error);

      if (Platform.OS === "web") {
        window.alert("Unable to logout. Please try again.");
      } else {
        Alert.alert("Error", "Unable to log out. Please try again.");
      }
    }
  }

  function handleLogout() {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        "Are you sure you want to logout from Venuecart?"
      );

      if (confirmed) {
        void performLogout();
      }

      return;
    }

    Alert.alert(
      "Logout",
      "Are you sure you want to logout from Venuecart?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: () => void performLogout(),
        },
      ]
    );
  }

  function handleMenuPress(title: string) {
    if (title === "My Profile") {
      router.push("/profile");
      return;
    }

    const message = `${title} section is not available yet.`;

    if (Platform.OS === "web") {
      window.alert(message);
    } else {
      Alert.alert(title, message);
    }
  }

  const name = user?.name || "Venuecart User";
  const email = user?.email || "No email available";
  const role = user?.role || "customer";
  const initial = name.charAt(0).toUpperCase() || "V";

  const menuItems = [
    {
      title: "My Profile",
      subtitle: "View and update your personal information",
      icon: "person-outline" as const,
      color: C.teal,
      background: "#E5F3F0",
    },
    {
      title: "Help & Support",
      subtitle: "Get assistance with Venuecart",
      icon: "headset-outline" as const,
      color: "#2878A8",
      background: "#EAF3FA",
    },
    {
      title: "Privacy Policy",
      subtitle: "Learn how your information is protected",
      icon: "shield-checkmark-outline" as const,
      color: "#B7791F",
      background: "#FFF4DF",
    },
  ];

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "left", "right"]}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={C.navy}
        translucent={false}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator
        bounces
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>VENUECART</Text>
            <Text style={styles.headerTitle}>My Account</Text>
            <Text style={styles.headerSubtitle}>
              Manage your account and preferences
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons
              name="person-circle-outline"
              size={29}
              color={C.white}
            />
          </View>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatar}>{initial}</Text>
              <View style={styles.onlineIndicator} />
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {name}
              </Text>

              <Text style={styles.profileEmail} numberOfLines={1}>
                {email}
              </Text>

              <View style={styles.roleBadge}>
                <Ionicons
                  name="shield-checkmark"
                  size={12}
                  color={C.teal}
                />
                <Text style={styles.roleText}>
                  {role.toUpperCase()}
                </Text>
              </View>
            </View>

            <Ionicons
              name="checkmark-circle"
              size={22}
              color={C.teal}
            />
          </View>

          <View style={styles.profileDivider} />

          <View style={styles.memberInfo}>
            <View style={styles.memberIcon}>
              <Ionicons
                name="heart-outline"
                size={17}
                color={C.teal}
              />
            </View>

            <Text style={styles.memberText}>
              Welcome to the Venuecart community
            </Text>
          </View>
        </View>

        {/* Account Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Account Settings</Text>
          <Text style={styles.sectionSubtitle}>
            Manage your account
          </Text>
        </View>

        <View style={styles.menuCard}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={item.title}
              style={[
                styles.menuItem,
                index !== menuItems.length - 1 && styles.menuBorder,
              ]}
              activeOpacity={0.75}
              onPress={() => handleMenuPress(item.title)}
            >
              <View
                style={[
                  styles.menuIcon,
                  { backgroundColor: item.background },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={21}
                  color={item.color}
                />
              </View>

              <View style={styles.menuTextContainer}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSubtitle}>
                  {item.subtitle}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={19}
                color="#AAB6BE"
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
          accessibilityRole="button"
        >
          <View style={styles.logoutIcon}>
            <Ionicons
              name="log-out-outline"
              size={21}
              color={C.red}
            />
          </View>

          <Text style={styles.logoutText}>Logout</Text>

          <View style={{ flex: 1 }} />

          <Ionicons
            name="chevron-forward"
            size={19}
            color={C.red}
          />
        </TouchableOpacity>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerLogo}>
            <Ionicons
              name="business"
              size={17}
              color={C.teal}
            />
          </View>

          <Text style={styles.footerBrand}>VENUECART</Text>
          <Text style={styles.version}>Version 1.0.0</Text>

          <Text style={styles.footerText}>
            Find your perfect venue. Create beautiful memories.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 35,
  },

  header: {
    backgroundColor: C.navy,
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 43,
    borderBottomLeftRadius: 27,
    borderBottomRightRadius: 27,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  eyebrow: {
    color: "#8DD5C9",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 7,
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

  headerIcon: {
    height: 53,
    width: 53,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  profileCard: {
    backgroundColor: C.white,
    marginHorizontal: 19,
    marginTop: -23,
    borderRadius: 20,
    padding: 18,
    elevation: 4,
    shadowColor: C.navy,
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },

  profileTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatarContainer: {
    position: "relative",
    marginRight: 14,
  },

  avatar: {
    width: 67,
    height: 67,
    borderRadius: 23,
    backgroundColor: C.teal,
    color: C.white,
    fontSize: 29,
    fontWeight: "800",
    textAlign: "center",
    textAlignVertical: "center",
    overflow: "hidden",
  },

  onlineIndicator: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#22C55E",
    borderWidth: 2,
    borderColor: C.white,
    bottom: 1,
    right: 1,
  },

  profileInfo: {
    flex: 1,
    paddingRight: 7,
  },

  profileName: {
    color: C.navy,
    fontSize: 18,
    fontWeight: "800",
  },

  profileEmail: {
    color: C.muted,
    fontSize: 11,
    marginTop: 5,
  },

  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: C.mint,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 9,
    gap: 5,
  },

  roleText: {
    color: C.teal,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.7,
  },

  profileDivider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 15,
  },

  memberInfo: {
    flexDirection: "row",
    alignItems: "center",
  },

  memberIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 9,
  },

  memberText: {
    color: C.muted,
    fontSize: 11,
    fontWeight: "600",
  },

  sectionHeader: {
    marginHorizontal: 21,
    marginTop: 27,
    marginBottom: 13,
  },

  sectionTitle: {
    color: C.navy,
    fontSize: 18,
    fontWeight: "800",
  },

  sectionSubtitle: {
    color: C.muted,
    fontSize: 11,
    marginTop: 4,
  },

  menuCard: {
    backgroundColor: C.white,
    marginHorizontal: 19,
    borderRadius: 18,
    paddingHorizontal: 15,
    elevation: 2,
    shadowColor: C.navy,
    shadowOpacity: 0.04,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
  },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },

  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  menuIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  menuTextContainer: {
    flex: 1,
  },

  menuTitle: {
    color: C.text,
    fontSize: 13,
    fontWeight: "800",
  },

  menuSubtitle: {
    color: C.muted,
    fontSize: 10,
    marginTop: 4,
  },

  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.white,
    marginHorizontal: 19,
    marginTop: 20,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#F5DADA",
  },

  logoutIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: C.redBg,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  logoutText: {
    color: C.red,
    fontSize: 14,
    fontWeight: "800",
  },

  footer: {
    alignItems: "center",
    marginTop: 28,
    paddingHorizontal: 15,
  },

  footerLogo: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: "#E5F3F0",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 7,
  },

  footerBrand: {
    color: C.navy,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 2,
  },

  version: {
    color: C.muted,
    fontSize: 10,
    marginTop: 5,
  },

  footerText: {
    color: C.muted,
    fontSize: 10,
    marginTop: 8,
    textAlign: "center",
  },
});
