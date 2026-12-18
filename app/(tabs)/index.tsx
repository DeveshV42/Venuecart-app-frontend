
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Image,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../../lib/api";
import { useSession } from "../../lib/session";
import { connectSocket } from "../../lib/socket";

type Venue = {
  _id: string;
  name: string;
  city?: string;
  address?: string;
  price?: number;
  pricePerEvent?: number;
  description?: string;
  capacity?: number;
  images?: any[];
  status?: "pending" | "approved" | "rejected";
  rejectionReason?: string;
};

type ChatMessage = {
  id: string;
  text: string;
  sender: "user" | "assistant";
};

const C = {
  navy: "#102A43",
  navyLight: "#243B53",
  teal: "#0F766E",
  tealDark: "#115E59",
  tealLight: "#DDF7F2",
  mint: "#F0FDFA",
  blue: "#3988B9",
  amber: "#D99116",
  green: "#16845B",
  red: "#D94B58",
  bg: "#F0F7F8",
  white: "#FFFFFF",
  text: "#243B53",
  muted: "#8293A5",
  border: "#DCE9E9",
};

function AnimatedIcon({
  name,
  color = C.teal,
  size = 24,
}: {
  name: React.ComponentProps<typeof Ionicons>["name"];
  color?: string;
  size?: number;
}) {
  return <Ionicons name={name} size={size} color={color} />;
}

function AccentOrb({
  color,
  size = 100,
  style,
}: {
  color: string;
  size?: number;
  style?: any;
}) {
  return (
    <View
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: 0.18,
        },
        style,
      ]}
    />
  );
}

