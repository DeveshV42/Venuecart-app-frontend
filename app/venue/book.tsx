
import React, { useState, useRef, useEffect } from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Modal,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../../lib/api";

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
  red: "#DC2626",
};

export default function BookingScreen() {
  const params = useLocalSearchParams<{
    venueId?: string;
    venueName?: string;
  }>();

  const venueId = Array.isArray(params.venueId)
    ? params.venueId[0]
    : params.venueId;

  const venueName = Array.isArray(params.venueName)
    ? params.venueName[0]
    : params.venueName;

  // Date and time
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Contact number
  const [contactNumber, setContactNumber] = useState("");

  // Guests
  const [guests, setGuests] = useState("100");

  // Field validation
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Loading and success
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [bookingId, setBookingId] = useState("");

  // Animations
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!success) return;

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();

    return () => pulse.stop();
  }, [success]);

  // Format date
  const formatDate = (value: Date) => {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Format time
  const formatTime = (value: Date) => {
    const hours = String(value.getHours()).padStart(2, "0");
    const minutes = String(value.getMinutes()).padStart(2, "0");

    return `${hours}:${minutes}`;
  };

  // Clear individual field error
  const clearError = (field: string) => {
    setErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  // Open date picker
  const openDatePicker = () => {
    if (loading) return;

    setShowTimePicker(false);
    setShowDatePicker(true);
  };

  // Open time picker
  const openTimePicker = () => {
    if (loading) return;

    setShowDatePicker(false);
    setShowTimePicker(true);
  };

  // Date change
  const onDateChange = (event: any, selected?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }

    if (event?.type === "dismissed" || !selected) return;

    setSelectedDate(selected);
    setDate(formatDate(selected));
    clearError("date");
  };

  // Time change
  const onTimeChange = (event: any, selected?: Date) => {
    if (Platform.OS === "android") {
      setShowTimePicker(false);
    }

    if (event?.type === "dismissed" || !selected) return;

    setSelectedTime(selected);
    setTime(formatTime(selected));
    clearError("time");
  };

  // Browser date change
  const onWebDateChange = (value: string) => {
    setDate(value);
    clearError("date");

    if (value) {
      const [year, month, day] = value.split("-").map(Number);

      const newDate = new Date(
        year,
        month - 1,
        day,
        0,
        0,
        0
      );

      setSelectedDate(newDate);
    }
  };

  // Browser time change
  const onWebTimeChange = (value: string) => {
    setTime(value);
    clearError("time");

    if (value) {
      const [hours, minutes] = value.split(":").map(Number);

      const newTime = new Date(selectedTime);
      newTime.setHours(hours, minutes, 0, 0);

      setSelectedTime(newTime);
    }
  };

  // =====================================
  // FORM VALIDATION
  // =====================================

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!venueId) {
      newErrors.venueId = "Please select a venue.";
    }

    if (!date.trim()) {
      newErrors.date = "Please select event date.";
    }

    if (!time.trim()) {
      newErrors.time = "Please select event time.";
    }

    if (!contactNumber.trim()) {
      newErrors.contactNumber = "Contact number is required for communication.";
    } else if (!/^[6-9]\d{9}$/.test(contactNumber)) {
      newErrors.contactNumber =
        "Please enter a valid 10-digit mobile number.";
    }

    if (!guests.trim()) {
      newErrors.guests = "Number of guests is required.";
    } else if (
      !Number.isSafeInteger(Number(guests)) ||
      Number(guests) < 1
    ) {
      newErrors.guests = "Please enter a valid number of guests.";
    }

    let eventDateLocal: Date | null = null;

    if (date && time) {
      const [year, month, day] = date.split("-").map(Number);
      const [hours, minutes] = time.split(":").map(Number);

      eventDateLocal = new Date(
        year,
        month - 1,
        day,
        hours,
        minutes,
        0
      );

      const validDate =
        Number.isInteger(year) &&
        Number.isInteger(month) &&
        Number.isInteger(day) &&
        Number.isInteger(hours) &&
        Number.isInteger(minutes) &&
        month >= 1 &&
        month <= 12 &&
        day >= 1 &&
        day <= 31 &&
        hours >= 0 &&
        hours <= 23 &&
        minutes >= 0 &&
        minutes <= 59 &&
        eventDateLocal.getFullYear() === year &&
        eventDateLocal.getMonth() === month - 1 &&
        eventDateLocal.getDate() === day;

      if (!validDate) {
        newErrors.date = "Please select a valid date and time.";
      } else if (eventDateLocal.getTime() <= Date.now()) {
        newErrors.date =
          "Event date and time must be in the future.";
      }
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // =====================================
  // SUBMIT BOOKING
  // =====================================

  const submitBooking = async () => {
    if (loading) return;

    if (!validateForm()) {
      Alert.alert(
        "Required Fields",
        "Please complete all required fields correctly before submitting your booking request."
      );
      return;
    }

    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);

    const eventDateLocal = new Date(
      year,
      month - 1,
      day,
      hours,
      minutes,
      0
    );

    const guestCount = Number(guests);
    const loadingStartedAt = Date.now();

    try {
      setLoading(true);

      setShowDatePicker(false);
      setShowTimePicker(false);

      const response: any = await apiRequest("/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          venueId,
          eventDate: eventDateLocal.toISOString(),
          guests: guestCount,
          phone: contactNumber,
        }),
      });

      if (
        response?.success === false ||
        response?.error
      ) {
        throw new Error(
          response.message ||
            response.error ||
            "Booking request failed."
        );
      }

      const elapsed = Date.now() - loadingStartedAt;
      const remaining = Math.max(0, 5000 - elapsed);

      if (remaining > 0) {
        await new Promise((resolve) =>
          setTimeout(resolve, remaining)
        );
      }

      setBookingId(
        response?.booking?._id ||
          response?.booking?.id ||
          ""
      );

      setSuccess(true);
    } catch (error: any) {
      console.log("BOOKING ERROR:", error);

      const elapsed = Date.now() - loadingStartedAt;
      const remaining = Math.max(0, 5000 - elapsed);

      if (remaining > 0) {
        await new Promise((resolve) =>
          setTimeout(resolve, remaining)
        );
      }

      Alert.alert(
        "Booking Failed",
        error?.message ||
          "Unable to submit booking. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Navigate to bookings
  const goToBookings = () => {
    setSuccess(false);
    router.replace("/(tabs)/bookings");
  };

  // Web date/time input style
  const webInputStyle: any = {
    width: "100%",
    height: 52,
    padding: "0 14px",
    border: "1px solid #E5ECEB",
    borderRadius: 12,
    backgroundColor: "#F5F8F8",
    color: "#102A43",
    fontSize: 15,
    boxSizing: "border-box",
    outlineColor: "#0F766E",
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar
        backgroundColor={C.navy}
        barStyle="light-content"
      />

      {/* HEADER */}
     <View style={styles.header}>
  <TouchableOpacity
    onPress={() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)");
      }
    }}
    style={styles.backButton}
  >
    <Ionicons
      name="arrow-back"
      size={23}
      color={C.white}
    />
  </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerSmall}>VENUECART</Text>
          <Text style={styles.headerTitle}>
            Book Your Venue
          </Text>
        </View>

        <Ionicons
          name="calendar-outline"
          size={30}
          color={C.white}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* SELECTED VENUE */}
        <View style={styles.venueCard}>
          <View style={styles.venueIcon}>
            <Ionicons
              name="business"
              size={28}
              color={C.teal}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.venueLabel}>
              SELECTED VENUE
            </Text>

            <Text style={styles.venueName}>
              {venueName || "Your Selected Venue"}
            </Text>

            <Text style={styles.venueSub}>
              Submit your event booking request
            </Text>
          </View>
        </View>

        {/* BOOKING FORM */}
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            Event Details
          </Text>

          {/* EVENT DATE */}
          <Text style={styles.label}>
            <Ionicons name="calendar-outline" size={15} />{" "}
            Event Date *
          </Text>

          {Platform.OS === "web" ? (
            <View style={styles.webPicker}>
              {React.createElement("input", {
                type: "date",
                value: date,
                min: formatDate(new Date()),
                onChange: (e: any) =>
                  onWebDateChange(e.target.value),
                style: {
                  ...webInputStyle,
                  border: errors.date
                    ? "1.5px solid #DC2626"
                    : "1px solid #E5ECEB",
                },
              })}
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.input,
                  errors.date && styles.inputError,
                ]}
                onPress={openDatePicker}
                activeOpacity={0.8}
              >
                <View style={styles.pickerInput}>
                  <Text
                    style={
                      date
                        ? styles.pickerValue
                        : styles.pickerPlaceholder
                    }
                  >
                    {date || "Select Event Date"}
                  </Text>

                  <Ionicons
                    name="calendar-outline"
                    size={22}
                    color={C.teal}
                  />
                </View>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display="default"
                  minimumDate={new Date()}
                  onChange={onDateChange}
                />
              )}
            </>
          )}

          {errors.date ? (
            <Text style={styles.errorText}>
              {errors.date}
            </Text>
          ) : null}

          {/* EVENT TIME */}
          <Text style={styles.label}>
            <Ionicons name="time-outline" size={15} />{" "}
            Event Time *
          </Text>

          {Platform.OS === "web" ? (
            <View style={styles.webPicker}>
              {React.createElement("input", {
                type: "time",
                value: time,
                onChange: (e: any) =>
                  onWebTimeChange(e.target.value),
                style: {
                  ...webInputStyle,
                  border: errors.time
                    ? "1.5px solid #DC2626"
                    : "1px solid #E5ECEB",
                },
              })}
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.input,
                  errors.time && styles.inputError,
                ]}
                onPress={openTimePicker}
                activeOpacity={0.8}
              >
                <View style={styles.pickerInput}>
                  <Text
                    style={
                      time
                        ? styles.pickerValue
                        : styles.pickerPlaceholder
                    }
                  >
                    {time
                      ? selectedTime.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        })
                      : "Select Event Time"}
                  </Text>

                  <Ionicons
                    name="time-outline"
                    size={22}
                    color={C.teal}
                  />
                </View>
              </TouchableOpacity>

              {showTimePicker && (
                <DateTimePicker
                  value={selectedTime}
                  mode="time"
                  display="default"
                  is24Hour={false}
                  onChange={onTimeChange}
                />
              )}
            </>
          )}

          {errors.time ? (
            <Text style={styles.errorText}>
              {errors.time}
            </Text>
          ) : null}

          {/* CONTACT NUMBER */}
          <Text style={styles.label}>
            <Ionicons name="call-outline" size={15} />{" "}
            Contact Number *
          </Text>

          <View
            style={[
              styles.input,
              errors.contactNumber && styles.inputError,
            ]}
          >
            <View style={styles.pickerInput}>
              <Text style={styles.countryCode}>+91</Text>

              <TextInput
                style={styles.contactInput}
                placeholder="Enter 10-digit mobile number"
                placeholderTextColor="#A0AAB3"
                keyboardType="phone-pad"
                maxLength={10}
                value={contactNumber}
                editable={!loading}
                onChangeText={(value) => {
                  const cleanValue = value
                    .replace(/\D/g, "")
                    .slice(0, 10);

                  setContactNumber(cleanValue);
                  clearError("contactNumber");
                }}
              />

              <Ionicons
                name="call-outline"
                size={21}
                color={C.teal}
              />
            </View>
          </View>

          {errors.contactNumber ? (
            <Text style={styles.errorText}>
              {errors.contactNumber}
            </Text>
          ) : null}

          <Text style={styles.fieldHint}>
            Enter your active mobile number for booking-related communication.
          </Text>

          {/* GUESTS */}
          <Text style={styles.label}>
            <Ionicons name="people-outline" size={15} />{" "}
            Number of Guests *
          </Text>

          <View
            style={[
              styles.input,
              errors.guests && styles.inputError,
            ]}
          >
            <View style={styles.pickerInput}>
              <Text
                style={{
                  color: C.navy,
                  fontSize: 15,
                  flex: 1,
                }}
              >
                {guests}
              </Text>

              <Ionicons
                name="people-outline"
                size={22}
                color={C.teal}
              />
            </View>
          </View>

          {/* GUEST COUNTER */}
          <View
            style={[
              styles.guestInputContainer,
              errors.guests && styles.inputError,
            ]}
          >
            <TouchableOpacity
              style={styles.guestButton}
              disabled={loading}
              onPress={() => {
                const current = Number(guests) || 1;

                setGuests(String(Math.max(1, current - 10)));
                clearError("guests");
              }}
            >
              <Ionicons
                name="remove"
                size={22}
                color={C.teal}
              />
            </TouchableOpacity>

            <Text style={styles.guestCount}>
              {guests} Guests
            </Text>

            <TouchableOpacity
              style={styles.guestButton}
              disabled={loading}
              onPress={() => {
                const current = Number(guests) || 0;

                setGuests(String(current + 10));
                clearError("guests");
              }}
            >
              <Ionicons
                name="add"
                size={22}
                color={C.teal}
              />
            </TouchableOpacity>
          </View>

          {errors.guests ? (
            <Text style={styles.errorText}>
              {errors.guests}
            </Text>
          ) : null}

          {/* INFO */}
          <View style={styles.infoBox}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color={C.teal}
            />

            <Text style={styles.infoText}>
              Your booking request will be sent to the venue
              owner for confirmation.
            </Text>
          </View>

          {/* SUBMIT */}
          <TouchableOpacity
            style={[
              styles.button,
              loading && styles.buttonDisabled,
            ]}
            onPress={submitBooking}
            disabled={loading}
            activeOpacity={0.85}
          >
            <View style={styles.buttonContent}>
              <Ionicons
                name="send"
                size={19}
                color="#FFFFFF"
              />

              <Text style={styles.buttonText}>
                Submit Booking Request
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.secureRow}>
            <Ionicons
              name="shield-checkmark"
              size={15}
              color={C.green}
            />

            <Text style={styles.secureText}>
              Secure booking request through Venuecart
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* FULL SCREEN LOADING */}
      <Modal
        visible={loading}
        transparent={false}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {}}
      >
        <View style={styles.fullScreenLoader}>
          <View style={styles.loaderLogo}>
            <Ionicons
              name="business"
              size={38}
              color="#FFFFFF"
            />
          </View>

          <Text style={styles.loaderBrand}>
            VENUECART
          </Text>

          <ActivityIndicator
            size="large"
            color="#5EEAD4"
            style={{ marginTop: 35 }}
          />

          <Text style={styles.loaderTitle}>
            Submitting Your Booking...
          </Text>

          <Text style={styles.loaderSubtitle}>
            Please wait while we process your request.
          </Text>

          <View style={styles.loaderBottom}>
            <Ionicons
              name="shield-checkmark"
              size={17}
              color="#5EEAD4"
            />

            <Text style={styles.loaderSecure}>
              Secure Booking Process
            </Text>
          </View>
        </View>
      </Modal>

      {/* SUCCESS MODAL */}
      <Modal
        visible={success}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {}}
      >
        <View style={styles.modalBackground}>
          <Animated.View
            style={[
              styles.successCard,
              {
                opacity: opacityAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.successCircle,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              <Ionicons
                name="checkmark"
                size={65}
                color="#FFFFFF"
              />
            </Animated.View>

            <Text style={styles.confetti}>
              🎉 ✨ 🎊
            </Text>

            <Text style={styles.successTitle}>
              Booking Request Sent!
            </Text>

            <Text style={styles.successDescription}>
              Your booking request has been successfully
              submitted to the venue owner.
            </Text>

            <View style={styles.successDetails}>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>
                  Venue
                </Text>

                <Text
                  style={styles.successValue}
                  numberOfLines={1}
                >
                  {venueName || "Selected Venue"}
                </Text>
              </View>

              <View style={styles.successDivider} />

              <View style={styles.successRow}>
                <Text style={styles.successLabel}>
                  Event Date
                </Text>

                <Text style={styles.successValue}>
                  {date}
                </Text>
              </View>

              <View style={styles.successDivider} />

              <View style={styles.successRow}>
                <Text style={styles.successLabel}>
                  Event Time
                </Text>

                <Text style={styles.successValue}>
                  {time
                    ? selectedTime.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })
                    : ""}
                </Text>
              </View>

              <View style={styles.successDivider} />

              <View style={styles.successRow}>
                <Text style={styles.successLabel}>
                  Contact Number
                </Text>

                <Text style={styles.successValue}>
                  +91 {contactNumber}
                </Text>
              </View>

              <View style={styles.successDivider} />

              <View style={styles.successRow}>
                <Text style={styles.successLabel}>
                  Guests
                </Text>

                <Text style={styles.successValue}>
                  {guests}
                </Text>
              </View>

              {bookingId ? (
                <>
                  <View style={styles.successDivider} />

                  <View style={styles.successRow}>
                    <Text style={styles.successLabel}>
                      Booking ID
                    </Text>

                    <Text style={styles.successValue}>
                      #{bookingId.slice(-8).toUpperCase()}
                    </Text>
                  </View>
                </>
              ) : null}

              <View style={styles.successDivider} />

              <View style={styles.pendingRow}>
                <Text style={styles.successLabel}>
                  Booking Status
                </Text>

                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingText}>
                    PENDING
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.emailInfo}>
              <Ionicons
                name="mail-outline"
                size={21}
                color={C.teal}
              />

              <Text style={styles.emailText}>
                The venue owner will receive your booking
                details by email if email delivery is configured.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.doneButton}
              onPress={goToBookings}
              activeOpacity={0.85}
            >
              <Text style={styles.doneButtonText}>
                View My Bookings
              </Text>

              <Ionicons
                name="arrow-forward"
                size={19}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },

  header: {
    backgroundColor: C.navy,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 25,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.13)",
    justifyContent: "center",
    alignItems: "center",
  },

  headerSmall: {
    color: "#8DD5C9",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },

  headerTitle: {
    color: C.white,
    fontSize: 23,
    fontWeight: "800",
    marginTop: 3,
  },

  content: {
    padding: 18,
    paddingBottom: 40,
  },

  venueCard: {
    backgroundColor: C.white,
    borderRadius: 18,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    elevation: 3,
    marginBottom: 20,
  },

  venueIcon: {
    width: 55,
    height: 55,
    backgroundColor: C.mint,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  venueLabel: {
    color: C.teal,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },

  venueName: {
    color: C.navy,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 4,
  },

  venueSub: {
    color: C.muted,
    fontSize: 11,
    marginTop: 4,
  },

  formCard: {
    backgroundColor: C.white,
    padding: 20,
    borderRadius: 20,
    elevation: 2,
  },

  sectionTitle: {
    color: C.navy,
    fontSize: 19,
    fontWeight: "800",
    marginBottom: 10,
  },

  label: {
    color: C.text,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 20,
    marginBottom: 9,
  },

  input: {
    backgroundColor: "#F5F8F8",
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 15,
    minHeight: 52,
    justifyContent: "center",
  },

  inputError: {
    borderColor: C.red,
    borderWidth: 1.5,
  },

  errorText: {
    color: C.red,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 6,
    marginLeft: 3,
    lineHeight: 16,
  },

  webPicker: {
    width: "100%",
    minHeight: 52,
    justifyContent: "center",
  },

  pickerInput: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flex: 1,
  },

  pickerValue: {
    color: C.navy,
    fontSize: 15,
  },

  pickerPlaceholder: {
    color: "#A0AAB3",
    fontSize: 15,
  },

  countryCode: {
    color: C.muted,
    fontSize: 15,
    fontWeight: "700",
    marginRight: 10,
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: C.border,
  },

  contactInput: {
    flex: 1,
    color: C.navy,
    fontSize: 15,
    padding: 0,
    outlineStyle: "none" as any,
  },

  fieldHint: {
    color: C.muted,
    fontSize: 11,
    marginTop: 7,
    lineHeight: 16,
  },

  guestInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F5F8F8",
    borderRadius: 12,
    padding: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: C.border,
  },

  guestButton: {
    width: 42,
    height: 42,
    backgroundColor: C.mint,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },

  guestCount: {
    color: C.navy,
    fontSize: 15,
    fontWeight: "800",
  },

  infoBox: {
    backgroundColor: C.mint,
    padding: 13,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 23,
  },

  infoText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 18,
    color: C.teal,
  },

  button: {
    backgroundColor: C.teal,
    padding: 17,
    borderRadius: 13,
    marginTop: 25,
    elevation: 3,
  },

  buttonDisabled: {
    opacity: 0.65,
  },

  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  buttonText: {
    color: C.white,
    fontSize: 15,
    fontWeight: "800",
  },

  secureRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 17,
  },

  secureText: {
    color: C.muted,
    fontSize: 10,
  },

  fullScreenLoader: {
    flex: 1,
    backgroundColor: C.navy,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },

  loaderLogo: {
    width: 85,
    height: 85,
    borderRadius: 25,
    backgroundColor: C.teal,
    justifyContent: "center",
    alignItems: "center",
    elevation: 10,
  },

  loaderBrand: {
    color: C.white,
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: 4,
    marginTop: 20,
  },

  loaderTitle: {
    color: C.white,
    fontSize: 19,
    fontWeight: "800",
    marginTop: 25,
    textAlign: "center",
  },

  loaderSubtitle: {
    color: "#C5D5E0",
    fontSize: 13,
    marginTop: 10,
    textAlign: "center",
  },

  loaderBottom: {
    position: "absolute",
    bottom: 55,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  loaderSecure: {
    color: "#5EEAD4",
    fontSize: 12,
    fontWeight: "700",
  },

  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(9,28,43,0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  successCard: {
    width: "100%",
    backgroundColor: C.white,
    borderRadius: 25,
    padding: 23,
    alignItems: "center",
    elevation: 15,
  },

  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#16A36C",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
  },

  confetti: {
    fontSize: 24,
    marginTop: 12,
  },

  successTitle: {
    fontSize: 23,
    fontWeight: "900",
    color: C.navy,
    marginTop: 10,
    textAlign: "center",
  },

  successDescription: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 9,
  },

  successDetails: {
    backgroundColor: "#F5F9F8",
    borderRadius: 15,
    width: "100%",
    padding: 15,
    marginTop: 20,
  },

  successRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    gap: 10,
  },

  successLabel: {
    color: C.muted,
    fontSize: 12,
    fontWeight: "600",
  },

  successValue: {
    color: C.navy,
    fontSize: 12,
    fontWeight: "800",
    flexShrink: 1,
    textAlign: "right",
  },

  successDivider: {
    height: 1,
    backgroundColor: C.border,
  },

  pendingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
  },

  pendingBadge: {
    backgroundColor: "#FFF1D6",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },

  pendingText: {
    color: "#A66B12",
    fontSize: 10,
    fontWeight: "900",
  },

  emailInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.mint,
    borderRadius: 12,
    padding: 12,
    marginTop: 15,
    gap: 10,
  },

  emailText: {
    flex: 1,
    color: C.teal,
    fontSize: 11,
    lineHeight: 17,
  },

  doneButton: {
    width: "100%",
    backgroundColor: C.teal,
    padding: 16,
    borderRadius: 13,
    marginTop: 20,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },

  doneButtonText: {
    color: C.white,
    fontSize: 14,
    fontWeight: "800",
  },
});
