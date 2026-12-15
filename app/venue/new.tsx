
// import React, { useState } from "react";
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   ScrollView,
//   StyleSheet,
//   Alert,
//   ActivityIndicator,
//   Image,
//   ImageBackground,
//   Platform,
//   KeyboardAvoidingView,
// } from "react-native";

// import * as ImagePicker from "expo-image-picker";
// import { File as ExpoFile } from "expo-file-system";
// import { Ionicons } from "@expo/vector-icons";
// import { router } from "expo-router";
// import { apiRequest } from "../../lib/api";

// const PURPLE = "#6D42C1";
// const DARK = "#211638";
// const MUTED = "#81798D";
// const MAX_IMAGES = 6;
// const MAX_FILE_SIZE = 5 * 1024 * 1024;

// const HERO_IMAGE =
//   "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=85";

// type VenueImage = ImagePicker.ImagePickerAsset;

// export default function NewVenueScreen() {
//   const [name, setName] = useState("");
//   const [city, setCity] = useState("");
//   const [address, setAddress] = useState("");
//   const [description, setDescription] = useState("");
//   const [price, setPrice] = useState("");
//   const [capacity, setCapacity] = useState("");
//   const [selectedImages, setSelectedImages] = useState<VenueImage[]>([]);
//   const [loading, setLoading] = useState(false);

//   // PICK IMAGES
//   const pickImages = async () => {
//     try {
//       const remaining = MAX_IMAGES - selectedImages.length;

//       if (remaining <= 0) {
//         Alert.alert("Photo limit", "Maximum 6 photos allowed.");
//         return;
//       }

//       const permission =
//         await ImagePicker.requestMediaLibraryPermissionsAsync();

//       if (!permission.granted) {
//         Alert.alert(
//           "Permission required",
//           "Please allow gallery access."
//         );
//         return;
//       }

//       const result = await ImagePicker.launchImageLibraryAsync({
//         mediaTypes: ["images"],
//         allowsMultipleSelection: true,
//         selectionLimit: remaining,
//         quality: 0.85,
//       });

//       if (result.canceled || !result.assets?.length) return;

//       const validAssets = result.assets.filter((asset) => {
//         const validType =
//           !asset.mimeType ||
//           ["image/jpeg", "image/png", "image/webp"].includes(
//             asset.mimeType
//           );

//         const validSize =
//           asset.fileSize === undefined ||
//           asset.fileSize <= MAX_FILE_SIZE;

//         return validType && validSize;
//       });

//       if (validAssets.length !== result.assets.length) {
//         Alert.alert(
//           "Some photos skipped",
//           "Use JPEG, PNG or WebP images up to 5 MB."
//         );
//       }

//       setSelectedImages((previous) =>
//         [...previous, ...validAssets].slice(0, MAX_IMAGES)
//       );
//     } catch (error: any) {
//       Alert.alert(
//         "Image selection failed",
//         error?.message || "Please try again."
//       );
//     }
//   };

//   const removeImage = (index: number) => {
//     setSelectedImages((previous) =>
//       previous.filter((_, i) => i !== index)
//     );
//   };

//   // CREATE REACT NATIVE UPLOAD PART
//   const createImagePart = (image: VenueImage, index: number) => {
//     const mimeType = image.mimeType || "image/jpeg";

//     const extension =
//       mimeType === "image/png"
//         ? "png"
//         : mimeType === "image/webp"
//         ? "webp"
//         : "jpg";

//     const fileName =
//       image.fileName || `venue-${Date.now()}-${index}.${extension}`;

//     if (!image.uri) {
//       throw new Error(`Image ${index + 1} has no URI.`);
//     }

//     if (Platform.OS === "web") {
//       if (!image.file) {
//         throw new Error("Unable to access selected browser image.");
//       }

//       return {
//         webFile: image.file,
//         fileName,
//       };
//     }

//     // Verify the local image URI using Expo FileSystem.
//     const localFile = new ExpoFile(image.uri);

//     if (!localFile.exists) {
//       throw new Error(
//         `Selected image ${index + 1} is not accessible. Please select it again.`
//       );
//     }