export default function HomeScreen() {
  const { user } = useSession();

  const [venues, setVenues] = useState<Venue[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [assistantVisible, setAssistantVisible] = useState(false);
  const [chatInput, setChatInput] = useState("");

  const requestRef = useRef(false);
  const pendingRefreshRef = useRef(false);
  const mountedRef = useRef(true);
  const hasLoadedRef = useRef(false);

  const currentRoleRef = useRef<
    "customer" | "owner" | "admin" | undefined
  >(user?.role || undefined);

  const loadVenuesRef = useRef<
    (role: string, refresh?: boolean) => Promise<void>
  >(async () => {});

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text:
        "Hi! Welcome to Venuecart. 👋\n\n" +
        "I'm your Venuecart Help Assistant. Ask me about bookings, adding a venue, approvals or your account.",
    },
  ]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const getVenueList = (data: any): Venue[] => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.venues)) return data.venues;
    if (Array.isArray(data?.data)) return data.data;
    return [];
  };

  const removeDuplicateVenues = (list: Venue[]): Venue[] => {
    const unique = new Map<string, Venue>();

    list.forEach((venue) => {
      if (!venue?._id) return;

      if (!unique.has(String(venue._id))) {
        unique.set(String(venue._id), venue);
      }
    });

    return Array.from(unique.values());
  };

  // No time-based cache. Every requested refresh fetches the latest API data.
  const loadVenues = useCallback(
    async (role: string, refresh = false) => {
      if (role !== "owner" && role !== "customer") {
        if (mountedRef.current) setLoading(false);
        return;
      }

      // If a request is already running, queue one more refresh.
      if (requestRef.current) {
        if (refresh) pendingRefreshRef.current = true;
        return;
      }

      requestRef.current = true;

      if (refresh) {
        if (mountedRef.current) setRefreshing(true);
      } else if (!hasLoadedRef.current) {
        if (mountedRef.current) setLoading(true);
      }

      try {
        const endpoint =
          role === "owner" ? "/venues/mine" : "/venues";

        const data = await apiRequest(endpoint);
        const list = removeDuplicateVenues(getVenueList(data));

        if (mountedRef.current) {
          setVenues(list);
          hasLoadedRef.current = true;
        }

        console.log(
          `${role.toUpperCase()} VENUES UPDATED:`,
          list.length
        );
      } catch (error: any) {
        console.error(`${role.toUpperCase()} VENUES ERROR:`, error);

        if (mountedRef.current) {
          Alert.alert(
            "Unable to load venues",
            error?.message || "Please try again."
          );
        }
      } finally {
        requestRef.current = false;

        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }

        // Do not lose a realtime event received during an API request.
        if (pendingRefreshRef.current) {
          pendingRefreshRef.current = false;

          if (mountedRef.current) {
            void loadVenuesRef.current(role, true);
          }
        }
      }
    },
    []
  );

  loadVenuesRef.current = loadVenues;

  const loadOwnerVenues = useCallback(
    (refresh = false) => loadVenues("owner", refresh),
    [loadVenues]
  );

  const loadPublicVenues = useCallback(
    (refresh = false) => loadVenues("customer", refresh),
    [loadVenues]
  );

  // Fetch latest venues whenever this screen comes into focus.
  useFocusEffect(
    useCallback(() => {
      const role = user?.role || "";

      if (currentRoleRef.current !== role) {
        currentRoleRef.current =
          role === "customer" || role === "owner" || role === "admin"
            ? role
            : undefined;

        hasLoadedRef.current = false;
        pendingRefreshRef.current = false;
        setVenues([]);
      }

      if (role === "owner") {
        void loadOwnerVenues(true);
      } else if (role === "customer") {
        void loadPublicVenues(true);
      } else {
        setLoading(false);
      }
    }, [user?.role, loadOwnerVenues, loadPublicVenues])
  );

  // Realtime venue updates through Socket.IO.
  useEffect(() => {
    let active = true;
    let attachedSocket: Awaited<
      ReturnType<typeof connectSocket>
    > = null;

    const role = user?.role;

    if (role !== "owner" && role !== "customer") {
      return;
    }

    const refreshVenues = () => {
      if (!active || !mountedRef.current) return;

      if (role === "owner") {
        void loadOwnerVenues(true);
      } else {
        void loadPublicVenues(true);
      }
    };

    const handleVenueEvent = (data: any) => {
      console.log("VENUE REALTIME EVENT:", data);
      refreshVenues();
    };

    const setupSocket = async () => {
      try {
        const connectedSocket = await connectSocket();

        if (!active || !connectedSocket) return;

        attachedSocket = connectedSocket;

        connectedSocket.on("connect", refreshVenues);
        connectedSocket.on("venue:created", handleVenueEvent);
        connectedSocket.on("venue:updated", handleVenueEvent);
        connectedSocket.on("venue:approved", handleVenueEvent);
        connectedSocket.on("venue:rejected", handleVenueEvent);
        connectedSocket.on("venue:deleted", handleVenueEvent);

        if (connectedSocket.connected) {
          refreshVenues();
        }
      } catch (error: any) {
        console.error(
          "Venue realtime setup failed:",
          error?.message || error
        );
      }
    };

    void setupSocket();

    return () => {
      active = false;

      if (attachedSocket) {
        attachedSocket.off("connect", refreshVenues);
        attachedSocket.off("venue:created", handleVenueEvent);
        attachedSocket.off("venue:updated", handleVenueEvent);
        attachedSocket.off("venue:approved", handleVenueEvent);
        attachedSocket.off("venue:rejected", handleVenueEvent);
        attachedSocket.off("venue:deleted", handleVenueEvent);
      }
    };
  }, [user?.role, loadOwnerVenues, loadPublicVenues]);

  const filteredVenues = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return venues;

    return venues.filter((venue) => {
      const name = venue.name?.toLowerCase() || "";
      const city = venue.city?.toLowerCase() || "";
      const address = venue.address?.toLowerCase() || "";

      return (
        name.includes(query) ||
        city.includes(query) ||
        address.includes(query)
      );
    });
  }, [venues, search]);

  const formatPrice = (price?: number) =>
    Number(price ?? 0).toLocaleString("en-IN");

  const getImageUrl = (image: any): string | null => {
    if (typeof image === "string") return image;

    return (
      image?.url ||
      image?.uri ||
      image?.secure_url ||
      null
    );
  };

  const statusStyle = (status?: string) => {
    if (status === "approved") return styles.approvedBadge;
    if (status === "rejected") return styles.rejectedBadge;
    return styles.pendingBadge;
  };

  const statusTextStyle = (status?: string) => {
    if (status === "approved") return styles.approvedText;
    if (status === "rejected") return styles.rejectedText;
    return styles.pendingText;
  };

  const getAssistantReply = (question: string): string => {
    const q = question.toLowerCase();

    if (
      q.includes("add venue") ||
      q.includes("create venue") ||
      q.includes("list venue")
    ) {
      return (
        "To add your venue:\n\n" +
        "1. Open your Owner Dashboard.\n" +
        "2. Tap '+ Add New Venue'.\n" +
        "3. Enter venue name, location, price and capacity.\n" +
        "4. Submit your venue.\n\n" +
        "Your venue will be sent for admin approval."
      );
    }

    if (
      q.includes("pending") ||
      q.includes("approval") ||
      q.includes("approve")
    ) {
      return "Your venue is initially marked as Pending. The admin reviews it and can approve or reject it. Once approved, it becomes visible to customers.";
    }

    if (q.includes("booking") || q.includes("book")) {
      return "To book a venue, open Explore, select an approved venue, view its details and use the booking option. You can check your bookings in the Bookings tab.";
    }

    if (q.includes("payment") || q.includes("razorpay")) {
      return "Razorpay payment functionality must be configured before live transactions can be processed.";
    }

    if (
      q.includes("account") ||
      q.includes("profile") ||
      q.includes("logout")
    ) {
      return "Open the Account tab to view your account details and access account options.";
    }

    if (q.includes("duplicate") || q.includes("repeated")) {
      return "Venuecart automatically updates venue listings when realtime updates are received. You can also pull down to refresh manually.";
    }

    if (
      q.includes("contact") ||
      q.includes("help") ||
      q.includes("support")
    ) {
      return "I'm here to help with basic Venuecart questions. Contact the Venuecart support team when support contact details are configured.";
    }

    return "I can help with adding venues, venue approval, bookings, payments and account questions. Try asking me one of these questions!";
  };

  const sendMessage = (questionText?: string) => {
    const question = (questionText ?? chatInput).trim();

    if (!question) return;

    const time = Date.now();

    setMessages((previous) => [
      ...previous,
      {
        id: `${time}-user`,
        sender: "user",
        text: question,
      },
      {
        id: `${time}-assistant`,
        sender: "assistant",
        text: getAssistantReply(question),
      },
    ]);

    setChatInput("");
  };

  const renderAssistant = () => (
    <>
      <View style={styles.aiButtonOuter}>
        <TouchableOpacity
          style={styles.aiFloatingButton}
          activeOpacity={0.85}
          onPress={() => setAssistantVisible(true)}
        >
          <Ionicons name="sparkles" size={27} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <Modal
        visible={assistantVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAssistantVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackground}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.chatContainer}>
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderDecor} />

              <View style={styles.chatHeaderLeft}>
                <View style={styles.chatAvatar}>
                  <AnimatedIcon
                    name="sparkles"
                    color="#FFFFFF"
                    size={23}
                  />
                </View>

                <View>
                  <Text style={styles.chatTitle}>Venuecart AI</Text>
                  <Text style={styles.chatSubtitle}>
                    ● Online · Ready to help
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setAssistantVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={23} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.chatMessages}
              contentContainerStyle={styles.chatMessagesContent}
              keyboardShouldPersistTaps="handled"
            >
              {messages.map((message) => (
                <View
                  key={message.id}
                  style={[
                    styles.messageBubble,
                    message.sender === "user"
                      ? styles.userMessage
                      : styles.assistantMessage,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      message.sender === "user" &&
                        styles.userMessageText,
                    ]}
                  >
                    {message.text}
                  </Text>
                </View>
              ))}

              <Text style={styles.quickQuestionLabel}>
                SUGGESTED QUESTIONS
              </Text>

              {[
                "How do I add a venue?",
                "How does venue approval work?",
                "How can I book a venue?",
              ].map((question) => (
                <TouchableOpacity
                  key={question}
                  style={styles.quickQuestion}
                  onPress={() => sendMessage(question)}
                >
                  <Text style={styles.quickQuestionText}>
                    {question}
                  </Text>
                  <Ionicons
                    name="arrow-forward-circle"
                    size={21}
                    color={C.teal}
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.chatInputRow}>
              <TextInput
                style={styles.chatInput}
                placeholder="Ask Venuecart AI..."
                placeholderTextColor="#999"
                value={chatInput}
                onChangeText={setChatInput}
                onSubmitEditing={() => sendMessage()}
                returnKeyType="send"
              />

              <TouchableOpacity
                style={styles.sendButton}
                onPress={() => sendMessage()}
              >
                <Ionicons name="send" size={19} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );

  const renderHeader = (
    heading: string,
    subtitle: string,
    icon: any
  ) => (
    <View style={styles.topHeader}>
      <View style={styles.headerTextContainer}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Ionicons name="diamond" size={13} color="#FFFFFF" />
          </View>

          <Text style={styles.brand}>VENUECART</Text>
        </View>

        <Text style={styles.pageHeading}>{heading}</Text>
        <Text style={styles.mutedText}>{subtitle}</Text>
      </View>

      <View style={styles.headerIcon}>
        <AnimatedIcon name={icon} size={25} color={C.teal} />
      </View>
    </View>
  );

  const renderHero = (
    eyebrow: string,
    title: string,
    description: string,
    action?: React.ReactNode
  ) => (
    <View style={styles.heroCard}>
      <AccentOrb
        color="#2DD4BF"
        size={125}
        style={{ right: -32, top: -45 }}
      />
      <AccentOrb
        color="#60A5FA"
        size={90}
        style={{ right: 55, bottom: -48 }}
      />

      <View style={styles.heroSparkle}>
        <Ionicons name="sparkles" size={17} color="#FFFFFF" />
      </View>

      <Text style={styles.welcomeEyebrow}>{eyebrow}</Text>
      <Text style={styles.welcomeTitle}>{title}</Text>
      <Text style={styles.welcomeDescription}>
        {description}
      </Text>

      {action}

      <View style={styles.heroDecoration}>
        <Ionicons
          name="calendar"
          size={27}
          color="rgba(255,255,255,0.18)"
        />
        <Ionicons
          name="heart"
          size={19}
          color="rgba(255,255,255,0.25)"
        />
        <Ionicons
          name="sparkles"
          size={22}
          color="rgba(255,255,255,0.35)"
        />
      </View>
    </View>
  );

  const renderLoading = (message: string) => (
    <View style={styles.loadingBox}>
      <ActivityIndicator size="large" color={C.teal} />
      <Text style={styles.mutedText}>{message}</Text>
    </View>
  );

  const renderEmpty = (
    title: string,
    description: string,
    icon: any,
    action?: React.ReactNode
  ) => (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={34} color={C.teal} />
      </View>

      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>

      {action}
    </View>
  );

  // ---------------- ADMIN DASHBOARD ----------------
  if (user?.role === "admin") {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />

        <ScrollView
          contentContainerStyle={styles.pageContent}
          showsVerticalScrollIndicator={false}
        >
          {renderHeader(
            "Admin Dashboard",
            `Welcome back, ${user.name || "Admin"}`,
            "shield-checkmark-outline"
          )}

          {renderHero(
            "ADMIN CONTROL CENTER",
            "Everything under control.",
            "Manage your platform, users and venue submissions from one place."
          )}

          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>
              Platform Management
            </Text>
            <Text style={styles.sectionCaption}>QUICK ACCESS</Text>
          </View>

          <TouchableOpacity
            style={styles.managementCard}
            activeOpacity={0.85}
            onPress={() => router.push("/admin/database")}
          >
            <View
              style={[
                styles.managementIcon,
                { backgroundColor: "#FFF4E5" },
              ]}
            >
              <AnimatedIcon
                name="server"
                color={C.amber}
                size={27}
              />
            </View>

            <View style={styles.managementText}>
              <Text style={styles.managementTitle}>
                Database Management
              </Text>
              <Text style={styles.managementDescription}>
                View and manage Users, Venues and Bookings
              </Text>
            </View>

            <View style={styles.arrowCircle}>
              <Ionicons
                name="arrow-forward"
                size={17}
                color={C.teal}
              />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.managementCard}
            activeOpacity={0.85}
            onPress={() => router.push("/admin/venues")}
          >
            <View
              style={[styles.managementIcon, styles.blueIcon]}
            >
              <AnimatedIcon
                name="business"
                color={C.blue}
                size={27}
              />
            </View>

            <View style={styles.managementText}>
              <Text style={styles.managementTitle}>
                Manage Venues
              </Text>
              <Text style={styles.managementDescription}>
                Review, approve or reject venues
              </Text>
            </View>

            <View style={styles.arrowCircle}>
              <Ionicons
                name="arrow-forward"
                size={17}
                color={C.teal}
              />
            </View>
          </TouchableOpacity>

          <View style={styles.adminInfoCard}>
            <Ionicons
              name="shield-checkmark"
              size={21}
              color={C.green}
            />
            <Text style={styles.adminInfoText}>
              Your platform control center is ready.
            </Text>
          </View>
        </ScrollView>

        {renderAssistant()}
      </View>
    );
  }

  // ---------------- OWNER DASHBOARD ----------------
  if (user?.role === "owner") {
    const ownerHeader = (
      <View>
        {renderHeader(
          "Owner Dashboard",
          `Welcome back, ${user.name || "Owner"}`,
          "business"
        )}

        {renderHero(
          "YOUR BUSINESS SPACE",
          "Grow your venue business.",
          "Showcase your property, manage listings and reach more customers.",
          <TouchableOpacity
            style={styles.heroButton}
            activeOpacity={0.85}
            onPress={() => router.push("/venue/new")}
          >
            <Ionicons
              name="add-circle"
              size={20}
              color={C.teal}
            />
            <Text style={styles.heroButtonText}>
              Add New Venue
            </Text>
            <Ionicons
              name="arrow-forward"
              size={16}
              color={C.teal}
            />
          </TouchableOpacity>
        )}

        <View style={styles.sectionHeadingRow}>
          <Text style={styles.sectionTitle}>Your Venues</Text>

          <View style={styles.countPill}>
            <Text style={styles.countPillText}>
              {venues.length} listings
            </Text>
          </View>
        </View>
      </View>
    );

    const renderOwnerVenue = ({ item: venue }: { item: Venue }) => {
      const coverImage = getImageUrl(venue.images?.[0]);

      return (
        <View style={styles.ownerVenueCard}>
          <View style={styles.ownerCoverWrap}>
            {coverImage ? (
              <Image
                source={{ uri: coverImage }}
                style={styles.ownerCoverImage}
                resizeMode="cover"
                onError={() =>
                  console.log(
                    "VENUE IMAGE LOAD FAILED:",
                    coverImage
                  )
                }
              />
            ) : (
              <View style={styles.imageFallback}>
                <Ionicons
                  name="business"
                  size={48}
                  color={C.teal}
                />
                <Text style={styles.fallbackText}>
                  Venue photo not added
                </Text>
              </View>
            )}

            <View style={styles.photoPill}>
              <Ionicons
                name="images-outline"
                size={13}
                color="#FFFFFF"
              />
              <Text style={styles.photoPillText}>
                {venue.images?.length || 0} photos
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                statusStyle(venue.status),
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  statusTextStyle(venue.status),
                ]}
              >
                {(venue.status || "pending").toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.ownerVenueContent}>
            <Text style={styles.ownerVenueName}>
              {venue.name}
            </Text>

            <View style={styles.locationRow}>
              <Ionicons
                name="location"
                size={16}
                color={C.teal}
              />
              <Text style={styles.venueLocation}>
                {venue.city ||
                  venue.address ||
                  "Location not added"}
              </Text>
            </View>

            {venue.address &&
            venue.city &&
            venue.address !== venue.city ? (
              <Text style={styles.fullAddress}>
                {venue.address}
              </Text>
            ) : null}

            <View style={styles.ownerMetricRow}>
              <View style={styles.ownerMetricCard}>
                <View style={styles.metricIcon}>
                  <Ionicons
                    name="pricetag"
                    size={18}
                    color={C.teal}
                  />
                </View>

                <Text style={styles.detailLabel}>
                  STARTING PRICE
                </Text>

                <Text style={styles.ownerMetricPrice}>
                  ₹
                  {formatPrice(
                    venue.pricePerEvent ?? venue.price
                  )}
                </Text>

                <Text style={styles.metricFootnote}>
                  Per event
                </Text>
              </View>

              <View
                style={[
                  styles.ownerMetricCard,
                  styles.capacityCard,
                ]}
              >
                <View
                  style={[
                    styles.metricIcon,
                    styles.capacityIcon,
                  ]}
                >
                  <Ionicons
                    name="people"
                    size={18}
                    color={C.blue}
                  />
                </View>

                <Text style={styles.detailLabel}>
                  GUEST CAPACITY
                </Text>

                <Text style={styles.ownerMetricValue}>
                  {venue.capacity ?? "—"}
                </Text>

                <Text style={styles.metricFootnote}>
                  Guests
                </Text>
              </View>
            </View>

            {venue.description ? (
              <View style={styles.descriptionPanel}>
                <Text style={styles.descriptionHeading}>
                  ABOUT THIS VENUE
                </Text>
                <Text style={styles.venueDescription}>
                  {venue.description}
                </Text>
              </View>
            ) : null}

            {venue.status === "rejected" &&
            venue.rejectionReason ? (
              <View style={styles.rejectionBox}>
                <Ionicons
                  name="alert-circle"
                  size={18}
                  color={C.red}
                />
                <Text style={styles.rejectionText}>
                  {venue.rejectionReason}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      );
    };

    return (
      <View style={styles.container}>
        <StatusBar style="dark" />

        <FlatList
          data={venues}
          renderItem={renderOwnerVenue}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={ownerHeader}
          ListEmptyComponent={
            loading
              ? renderLoading("Loading your venues...")
              : renderEmpty(
                  "No venues yet",
                  "Add your first venue and start showcasing your business.",
                  "business-outline",
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => router.push("/venue/new")}
                  >
                    <Ionicons
                      name="add"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.primaryButtonText}>
                      Add Your First Venue
                    </Text>
                  </TouchableOpacity>
                )
          }
          contentContainerStyle={styles.pageContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadOwnerVenues(true)}
              colors={[C.teal]}
              tintColor={C.teal}
            />
          }
          initialNumToRender={2}
          maxToRenderPerBatch={3}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
        />

        {renderAssistant()}
      </View>
    );
  }

  // ---------------- CUSTOMER DASHBOARD ----------------
  const customerHeader = (
    <View>
      {renderHeader(
        "Explore Venues",
        `Welcome, ${user?.name || "Guest"}`,
        "compass"
      )}

      {renderHero(
        "MAKE EVERY MOMENT SPECIAL",
        "Find your perfect event space.",
        "Discover beautiful venues for weddings, celebrations and special occasions."
      )}

      <View style={styles.discoverHeading}>
        <View>
          <Text style={styles.sectionTitle}>
            Discover Venues
          </Text>
          <Text style={styles.sectionSubtext}>
            Find a place for your next celebration
          </Text>
        </View>

        <View style={styles.discoverIcon}>
          <Ionicons
            name="sparkles"
            size={20}
            color={C.amber}
          />
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={21}
          color={C.teal}
        />

        <TextInput
          style={styles.searchInput}
          placeholder="Search venues or cities..."
          placeholderTextColor="#999DA5"
          value={search}
          onChangeText={setSearch}
        />

        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons
              name="close-circle"
              size={19}
              color={C.muted}
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderCustomerVenue = ({
    item: venue,
  }: {
    item: Venue;
  }) => {
    const coverImage = getImageUrl(venue.images?.[0]);

    return (
      <TouchableOpacity
        style={styles.customerVenueCard}
        activeOpacity={0.9}
        onPress={() =>
          router.push({
            pathname: "/venue/[id]",
            params: { id: venue._id },
          })
        }
      >
        <View style={styles.customerImageWrap}>
          {coverImage ? (
            <Image
              source={{ uri: coverImage }}
              style={styles.customerLargeImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imageFallback}>
              <Ionicons
                name="business-outline"
                size={48}
                color={C.teal}
              />
              <Text style={styles.fallbackText}>
                Venue photo coming soon
              </Text>
            </View>
          )}

          <View style={styles.photoPill}>
            <Ionicons
              name="images-outline"
              size={13}
              color="#FFFFFF"
            />
            <Text style={styles.photoPillText}>
              {venue.images?.length || 0} photos
            </Text>
          </View>

          <View style={styles.imageSparkle}>
            <Ionicons
              name="sparkles"
              size={17}
              color="#FFFFFF"
            />
          </View>
        </View>

        <View style={styles.customerCardContent}>
          <Text style={styles.customerVenueName}>
            {venue.name}
          </Text>

          <View style={styles.locationRow}>
            <Ionicons
              name="location"
              size={15}
              color={C.teal}
            />
            <Text style={styles.venueLocation}>
              {venue.city ||
                venue.address ||
                "Location not available"}
            </Text>
          </View>

          {venue.description ? (
            <Text
              style={styles.customerDescription}
              numberOfLines={2}
            >
              {venue.description}
            </Text>
          ) : null}

          <View style={styles.customerBottomRow}>
            <View style={styles.customerMetric}>
              <Text style={styles.detailLabel}>
                STARTING PRICE
              </Text>
              <Text style={styles.customerPrice}>
                ₹
                {formatPrice(
                  venue.pricePerEvent ?? venue.price
                )}
              </Text>
            </View>

            <View style={styles.customerMetric}>
              <Text style={styles.detailLabel}>CAPACITY</Text>
              <Text style={styles.customerCapacity}>
                {venue.capacity ?? "—"} guests
              </Text>
            </View>

            <View style={styles.viewDetailsPill}>
              <Text style={styles.viewDetailsText}>
                Explore
              </Text>
              <Ionicons
                name="arrow-forward"
                size={14}
                color="#FFFFFF"
              />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <FlatList
        data={filteredVenues}
        renderItem={renderCustomerVenue}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={customerHeader}
        ListEmptyComponent={
          loading
            ? renderLoading("Finding beautiful venues...")
            : renderEmpty(
                "No venues found",
                "Try another venue name or city to discover more places.",
                "search-outline"
              )
        }
        contentContainerStyle={styles.pageContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadPublicVenues(true)}
            colors={[C.teal]}
            tintColor={C.teal}
          />
        }
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        keyboardShouldPersistTaps="handled"
      />

      {renderAssistant()}
    </View>
  );
}

