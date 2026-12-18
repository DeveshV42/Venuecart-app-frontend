
import React, { useCallback, useRef, useState } from "react";

import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { apiRequest } from "../../lib/api";
import { useSession } from "../../lib/session";

// =====================================
// COLORS
// =====================================

const C = {
  navy: "#102A43",
  teal: "#0F766E",
  mint: "#F0FDFA",
  background: "#F5F8F8",
  white: "#FFFFFF",
  text: "#243B53",
  muted: "#82919D",
  border: "#E5ECEB",
  green: "#16845B",
  greenBg: "#E6F5ED",
  orange: "#B7791F",
  orangeBg: "#FFF4DF",
  red: "#C94C4C",
  redBg: "#FDECEC",
  blue: "#2878B8",
  blueBg: "#E8F2FC",
};

// =====================================
// TYPES
// =====================================

type Booking = {
  _id: string;
  eventDate?: string;
  date?: string;
  eventType?: string;
  guests?: number;
  numberOfGuests?: number;
  amount?: number;
  totalAmount?: number;
  notes?: string;
  status?: string;

  venue?: {
    _id?: string;
    name?: string;
    city?: string;
    address?: string;
  };

  venueName?: string;

  customer?: {
    _id?: string;
    name?: string;
    email?: string;
    phone?: string;
  };
};

type BookingAction = {
  bookingId: string;
  status: "confirmed" | "rejected";
};

// =====================================
// MAIN SCREEN
// =====================================