//     return {
//       uri: localFile.uri,
//       name: fileName,
//       type: mimeType,
//     };
//   };

//   // UPLOAD IMAGES
 
// const uploadImages = async (): Promise<string[]> => {
//   if (selectedImages.length === 0) return [];

//   const formData = new FormData();

//   for (let index = 0; index < selectedImages.length; index++) {
//     const image = selectedImages[index];

//     if (Platform.OS === "web") {
//       if (!image.file) {
//         throw new Error(`Image ${index + 1} file is missing.`);
//       }

//       formData.append(
//         "images",
//         image.file,
//         image.fileName || `venue-${index}.jpg`
//       );
//     } else {
//       const file = new ExpoFile(image.uri);

//       if (!file.exists) {
//         throw new Error(`Image ${index + 1} not found.`);
//       }

//       formData.append("images", file as any);
//     }
//   }

//   const result: any = await apiRequest("/venues/upload", {
//     method: "POST",
//     body: formData,
//   });

//   if (!Array.isArray(result.images)) {
//     throw new Error("Server did not return image URLs.");
//   }

//   return result.images;
// };


//   // SUBMIT VENUE
//   const saveVenue = async () => {
//     if (loading) return;

//     if (!name.trim() || !city.trim() || !address.trim()) {
//       Alert.alert(
//         "Required information",
//         "Enter venue name, city and full address."
//       );
//       return;
//     }

//     const priceValue = Number(price);
//     const capacityValue = Number(capacity);

//     if (
//       price.trim() === "" ||
//       !Number.isFinite(priceValue) ||
//       priceValue < 0
//     ) {
//       Alert.alert("Invalid price", "Enter a valid starting price.");
//       return;
//     }

//     if (
//       capacity.trim() === "" ||
//       !Number.isInteger(capacityValue) ||
//       capacityValue < 1
//     ) {
//       Alert.alert(
//         "Invalid capacity",
//         "Enter a valid whole number of guests."
//       );
//       return;
//     }

//     try {
//       setLoading(true);

//       // Upload photos first.
//       const imageUrls = await uploadImages();

//       // Then save venue details.
//       const result = await apiRequest("/venues", {
//         method: "POST",
//         body: JSON.stringify({
//           name: name.trim(),
//           city: city.trim(),
//           address: address.trim(),
//           description: description.trim(),
//           pricePerEvent: priceValue,
//           capacity: capacityValue,
//           images: imageUrls,
//         }),
//       });

//       console.log("VENUE CREATED:", result);

//       Alert.alert(
//         "Venue submitted successfully",
//         "Your venue has been sent for admin review.",
//         [
//           {
//             text: "Continue",
//             onPress: () => router.replace("/(tabs)"),
//           },
//         ]
//       );
//     } catch (error: any) {
//       console.error("VENUE SUBMISSION ERROR:", error);

//       Alert.alert(
//         "Submission failed",
//         error?.message || "Unable to submit venue."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   const renderLabel = (label: string, required = false) => (
//     <Text style={styles.label}>
//       {label}
//       {required ? <Text style={{ color: "#D94D64" }}> *</Text> : null}
//     </Text>
//   );

//   return (
//     <KeyboardAvoidingView
//       style={styles.screen}
//       behavior={Platform.OS === "ios" ? "padding" : undefined}
//     >
//       <ScrollView
//         contentContainerStyle={styles.content}
//         keyboardShouldPersistTaps="handled"
//         showsVerticalScrollIndicator={false}
//       >
//         <ImageBackground
//           source={{ uri: HERO_IMAGE }}
//           style={styles.hero}
//           imageStyle={styles.heroImage}
//         >
//           <View style={styles.heroShade} />

//           <View style={styles.heroTop}>
//             <View style={styles.aiBadge}>
//               <Ionicons name="sparkles" size={14} color="#FFFFFF" />
//               <Text style={styles.aiText}>SMART VENUE SHOWCASE</Text>
//             </View>
//             <Ionicons name="business" size={25} color="#FFFFFF" />
//           </View>