// ---------------- STYLES ----------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  pageContent: {
    padding: 18,
    paddingBottom: 35,
    flexGrow: 1,
  },
  topHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 23,
  },
  headerTextContainer: {
    flex: 1,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 8,
  },
  brandMark: {
    width: 21,
    height: 21,
    borderRadius: 7,
    backgroundColor: C.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 2.3,
    color: C.teal,
  },
  pageHeading: {
    fontSize: 25,
    fontWeight: "900",
    color: C.navy,
  },
  mutedText: {
    fontSize: 12,
    color: C.muted,
    marginTop: 6,
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D3EEE9",
    marginLeft: 12,
  },
  heroCard: {
    backgroundColor: C.navy,
    borderRadius: 25,
    padding: 22,
    marginBottom: 27,
    overflow: "hidden",
    minHeight: 220,
  },
  heroSparkle: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  welcomeEyebrow: {
    color: "#9DE5D9",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginBottom: 11,
  },
  welcomeTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 31,
    maxWidth: "90%",
  },
  welcomeDescription: {
    color: "#D5E4EC",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 9,
    maxWidth: "95%",
  },
  heroDecoration: {
    position: "absolute",
    right: 19,
    bottom: 19,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  heroButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 13,
    gap: 9,
    marginTop: 18,
  },
  heroButtonText: {
    color: C.teal,
    fontWeight: "900",
    fontSize: 12,
  },
  sectionHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sectionTitle: {
    color: C.navy,
    fontSize: 18,
    fontWeight: "900",
  },
  sectionCaption: {
    color: C.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  countPill: {
    backgroundColor: C.mint,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },
  countPillText: {
    color: C.teal,
    fontSize: 11,
    fontWeight: "800",
  },
  managementCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.white,
    borderRadius: 19,
    padding: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 3,
    shadowColor: C.navy,
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  managementIcon: {
    width: 53,
    height: 53,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
    backgroundColor: C.mint,
  },
  blueIcon: {
    backgroundColor: "#EAF5FF",
  },
  managementText: {
    flex: 1,
  },
  managementTitle: {
    color: C.navy,
    fontSize: 15,
    fontWeight: "900",
  },
  managementDescription: {
    color: C.muted,
    fontSize: 11,
    marginTop: 5,
  },
  arrowCircle: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: C.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  adminInfoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#E8F8F1",
    padding: 15,
    borderRadius: 15,
    marginTop: 10,
  },
  adminInfoText: {
    color: "#237D5B",
    fontSize: 12,
    fontWeight: "700",
  },
  ownerVenueCard: {
    backgroundColor: C.white,
    borderRadius: 23,
    padding: 11,
    marginBottom: 19,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
    elevation: 3,
    shadowColor: C.navy,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  ownerCoverWrap: {
    width: "100%",
    height: 230,
    borderRadius: 17,
    overflow: "hidden",
    backgroundColor: C.mint,
    position: "relative",
  },
  ownerCoverImage: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.mint,
    gap: 8,
  },
  fallbackText: {
    color: C.muted,
    fontSize: 11,
    fontWeight: "600",
  },
  photoPill: {
    position: "absolute",
    left: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(16,42,67,0.78)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },
  photoPillText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  statusBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  pendingBadge: {
    backgroundColor: "#FFF1D7",
  },
  approvedBadge: {
    backgroundColor: "#DDF7E9",
  },
  rejectedBadge: {
    backgroundColor: "#FFE4E6",
  },
  statusText: {
    fontSize: 9,
    fontWeight: "900",
  },
  pendingText: {
    color: "#A76B0B",
  },
  approvedText: {
    color: "#168451",
  },
  rejectedText: {
    color: "#C03445",
  },
  ownerVenueContent: {
    paddingHorizontal: 5,
    paddingTop: 15,
    paddingBottom: 5,
  },
  ownerVenueName: {
    color: C.navy,
    fontSize: 21,
    fontWeight: "900",
    marginBottom: 5,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 6,
  },
  venueLocation: {
    fontSize: 12,
    color: C.muted,
    flexShrink: 1,
  },
  fullAddress: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
    marginLeft: 21,
  },
  ownerMetricRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  ownerMetricCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "#DDEEEB",
    backgroundColor: C.mint,
  },
  capacityCard: {
    backgroundColor: "#EAF5FF",
    borderColor: "#DDEAF5",
  },
  metricIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
    backgroundColor: "#DDF7F2",
  },
  capacityIcon: {
    backgroundColor: "#D5EAFF",
  },
  detailLabel: {
    color: C.muted,
    fontSize: 9,
    fontWeight: "800",
    marginBottom: 5,
  },
  ownerMetricPrice: {
    color: C.teal,
    fontSize: 20,
    fontWeight: "900",
    marginTop: 3,
  },
  ownerMetricValue: {
    color: C.blue,
    fontSize: 20,
    fontWeight: "900",
    marginTop: 3,
  },
  metricFootnote: {
    color: C.muted,
    fontSize: 10,
    marginTop: 3,
  },
  descriptionPanel: {
    backgroundColor: "#F3F9FA",
    borderRadius: 13,
    padding: 13,
    marginTop: 14,
  },
  descriptionHeading: {
    color: C.teal,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },
  venueDescription: {
    fontSize: 12,
    color: C.muted,
    marginTop: 9,
    lineHeight: 18,
  },
  rejectionBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#FFF0F0",
    padding: 11,
    borderRadius: 11,
    marginTop: 12,
  },
  rejectionText: {
    color: "#B42318",
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  discoverHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionSubtext: {
    color: C.muted,
    fontSize: 11,
    marginTop: 5,
  },
  discoverIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFF5E5",
    alignItems: "center",
    justifyContent: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.white,
    borderRadius: 15,
    paddingHorizontal: 14,
    marginBottom: 21,
    height: 54,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 10,
    color: C.text,
    fontSize: 13,
  },
  customerVenueCard: {
    backgroundColor: C.white,
    borderRadius: 22,
    marginBottom: 19,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
    elevation: 3,
    shadowColor: C.navy,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  customerImageWrap: {
    width: "100%",
    height: 220,
    backgroundColor: C.mint,
    position: "relative",
  },
  customerLargeImage: {
    width: "100%",
    height: "100%",
  },
  imageSparkle: {
    position: "absolute",
    right: 13,
    top: 13,
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(15,118,110,0.90)",
    alignItems: "center",
    justifyContent: "center",
  },
  customerCardContent: {
    padding: 15,
  },
  customerVenueName: {
    color: C.navy,
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 5,
  },
  customerDescription: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 10,
  },
  customerBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: C.border,
    marginTop: 15,
    paddingTop: 13,
    gap: 7,
  },
  customerMetric: {
    flexShrink: 1,
  },
  customerPrice: {
    color: C.teal,
    fontWeight: "900",
    fontSize: 14,
    marginTop: 4,
  },
  customerCapacity: {
    color: C.navy,
    fontWeight: "900",
    fontSize: 12,
    marginTop: 4,
  },
  viewDetailsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.teal,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  viewDetailsText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
  },
  loadingBox: {
    padding: 35,
    alignItems: "center",
    gap: 12,
  },
  emptyCard: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    marginTop: 5,
    borderWidth: 1,
    borderColor: C.border,
  },
  emptyIcon: {
    width: 67,
    height: 67,
    backgroundColor: C.mint,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: C.navy,
  },
  emptyDescription: {
    textAlign: "center",
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: C.teal,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 17,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  aiButtonOuter: {
    position: "absolute",
    right: 20,
    bottom: 25,
    width: 65,
    height: 65,
    borderRadius: 23,
    backgroundColor: "rgba(15,118,110,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  aiFloatingButton: {
    width: 55,
    height: 55,
    borderRadius: 19,
    backgroundColor: C.teal,
    alignItems: "center",
    justifyContent: "center",
    elevation: 9,
    shadowColor: C.teal,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(10,30,45,0.58)",
    justifyContent: "flex-end",
  },
  chatContainer: {
    height: "84%",
    backgroundColor: "#F4F8FA",
    borderTopLeftRadius: 27,
    borderTopRightRadius: 27,
    overflow: "hidden",
  },
  chatHeader: {
    backgroundColor: C.navy,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    overflow: "hidden",
  },
  chatHeaderDecor: {
    position: "absolute",
    right: -20,
    top: -55,
    width: 145,
    height: 145,
    borderRadius: 75,
    backgroundColor: "rgba(15,118,110,0.38)",
  },
  chatHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  chatAvatar: {
    width: 45,
    height: 45,
    backgroundColor: C.teal,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  chatTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  chatSubtitle: {
    color: "#A8E6D8",
    fontSize: 10,
    marginTop: 5,
  },
  closeButton: {
    padding: 7,
  },
  chatMessages: {
    flex: 1,
  },
  chatMessagesContent: {
    padding: 16,
    paddingBottom: 25,
  },
  messageBubble: {
    maxWidth: "88%",
    padding: 13,
    borderRadius: 16,
    marginBottom: 12,
  },
  assistantMessage: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  userMessage: {
    alignSelf: "flex-end",
    backgroundColor: C.teal,
    borderBottomRightRadius: 4,
  },
  messageText: {
    color: C.text,
    fontSize: 13,
    lineHeight: 20,
  },
  userMessageText: {
    color: "#FFFFFF",
  },
  quickQuestionLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 10,
    marginBottom: 10,
  },
  quickQuestion: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    padding: 13,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  quickQuestionText: {
    color: C.text,
    fontSize: 12,
    fontWeight: "700",
  },
  chatInputRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#FFFFFF",
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  chatInput: {
    flex: 1,
    backgroundColor: "#F0F5F7",
    borderRadius: 14,
    paddingHorizontal: 15,
    height: 47,
    color: C.text,
    fontSize: 13,
  },
  sendButton: {
    height: 46,
    width: 46,
    borderRadius: 14,
    backgroundColor: C.teal,
    justifyContent: "center",
    alignItems: "center",
  },
});
