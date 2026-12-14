import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  ImageBackground,
  Platform,
  KeyboardAvoidingView,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { apiRequest } from "../../lib/api";

const PURPLE = "#6D42C1";
const DARK = "#211638";
const MUTED = "#81798D";
const BORDER = "#EEEAF4";
const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Replace this URL with a locally bundled image if you prefer offline artwork.
const HERO_IMAGE =
  "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=85";

type VenueImage = ImagePicker.ImagePickerAsset;

export default function NewVenueScreen() {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [capacity, setCapacity] = useState("");
  const [selectedImages, setSelectedImages] = useState<VenueImage[]>([]);
  const [loading, setLoading] = useState(false);

  const pickImages = async () => {
    try {
      const remaining = MAX_IMAGES - selectedImages.length;

      if (remaining <= 0) {
        Alert.alert("Photo limit reached", `You can add up to ${MAX_IMAGES} photos.`);
        return;
      }

      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission required", "Please allow gallery access to select venue photos.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) return;

      const validAssets = result.assets.filter((asset) => {
        const validType =
          !asset.mimeType ||
          ["image/jpeg", "image/png", "image/webp"].includes(asset.mimeType);
        const validSize = asset.fileSize === undefined || asset.fileSize <= MAX_FILE_SIZE;
        return validType && validSize;
      });

      if (validAssets.length !== result.assets.length) {
        Alert.alert(
          "Some photos were skipped",
          "Use JPEG, PNG or WebP images up to 5 MB each."
        );
      }

      setSelectedImages((previous) => [...previous, ...validAssets].slice(0, MAX_IMAGES));
    } catch (error: any) {
      Alert.alert("Unable to select photos", error?.message || "Please try again.");
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages((previous) => previous.filter((_, i) => i !== index));
  };

  const uploadImages = async (): Promise<string[]> => {
    if (!selectedImages.length) return [];

    const formData = new FormData();

    for (let index = 0; index < selectedImages.length; index++) {
      const image = selectedImages[index];
      const extension =
        image.mimeType === "image/png"
          ? "png"
          : image.mimeType === "image/webp"
          ? "webp"
          : "jpg";
      const fileName = image.fileName || `venue-image-${index + 1}.${extension}`;
      const mimeType = image.mimeType || "image/jpeg";

      if (Platform.OS === "web") {
        let file = image.file;

        if (!file) {
          const response = await fetch(image.uri);
          if (!response.ok) throw new Error("Unable to read the selected image.");
          const blob = await response.blob();
          file = new File([blob], fileName, { type: mimeType });
        }

        formData.append("images", file, fileName);
      } else {
        formData.append(
          "images",
          { uri: image.uri, name: fileName, type: mimeType } as any
        );
      }
    }

    const result: any = await apiRequest("/venues/upload", {
      method: "POST",
      body: formData,
    });

    if (!Array.isArray(result.images)) {
      throw new Error("The server did not return uploaded image URLs.");
    }

    return result.images;
  };

  const saveVenue = async () => {
    if (loading) return;

    if (!name.trim() || !city.trim() || !address.trim()) {
      Alert.alert("Required information", "Please enter venue name, city and full address.");
      return;
    }

    const priceValue = Number(price);
    const capacityValue = Number(capacity);

    if (price.trim() === "" || !Number.isFinite(priceValue) || priceValue < 0) {
      Alert.alert("Check starting price", "Please enter a valid price per event.");
      return;
    }

    if (capacity.trim() === "" || !Number.isInteger(capacityValue) || capacityValue < 1) {
      Alert.alert("Check guest capacity", "Please enter a valid whole number of guests.");
      return;
    }

    try {
      setLoading(true);
      const imageUrls = await uploadImages();

      const result = await apiRequest("/venues", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          city: city.trim(),
          address: address.trim(),
          description: description.trim(),
          pricePerEvent: priceValue,
          capacity: capacityValue,
          images: imageUrls,
        }),
      });

      console.log("VENUE CREATED:", result);

      Alert.alert(
        "Venue submitted successfully",
        "Your listing has been sent for admin review. It will appear publicly after approval.",
        [{ text: "Continue", onPress: () => router.replace("/(tabs)") }]
      );
    } catch (error: any) {
      console.error("VENUE SUBMISSION ERROR:", error);
      Alert.alert("Submission failed", error?.message || "Unable to submit your venue. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderFieldLabel = (label: string, required = false) => (
    <Text style={styles.label}>
      {label}
      {required ? <Text style={styles.required}> *</Text> : null}
    </Text>
  );

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Large visual hero */}
        <ImageBackground
          source={{ uri: HERO_IMAGE }}
          style={styles.hero}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroShade} />
          <View style={styles.heroTopRow}>
            <View style={styles.aiBadge}>
              <Ionicons name="sparkles" size={14} color="#FFFFFF" />
              <Text style={styles.aiBadgeText}>SMART VENUE SHOWCASE</Text>
            </View>
            <View style={styles.heroIcon}>
              <Ionicons name="business" size={21} color="#FFFFFF" />
            </View>
          </View>

          <View style={styles.heroContent}>
            <Text style={styles.heroEyebrow}>WELCOME TO VENUECART</Text>
            <Text style={styles.heroTitle}>Make your venue{ "\n" }stand out.</Text>
            <Text style={styles.heroDescription}>
              Create a beautiful listing, highlight your facilities and connect with more event hosts.
            </Text>
            <View style={styles.heroFeatureRow}>
              <View style={styles.heroFeature}>
                <Ionicons name="images-outline" size={14} color="#FFFFFF" />
                <Text style={styles.heroFeatureText}>Photo gallery</Text>
              </View>
              <View style={styles.heroFeature}>
                <Ionicons name="people-outline" size={14} color="#FFFFFF" />
                <Text style={styles.heroFeatureText}>Guest capacity</Text>
              </View>
              <View style={styles.heroFeature}>
                <Ionicons name="shield-checkmark-outline" size={14} color="#FFFFFF" />
                <Text style={styles.heroFeatureText}>Admin reviewed</Text>
              </View>
            </View>
          </View>
        </ImageBackground>

        <View style={styles.introRow}>
          <View style={styles.introIcon}>
            <Ionicons name="sparkles" size={20} color={PURPLE} />
          </View>
          <View style={styles.introCopy}>
            <Text style={styles.heading}>List your venue</Text>
            <Text style={styles.subtitle}>
              Add accurate details and high-quality photos to help customers choose your space.
            </Text>
          </View>
        </View>

        {/* Progress / quality guidance */}
        <View style={styles.tipCard}>
          <View style={styles.tipIcon}>
            <Ionicons name="bulb-outline" size={19} color="#A66A12" />
          </View>
          <View style={styles.tipCopy}>
            <Text style={styles.tipTitle}>Create a great first impression</Text>
            <Text style={styles.tipText}>
              Use a clear venue name, complete address, transparent pricing and bright photos.
            </Text>
          </View>
        </View>

        {/* Venue information */}
        <View style={styles.formCard}>
          <View style={styles.sectionTop}>
            <View style={styles.sectionIcon}>
              <Ionicons name="business-outline" size={19} color={PURPLE} />
            </View>
            <View style={styles.sectionCopy}>
              <Text style={styles.sectionHeading}>Venue information</Text>
              <Text style={styles.sectionSubheading}>Tell customers about your property</Text>
            </View>
            <Text style={styles.stepText}>01 / 03</Text>
          </View>

          {renderFieldLabel("Venue name", true)}
          <View style={styles.inputWrap}>
            <Ionicons name="storefront-outline" size={18} color="#9A91A8" />
            <TextInput
              style={styles.input}
              placeholder="e.g. The Grand Palace"
              placeholderTextColor="#AAA3B3"
              value={name}
              onChangeText={setName}
              editable={!loading}
              returnKeyType="next"
            />
          </View>

          {renderFieldLabel("City", true)}
          <View style={styles.inputWrap}>
            <Ionicons name="location-outline" size={18} color="#9A91A8" />
            <TextInput
              style={styles.input}
              placeholder="Enter city"
              placeholderTextColor="#AAA3B3"
              value={city}
              onChangeText={setCity}
              editable={!loading}
              returnKeyType="next"
            />
          </View>

          {renderFieldLabel("Complete address", true)}
          <View style={[styles.inputWrap, styles.addressWrap]}>
            <Ionicons name="map-outline" size={18} color="#9A91A8" style={styles.addressIcon} />
            <TextInput
              style={[styles.input, styles.addressInput]}
              placeholder="Street, area, landmark and PIN code"
              placeholderTextColor="#AAA3B3"
              value={address}
              onChangeText={setAddress}
              editable={!loading}
              multiline
            />
          </View>

          {renderFieldLabel("About your venue")}
          <TextInput
            style={[styles.textArea, styles.descriptionArea]}
            placeholder="Describe your venue, event spaces, decoration, parking, catering and special facilities..."
            placeholderTextColor="#AAA3B3"
            multiline
            textAlignVertical="top"
            value={description}
            onChangeText={setDescription}
            editable={!loading}
          />
          <Text style={styles.helperText}>A detailed description helps customers understand what makes your venue special.</Text>
        </View>

        {/* Pricing and capacity */}
        <View style={styles.formCard}>
          <View style={styles.sectionTop}>
            <View style={styles.sectionIcon}>
              <Ionicons name="pricetag-outline" size={19} color={PURPLE} />
            </View>
            <View style={styles.sectionCopy}>
              <Text style={styles.sectionHeading}>Pricing & capacity</Text>
              <Text style={styles.sectionSubheading}>Set clear expectations for customers</Text>
            </View>
            <Text style={styles.stepText}>02 / 03</Text>
          </View>

          <View style={styles.twoColumn}>
            <View style={styles.halfField}>
              {renderFieldLabel("Starting price", true)}
              <View style={styles.inputWrap}>
                <Text style={styles.rupee}>₹</Text>
                <TextInput
                  style={styles.input}
                  placeholder="25000"
                  placeholderTextColor="#AAA3B3"
                  keyboardType="numeric"
                  value={price}
                  onChangeText={setPrice}
                  editable={!loading}
                />
              </View>
              <Text style={styles.helperText}>Per event</Text>
            </View>

            <View style={styles.halfField}>
              {renderFieldLabel("Guest capacity", true)}
              <View style={styles.inputWrap}>
                <Ionicons name="people-outline" size={17} color="#9A91A8" />
                <TextInput
                  style={styles.input}
                  placeholder="500"
                  placeholderTextColor="#AAA3B3"
                  keyboardType="number-pad"
                  value={capacity}
                  onChangeText={setCapacity}
                  editable={!loading}
                />
              </View>
              <Text style={styles.helperText}>Maximum guests</Text>
            </View>
          </View>

          <View style={styles.priceNote}>
            <Ionicons name="information-circle-outline" size={17} color={PURPLE} />
            <Text style={styles.priceNoteText}>
              Enter your starting event price. You can explain package inclusions in the description.
            </Text>
          </View>
        </View>

        {/* Photos */}
        <View style={styles.formCard}>
          <View style={styles.sectionTop}>
            <View style={styles.sectionIcon}>
              <Ionicons name="images-outline" size={19} color={PURPLE} />
            </View>
            <View style={styles.sectionCopy}>
              <Text style={styles.sectionHeading}>Venue photo gallery</Text>
              <Text style={styles.sectionSubheading}>Show your best spaces and facilities</Text>
            </View>
            <Text style={styles.stepText}>03 / 03</Text>
          </View>

          <View style={styles.photoCountRow}>
            <Text style={styles.photoCountLabel}>Photos added</Text>
            <Text style={styles.photoCountValue}>{selectedImages.length} of {MAX_IMAGES}</Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${(selectedImages.length / MAX_IMAGES) * 100}%` },
              ]}
            />
          </View>

          <TouchableOpacity
            style={styles.uploadBox}
            onPress={pickImages}
            activeOpacity={0.82}
            disabled={loading || selectedImages.length >= MAX_IMAGES}
          >
            <View style={styles.uploadGraphic}>
              <View style={styles.uploadGraphicCircle}>
                <Ionicons name="cloud-upload" size={29} color={PURPLE} />
              </View>
              <View style={styles.uploadSparkle}>
                <Ionicons name="sparkles" size={14} color="#E0A23D" />
              </View>
            </View>
            <Text style={styles.uploadTitle}>Upload venue photos</Text>
            <Text style={styles.uploadDescription}>Tap to browse your gallery</Text>
            <View style={styles.uploadFormatPill}>
              <Ionicons name="checkmark-circle" size={12} color="#438B65" />
              <Text style={styles.uploadFormats}>JPEG, PNG or WebP · Up to 5 MB each</Text>
            </View>
            <Text style={styles.uploadLimit}>Maximum {MAX_IMAGES} photos</Text>
          </TouchableOpacity>

          {selectedImages.length > 0 ? (
            <View style={styles.previewGrid}>
              {selectedImages.map((image, index) => (
                <View key={`${image.uri}-${index}`} style={styles.previewItem}>
                  <Image source={{ uri: image.uri }} style={styles.previewImage} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                    disabled={loading}
                  >
                    <Ionicons name="close" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                  {index === 0 ? (
                    <View style={styles.coverBadge}>
                      <Ionicons name="star" size={9} color="#FFFFFF" />
                      <Text style={styles.coverBadgeText}>COVER</Text>
                    </View>
                  ) : null}
                </View>
              ))}
              {selectedImages.length < MAX_IMAGES ? (
                <TouchableOpacity style={styles.addMoreTile} onPress={pickImages} disabled={loading}>
                  <Ionicons name="add" size={26} color={PURPLE} />
                  <Text style={styles.addMoreText}>Add more</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <View style={styles.emptyPhotoHint}>
              <Ionicons name="image-outline" size={16} color="#9B91AA" />
              <Text style={styles.emptyPhotoText}>Your selected photos will appear here.</Text>
            </View>
          )}
        </View>

        {/* Review note */}
        <View style={styles.reviewCard}>
          <View style={styles.reviewIcon}>
            <Ionicons name="shield-checkmark-outline" size={21} color="#438B65" />
          </View>
          <View style={styles.reviewCopy}>
            <Text style={styles.reviewTitle}>What happens next?</Text>
            <Text style={styles.reviewText}>
              Our admin team will review your venue details and photos. Your listing will become visible to customers after approval.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.disabledButton]}
          onPress={saveVenue}
          disabled={loading}
          activeOpacity={0.86}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="paper-plane-outline" size={19} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>Submit venue for review</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footerText}>
          By submitting, you confirm that the venue information is accurate.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F6F4FA" },
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 42 },

  hero: {
    minHeight: 315,
    borderRadius: 25,
    overflow: "hidden",
    padding: 20,
    justifyContent: "space-between",
    backgroundColor: "#38265C",
    marginBottom: 23,
  },
  heroImage: { borderRadius: 25 },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(23, 13, 42, 0.66)",
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  aiBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.26)",
  },
  aiBadgeText: { color: "#FFFFFF", fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  heroIcon: {
    width: 39,
    height: 39,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroContent: { marginTop: 35 },
  heroEyebrow: { color: "#E3D5FF", fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  heroTitle: { color: "#FFFFFF", fontSize: 34, lineHeight: 39, fontWeight: "900", marginTop: 8 },
  heroDescription: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
    maxWidth: 310,
  },
  heroFeatureRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 17 },
  heroFeature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  heroFeatureText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700" },

  introRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 15 },
  introIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: "#ECE5FA",
    alignItems: "center",
    justifyContent: "center",
  },
  introCopy: { flex: 1 },
  heading: { color: DARK, fontSize: 22, fontWeight: "900" },
  subtitle: { color: MUTED, fontSize: 12, lineHeight: 18, marginTop: 3 },

  tipCard: {
    flexDirection: "row",
    gap: 11,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FFF9ED",
    borderWidth: 1,
    borderColor: "#F5E8CB",
    marginBottom: 17,
  },
  tipIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#FFF0D1",
    alignItems: "center",
    justifyContent: "center",
  },
  tipCopy: { flex: 1 },
  tipTitle: { color: "#5B431D", fontSize: 12, fontWeight: "900" },
  tipText: { color: "#806C4C", fontSize: 11, lineHeight: 17, marginTop: 4 },

  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 21,
    padding: 17,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#2B1945",
    shadowOpacity: 0.045,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  sectionTop: { flexDirection: "row", alignItems: "center", marginBottom: 21 },
  sectionIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: "#F0EBFA",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sectionCopy: { flex: 1 },
  sectionHeading: { color: DARK, fontSize: 16, fontWeight: "900" },
  sectionSubheading: { color: MUTED, fontSize: 10, marginTop: 3 },
  stepText: { color: "#A59BAC", fontSize: 9, fontWeight: "900", letterSpacing: 0.5 },

  label: { color: "#382F46", fontSize: 11, fontWeight: "800", marginBottom: 8 },
  required: { color: "#D94D64" },
  inputWrap: {
    minHeight: 49,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FAF9FC",
    borderWidth: 1,
    borderColor: "#EEEAF3",
    borderRadius: 13,
    paddingHorizontal: 13,
    marginBottom: 16,
  },
  input: { flex: 1, color: DARK, fontSize: 13, paddingVertical: 12 },
  addressWrap: { alignItems: "flex-start", paddingTop: 12 },
  addressIcon: { marginTop: 2 },
  addressInput: { minHeight: 55, textAlignVertical: "top", paddingTop: 0 },
  textArea: {
    minHeight: 105,
    backgroundColor: "#FAF9FC",
    borderWidth: 1,
    borderColor: "#EEEAF3",
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 13,
    color: DARK,
    fontSize: 13,
    lineHeight: 19,
  },
  descriptionArea: { marginBottom: 7 },
  helperText: { color: "#A39BAE", fontSize: 10, lineHeight: 15, marginBottom: 4 },

  twoColumn: { flexDirection: "row", gap: 11 },
  halfField: { flex: 1, minWidth: 0 },
  rupee: { color: "#8E849D", fontSize: 17, fontWeight: "800" },
  priceNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
    backgroundColor: "#F5F1FC",
    borderRadius: 11,
    padding: 11,
    marginTop: 3,
  },
  priceNoteText: { color: "#746487", fontSize: 10, lineHeight: 15, flex: 1 },

  photoCountRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  photoCountLabel: { color: "#62596F", fontSize: 11, fontWeight: "700" },
  photoCountValue: { color: PURPLE, fontSize: 11, fontWeight: "900" },
  progressTrack: { height: 6, backgroundColor: "#F0ECF5", borderRadius: 8, overflow: "hidden", marginBottom: 16 },
  progressFill: { height: "100%", backgroundColor: PURPLE, borderRadius: 8 },
  uploadBox: {
    alignItems: "center",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#BFAEE0",
    backgroundColor: "#FBF9FE",
    borderRadius: 17,
    paddingHorizontal: 12,
    paddingVertical: 20,
  },
  uploadGraphic: { position: "relative", marginBottom: 10 },
  uploadGraphicCircle: {
    width: 61,
    height: 61,
    borderRadius: 21,
    backgroundColor: "#EEE8FA",
    alignItems: "center",
    justifyContent: "center",
  },
  uploadSparkle: {
    position: "absolute",
    right: -5,
    top: -5,
    width: 25,
    height: 25,
    borderRadius: 10,
    backgroundColor: "#FFF1D8",
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTitle: { color: DARK, fontSize: 14, fontWeight: "900" },
  uploadDescription: { color: MUTED, fontSize: 11, marginTop: 5 },
  uploadFormatPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F0F7F2",
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginTop: 12,
  },
  uploadFormats: { color: "#65816D", fontSize: 9, fontWeight: "700" },
  uploadLimit: { color: "#A49BAD", fontSize: 9, marginTop: 8 },

  previewGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 15 },
  previewItem: { width: "31.5%", aspectRatio: 1, borderRadius: 13, overflow: "hidden", position: "relative" },
  previewImage: { width: "100%", height: "100%" },
  removeImageButton: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "rgba(30,20,42,0.78)",
    alignItems: "center",
    justifyContent: "center",
  },
  coverBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: PURPLE,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  coverBadgeText: { color: "#FFFFFF", fontSize: 8, fontWeight: "900" },
  addMoreTile: {
    width: "31.5%",
    aspectRatio: 1,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#D9CDED",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FBF9FE",
  },
  addMoreText: { color: PURPLE, fontSize: 9, fontWeight: "800", marginTop: 3 },
  emptyPhotoHint: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 14 },
  emptyPhotoText: { color: "#A39BAE", fontSize: 10 },

  reviewCard: {
    flexDirection: "row",
    gap: 11,
    backgroundColor: "#F0F8F3",
    borderWidth: 1,
    borderColor: "#DDEEE2",
    borderRadius: 16,
    padding: 14,
    marginBottom: 17,
  },
  reviewIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#DFF0E4",
    alignItems: "center",
    justifyContent: "center",
  },
  reviewCopy: { flex: 1 },
  reviewTitle: { color: "#315D40", fontSize: 12, fontWeight: "900" },
  reviewText: { color: "#5E7A67", fontSize: 10, lineHeight: 16, marginTop: 4 },

  submitButton: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: PURPLE,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 11,
    paddingHorizontal: 18,
    shadowColor: PURPLE,
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  submitButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  disabledButton: { opacity: 0.65 },
  footerText: { color: "#A39BAE", fontSize: 9, textAlign: "center", lineHeight: 15, marginTop: 12 },
});

