
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Platform,
  Image,
  Modal,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../../lib/api";

type VenueStatus = "pending" | "approved" | "rejected";
type FilterType = "pending" | "approved" | "rejected" | "all";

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
  images?: any[];
  amenities?: string[];
  owner?: {
    name?: string;
    email?: string;
    phone?: string;
  };
};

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
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // IMAGE URL HELPER

  const getVenueImages = (venue: Venue): string[] => {
    if (!Array.isArray(venue.images)) return [];

    return venue.images
      .map((image: any) => {
        const url =
          typeof image === "string"
            ? image
            : image?.url ||
              image?.uri ||
              image?.secure_url ||
              image?.imageUrl ||
              "";

        return typeof url === "string" ? url.trim() : "";
      })
      .filter((url) => /^https?:\/\//i.test(url));
  };

  // LOAD ALL VENUES IN ONE API REQUEST

  const loadVenues = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      const result = await apiRequest(
        "/admin/venues?status=all",
        { method: "GET" }
      );

      const list: Venue[] = Array.isArray(result)
        ? result
        : Array.isArray(result?.venues)
          ? result.venues
          : [];

      setVenues(list);
    } catch (error: any) {
      console.warn(
        "LOAD VENUES ERROR:",
        error?.message || error
      );

      Alert.alert(
        "Error",
        error?.message || "Unable to load venues"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // FETCH ALL VENUES WHEN SCREEN OPENS

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  // REFRESH

  const onRefresh = () => {
    setRefreshing(true);
    loadVenues(true);
  };

  // FILTER DATA LOCALLY - NO API REQUEST

  const filteredVenues = venues.filter((venue) => {
    if (filter === "all") return true;
    return venue.status === filter;
  });

  // APPROVE / REJECT

  const performReview = async (
    venueId: string,
    status: "approved" | "rejected"
  ) => {
    try {
      setProcessingId(venueId);

      const response = await apiRequest(
        `/admin/venues/${venueId}/review`,
        {
          method: "PATCH",
          body: {
            status,
            reason:
              status === "rejected"
                ? "Not approved by admin"
                : "",
          } as any,
        }
      );

      if (response?.success === false) {
        throw new Error(
          response?.message || "Venue status update failed"
        );
      }

      Alert.alert(
        "Success",
        status === "approved"
          ? "Venue approved successfully."
          : "Venue rejected successfully."
      );

      // Refresh complete venue list
      await loadVenues(true);
    } catch (error: any) {
      console.log("REVIEW ERROR:", error);

      Alert.alert(
        "Error",
        error?.message || "Unable to update venue status"
      );

      // Refresh list to keep data in sync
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
      if (confirmed) action();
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

  // FILTERS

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

  // VENUE CARD

  const renderVenue = (venue: Venue) => {
    const isProcessing = processingId === venue._id;
    const venueImages = getVenueImages(venue);

    return (
      <View key={venue._id} style={styles.card}>
        {/* HEADER */}

        <View style={styles.cardHeader}>
          <View style={styles.venueIcon}>
            <Ionicons
              name="business-outline"
              size={25}
              color={COLORS.teal}
            />
          </View>

          <View style={styles.venueTitleContainer}>
            <Text style={styles.venueName}>
              {venue.name}
            </Text>

            <Text style={styles.city}>
              <Ionicons name="location-outline" size={13} />
              {" "}{venue.city || "City not available"}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  `${getStatusColor(venue.status)}15`,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(venue.status) },
              ]}
            >
              {(venue.status || "pending").toUpperCase()}
            </Text>
          </View>
        </View>

        {/* VENUE IMAGE GALLERY */}

        <View style={styles.imageSection}>
          <View style={styles.imageHeading}>
            <Ionicons
              name="images-outline"
              size={19}
              color={COLORS.teal}
            />

            <Text style={styles.imageHeadingText}>
              Venue Photos ({venueImages.length})
            </Text>
          </View>

          {venueImages.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.imageList}
            >
              {venueImages.map((url, index) => (
                <TouchableOpacity
                  key={`${venue._id}-${index}`}
                  activeOpacity={0.85}
                  style={styles.imageWrapper}
                  onPress={() => setPreviewImage(url)}
                >
                  <Image
                    source={{ uri: url }}
                    style={styles.venueImage}
                    resizeMode="cover"
                    fadeDuration={0}
                  />

                  {index === 0 && (
                    <View style={styles.coverBadge}>
                      <Text style={styles.coverText}>
                        COVER
                      </Text>
                    </View>
                  )}

                  <View style={styles.imageNumber}>
                    <Text style={styles.imageNumberText}>
                      {index + 1}
                    </Text>
                  </View>

                  <View style={styles.zoomIcon}>
                    <Ionicons
                      name="expand-outline"
                      size={17}
                      color="#FFFFFF"
                    />
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.noImageBox}>
              <Ionicons
                name="image-outline"
                size={35}
                color={COLORS.muted}
              />
              <Text style={styles.noImageText}>
                No venue photos available.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.divider} />

        {/* OWNER INFORMATION */}

        <View style={styles.infoRow}>
          <Ionicons
            name="person-outline"
            size={17}
            color={COLORS.muted}
          />
          <Text style={styles.infoText}>
            {venue.owner?.name || "Owner not available"}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="mail-outline"
            size={17}
            color={COLORS.muted}
          />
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

        {/* DETAILS */}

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

            <Text style={styles.detailLabel}>
              Capacity
            </Text>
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

            <Text style={styles.detailLabel}>
              Price
            </Text>
          </View>
        </View>

        {!!venue.description && (
          <Text style={styles.description}>
            {venue.description}
          </Text>
        )}

        {!!venue.rejectionReason &&
          venue.status === "rejected" && (
            <Text style={styles.rejectionReason}>
              Reason: {venue.rejectionReason}
            </Text>
          )}

        {/* ACTION BUTTONS */}

        {venue.status === "pending" && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.rejectButton,
                isProcessing && styles.disabledButton,
              ]}
              disabled={isProcessing}
              onPress={() =>
                confirmReview(venue._id, "rejected")
              }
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
                  <Text style={styles.rejectButtonText}>
                    Reject
                  </Text>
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
              onPress={() =>
                confirmReview(venue._id, "approved")
              }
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
                  <Text style={styles.approveButtonText}>
                    Approve
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  // MAIN UI

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            Manage Venues
          </Text>

          <Text style={styles.headerSubtitle}>
            Review and manage venue requests
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onRefresh}
        >
          <Ionicons
            name="refresh"
            size={21}
            color={COLORS.white}
          />
        </TouchableOpacity>
      </View>

      {/* FILTER TABS */}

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

      {/* VIRTUALIZED VENUE LIST */}

      <FlatList
        style={styles.scroll}
        contentContainerStyle={styles.listContent}
        data={loading ? [] : filteredVenues}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => renderVenue(item)}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.teal]}
          />
        }
        ListHeaderComponent={
          !loading && filteredVenues.length > 0 ? (
            <View>
              <Text style={styles.resultCount}>
                {filteredVenues.length} venue
                {filteredVenues.length !== 1 ? "s" : ""} found
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator
                size="large"
                color={COLORS.teal}
              />
              <Text style={styles.loadingText}>
                Loading venues...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="business-outline"
                  size={38}
                  color={COLORS.teal}
                />
              </View>

              <Text style={styles.emptyTitle}>
                No Venues Found
              </Text>

              <Text style={styles.emptyText}>
                There are no {filter === "all" ? "" : filter} venues to display.
              </Text>

              <TouchableOpacity
                style={styles.emptyRefresh}
                onPress={onRefresh}
              >
                <Ionicons
                  name="refresh"
                  size={17}
                  color={COLORS.white}
                />
                <Text style={styles.emptyRefreshText}>
                  Refresh
                </Text>
              </TouchableOpacity>
            </View>
          )
        }
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        updateCellsBatchingPeriod={50}
      />

      {/* FULL SCREEN IMAGE PREVIEW MODAL */}

      <Modal
        visible={!!previewImage}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.previewOverlay}>
          <StatusBar hidden />

          <TouchableOpacity
            style={styles.previewClose}
            activeOpacity={0.8}
            onPress={() => setPreviewImage(null)}
          >
            <Ionicons
              name="close"
              size={30}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {previewImage && (
            <Image
              source={{ uri: previewImage }}
              style={styles.previewFullImage}
              resizeMode="contain"
              onError={(event) =>
                console.log(
                  "PREVIEW IMAGE ERROR:",
                  event.nativeEvent.error
                )
              }
            />
          )}

          <Text style={styles.previewHint}>
            Tap close or press back to return
          </Text>
        </View>
      </Modal>
    </View>
  );
}