//           <View>
//             <Text style={styles.eyebrow}>WELCOME TO VENUECART</Text>
//             <Text style={styles.heroTitle}>
//               Make your venue{"\n"}stand out.
//             </Text>
//             <Text style={styles.heroDescription}>
//               Create a beautiful listing and connect with more event hosts.
//             </Text>
//           </View>
//         </ImageBackground>

//         <Text style={styles.heading}>List your venue</Text>
//         <Text style={styles.subtitle}>
//           Add accurate details and quality photos.
//         </Text>

//         {/* VENUE INFORMATION */}
//         <View style={styles.card}>
//           <Text style={styles.sectionTitle}>01. Venue information</Text>

//           {renderLabel("Venue name", true)}
//           <TextInput
//             style={styles.input}
//             placeholder="e.g. The Grand Palace"
//             value={name}
//             onChangeText={setName}
//             editable={!loading}
//           />

//           {renderLabel("City", true)}
//           <TextInput
//             style={styles.input}
//             placeholder="Enter city"
//             value={city}
//             onChangeText={setCity}
//             editable={!loading}
//           />

//           {renderLabel("Complete address", true)}
//           <TextInput
//             style={[styles.input, styles.multiline]}
//             placeholder="Street, area, landmark and PIN code"
//             value={address}
//             onChangeText={setAddress}
//             multiline
//             editable={!loading}
//           />

//           {renderLabel("About your venue")}
//           <TextInput
//             style={[styles.input, styles.description]}
//             placeholder="Describe your venue, decoration, parking, catering and facilities..."
//             value={description}
//             onChangeText={setDescription}
//             multiline
//             textAlignVertical="top"
//             editable={!loading}
//           />
//         </View>

//         {/* PRICE AND CAPACITY */}
//         <View style={styles.card}>
//           <Text style={styles.sectionTitle}>02. Pricing & capacity</Text>

//           {renderLabel("Starting price (₹)", true)}
//           <TextInput
//             style={styles.input}
//             placeholder="25000"
//             keyboardType="numeric"
//             value={price}
//             onChangeText={setPrice}
//             editable={!loading}
//           />

//           {renderLabel("Guest capacity", true)}
//           <TextInput
//             style={styles.input}
//             placeholder="500"
//             keyboardType="number-pad"
//             value={capacity}
//             onChangeText={setCapacity}
//             editable={!loading}
//           />
//         </View>

//         {/* PHOTOS */}
//         <View style={styles.card}>
//           <Text style={styles.sectionTitle}>03. Venue photo gallery</Text>
//           <Text style={styles.subtitle}>
//             {selectedImages.length} of {MAX_IMAGES} photos selected
//           </Text>

//           <TouchableOpacity
//             style={styles.uploadBox}
//             onPress={pickImages}
//             disabled={loading || selectedImages.length >= MAX_IMAGES}
//           >
//             <Ionicons
//               name="cloud-upload-outline"
//               size={38}
//               color={PURPLE}
//             />
//             <Text style={styles.uploadTitle}>Upload venue photos</Text>
//             <Text style={styles.subtitle}>
//               JPEG, PNG or WebP · Up to 5 MB each
//             </Text>
//           </TouchableOpacity>

//           <View style={styles.previewGrid}>
//             {selectedImages.map((image, index) => (
//               <View key={`${image.uri}-${index}`} style={styles.previewItem}>
//                 <Image
//                   source={{ uri: image.uri }}
//                   style={styles.previewImage}
//                 />
//                 <TouchableOpacity
//                   style={styles.removeButton}
//                   onPress={() => removeImage(index)}
//                   disabled={loading}
//                 >
//                   <Ionicons name="close" size={17} color="#FFFFFF" />
//                 </TouchableOpacity>
//                 {index === 0 && (
//                   <View style={styles.coverBadge}>
//                     <Text style={styles.coverText}>COVER</Text>
//                   </View>
//                 )}
//               </View>
//             ))}
//           </View>
//         </View>

