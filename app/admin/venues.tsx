
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Platform,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../../lib/api";

type VenueStatus = "pending" | "approved" | "rejected";

type Venue = {
  _id: string;
  name: string;
  city?: string;
  address?: string;
  description?: string;
  capacity?: number;
  pricePerEvent?: number;
  price?: number;
  status: VenueStatus;
  rejectionReason?: string;
  owner?: {
    name?: string;
    email?: string;
  };
};

type FilterType = "pending" | "approved" | "rejected" | "all";

const COLORS = {
  navy: "#102A43",
  teal: "#0F766E",
  background: "#F5F8F8",
  white: "#FFFFFF",
  text: "#243B53",
  muted: "#8293A5",
  border: "#E4ECEC",
  amber: "#F59E0B",
  red: "#DC2626",
  green: "#15803D",
  mint: "#F0FDFA",
};

export default function AdminVenues() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [filter, setFilter] = useState<FilterType>("pending");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadVenues = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      const result = await apiRequest(
        `/admin/venues?status=${filter}`,
        { method: "GET" }
      );

      const list: Venue[] = Array.isArray(result)
        ? result
        : Array.isArray(result?.venues)
        ? result.venues
        : [];

      // Do not remove duplicates here.
      // Admin must see the actual status of every database record.
      setVenues(list);
    } catch (error: any) {
      console.log("LOAD VENUES ERROR:", error);

      Alert.alert(
        "Error",
        error?.message || "Unable to load venues"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  const onRefresh = () => {
    setRefreshing(true);
    loadVenues(true);
  };

  const performReview = async (
    venueId: string,
    status: "approved" | "rejected"
  ) => {
    try {
      setProcessingId(venueId);

      console.log("REVIEW REQUEST:", venueId, status);

      const response = await apiRequest(
        `/admin/venues/${venueId}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status,
            reason:
              status === "rejected"
                ? "Not approved by admin"
                : "",
          }),
        }
      );

      console.log("REVIEW RESPONSE:", response);

      if (response?.success === false) {
        throw new Error(
          response?.message || "Venue status update failed"
        );
      }

      // Remove the reviewed venue from the current tab immediately.
      setVenues((previous) =>
        previous.filter((venue) => venue._id !== venueId)
      );

      Alert.alert(
        "Success",
        status === "approved"
          ? "Venue approved successfully."
          : "Venue rejected successfully."
      );

      // Fetch fresh data from the server.
      await loadVenues(true);
    } catch (error: any) {
      console.log("REVIEW ERROR:", error);

      Alert.alert(
        "Error",
        error?.message || "Unable to update venue status"
      );

      await loadVenues(true);
    } finally {
      setProcessingId(null);
    }
  };

  const confirmReview = (
    venueId: string,
    status: "approved" | "rejected"
  ) => {
    const title =
      status === "approved" ? "Approve Venue" : "Reject Venue";

    const message =
      status === "approved"
        ? "Are you sure you want to approve this venue?"
        : "Are you sure you want to reject this venue?";

    const action = () => performReview(venueId, status);

    if (Platform.OS === "web") {
      const confirmed = window.confirm(`${title}\n\n${message}`);
      if (confirmed) {
        action();
      }
      return;
    }

    Alert.alert(title, message, [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: status === "approved" ? "Approve" : "Reject",
        style: status === "rejected" ? "destructive" : "default",
        onPress: action,
      },
    ]);
  };

  const filters: { label: string; value: FilterType }[] = [
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
    { label: "All", value: "all" },
  ];

  const getStatusColor = (status: VenueStatus) => {
    if (status === "approved") return COLORS.green;
    if (status === "rejected") return COLORS.red;
    return COLORS.amber;
  };

  const formatPrice = (venue: Venue) => {
    const amount = venue.pricePerEvent ?? venue.price;

    if (amount === undefined || amount === null) {
      return "Price not available";
    }

    return `₹${Number(amount).toLocaleString("en-IN")}`;
  };

  const renderVenue = (venue: Venue) => {
    const isProcessing = processingId === venue._id;

    return (
      <View key={venue._id} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.venueIcon}>
            <Ionicons
              name="business-outline"
              size={25}
              color={COLORS.teal}
            />
          </View>

          <View style={styles.venueTitleContainer}>
            <Text style={styles.venueName}>{venue.name}</Text>
            <Text style={styles.city}>
              <Ionicons name="location-outline" size={13} />
              {" "}{venue.city || "City not available"}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: `${getStatusColor(venue.status)}15` },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(venue.status) },
              ]}
            >
              {venue.status.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Ionicons name="person-outline" size={17} color={COLORS.muted} />
          <Text style={styles.infoText}>
            {venue.owner?.name || "Owner not available"}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={17} color={COLORS.muted} />
          <Text style={styles.infoText}>
            {venue.owner?.email || "Email not available"}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="location-outline"
            size={17}
            color={COLORS.muted}
          />
          <Text style={styles.infoText}>
            {venue.address || "Address not available"}
          </Text>
        </View>

        <View style={styles.detailsRow}>
          <View style={styles.detailBox}>
            <Ionicons
              name="people-outline"
              size={18}
              color={COLORS.teal}
            />
            <Text style={styles.detailValue}>
              {venue.capacity ?? "N/A"}
            </Text>
            <Text style={styles.detailLabel}>Capacity</Text>
          </View>

          <View style={styles.detailBox}>
            <Ionicons
              name="cash-outline"
              size={18}
              color={COLORS.teal}
            />
            <Text style={styles.detailValue}>
              {formatPrice(venue)}
            </Text>
            <Text style={styles.detailLabel}>Price</Text>
          </View>
        </View>

        {!!venue.description && (
          <Text style={styles.description} numberOfLines={3}>
            {venue.description}
          </Text>
        )}

        {!!venue.rejectionReason && venue.status === "rejected" && (
          <Text style={styles.rejectionReason}>
            Reason: {venue.rejectionReason}
          </Text>
        )}

        {venue.status === "pending" && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.rejectButton,
                isProcessing && styles.disabledButton,
              ]}
              disabled={isProcessing}
              onPress={() => confirmReview(venue._id, "rejected")}
            >
              {isProcessing ? (
                <ActivityIndicator color={COLORS.red} />
              ) : (
                <>
                  <Ionicons
                    name="close-circle-outline"
                    size={19}
                    color={COLORS.red}
                  />
                  <Text style={styles.rejectButtonText}>Reject</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.approveButton,
                isProcessing && styles.disabledButton,
              ]}
              disabled={isProcessing}
              onPress={() => confirmReview(venue._id, "approved")}
            >
              {isProcessing ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={19}
                    color={COLORS.white}
                  />
                  <Text style={styles.approveButtonText}>Approve</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Manage Venues</Text>
          <Text style={styles.headerSubtitle}>
            Review and manage venue requests
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onRefresh}
        >
          <Ionicons name="refresh" size={21} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContent}
        >
          {filters.map((item) => {
            const active = filter === item.value;

            return (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.filterButton,
                  active && styles.activeFilterButton,
                ]}
                onPress={() => setFilter(item.value)}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.activeFilterText,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.teal]}
          />
        }
      >
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.teal} />
            <Text style={styles.loadingText}>Loading venues...</Text>
          </View>
        ) : venues.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="business-outline"
                size={38}
                color={COLORS.teal}
              />
            </View>

            <Text style={styles.emptyTitle}>No Venues Found</Text>
            <Text style={styles.emptyText}>
              There are no {filter === "all" ? "" : filter} venues to display.
            </Text>

            <TouchableOpacity
              style={styles.emptyRefresh}
              onPress={onRefresh}
            >
              <Ionicons name="refresh" size={17} color={COLORS.white} />
              <Text style={styles.emptyRefreshText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={styles.resultCount}>
              {venues.length} venue{venues.length !== 1 ? "s" : ""} found
            </Text>

            {venues.map(renderVenue)}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 18 : 15,
    paddingBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 23,
    fontWeight: "800",
  },
  headerSubtitle: {
    color: "#C4D4E0",
    fontSize: 13,
    marginTop: 5,
  },
  refreshButton: {
    height: 42,
    width: 42,
    borderRadius: 13,
    backgroundColor: COLORS.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  filterContainer: {
    backgroundColor: COLORS.white,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterContent: {
    paddingHorizontal: 16,
    gap: 9,
  },
  filterButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#F1F5F5",
  },
  activeFilterButton: {
    backgroundColor: COLORS.teal,
  },
  filterText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
  },
  activeFilterText: {
    color: COLORS.white,
  },
  scroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 35,
  },
  resultCount: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 12,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  venueIcon: {
    height: 48,
    width: 48,
    borderRadius: 14,
    backgroundColor: COLORS.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  venueTitleContainer: {
    flex: 1,
    marginLeft: 11,
    marginRight: 7,
  },
  venueName: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
  },
  city: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
    gap: 9,
  },
  infoText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
  },
  detailsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  detailBox: {
    flex: 1,
    backgroundColor: "#F5F8F8",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    gap: 4,
  },
  detailValue: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800",
  },
  detailLabel: {
    color: COLORS.muted,
    fontSize: 11,
  },
  description: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 13,
  },
  rejectionReason: {
    color: COLORS.red,
    fontSize: 12,
    marginTop: 12,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    minHeight: 45,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  rejectButton: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  approveButton: {
    backgroundColor: COLORS.teal,
  },
  rejectButtonText: {
    color: COLORS.red,
    fontWeight: "800",
    fontSize: 13,
  },
  approveButtonText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.6,
  },
  center: {
    paddingTop: 80,
    alignItems: "center",
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 75,
    paddingHorizontal: 25,
  },
  emptyIcon: {
    width: 75,
    height: 75,
    borderRadius: 25,
    backgroundColor: COLORS.mint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.navy,
    fontSize: 19,
    fontWeight: "800",
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: "center",
    marginTop: 7,
    lineHeight: 20,
  },
  emptyRefresh: {
    backgroundColor: COLORS.teal,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 20,
  },
  emptyRefreshText: {
    color: COLORS.white,
    fontWeight: "700",
  },
});