export default function BookingsScreen() {
  const { user, loading: sessionLoading } = useSession();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [selectedAction, setSelectedAction] =
    useState<BookingAction | null>(null);

  const [notice, setNotice] = useState<{
    title: string;
    message: string;
    success: boolean;
  } | null>(null);

  const [ownerPhone, setOwnerPhone] = useState("");
  const [profileChecking, setProfileChecking] = useState(false);

  // Prevent overlapping API requests
  const isFetchingRef = useRef(false);

  const isOwner = user?.role === "owner";
  const isCustomer = user?.role === "customer";
  const isAdmin = user?.role === "admin";

  const normalizedPhone = ownerPhone.replace(/\D/g, "");

  const hasValidOwnerPhone = /^[6-9]\d{9}$/.test(
    normalizedPhone
  );

  // =====================================
  // LOAD BOOKINGS + OWNER PROFILE
  // =====================================

  const loadBookings = useCallback(
    async (showLoader = true) => {
      if (!user) {
        setBookings([]);
        setOwnerPhone("");
        setLoading(false);
        setRefreshing(false);
        return;
      }

      // Avoid overlapping requests
      if (isFetchingRef.current) return;

      isFetchingRef.current = true;

      try {
        if (showLoader) {
          setLoading(true);
        }

        if (user.role === "owner") {
          setProfileChecking(true);

          // Fetch profile and bookings simultaneously
          const [profileResult, bookingsResult] =
            await Promise.allSettled([
              apiRequest("/profile"),
              apiRequest("/bookings/owner"),
            ]);

          // Update owner phone
          if (profileResult.status === "fulfilled") {
            const profileResponse: any = profileResult.value;

            const savedPhone =
              profileResponse?.profile?.phone || "";

            setOwnerPhone(
              String(savedPhone).replace(/\D/g, "")
            );
          } else {
            console.error(
              "OWNER PROFILE ERROR:",
              profileResult.reason
            );
          }

          setProfileChecking(false);

          // Handle booking response
          if (bookingsResult.status === "rejected") {
            throw bookingsResult.reason;
          }

          const response: any = bookingsResult.value;

          const list = Array.isArray(response)
            ? response
            : Array.isArray(response?.bookings)
            ? response.bookings
            : Array.isArray(response?.data)
            ? response.data
            : [];

          setBookings(list);

          console.log("OWNER BOOKINGS:", list.length);

        } else if (user.role === "customer") {
          setOwnerPhone("");

          const response: any = await apiRequest(
            "/bookings/mine"
          );

          const list = Array.isArray(response)
            ? response
            : Array.isArray(response?.bookings)
            ? response.bookings
            : Array.isArray(response?.data)
            ? response.data
            : [];

          setBookings(list);

          console.log("CUSTOMER BOOKINGS:", list.length);

        } else {
          setBookings([]);
          setOwnerPhone("");
        }

      } catch (error: any) {
        console.error("BOOKINGS ERROR:", error);

        // Do not show repeated error modals during background polling
        if (showLoader) {
          setNotice({
            title: "Bookings Error",
            message:
              error?.message || "Unable to load bookings.",
            success: false,
          });
        }
      } finally {
        isFetchingRef.current = false;
        setLoading(false);
        setRefreshing(false);
        setProfileChecking(false);
      }
    },
    [user]
  );

  // =====================================
  // AUTOMATIC REFRESH EVERY 5 SECONDS
  // =====================================

  useFocusEffect(
    useCallback(() => {
      if (sessionLoading) return;

      // Fetch immediately when screen opens
      loadBookings(true);

      // Automatically fetch new bookings every 5 seconds
      const interval = setInterval(() => {
        if (!isFetchingRef.current) {
          loadBookings(false);
        }
      }, 5000);

      // Stop automatic refresh when leaving the screen
      return () => {
        clearInterval(interval);
      };
    }, [loadBookings, sessionLoading])
  );

  // =====================================
  // MANUAL REFRESH
  // =====================================

  const onRefresh = () => {
    if (refreshing || updatingId || isFetchingRef.current) {
      return;
    }

    setRefreshing(true);
    loadBookings(false);
  };

  // =====================================
  // UPDATE BOOKING STATUS
  // =====================================

  const updateBookingStatus = async (
    bookingId: string,
    status: "confirmed" | "rejected"
  ) => {
    if (updatingId) return;

    try {
      setUpdatingId(bookingId);
      setSelectedAction(null);

      if (isOwner && !hasValidOwnerPhone) {
        Alert.alert(
          "Mobile Number Required",
          "Please save your valid 10-digit mobile number in My Profile before updating this booking.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Go to My Profile",
              onPress: () => router.push("/profile"),
            },
          ]
        );

        return;
      }

      const response: any = await apiRequest(
        `/bookings/${bookingId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      if (!response?.success) {
        throw new Error(
          response?.message || "Booking update failed."
        );
      }

      setNotice({
        title: "Success",
        message:
          status === "confirmed"
            ? "Booking accepted successfully."
            : "Booking rejected successfully.",
        success: true,
      });

      await loadBookings(false);

    } catch (error: any) {
      console.error("BOOKING STATUS ERROR:", error);

      setNotice({
        title: "Update Failed",
        message:
          error?.message || "Unable to update booking status.",
        success: false,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  // =====================================
  // OPEN CONFIRMATION
  // =====================================

  const confirmAction = (
    bookingId: string,
    status: "confirmed" | "rejected"
  ) => {
    if (updatingId) return;

    if (isOwner && !hasValidOwnerPhone) {
      Alert.alert(
        "Mobile Number Required",
        profileChecking
          ? "Your profile is being checked. Please try again in a moment."
          : "Please save your 10-digit mobile number in My Profile before accepting or rejecting bookings.",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Go to My Profile",
            onPress: () => router.push("/profile"),
          },
        ]
      );

      return;
    }

    setSelectedAction({
      bookingId,
      status,
    });
  };

  // =====================================
  // STATUS CONFIGURATION
  // =====================================

  const getStatus = (status?: string) => {
    const value = (status || "pending").toLowerCase();

    if (
      ["confirmed", "approved", "accepted"].includes(value)
    ) {
      return {
        label: "Confirmed",
        color: C.green,
        background: C.greenBg,
        icon: "checkmark-circle" as const,
        description: isOwner
          ? "You have accepted this booking."
          : "Your booking has been accepted by the venue owner.",
      };
    }

    if (value === "completed") {
      return {
        label: "Completed",
        color: C.blue,
        background: C.blueBg,
        icon: "checkmark-done-circle" as const,
        description: "This booking has been completed.",
      };
    }

    if (
      ["rejected", "cancelled", "canceled"].includes(value)
    ) {
      return {
        label: value === "rejected" ? "Rejected" : "Cancelled",
        color: C.red,
        background: C.redBg,
        icon: "close-circle" as const,
        description:
          value === "rejected"
            ? "This booking has been rejected."
            : "This booking has been cancelled.",
      };
    }

    return {
      label: "Pending",
      color: C.orange,
      background: C.orangeBg,
      icon: "time" as const,
      description: isOwner
        ? "Waiting for your response."
        : "Waiting for the venue owner's response.",
    };
  };

  // =====================================
  // DATE / TIME
  // =====================================

  const formatDate = (value?: string) => {
    if (!value) return "Date not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date not available";
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (value?: string) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatAmount = (amount: any) => {
    if (amount == null || amount === "") return null;

    const number = Number(amount);

    if (!Number.isFinite(number)) return null;

    return `₹${number.toLocaleString("en-IN")}`;
  };

  // =====================================
  // BOOKING CARD
  // =====================================

  const renderBooking = ({
    item,
    index,
  }: {
    item: Booking;
    index: number;
  }) => {
    const status = getStatus(item.status);

    const venueName =
      item.venue?.name ||
      item.venueName ||
      "Venue Booking";

    const guests =
      item.guests ??
      item.numberOfGuests ??
      "—";

    const eventDate =
      item.eventDate ||
      item.date;

    const amount =
      item.amount ??
      item.totalAmount;

    const formattedAmount = formatAmount(amount);

    const bookingId = String(item._id || index)
      .slice(-6)
      .toUpperCase();

    const isPending =
      (item.status || "pending").toLowerCase() === "pending";

    const isUpdating = updatingId === item._id;

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.venueIcon}>
            <Ionicons
              name="business"
              size={23}
              color={C.teal}
            />
          </View>

          <View style={styles.venueInfo}>
            <Text style={styles.venueName}>
              {venueName}
            </Text>

            {!!item.venue?.city && (
              <View style={styles.cityRow}>
                <Ionicons
                  name="location-outline"
                  size={12}
                  color={C.muted}
                />

                <Text style={styles.cityText}>
                  {item.venue.city}
                </Text>
              </View>
            )}

            <Text style={styles.bookingId}>
              Booking #{bookingId}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: status.background },
            ]}
          >
            <Ionicons
              name={status.icon}
              size={14}
              color={status.color}
            />

            <Text
              style={[
                styles.statusText,
                { color: status.color },
              ]}
            >
              {status.label}
            </Text>
          </View>
        </View>

        <View style={styles.separator} />

        {isOwner && (
          <View style={styles.customerBox}>
            <View style={styles.customerIcon}>
              <Ionicons
                name="person"
                size={19}
                color={C.teal}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>
                Customer Name
              </Text>

              <Text style={styles.customerName}>
                {item.customer?.name || "Customer"}
              </Text>

              {!!item.customer?.email && (
                <Text style={styles.customerEmail}>
                  {item.customer.email}
                </Text>
              )}

              {!!item.customer?.phone && (
                <Text style={styles.customerEmail}>
                  {item.customer.phone}
                </Text>
              )}
            </View>
          </View>
        )}

        <View
          style={[
            styles.statusMessage,
            { backgroundColor: status.background },
          ]}
        >
          <Ionicons
            name={status.icon}
            size={17}
            color={status.color}
          />

          <Text
            style={[
              styles.statusMessageText,
              { color: status.color },
            ]}
          >
            {status.description}
          </Text>
        </View>

        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <View style={styles.detailIcon}>
              <Ionicons
                name="calendar-outline"
                size={18}
                color={C.teal}
              />
            </View>

            <View style={styles.detailInfo}>
              <Text style={styles.detailLabel}>
                Event Date
              </Text>

              <Text style={styles.detailValue}>
                {formatDate(eventDate)}
              </Text>

              {!!formatTime(eventDate) && (
                <Text style={styles.detailSubValue}>
                  {formatTime(eventDate)}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.detailItem}>
            <View style={styles.detailIcon}>
              <Ionicons
                name="people-outline"
                size={19}
                color={C.teal}
              />
            </View>

            <View style={styles.detailInfo}>
              <Text style={styles.detailLabel}>
                Guests
              </Text>

              <Text style={styles.detailValue}>
                {guests}
              </Text>
            </View>
          </View>
        </View>

        {!!item.eventType && (
          <View style={styles.eventTypeRow}>
            <View style={styles.smallIcon}>
              <Ionicons
                name="gift-outline"
                size={16}
                color={C.teal}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>
                Event Type
              </Text>

              <Text style={styles.eventTypeText}>
                {item.eventType}
              </Text>
            </View>
          </View>
        )}

        {!!item.venue?.address && (
          <View style={styles.eventTypeRow}>
            <View style={styles.smallIcon}>
              <Ionicons
                name="navigate-outline"
                size={16}
                color={C.teal}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>
                Venue Address
              </Text>

              <Text style={styles.eventTypeText}>
                {item.venue.address}
              </Text>
            </View>
          </View>
        )}

        {!!item.notes && (
          <View style={styles.notesBox}>
            <Text style={styles.notesTitle}>
              {isOwner ? "Customer Notes" : "Your Notes"}
            </Text>

            <Text style={styles.notesText}>
              {item.notes}
            </Text>
          </View>
        )}

        {formattedAmount !== null && (
          <View style={styles.amountRow}>
            <View>
              <Text style={styles.amountLabel}>
                Booking Amount
              </Text>

              <Text style={styles.amountSubtext}>
                Venue booking details
              </Text>
            </View>

            <Text style={styles.amountValue}>
              {formattedAmount}
            </Text>
          </View>
        )}

        {isOwner && isPending && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[
                styles.rejectButton,
                isUpdating && styles.disabledButton,
              ]}
              disabled={!!updatingId}
              onPress={() =>
                confirmAction(item._id, "rejected")
              }
              activeOpacity={0.8}
            >
              {isUpdating ? (
                <ActivityIndicator color={C.red} />
              ) : (
                <>
                  <Ionicons
                    name="close-circle-outline"
                    size={18}
                    color={C.red}
                  />

                  <Text style={styles.rejectButtonText}>
                    Reject
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.acceptButton,
                isUpdating && styles.disabledButton,
              ]}
              disabled={!!updatingId}
              onPress={() =>
                confirmAction(item._id, "confirmed")
              }
              activeOpacity={0.8}
            >
              {isUpdating ? (
                <ActivityIndicator color={C.white} />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color={C.white}
                  />

                  <Text style={styles.acceptButtonText}>
                    Accept Booking
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  // =====================================
  // EMPTY STATE
  // =====================================

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Ionicons
          name="calendar-outline"
          size={48}
          color={C.teal}
        />
      </View>

      <Text style={styles.emptyTitle}>
        {isOwner
          ? "No Received Bookings"
          : "No Bookings Yet"}
      </Text>

      <Text style={styles.emptyDescription}>
        {isOwner
          ? "When customers book your venues, their booking requests will appear here."
          : "Your venue booking history will appear here once you make your first booking."}
      </Text>

      <TouchableOpacity
        style={styles.retryButton}
        onPress={() => loadBookings(true)}
      >
        <Ionicons
          name="refresh"
          size={16}
          color={C.white}
        />

        <Text style={styles.retryText}>
          Refresh Bookings
        </Text>
      </TouchableOpacity>
    </View>
  );

  // =====================================
  // SESSION LOADING
  // =====================================

  if (sessionLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={C.teal} />

          <Text style={styles.loaderText}>
            Loading account...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // =====================================
  // ADMIN VIEW
  // =====================================

  if (isAdmin) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />

        <View style={styles.header}>
          <View>
            <Text style={styles.headerEyebrow}>
              VENUECART
            </Text>

            <Text style={styles.headerTitle}>
              Bookings
            </Text>

            <Text style={styles.headerSubtitle}>
              Admin account
            </Text>
          </View>
        </View>

        <View style={styles.emptyContainer}>
          <Ionicons
            name="shield-checkmark"
            size={50}
            color={C.teal}
          />

          <Text style={styles.emptyTitle}>
            Admin Dashboard
          </Text>

          <Text style={styles.emptyDescription}>
            This bookings screen is currently configured
            for customer and owner accounts.
          </Text>
        </View>

        <NoticeModal
          notice={notice}
          onClose={() => setNotice(null)}
        />
      </SafeAreaView>
    );
  }

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "left", "right"]}
    >
      <StatusBar style="light" />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerEyebrow}>
            VENUECART
          </Text>

          <Text style={styles.headerTitle}>
            {isOwner ? "Received Bookings" : "My Bookings"}
          </Text>

          <Text style={styles.headerSubtitle}>
            {isOwner
              ? "Manage customer booking requests"
              : "All your venue bookings in one place"}
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name={isOwner ? "business-outline" : "ticket-outline"}
            size={27}
            color={C.white}
          />
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Ionicons
            name="calendar"
            size={23}
            color={C.teal}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.summaryLabel}>
            Total Bookings
          </Text>

          <Text style={styles.summaryValue}>
            {loading ? "..." : bookings.length}
          </Text>
        </View>

        <View style={styles.summaryRight}>
          <Ionicons
            name="shield-checkmark"
            size={17}
            color={C.green}
          />

          <Text style={styles.summaryRightText}>
            {isOwner ? "Customer requests" : "Your bookings"}
          </Text>
        </View>
      </View>

      <View style={styles.countRow}>
        <View style={styles.countCard}>
          <Text style={styles.countNumber}>
            {bookings.filter(
              b => (b.status || "pending").toLowerCase() === "pending"
            ).length}
          </Text>

          <Text style={styles.countLabel}>
            Pending
          </Text>
        </View>

        <View style={styles.countCard}>
          <Text style={[styles.countNumber, { color: C.green }]}>
            {bookings.filter(
              b =>
                ["confirmed", "approved", "accepted"].includes(
                  (b.status || "").toLowerCase()
                )
            ).length}
          </Text>

          <Text style={styles.countLabel}>
            Confirmed
          </Text>
        </View>

        <View style={styles.countCard}>
          <Text style={[styles.countNumber, { color: C.red }]}>
            {bookings.filter(
              b =>
                ["rejected", "cancelled", "canceled"].includes(
                  (b.status || "").toLowerCase()
                )
            ).length}
          </Text>

          <Text style={styles.countLabel}>
            Rejected
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            {isOwner ? "Customer Requests" : "Booking History"}
          </Text>

          <Text style={styles.sectionSubtitle}>
            {isOwner
              ? "Accept or reject pending bookings"
              : "Track your booking requests and status"}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onRefresh}
          disabled={refreshing || !!updatingId}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={C.teal} />
          ) : (
            <Ionicons name="refresh" size={19} color={C.teal} />
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={C.teal} />

          <Text style={styles.loaderText}>
            Loading bookings...
          </Text>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={bookings}
          keyExtractor={(item, index) =>
            String(item._id || index)
          }
          renderItem={renderBooking}
          contentContainerStyle={[
            styles.listContent,
            bookings.length === 0 && styles.emptyListContent,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={C.teal}
              colors={[C.teal]}
            />
          }
          ListEmptyComponent={renderEmpty}
        />
      )}

      {/* CONFIRMATION MODAL */}

      <Modal
        visible={!!selectedAction}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedAction(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View
              style={[
                styles.modalIcon,
                {
                  backgroundColor:
                    selectedAction?.status === "confirmed"
                      ? C.greenBg
                      : C.redBg,
                },
              ]}
            >
              <Ionicons
                name={
                  selectedAction?.status === "confirmed"
                    ? "checkmark-circle"
                    : "close-circle"
                }
                size={35}
                color={
                  selectedAction?.status === "confirmed"
                    ? C.green
                    : C.red
                }
              />
            </View>

            <Text style={styles.modalTitle}>
              {selectedAction?.status === "confirmed"
                ? "Accept Booking?"
                : "Reject Booking?"}
            </Text>

            <Text style={styles.modalMessage}>
              {selectedAction?.status === "confirmed"
                ? "Are you sure you want to accept this booking request?"
                : "Are you sure you want to reject this booking request?"}
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setSelectedAction(null)}
              >
                <Text style={styles.modalCancelText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalConfirm,
                  {
                    backgroundColor:
                      selectedAction?.status === "confirmed"
                        ? C.teal
                        : C.red,
                  },
                ]}
                onPress={() => {
                  if (selectedAction) {
                    updateBookingStatus(
                      selectedAction.bookingId,
                      selectedAction.status
                    );
                  }
                }}
              >
                <Text style={styles.modalConfirmText}>
                  {selectedAction?.status === "confirmed"
                    ? "Yes, Accept"
                    : "Yes, Reject"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SUCCESS / ERROR MODAL */}

      <NoticeModal
        notice={notice}
        onClose={() => setNotice(null)}
      />
    </SafeAreaView>
  );
}

// =====================================
// NOTICE MODAL
// =====================================

function NoticeModal({
  notice,
  onClose,
}: {
  notice: {
    title: string;
    message: string;
    success: boolean;
  } | null;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={!!notice}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View
            style={[
              styles.modalIcon,
              {
                backgroundColor: notice?.success
                  ? C.greenBg
                  : C.redBg,
              },
            ]}
          >
            <Ionicons
              name={
                notice?.success
                  ? "checkmark-circle"
                  : "alert-circle"
              }
              size={35}
              color={notice?.success ? C.green : C.red}
            />
          </View>

          <Text style={styles.modalTitle}>
            {notice?.title || ""}
          </Text>

          <Text style={styles.modalMessage}>
            {notice?.message || ""}
          </Text>

          <TouchableOpacity
            style={styles.noticeButton}
            onPress={onClose}
          >
            <Text style={styles.modalConfirmText}>
              OK
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// =====================================
// STYLES
// =====================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },

  header: {
    backgroundColor: C.navy,
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 42,
    borderBottomLeftRadius: 27,
    borderBottomRightRadius: 27,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  headerEyebrow: {
    color: "#8DD5C9",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 7,
  },

  headerTitle: {
    color: C.white,
    fontSize: 25,
    fontWeight: "800",
  },

  headerSubtitle: {
    color: "#C3D3DF",
    fontSize: 12,
    marginTop: 6,
  },

  headerIcon: {
    width: 53,
    height: 53,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
  },

  summaryCard: {
    backgroundColor: C.white,
    marginHorizontal: 19,
    marginTop: -22,
    borderRadius: 18,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#102A43",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },

  summaryIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 13,
  },

  summaryLabel: {
    color: C.muted,
    fontSize: 12,
    fontWeight: "600",
  },

  summaryValue: {
    color: C.navy,
    fontSize: 23,
    fontWeight: "800",
    marginTop: 2,
  },

  summaryRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  summaryRightText: {
    fontSize: 10,
    color: C.green,
    fontWeight: "700",
  },

  countRow: {
    flexDirection: "row",
    marginHorizontal: 19,
    marginTop: 15,
    gap: 9,
  },

  countCard: {
    flex: 1,
    backgroundColor: C.white,
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
  },

  countNumber: {
    color: C.orange,
    fontSize: 19,
    fontWeight: "900",
  },

  countLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 4,
  },

  sectionHeader: {
    marginHorizontal: 21,
    marginTop: 22,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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

  refreshButton: {
    height: 39,
    width: 39,
    borderRadius: 13,
    backgroundColor: "#E5F3F0",
    alignItems: "center",
    justifyContent: "center",
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: 19,
    paddingBottom: 35,
  },

  card: {
    backgroundColor: C.white,
    borderRadius: 19,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 2,
    shadowColor: C.navy,
    shadowOpacity: 0.04,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
  },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  venueIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  venueInfo: {
    flex: 1,
    paddingRight: 7,
  },

  venueName: {
    fontSize: 15,
    fontWeight: "800",
    color: C.navy,
  },

  cityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 4,
  },

  cityText: {
    fontSize: 10,
    color: C.muted,
  },

  bookingId: {
    fontSize: 10,
    color: C.muted,
    marginTop: 5,
    letterSpacing: 0.5,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 4,
  },

  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },

  separator: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 15,
  },

  customerBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F4F8FA",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },

  customerIcon: {
    height: 39,
    width: 39,
    borderRadius: 13,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11,
  },

  customerName: {
    color: C.navy,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 3,
  },

  customerEmail: {
    color: C.muted,
    fontSize: 10,
    marginTop: 3,
  },

  statusMessage: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    borderRadius: 11,
    marginBottom: 16,
  },

  statusMessageText: {
    flex: 1,
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 17,
  },

  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  detailIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 9,
  },

  detailInfo: {
    flex: 1,
  },

  detailLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: "600",
  },

  detailValue: {
    color: C.text,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 4,
  },

  detailSubValue: {
    color: C.muted,
    fontSize: 10,
    marginTop: 3,
  },

  eventTypeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 10,
  },

  smallIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
  },

  eventTypeText: {
    color: C.text,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },

  notesBox: {
    backgroundColor: "#F4F8FA",
    borderRadius: 11,
    padding: 12,
    marginTop: 14,
  },

  notesTitle: {
    color: C.teal,
    fontSize: 10,
    fontWeight: "900",
    marginBottom: 5,
  },

  notesText: {
    color: C.text,
    fontSize: 12,
    lineHeight: 18,
  },

  amountRow: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    marginTop: 14,
    paddingTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  amountLabel: {
    color: C.muted,
    fontSize: 11,
    fontWeight: "600",
  },

  amountSubtext: {
    color: C.muted,
    fontSize: 9,
    marginTop: 4,
  },

  amountValue: {
    color: C.teal,
    fontSize: 18,
    fontWeight: "900",
  },

  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 17,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 14,
  },

  rejectButton: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F2CACA",
    backgroundColor: C.redBg,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
  },

  rejectButtonText: {
    color: C.red,
    fontSize: 12,
    fontWeight: "800",
  },

  acceptButton: {
    flex: 1.5,
    height: 46,
    borderRadius: 12,
    backgroundColor: C.teal,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
  },

  acceptButtonText: {
    color: C.white,
    fontSize: 12,
    fontWeight: "800",
  },

  disabledButton: {
    opacity: 0.55,
  },

  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loaderText: {
    color: C.muted,
    fontSize: 12,
    marginTop: 12,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
    paddingVertical: 40,
  },

  emptyIcon: {
    height: 105,
    width: 105,
    borderRadius: 35,
    backgroundColor: "#E5F3F0",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },

  emptyTitle: {
    color: C.navy,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 15,
  },

  emptyDescription: {
    color: C.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 9,
  },

  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.teal,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
    gap: 8,
  },

  retryText: {
    color: C.white,
    fontSize: 12,
    fontWeight: "700",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },

  modalCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: C.white,
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
  },

  modalIcon: {
    width: 70,
    height: 70,
    borderRadius: 23,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 17,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: C.navy,
    textAlign: "center",
  },

  modalMessage: {
    color: C.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 10,
  },

  modalActions: {
    flexDirection: "row",
    width: "100%",
    gap: 10,
    marginTop: 24,
  },

  modalCancel: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#EDF2F4",
    justifyContent: "center",
    alignItems: "center",
  },

  modalCancelText: {
    color: C.text,
    fontSize: 13,
    fontWeight: "800",
  },

  modalConfirm: {
    flex: 1.3,
    height: 46,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },

  modalConfirmText: {
    color: C.white,
    fontSize: 13,
    fontWeight: "800",
  },

  noticeButton: {
    width: "100%",
    height: 46,
    borderRadius: 12,
    backgroundColor: C.teal,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 22,
  },
});