//         {/* REVIEW */}
//         <View style={styles.reviewCard}>
//           <Ionicons
//             name="shield-checkmark-outline"
//             size={24}
//             color="#438B65"
//           />
//           <View style={{ flex: 1 }}>
//             <Text style={styles.reviewTitle}>What happens next?</Text>
//             <Text style={styles.reviewText}>
//               Our admin team will review your venue. Your listing will
//               become visible after approval.
//             </Text>
//           </View>
//         </View>

//         <TouchableOpacity
//           style={[
//             styles.submitButton,
//             loading && { opacity: 0.6 },
//           ]}
//           onPress={saveVenue}
//           disabled={loading}
//           activeOpacity={0.85}
//         >
//           {loading ? (
//             <>
//               <ActivityIndicator color="#FFFFFF" />
//               <Text style={styles.submitText}>Uploading...</Text>
//             </>
//           ) : (
//             <>
//               <Ionicons
//                 name="paper-plane-outline"
//                 size={19}
//                 color="#FFFFFF"
//               />
//               <Text style={styles.submitText}>
//                 Submit venue for review
//               </Text>
//               <Ionicons
//                 name="arrow-forward"
//                 size={18}
//                 color="#FFFFFF"
//               />
//             </>
//           )}
//         </TouchableOpacity>

//         <Text style={styles.footer}>
//           By submitting, you confirm that the venue information is accurate.
//         </Text>
//       </ScrollView>
//     </KeyboardAvoidingView>
//   );
// }