// STYLES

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

  imageSection: {
    marginTop: 15,
    padding: 11,
    backgroundColor: "#F8FAFC",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  imageHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },

  imageHeadingText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
  },

  imageList: {
    gap: 10,
    paddingBottom: 5,
  },

  imageWrapper: {
    width: 175,
    height: 120,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
  },

  venueImage: {
    width: "100%",
    height: "100%",
  },

  coverBadge: {
    position: "absolute",
    bottom: 7,
    left: 7,
    backgroundColor: COLORS.teal,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },

  coverText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: "900",
  },

  imageNumber: {
    position: "absolute",
    top: 7,
    right: 7,
    backgroundColor: "rgba(0,0,0,0.65)",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  imageNumberText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "800",
  },

  zoomIcon: {
    position: "absolute",
    bottom: 7,
    right: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },

  noImageBox: {
    minHeight: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    padding: 15,
  },

  noImageText: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 8,
  },

  previewOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.97)",
    justifyContent: "center",
    alignItems: "center",
  },

  previewClose: {
    position: "absolute",
    top: Platform.OS === "android" ? 40 : 55,
    right: 20,
    zIndex: 10,
    width: 46,
    height: 46,
    borderRadius: 25,
    backgroundColor: "rgba(255,255,255,0.20)",
    alignItems: "center",
    justifyContent: "center",
  },

  previewFullImage: {
    width: "100%",
    height: "85%",
  },

  previewHint: {
    position: "absolute",
    bottom: 30,
    color: "#FFFFFF",
    fontSize: 12,
    opacity: 0.7,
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
