
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  Dimensions,
  StatusBar,
  Modal,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../../lib/api";
import ImageViewer from "react-native-image-zoom-viewer";

const { width } = Dimensions.get("window");

const COLORS = {
  navy: "#102A43",
  teal: "#0F766E",
  tealDark: "#115E59",
  mint: "#F0FDFA",
  background: "#F5F8FA",
  white: "#FFFFFF",
  text: "#243B53",
  muted: "#8293A5",
  border: "#E5EDF1",
  green: "#16845B",
  greenLight: "#EAF8F0",
  amber: "#D99116",
  black: "#000000",
};

export default function VenueDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [venue, setVenue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);
  const [failedPhotos, setFailedPhotos] = useState<string[]>([]);
  const [viewerVisible, setViewerVisible] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadVenue() {
      try {
        const data = await apiRequest(`/venues/${id}`);
        if (mounted) setVenue(data.venue || data);
      } catch (error: any) {
        if (mounted) {
          Alert.alert("Unable to load venue", error.message || "Please try again.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadVenue();

    return () => {
      mounted = false;
    };
  }, [id]);

  const photos = useMemo(() => {
    if (!Array.isArray(venue?.images)) return [];

    return venue.images
      .map((item: any) => {
        if (typeof item === "string") return item;
        return item?.url || item?.uri || item?.secure_url || null;
      })
      .filter((item: any): item is string => typeof item === "string" && item.length > 0);
  }, [venue]);

  const validPhotos = photos.filter(
    (photo: string) => !failedPhotos.includes(photo)
  );

  const openImage = (index: number) => {
    if (!validPhotos.length) return;
    setActivePhoto(index);
    setViewerVisible(true);
  };

  const markPhotoFailed = (photo: string) => {
    setFailedPhotos(previous =>
      previous.includes(photo) ? previous : [...previous, photo]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <ActivityIndicator size="large" color={COLORS.teal} />
        <Text style={styles.loadingText}>Loading venue details...</Text>
      </View>
    );
  }

  if (!venue) {
    return (
      <View style={styles.center}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <View style={styles.emptyIcon}>
          <Ionicons name="business-outline" size={42} color={COLORS.teal} />
        </View>
        <Text style={styles.notFound}>Venue not found</Text>
        <Text style={styles.notFoundSub}>
          This venue may have been removed or is currently unavailable.
        </Text>
        <TouchableOpacity style={styles.goBackButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={17} color={COLORS.white} />
          <Text style={styles.goBackText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentPhoto = photos[activePhoto];
  const price = venue.pricePerEvent ?? venue.price;

  const formattedPrice =
    price !== undefined && price !== null && price !== ""
      ? Number(price).toLocaleString("en-IN")
      : null;

  const amenities = Array.isArray(venue.amenities)
    ? venue.amenities
    : [];

  const isApproved =
    String(venue.status || "").toLowerCase() === "approved";

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* VENUE IMAGE */}
        <View style={styles.hero}>
          {currentPhoto && !failedPhotos.includes(currentPhoto) ? (
            <TouchableOpacity
              activeOpacity={0.95}
              style={styles.heroTouchable}
              onPress={() => openImage(activePhoto)}
            >
              <Image
                source={{ uri: currentPhoto }}
                style={styles.heroImage}
                resizeMode="cover"
                onError={() => markPhotoFailed(currentPhoto)}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.imageFallback}>
              <Ionicons name="business-outline" size={65} color="#FFFFFF" />
              <Text style={styles.fallbackTitle}>Venuecart</Text>
              <Text style={styles.fallbackSubtitle}>
                Venue image not available
              </Text>
            </View>
          )}

          <View style={styles.imageOverlay} pointerEvents="none" />

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
          </TouchableOpacity>

          {isApproved && (
            <View style={styles.approvedBadge}>
              <Ionicons name="checkmark-circle" size={15} color="#FFFFFF" />
              <Text style={styles.approvedText}>VERIFIED VENUE</Text>
            </View>
          )}

          <View style={styles.photoCounter}>
            <Ionicons name="images-outline" size={15} color="#FFFFFF" />
            <Text style={styles.counterText}>
              {photos.length ? `${activePhoto + 1} / ${photos.length}` : "No photos"}
            </Text>
          </View>

          {validPhotos.length > 0 && (
            <TouchableOpacity
              style={styles.viewImageButton}
              onPress={() => openImage(activePhoto)}
            >
              <Ionicons name="expand-outline" size={16} color="#FFFFFF" />
              <Text style={styles.viewImageText}>View Photos</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* PHOTO GALLERY */}
        {photos.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.gallery}
          >
            {photos.map((photo: string, index: number) => (
              <TouchableOpacity
                key={`${photo}-${index}`}
                onPress={() => {
                  setActivePhoto(index);
                  if (!failedPhotos.includes(photo)) openImage(index);
                }}
                style={[
                  styles.thumbnailBox,
                  activePhoto === index && styles.activeThumbnail,
                ]}
              >
                {failedPhotos.includes(photo) ? (
                  <View style={styles.thumbnailFallback}>
                    <Ionicons name="image-outline" size={22} color={COLORS.teal} />
                  </View>
                ) : (
                  <Image
                    source={{ uri: photo }}
                    style={styles.thumbnail}
                    resizeMode="cover"
                    onError={() => markPhotoFailed(photo)}
                  />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <View style={styles.content}>
          {/* TITLE */}
          <View style={styles.titleRow}>
            <View style={styles.titleContainer}>
              <Text style={styles.venueName}>{venue.name || "Venue"}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location" size={17} color={COLORS.teal} />
                <Text style={styles.location}>
                  {[venue.address, venue.city].filter(Boolean).join(", ") ||
                    "Location not available"}
                </Text>
              </View>
            </View>
            {isApproved && (
              <View style={styles.verifiedIcon}>
                <Ionicons name="shield-checkmark" size={23} color={COLORS.teal} />
              </View>
            )}
          </View>

          {/* QUICK DETAILS */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <View style={styles.statIcon}>
                <Ionicons name="wallet-outline" size={22} color={COLORS.teal} />
              </View>
              <Text style={styles.statLabel}>STARTING PRICE</Text>
              <Text style={styles.statValue}>
                {formattedPrice ? `₹${formattedPrice}` : "Contact owner"}
              </Text>
              <Text style={styles.statHint}>Per event</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statIcon}>
                <Ionicons name="people-outline" size={22} color={COLORS.teal} />
              </View>
              <Text style={styles.statLabel}>GUEST CAPACITY</Text>
              <Text style={styles.statValue}>
                {venue.capacity
                  ? Number(venue.capacity).toLocaleString("en-IN")
                  : "Contact owner"}
              </Text>
              <Text style={styles.statHint}>Maximum guests</Text>
            </View>
          </View>

          {/* ABOUT */}
          <View style={styles.card}>
            <View style={styles.headingRow}>
              <View style={styles.headingIcon}>
                <Ionicons name="information-circle-outline" size={21} color={COLORS.teal} />
              </View>
              <Text style={styles.sectionTitle}>About This Venue</Text>
            </View>
            <Text style={styles.description}>
              {venue.description || "No description available."}
            </Text>
          </View>

          {/* VENUE INFORMATION */}
          <View style={styles.card}>
            <View style={styles.headingRow}>
              <View style={styles.headingIcon}>
                <Ionicons name="business-outline" size={21} color={COLORS.teal} />
              </View>
              <Text style={styles.sectionTitle}>Venue Information</Text>
            </View>

            <InfoRow label="Venue Name" value={venue.name} />
            <InfoRow label="City" value={venue.city} />
            <InfoRow label="Address" value={venue.address} />
            <InfoRow label="Venue Type" value={venue.venueType} />
            <InfoRow label="Total Photos" value={String(photos.length)} />
          </View>

          {/* AMENITIES */}
          {amenities.length > 0 && (
            <View style={styles.card}>
              <View style={styles.headingRow}>
                <View style={styles.headingIcon}>
                  <Ionicons name="sparkles-outline" size={21} color={COLORS.teal} />
                </View>
                <Text style={styles.sectionTitle}>Facilities & Amenities</Text>
              </View>

              <View style={styles.amenities}>
                {amenities.map((item: any, index: number) => {
                  const label =
                    typeof item === "string"
                      ? item
                      : item?.name || item?.label || "Facility";

                  return (
                    <View key={index} style={styles.amenity}>
                      <Ionicons
                        name="checkmark-circle"
                        size={16}
                        color={COLORS.green}
                      />
                      <Text style={styles.amenityText}>{label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* BOOKING NOTICE */}
          <View style={styles.notice}>
            <View style={styles.noticeIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={23}
                color={COLORS.green}
              />
            </View>
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>Book with confidence</Text>
              <Text style={styles.noticeText}>
                Check availability and confirm your event details before booking this venue.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* FULL SCREEN IMAGE VIEWER */}
      <Modal
        visible={viewerVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={styles.viewerContainer}>
          <ImageViewer
            imageUrls={validPhotos.map((photo: string) => ({ url: photo }))}
            index={Math.max(
              0,
              validPhotos.indexOf(photos[activePhoto])
            )}
            enableSwipeDown
            onSwipeDown={() => setViewerVisible(false)}
            onChange={(index?: number) => {
              if (index !== undefined) {
                const selected = validPhotos[index];
                const originalIndex = photos.indexOf(selected);
                if (originalIndex >= 0) setActivePhoto(originalIndex);
              }
            }}
            backgroundColor="#000000"
            saveToLocalByLongPress={false}
            enablePreload
            renderIndicator={(currentIndex, allSize) => (
              <View style={styles.viewerCounter}>
                <Text style={styles.viewerCounterText}>
                  {currentIndex} / {allSize}
                </Text>
              </View>
            )}
            renderHeader={() => (
              <TouchableOpacity
                style={styles.closeViewer}
                onPress={() => setViewerVisible(false)}
              >
                <Ionicons name="close" size={30} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            loadingRender={() => (
              <ActivityIndicator size="large" color="#FFFFFF" />
            )}
            renderImage={(props: any) => (
              <Image {...props} style={props.style} resizeMode="contain" />
            )}
          />
        </View>
      </Modal>

      {/* FIXED BOOKING BAR */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomPrice}>
          <Text style={styles.bottomLabel}>Starting from</Text>
          <Text style={styles.bottomValue}>
            {formattedPrice ? `₹${formattedPrice}` : "Contact owner"}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.bookButton}
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: "/venue/book",
              params: {
                venueId: String(venue._id || id),
                venueName: String(venue.name || "Venue"),
              },
            })
          }
        >
          <Text style={styles.bookText}>Book This Venue</Text>
          <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value?: any }) {
  if (value === undefined || value === null || value === "") return null;

  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{String(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
    padding: 25,
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 13,
    fontSize: 13,
    fontWeight: "600",
  },
  emptyIcon: {
    width: 85,
    height: 85,
    borderRadius: 28,
    backgroundColor: COLORS.mint,
    justifyContent: "center",
    alignItems: "center",
  },
  notFound: {
    fontSize: 22,
    fontWeight: "900",
    color: COLORS.navy,
    marginTop: 18,
  },
  notFoundSub: {
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 8,
  },
  goBackButton: {
    backgroundColor: COLORS.teal,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 13,
    marginTop: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  goBackText: {
    color: COLORS.white,
    fontWeight: "800",
  },
  hero: {
    width,
    height: 310,
    backgroundColor: COLORS.navy,
    position: "relative",
    overflow: "hidden",
  },
  heroTouchable: {
    width: "100%",
    height: "100%",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.navy,
  },
  fallbackTitle: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: "900",
    marginTop: 10,
  },
  fallbackSubtitle: {
    color: "#D5E5E8",
    marginTop: 5,
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8,30,45,0.18)",
  },
  backButton: {
    position: "absolute",
    top: 48,
    left: 17,
    width: 45,
    height: 45,
    borderRadius: 25,
    backgroundColor: "rgba(10,35,50,0.65)",
    justifyContent: "center",
    alignItems: "center",
  },
  approvedBadge: {
    position: "absolute",
    bottom: 17,
    left: 17,
    backgroundColor: COLORS.green,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  approvedText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  photoCounter: {
    position: "absolute",
    right: 16,
    bottom: 17,
    backgroundColor: "rgba(10,35,50,0.72)",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  counterText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },
  viewImageButton: {
    position: "absolute",
    right: 16,
    top: 48,
    backgroundColor: "rgba(10,35,50,0.72)",
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  viewImageText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },
  gallery: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  thumbnailBox: {
    width: 78,
    height: 65,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  activeThumbnail: {
    borderColor: COLORS.teal,
  },
  thumbnail: {
    width: "100%",
    height: "100%",
  },
  thumbnailFallback: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.mint,
  },
  content: {
    paddingHorizontal: 17,
    paddingTop: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  titleContainer: {
    flex: 1,
  },
  venueName: {
    fontSize: 27,
    fontWeight: "900",
    color: COLORS.navy,
    letterSpacing: -0.5,
  },
  verifiedIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.mint,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
    marginTop: 9,
  },
  location: {
    color: COLORS.muted,
    fontSize: 13,
    flex: 1,
    lineHeight: 19,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 17,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 145,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.mint,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 11,
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  statValue: {
    color: COLORS.teal,
    fontSize: 17,
    fontWeight: "900",
    marginTop: 7,
  },
  statHint: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  headingIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: COLORS.mint,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "900",
  },
  description: {
    color: "#526779",
    fontSize: 13,
    lineHeight: 23,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF2F5",
    gap: 15,
  },
  infoLabel: {
    color: COLORS.muted,
    fontSize: 12,
    flex: 1,
  },
  infoValue: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "700",
    flex: 1.5,
    textAlign: "right",
  },
  amenities: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  amenity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
  },
  amenityText: {
    color: "#38634F",
    fontSize: 11,
    fontWeight: "700",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.greenLight,
    padding: 15,
    borderRadius: 16,
    marginBottom: 15,
  },
  noticeIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 4,
  },
  noticeText: {
    color: "#587363",
    fontSize: 11,
    lineHeight: 18,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bottomPrice: {
    flex: 1,
  },
  bottomLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "600",
  },
  bottomValue: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "900",
    marginTop: 4,
  },
  bookButton: {
    flex: 1.4,
    minHeight: 52,
    backgroundColor: COLORS.teal,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingHorizontal: 10,
  },
  bookText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "900",
  },
  viewerContainer: {
    flex: 1,
    backgroundColor: COLORS.black,
  },
  closeViewer: {
    position: "absolute",
    top: 45,
    right: 20,
    zIndex: 100,
    width: 45,
    height: 45,
    borderRadius: 25,
    backgroundColor: "rgba(40,40,40,0.65)",
    justifyContent: "center",
    alignItems: "center",
  },
  viewerCounter: {
    position: "absolute",
    top: 55,
    alignSelf: "center",
  },
  viewerCounterText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
  },
});