// const styles = StyleSheet.create({
//   screen: { flex: 1, backgroundColor: "#F6F4FA" },
//   content: { padding: 16, paddingBottom: 42 },
//   hero: {
//     minHeight: 290,
//     borderRadius: 24,
//     padding: 20,
//     justifyContent: "space-between",
//     overflow: "hidden",
//     backgroundColor: "#38265C",
//     marginBottom: 22,
//   },
//   heroImage: { borderRadius: 24 },
//   heroShade: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: "rgba(23,13,42,0.66)",
//   },
//   heroTop: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   aiBadge: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 7,
//     backgroundColor: "rgba(255,255,255,0.18)",
//     padding: 9,
//     borderRadius: 20,
//   },
//   aiText: {
//     color: "#FFFFFF",
//     fontSize: 9,
//     fontWeight: "900",
//   },
//   eyebrow: {
//     color: "#E3D5FF",
//     fontSize: 10,
//     fontWeight: "900",
//     letterSpacing: 2,
//   },
//   heroTitle: {
//     color: "#FFFFFF",
//     fontSize: 33,
//     lineHeight: 39,
//     fontWeight: "900",
//     marginTop: 8,
//   },
//   heroDescription: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     marginTop: 10,
//     lineHeight: 19,
//   },
//   heading: {
//     color: DARK,
//     fontSize: 23,
//     fontWeight: "900",
//   },
//   subtitle: {
//     color: MUTED,
//     fontSize: 11,
//     marginTop: 5,
//     marginBottom: 14,
//   },
//   card: {
//     backgroundColor: "#FFFFFF",
//     borderRadius: 20,
//     padding: 17,
//     marginBottom: 16,
//     borderWidth: 1,
//     borderColor: "#EEEAF4",
//     elevation: 2,
//   },
//   sectionTitle: {
//     color: DARK,
//     fontSize: 16,
//     fontWeight: "900",
//     marginBottom: 18,
//   },
//   label: {
//     color: "#382F46",
//     fontSize: 11,
//     fontWeight: "800",
//     marginBottom: 8,
//   },
//   input: {
//     minHeight: 49,
//     backgroundColor: "#FAF9FC",
//     borderWidth: 1,
//     borderColor: "#EEEAF3",
//     borderRadius: 13,
//     paddingHorizontal: 13,
//     paddingVertical: 12,
//     marginBottom: 16,
//     color: DARK,
//     fontSize: 13,
//   },
//   multiline: {
//     minHeight: 75,
//     textAlignVertical: "top",
//   },
//   description: {
//     minHeight: 105,
//     textAlignVertical: "top",
//   },
//   uploadBox: {
//     alignItems: "center",
//     borderWidth: 1.5,
//     borderStyle: "dashed",
//     borderColor: "#BFAEE0",
//     backgroundColor: "#FBF9FE",
//     borderRadius: 17,
//     padding: 22,
//   },
//   uploadTitle: {
//     color: DARK,
//     fontSize: 14,
//     fontWeight: "900",
//     marginTop: 10,
//   },
//   previewGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 9,
//     marginTop: 15,
//   },
//   previewItem: {
//     width: "31.5%",
//     aspectRatio: 1,
//     borderRadius: 13,
//     overflow: "hidden",
//     position: "relative",
//   },
//   previewImage: {
//     width: "100%",
//     height: "100%",
//   },
//   removeButton: {
//     position: "absolute",
//     top: 6,
//     right: 6,
//     width: 25,
//     height: 25,
//     borderRadius: 13,
//     backgroundColor: "rgba(30,20,42,0.8)",
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   coverBadge: {
//     position: "absolute",
//     bottom: 6,
//     left: 6,
//     backgroundColor: PURPLE,
//     paddingHorizontal: 7,
//     paddingVertical: 5,
//     borderRadius: 6,
//   },
//   coverText: {
//     color: "#FFFFFF",
//     fontSize: 8,
//     fontWeight: "900",
//   },
//   reviewCard: {
//     flexDirection: "row",
//     gap: 11,
//     backgroundColor: "#F0F8F3",
//     borderWidth: 1,
//     borderColor: "#DDEEE2",
//     borderRadius: 16,
//     padding: 14,
//     marginBottom: 17,
//   },
//   reviewTitle: {
//     color: "#315D40",
//     fontSize: 12,
//     fontWeight: "900",
//   },
//   reviewText: {
//     color: "#5E7A67",
//     fontSize: 10,
//     lineHeight: 16,
//     marginTop: 4,
//   },
//   submitButton: {
//     minHeight: 56,
//     borderRadius: 16,
//     backgroundColor: PURPLE,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 11,
//     paddingHorizontal: 18,
//     elevation: 4,
//   },
//   submitText: {
//     color: "#FFFFFF",
//     fontSize: 14,
//     fontWeight: "900",
//   },
//   footer: {
//     color: "#A39BAE",
//     fontSize: 9,
//     textAlign: "center",
//     marginTop: 12,
//   },
// });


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

const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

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
  const [uploadingText, setUploadingText] = useState("");

  // =====================================
  // ALERT HELPER
  // =====================================

  const showMessage = (title: string, message: string) => {
    Alert.alert(title, message);
  };

  // =====================================
  // PICK IMAGES
  // =====================================

  const pickImages = async () => {
    try {
      const remaining = MAX_IMAGES - selectedImages.length;

      if (remaining <= 0) {
        showMessage(
          "Photo limit",
          "Maximum 6 photos allowed."
        );
        return;
      }

      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        showMessage(
          "Permission required",
          "Please allow gallery access."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const validAssets = result.assets.filter((asset) => {
        const validType =
          !asset.mimeType ||
          [
            "image/jpeg",
            "image/png",
            "image/webp",
          ].includes(asset.mimeType);

        const validSize =
          asset.fileSize === undefined ||
          asset.fileSize <= MAX_FILE_SIZE;

        return validType && validSize;
      });

      if (validAssets.length !== result.assets.length) {
        showMessage(
          "Some photos skipped",
          "Use JPEG, PNG or WebP images up to 5 MB."
        );
      }

      setSelectedImages((previous) =>
        [...previous, ...validAssets].slice(0, MAX_IMAGES)
      );
    } catch (error: any) {
      console.error("IMAGE PICKER ERROR:", error);

      showMessage(
        "Image selection failed",
        error?.message || "Please try again."
      );
    }
  };

  // =====================================
  // REMOVE IMAGE
  // =====================================

  const removeImage = (index: number) => {
    setSelectedImages((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // =====================================
  // UPLOAD IMAGES TO CLOUDINARY
  // =====================================

  const uploadImages = async (): Promise<string[]> => {
    if (selectedImages.length === 0) {
      return [];
    }

    const formData = new FormData();

    for (let index = 0; index < selectedImages.length; index++) {
      const image = selectedImages[index];

      if (!image.uri) {
        throw new Error(
          `Image ${index + 1} has no URI.`
        );
      }

      const mimeType = image.mimeType || "image/jpeg";

      if (
        ![
          "image/jpeg",
          "image/png",
          "image/webp",
        ].includes(mimeType)
      ) {
        throw new Error(
          `Image ${index + 1} has an unsupported format.`
        );
      }

      if (
        image.fileSize !== undefined &&
        image.fileSize > MAX_FILE_SIZE
      ) {
        throw new Error(
          `Image ${index + 1} exceeds the 5 MB limit.`
        );
      }

      const extension =
        mimeType === "image/png"
          ? "png"
          : mimeType === "image/webp"
          ? "webp"
          : "jpg";

      const fileName =
        image.fileName ||
        `venue-${Date.now()}-${index}.${extension}`;

      if (Platform.OS === "web") {
        if (!image.file) {
          throw new Error(
            `Image ${index + 1} browser file is missing.`
          );
        }

        formData.append(
          "images",
          image.file,
          fileName
        );
      } else {
        formData.append(
          "images",
          {
            uri: image.uri,
            name: fileName,
            type: mimeType,
          } as any
        );
      }
    }

    setUploadingText("Uploading photos to Cloudinary...");

    console.log(
      "UPLOADING VENUE IMAGES:",
      selectedImages.length
    );

    const result: any = await apiRequest(
      "/venues/upload",
      {
        method: "POST",
        body: formData,
      }
    );

    if (!Array.isArray(result?.images)) {
      throw new Error(
        result?.message ||
          "Server did not return image URLs."
      );
    }

    if (result.images.length !== selectedImages.length) {
      throw new Error(
        "Some images were not uploaded successfully."
      );
    }

    const validUrls = result.images.filter(
      (url: unknown) =>
        typeof url === "string" &&
        /^https:\/\/res\.cloudinary\.com\//i.test(url)
    );

    if (validUrls.length !== selectedImages.length) {
      throw new Error(
        "Cloudinary image URLs are invalid."
      );
    }

    console.log("CLOUDINARY IMAGE URLS:", validUrls);

    return validUrls;
  };

  // =====================================
  // SUBMIT VENUE
  // =====================================

  const saveVenue = async () => {
    if (loading) return;

    if (
      !name.trim() ||
      !city.trim() ||
      !address.trim()
    ) {
      showMessage(
        "Required information",
        "Enter venue name, city and full address."
      );
      return;
    }

    const priceValue = Number(price);
    const capacityValue = Number(capacity);

    if (
      price.trim() === "" ||
      !Number.isFinite(priceValue) ||
      priceValue < 0
    ) {
      showMessage(
        "Invalid price",
        "Enter a valid starting price."
      );
      return;
    }

    if (
      capacity.trim() === "" ||
      !Number.isInteger(capacityValue) ||
      capacityValue < 1
    ) {
      showMessage(
        "Invalid capacity",
        "Enter a valid whole number of guests."
      );
      return;
    }

    try {
      setLoading(true);

      setUploadingText("Preparing your venue...");

      // STEP 1: Upload photos to Cloudinary
      const imageUrls = await uploadImages();

      // STEP 2: Create venue in MongoDB
      setUploadingText("Saving venue details...");

      const result: any = await apiRequest(
        "/venues",
        {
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
        }
      );

      if (!result?.venue?._id && !result?._id) {
        throw new Error(
          result?.message ||
            "Venue was not saved successfully."
        );
      }

      console.log("VENUE CREATED:", result);

      Alert.alert(
        "Venue submitted successfully",
        "Your venue has been sent for admin review.",
        [
          {
            text: "Continue",
            onPress: () => router.replace("/(tabs)"),
          },
        ]
      );
    } catch (error: any) {
      console.error(
        "VENUE SUBMISSION ERROR:",
        error
      );

      showMessage(
        "Submission failed",
        error?.message ||
          "Unable to submit venue. Please try again."
      );
    } finally {
      setLoading(false);
      setUploadingText("");
    }
  };

  // =====================================
  // LABEL
  // =====================================

  const renderLabel = (
    label: string,
    required = false
  ) => (
    <Text style={styles.label}>
      {label}
      {required ? (
        <Text style={{ color: "#D94D64" }}> *</Text>
      ) : null}
    </Text>
  );

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* HERO */}

        <ImageBackground
          source={{ uri: HERO_IMAGE }}
          style={styles.hero}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroShade} />

          <View style={styles.heroTop}>
            <View style={styles.aiBadge}>
              <Ionicons
                name="sparkles"
                size={14}
                color="#FFFFFF"
              />

              <Text style={styles.aiText}>
                SMART VENUE SHOWCASE
              </Text>
            </View>

            <Ionicons
              name="business"
              size={25}
              color="#FFFFFF"
            />
          </View>

          <View>
            <Text style={styles.eyebrow}>
              WELCOME TO VENUECART
            </Text>

            <Text style={styles.heroTitle}>
              Make your venue{"\n"}stand out.
            </Text>

            <Text style={styles.heroDescription}>
              Create a beautiful listing and connect
              with more event hosts.
            </Text>
          </View>
        </ImageBackground>

        <Text style={styles.heading}>
          List your venue
        </Text>

        <Text style={styles.subtitle}>
          Add accurate details and quality photos.
        </Text>

        {/* VENUE INFORMATION */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            01. Venue information
          </Text>

          {renderLabel("Venue name", true)}

          <TextInput
            style={styles.input}
            placeholder="e.g. The Grand Palace"
            value={name}
            onChangeText={setName}
            editable={!loading}
          />

          {renderLabel("City", true)}

          <TextInput
            style={styles.input}
            placeholder="Enter city"
            value={city}
            onChangeText={setCity}
            editable={!loading}
          />

          {renderLabel("Complete address", true)}

          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Street, area, landmark and PIN code"
            value={address}
            onChangeText={setAddress}
            multiline
            editable={!loading}
          />

          {renderLabel("About your venue")}

          <TextInput
            style={[styles.input, styles.description]}
            placeholder="Describe your venue, decoration, parking, catering and facilities..."
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
            editable={!loading}
          />
        </View>

        {/* PRICE AND CAPACITY */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            02. Pricing & capacity
          </Text>

          {renderLabel("Starting price (₹)", true)}

          <TextInput
            style={styles.input}
            placeholder="25000"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
            editable={!loading}
          />

          {renderLabel("Guest capacity", true)}

          <TextInput
            style={styles.input}
            placeholder="500"
            keyboardType="number-pad"
            value={capacity}
            onChangeText={setCapacity}
            editable={!loading}
          />
        </View>

        {/* PHOTOS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            03. Venue photo gallery
          </Text>

          <Text style={styles.subtitle}>
            {selectedImages.length} of {MAX_IMAGES} photos selected
          </Text>

          <TouchableOpacity
            style={styles.uploadBox}
            onPress={pickImages}
            disabled={
              loading ||
              selectedImages.length >= MAX_IMAGES
            }
          >
            <Ionicons
              name="cloud-upload-outline"
              size={38}
              color={PURPLE}
            />

            <Text style={styles.uploadTitle}>
              Upload venue photos
            </Text>

            <Text style={styles.subtitle}>
              JPEG, PNG or WebP · Up to 5 MB each
            </Text>
          </TouchableOpacity>

          <View style={styles.previewGrid}>
            {selectedImages.map((image, index) => (
              <View
                key={`${image.uri}-${index}`}
                style={styles.previewItem}
              >
                <Image
                  source={{ uri: image.uri }}
                  style={styles.previewImage}
                />

                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeImage(index)}
                  disabled={loading}
                >
                  <Ionicons
                    name="close"
                    size={17}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {index === 0 && (
                  <View style={styles.coverBadge}>
                    <Text style={styles.coverText}>
                      COVER
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* REVIEW */}

        <View style={styles.reviewCard}>
          <Ionicons
            name="shield-checkmark-outline"
            size={24}
            color="#438B65"
          />

          <View style={{ flex: 1 }}>
            <Text style={styles.reviewTitle}>
              What happens next?
            </Text>

            <Text style={styles.reviewText}>
              Our admin team will review your venue.
              Your listing will become visible after approval.
            </Text>
          </View>
        </View>

        {/* SUBMIT BUTTON */}

        <TouchableOpacity
          style={[
            styles.submitButton,
            loading && { opacity: 0.6 },
          ]}
          onPress={saveVenue}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <>
              <ActivityIndicator color="#FFFFFF" />

              <Text style={styles.submitText}>
                {uploadingText || "Please wait..."}
              </Text>
            </>
          ) : (
            <>
              <Ionicons
                name="paper-plane-outline"
                size={19}
                color="#FFFFFF"
              />

              <Text style={styles.submitText}>
                Submit venue for review
              </Text>

              <Ionicons
                name="arrow-forward"
                size={18}
                color="#FFFFFF"
              />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>
          By submitting, you confirm that the venue information is accurate.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// =====================================
// STYLES
// =====================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F6F4FA",
  },

  content: {
    padding: 16,
    paddingBottom: 42,
  },

  hero: {
    minHeight: 290,
    borderRadius: 24,
    padding: 20,
    justifyContent: "space-between",
    overflow: "hidden",
    backgroundColor: "#38265C",
    marginBottom: 22,
  },

  heroImage: {
    borderRadius: 24,
  },

  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(23,13,42,0.66)",
  },

  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  aiBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(255,255,255,0.18)",
    padding: 9,
    borderRadius: 20,
  },

  aiText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "900",
  },

  eyebrow: {
    color: "#E3D5FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2,
  },

  heroTitle: {
    color: "#FFFFFF",
    fontSize: 33,
    lineHeight: 39,
    fontWeight: "900",
    marginTop: 8,
  },

  heroDescription: {
    color: "#FFFFFF",
    fontSize: 12,
    marginTop: 10,
    lineHeight: 19,
  },

  heading: {
    color: DARK,
    fontSize: 23,
    fontWeight: "900",
  },

  subtitle: {
    color: MUTED,
    fontSize: 11,
    marginTop: 5,
    marginBottom: 14,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 17,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EEEAF4",
    elevation: 2,
  },

  sectionTitle: {
    color: DARK,
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 18,
  },

  label: {
    color: "#382F46",
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 8,
  },

  input: {
    minHeight: 49,
    backgroundColor: "#FAF9FC",
    borderWidth: 1,
    borderColor: "#EEEAF3",
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 12,
    marginBottom: 16,
    color: DARK,
    fontSize: 13,
  },

  multiline: {
    minHeight: 75,
    textAlignVertical: "top",
  },

  description: {
    minHeight: 105,
    textAlignVertical: "top",
  },

  uploadBox: {
    alignItems: "center",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#BFAEE0",
    backgroundColor: "#FBF9FE",
    borderRadius: 17,
    padding: 22,
  },

  uploadTitle: {
    color: DARK,
    fontSize: 14,
    fontWeight: "900",
    marginTop: 10,
  },

  previewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    marginTop: 15,
  },

  previewItem: {
    width: "31.5%",
    aspectRatio: 1,
    borderRadius: 13,
    overflow: "hidden",
    position: "relative",
  },

  previewImage: {
    width: "100%",
    height: "100%",
  },

  removeButton: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "rgba(30,20,42,0.8)",
    alignItems: "center",
    justifyContent: "center",
  },

  coverBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: PURPLE,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 6,
  },

  coverText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "900",
  },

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

  reviewTitle: {
    color: "#315D40",
    fontSize: 12,
    fontWeight: "900",
  },

  reviewText: {
    color: "#5E7A67",
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },

  submitButton: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: PURPLE,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 11,
    paddingHorizontal: 18,
    elevation: 4,
  },

  submitText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },

  footer: {
    color: "#A39BAE",
    fontSize: 9,
    textAlign: "center",
    marginTop: 12,
  },
});

