
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Modal,
  Image,
} from "react-native";
import { StatusBar } from "expo-status-bar";

import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../../lib/api";

type TabType = "users" | "venues" | "bookings";
type ModalMode = "details" | "manage" | "confirm" | "message" | "edit";

export default function DatabaseManagement() {
  const [activeTab, setActiveTab] = useState<TabType>("users");

  const [users, setUsers] = useState<any[]>([]);
  const [venues, setVenues] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState("");
  const [error, setError] = useState("");
  const [loadedTabs, setLoadedTabs] = useState<Record<TabType, boolean>>({ users: false, venues: false, bookings: false });

  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>("details");
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [editForm, setEditForm] = useState<Record<string, string>>({});

  // DATA HELPERS

  const getArray = (data: any, key: string) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[key])) return data[key];
    return [];
  };

  // LOAD DATABASE

 
  // LOAD ALL DATABASE COLLECTIONS IN PARALLEL

  const loadDatabase = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const results = await Promise.allSettled([
        apiRequest("/admin/users"),
        apiRequest("/admin/venues?status=all"),
        apiRequest("/admin/bookings"),
      ]);

      const failures: string[] = [];

      // USERS
      if (results[0].status === "fulfilled") {
        setUsers(getArray(results[0].value, "users"));
        setLoadedTabs((prev) => ({ ...prev, users: true }));
      } else {
        failures.push("Users");
        console.warn("Users API error:", results[0].reason);
      }

      // VENUES
      if (results[1].status === "fulfilled") {
        setVenues(getArray(results[1].value, "venues"));
        setLoadedTabs((prev) => ({ ...prev, venues: true }));
      } else {
        failures.push("Venues");
        console.warn("Venues API error:", results[1].reason);
      }

      // BOOKINGS
      if (results[2].status === "fulfilled") {
        setBookings(getArray(results[2].value, "bookings"));
        setLoadedTabs((prev) => ({ ...prev, bookings: true }));
      } else {
        failures.push("Bookings");
        console.warn("Bookings API error:", results[2].reason);
      }

      if (failures.length === 3) {
        setError("Unable to load Users, Venues and Bookings. Please try again.");
      } else if (failures.length > 0) {
        console.warn("Some collections failed to load:", failures);
      }

    } catch (err: any) {
      console.warn("Database error:", err?.message || err);
      setError(err?.message || "Database load nahi ho paya.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // FETCH ALL DATA WHEN SCREEN OPENS
  useEffect(() => {
    loadDatabase();
  }, [loadDatabase]);


  // MODALS

  const closeModal = () => {
    setModalVisible(false);
    setPendingAction(null);
  };

  const notify = (message: string) => {
    setModalTitle("Venuecart");
    setModalMessage(message);
    setModalMode("message");
    setPendingAction(null);
    setModalVisible(true);
  };

  const requestConfirmation = (
    title: string,
    message: string,
    action: () => void
  ) => {
    setModalTitle(title);
    setModalMessage(message);
    setPendingAction(() => action);
    setModalMode("confirm");
    setModalVisible(true);
  };

  const confirmPendingAction = () => {
    const action = pendingAction;
    setModalVisible(false);
    setPendingAction(null);
    action?.();
  };

  const showDetails = (item: any) => {
    setSelectedItem(item);
    setModalTitle(
      activeTab === "bookings" ? "Booking Details" : "Record Details"
    );
    setModalMode("details");
    setModalVisible(true);
  };

  const showManage = (item: any) => {
    setSelectedItem(item);
    setModalTitle(
      activeTab === "users"
        ? "Manage User"
        : activeTab === "venues"
        ? "Manage Venue"
        : "Manage Booking"
    );
    setModalMode("manage");
    setModalVisible(true);
  };

  // EXECUTE ADMIN ACTION

  const runAction = async (
    id: string,
    request: () => Promise<any>,
    successMessage: string
  ) => {
    try {
      setProcessingId(id);
      await request();

      setModalVisible(false);
      await loadDatabase(true);
      notify(successMessage);
    } catch (err: any) {
      console.log("Admin action error:", err);
      notify(err?.message || "Action complete nahi hua.");
    } finally {
      setProcessingId("");
    }
  };

  // EDIT

  const openEdit = (item: any) => {
    setSelectedItem(item);

    if (activeTab === "users") {
      setEditForm({
        name: item.name || "",
        email: item.email || "",
        phone: item.phone || "",
      });

      setModalTitle("Edit User Profile");
    } else if (activeTab === "venues") {
      setEditForm({
        name: item.name || "",
        description: item.description || "",
        city: item.city || "",
        address: item.address || "",
        venueType: item.venueType || "Banquet Hall",
        capacity: String(item.capacity ?? ""),
        pricePerEvent: String(item.pricePerEvent ?? ""),
        amenities: Array.isArray(item.amenities)
          ? item.amenities.join(", ")
          : "",
        images: Array.isArray(item.images)
          ? item.images
              .map((image: any) =>
                typeof image === "string" ? image : image?.url || ""
              )
              .filter(Boolean)
              .join(", ")
          : "",
      });

      setModalTitle("Edit Venue Details");
    }

    setModalMode("edit");
    setModalVisible(true);
  };

  const updateField = (key: string, value: string) => {
    setEditForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const saveEdit = () => {
    if (!selectedItem?._id) return;

    if (!editForm.name?.trim()) {
      notify("Name required hai.");
      return;
    }

    if (activeTab === "users") {
      if (!editForm.email?.trim()) {
        notify("Email required hai.");
        return;
      }

      requestConfirmation(
        "Update User Profile",
        "Would you like to update this user's profile details?",
        () =>
          runAction(
            selectedItem._id,
            () =>
              apiRequest(`/admin/users/${selectedItem._id}`, {
                method: "PATCH",
                body: {
                  name: editForm.name.trim(),
                  email: editForm.email.trim(),
                  phone: editForm.phone.trim(),
                } as any,
              }),
            "User profile updated successfully."
          )
      );

      return;
    }

    if (activeTab === "venues") {
      const capacity = Number(editForm.capacity);
      const price = Number(editForm.pricePerEvent);

      if (!Number.isInteger(capacity) || capacity < 1) {
        notify("Capacity 1 ya usse zyada honi chahiye.");
        return;
      }

      if (!Number.isFinite(price) || price < 0) {
        notify("Please enter a valid venue price");
        return;
      }

      requestConfirmation(
        "Update Venue",
        "Kya aap venue ki ye details save karna chahte hain?",
        () =>
          runAction(
            selectedItem._id,
            () =>
              apiRequest(`/admin/venues/${selectedItem._id}`, {
                method: "PATCH",
                body: {
                  name: editForm.name.trim(),
                  description: editForm.description,
                  city: editForm.city,
                  address: editForm.address,
                  venueType: editForm.venueType,
                  capacity,
                  pricePerEvent: price,
                  amenities: editForm.amenities
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean),
                  images: editForm.images
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean),
                } as any,
              }),
            "Venue details updated successfully."
          )
      );
    }
  };

  // USER ACTIONS

  const changeUserRole = (item: any, role: string) => {
    requestConfirmation(
      "Change User Role",
      `Change ${item.name}'s role to ${role}?`,
      () =>
        runAction(
          item._id,
          () =>
            apiRequest(`/admin/users/${item._id}`, {
              method: "PATCH",
              body: { role } as any,
            }),
          "User role updated successfully."
        )
    );
  };

  const toggleUserActive = (item: any) => {
    const nextActive = item.active === false;

    requestConfirmation(
      nextActive ? "Activate User" : "Deactivate User",
      `Are you sure you want to ${
        nextActive ? "activate" : "deactivate"
      } ${item.name}?`,
      () =>
        runAction(
          item._id,
          () =>
            apiRequest(`/admin/users/${item._id}`, {
              method: "PATCH",
              body: { active: nextActive } as any,
            }),
          "User status updated successfully."
        )
    );
  };

  const deleteUser = (item: any) => {
    requestConfirmation(
      "Delete User",
      `Permanently delete ${item.name || "this user"}? Linked venues or bookings may prevent deletion.`,
      () =>
        runAction(
          item._id,
          () =>
            apiRequest(`/admin/users/${item._id}`, {
              method: "DELETE",
            }),
          "User deleted successfully."
        )
    );
  };

  // VENUE ACTIONS

  const reviewVenue = (
    item: any,
    status: "approved" | "rejected"
  ) => {
    requestConfirmation(
      status === "approved" ? "Approve Venue" : "Reject Venue",
      `${status === "approved" ? "Approve" : "Reject"} ${item.name}?`,
      () =>
        runAction(
          item._id,
          () =>
            apiRequest(`/admin/venues/${item._id}/review`, {
              method: "PATCH",
              body: {
                status,
                reason:
                  status === "rejected" ? "Rejected by admin" : "",
              } as any,
            }),
          `Venue ${status} successfully.`
        )
    );
  };

  const deleteVenue = (item: any) => {
    requestConfirmation(
      "Delete Venue",
      `Permanently delete ${item.name}? Linked bookings may prevent deletion.`,
      () =>
        runAction(
          item._id,
          () =>
            apiRequest(`/admin/venues/${item._id}`, {
              method: "DELETE",
            }),
          "Venue deleted successfully."
        )
    );
  };

  // BOOKING ACTION

  const changeBookingStatus = (item: any, status: string) => {
    requestConfirmation(
      "Update Booking",
      `Change booking status to ${status}?`,
      () =>
        runAction(
          item._id,
          () =>
            apiRequest(`/admin/bookings/${item._id}/status`, {
              method: "PATCH",
              body: { status } as any,
            }),
          "Booking status updated successfully."
        )
    );
  };

  // SEARCH

  const currentData = useMemo(() => {
    let data: any[] = [];

    if (activeTab === "users") data = users;
    if (activeTab === "venues") data = venues;
    if (activeTab === "bookings") data = bookings;

    const q = search.trim().toLowerCase();

    if (!q) return data;

    return data.filter((item) => {
      const searchable = [
        item.name,
        item.email,
        item.phone,
        item.role,
        item.city,
        item.address,
        item.status,
        item._id,
        item.owner?.name,
        item.owner?.email,
        item.customer?.name,
        item.customer?.email,
        item.venue?.name,
        item.venue?.city,
        item.venue?.owner?.name,
        item.venue?.owner?.email,
        item.paymentStatus,
        item.eventType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(q);
    });
  }, [activeTab, users, venues, bookings, search]);

  // HELPERS

  const getStatusStyle = (status: string) => {
    if (
      ["approved", "confirmed", "completed", "paid", "sent"].includes(
        status
      )
    ) {
      return styles.successBadge;
    }

    if (
      ["rejected", "cancelled", "failed"].includes(status)
    ) {
      return styles.dangerBadge;
    }

    return styles.pendingBadge;
  };

  const formatDateTime = (value: any) => {
    if (!value) return "N/A";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "N/A"
      : date.toLocaleString("en-IN");
  };

  // EMAIL TRACKING

  const renderEmailTracking = (title: string, tracking: any) => (
    <View style={styles.emailBox}>
      <Text style={styles.emailHeading}>{title}</Text>
      <Detail label="Status" value={tracking?.status} />
      <Detail label="From" value={tracking?.from} />
      <Detail label="To" value={tracking?.to} />
      <Detail label="Message ID" value={tracking?.messageId} />
      <Detail
        label="Sent At"
        value={formatDateTime(tracking?.sentAt)}
      />

      {tracking?.error ? (
        <Text style={[styles.infoText, { color: "#DC2626" }]}>
          Error: {tracking.error}
        </Text>
      ) : null}
    </View>
  );

  // USER CARD

  const renderUser = (item: any, index: number) => (
    <View key={item._id || index} style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={21} color="#0F766E" />
        </View>

        <View style={styles.mainInfo}>
          <Text style={styles.cardTitle}>
            {item.name || "Unnamed User"}
          </Text>
          <Text style={styles.subText}>
            {item.email || "No email"}
          </Text>
        </View>

        <Text style={styles.roleBadge}>
          {item.role || "customer"}
        </Text>
      </View>

      <Text style={styles.infoText}>
        Phone: {item.phone || "N/A"}
      </Text>

      <Text style={styles.infoText}>
        Account: {item.active === false ? "Inactive" : "Active"}
      </Text>

      <View style={styles.cardBottom}>
        <Text style={styles.idText}>ID: {item._id}</Text>

        <View style={styles.actions}>
          <TouchableOpacity onPress={() => showDetails(item)}>
            <Text style={styles.linkText}>Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.manageButton}
            onPress={() => showManage(item)}
          >
            <Text style={styles.manageText}>Manage</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  // VENUE CARD

  const renderVenue = (item: any, index: number) => (
    <View key={item._id || index} style={styles.card}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: "#E0F2FE" }]}>
          <Ionicons name="business" size={21} color="#0369A1" />
        </View>

        <View style={styles.mainInfo}>
          <Text style={styles.cardTitle}>
            {item.name || "Unnamed Venue"}
          </Text>
          <Text style={styles.subText}>
            {item.city || "City unavailable"}
          </Text>
        </View>

        <Text style={[styles.statusBadge, getStatusStyle(item.status)]}>
          {item.status || "pending"}
        </Text>
      </View>

      <Text style={styles.infoText}>
        Owner: {item.owner?.name || "Unknown"}
      </Text>

      <Text style={styles.infoText}>
        Capacity: {item.capacity || "N/A"}
      </Text>

      <Text style={styles.infoText}>
        Price: ₹
        {Number(item.pricePerEvent || 0).toLocaleString("en-IN")}
      </Text>

      <View style={styles.cardBottom}>
        <Text style={styles.idText}>ID: {item._id}</Text>

        <View style={styles.actions}>
          <TouchableOpacity onPress={() => showDetails(item)}>
            <Text style={styles.linkText}>Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.manageButton}
            onPress={() => showManage(item)}
          >
            <Text style={styles.manageText}>Manage</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  // BOOKING CARD

  const renderBooking = (item: any, index: number) => {
    const owner = item.owner || item.venue?.owner || {};

    return (
      <View key={item._id || index} style={styles.card}>
        <View style={styles.cardTop}>
          <View style={[styles.avatar, { backgroundColor: "#F3E8FF" }]}>
            <Ionicons name="calendar" size={21} color="#7E22CE" />
          </View>

          <View style={styles.mainInfo}>
            <Text style={styles.cardTitle}>
              {item.venue?.name || "Venue unavailable"}
            </Text>

            <Text style={styles.subText}>
              {item.customer?.name || "Unknown Customer"}
            </Text>
          </View>

          <Text style={[styles.statusBadge, getStatusStyle(item.status)]}>
            {item.status || "pending"}
          </Text>
        </View>

        <Text style={styles.infoText}>
          Customer Email: {item.customer?.email || "N/A"}
        </Text>
        <Text style={styles.infoText}>
          Customer Phone: {item.phone || item.customer?.phone || "N/A"}
        </Text>
        <Text style={styles.infoText}>
          Owner: {owner.name || "N/A"}
        </Text>
        <Text style={styles.infoText}>
          Owner Email: {owner.email || "N/A"}
        </Text>
        <Text style={styles.infoText}>
          Venue Address: {item.venue?.address || "N/A"}
        </Text>
        <Text style={styles.infoText}>
          Event Date: {formatDateTime(item.eventDate)}
        </Text>
        <Text style={styles.infoText}>
          Event Type: {item.eventType || "N/A"}
        </Text>
        <Text style={styles.infoText}>
          Guests: {item.guests ?? "N/A"}
        </Text>
        <Text style={styles.infoText}>
          Amount: ₹{Number(item.amount || 0).toLocaleString("en-IN")}
        </Text>
        <Text style={styles.infoText}>
          Payment: {item.paymentStatus || "unpaid"}
        </Text>

        <View style={styles.cardBottom}>
          <Text style={styles.idText}>ID: {item._id}</Text>

          <View style={styles.actions}>
            <TouchableOpacity onPress={() => showDetails(item)}>
              <Text style={styles.linkText}>Details</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.manageButton}
              onPress={() => showManage(item)}
            >
              <Text style={styles.manageText}>Manage</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // DETAILS MODAL

  const renderDetails = () => {
    const item = selectedItem || {};

    if (activeTab === "bookings") {
      const owner = item.owner || item.venue?.owner || {};

      return (
        <ScrollView
          style={styles.modalScroll}
          showsVerticalScrollIndicator
        >
          <Text style={styles.detailSectionTitle}>
            Booking Information
          </Text>

          <Detail label="Booking ID" value={item._id} />
          <Detail label="Status" value={item.status} />
          <Detail
            label="Event Date"
            value={formatDateTime(item.eventDate)}
          />
          <Detail label="Event Type" value={item.eventType} />
          <Detail label="Guests" value={item.guests} />
          <Detail label="Notes" value={item.notes} />
          <Detail
            label="Booking Amount"
            value={`₹${Number(item.amount || 0).toLocaleString("en-IN")}`}
          />
          <Detail
            label="Created At"
            value={formatDateTime(item.createdAt)}
          />

          <Text style={styles.detailSectionTitle}>
            Customer Information
          </Text>

          <Detail label="Name" value={item.customer?.name} />
          <Detail label="Email" value={item.customer?.email} />
          <Detail
            label="Phone"
            value={item.phone || item.customer?.phone}
          />

          <Text style={styles.detailSectionTitle}>
            Venue Information
          </Text>

          <Detail label="Venue" value={item.venue?.name} />
          <Detail label="City" value={item.venue?.city} />
          <Detail label="Address" value={item.venue?.address} />
          <Detail label="Venue Type" value={item.venue?.venueType} />

          <Text style={styles.detailSectionTitle}>Venue Owner</Text>

          <Detail label="Owner Name" value={owner.name} />
          <Detail label="Owner Email" value={owner.email} />
          <Detail label="Owner Phone" value={owner.phone} />

          <Text style={styles.detailSectionTitle}>
            Payment Information
          </Text>

          <Detail label="Payment Status" value={item.paymentStatus} />
          <Detail label="Razorpay Order ID" value={item.razorpayOrderId} />
          <Detail label="Razorpay Payment ID" value={item.razorpayPaymentId} />

          <Text style={styles.detailSectionTitle}>Email History</Text>

          {renderEmailTracking(
            "Owner Booking Notification",
            item.emailTracking?.ownerNotification
          )}

          {renderEmailTracking(
            "Customer Confirmation",
            item.emailTracking?.customerConfirmation
          )}
        </ScrollView>
      );
    }

    return (
      <ScrollView style={styles.modalScroll}>
        {Object.entries(item)
          .filter(([key]) => key !== "passwordHash" && key !== "__v")
          .map(([key, value]) => (
            <View key={key} style={styles.detailRow}>
              <Text style={styles.detailLabel}>{key}</Text>

              <Text style={styles.detailValue}>
                {value === null || value === undefined
                  ? "N/A"
                  : typeof value === "object"
                  ? JSON.stringify(value, null, 2)
                  : String(value)}
              </Text>
            </View>
          ))}
      </ScrollView>
    );
  };

  // EDIT FIELD

  const renderEditField = (
    label: string,
    key: string,
    multiline = false,
    keyboardType: any = "default"
  ) => (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <TextInput
        style={[styles.input, multiline && styles.multilineInput]}
        value={editForm[key] || ""}
        onChangeText={(value) => updateField(key, value)}
        placeholder={`Enter ${label.toLowerCase()}`}
        placeholderTextColor="#94A3B8"
        autoCapitalize={key === "email" ? "none" : "sentences"}
        keyboardType={keyboardType}
        multiline={multiline}
      />
    </View>
  );

  // EDIT MODAL

  const renderEdit = () => (
    <ScrollView
      style={styles.modalScroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator
    >
      {activeTab === "users" ? (
        <>
          {renderEditField("Full Name", "name")}
          {renderEditField("Email Address", "email", false, "email-address")}
          {renderEditField("Phone Number", "phone", false, "phone-pad")}
        </>
      ) : (
        <>
          {renderEditField("Venue Name", "name")}
          {renderEditField("Description", "description", true)}
          {renderEditField("City", "city")}
          {renderEditField("Full Address", "address", true)}
          {renderEditField("Venue Type", "venueType")}
          {renderEditField("Capacity", "capacity", false, "numeric")}
          {renderEditField("Price Per Event (₹)", "pricePerEvent", false, "numeric")}
          {renderEditField("Amenities (comma separated)", "amenities", true)}
          {renderEditField("Image URLs (comma separated)", "images", true)}
        </>
      )}

      <TouchableOpacity style={styles.saveButton} onPress={saveEdit}>
        <Ionicons name="save-outline" size={19} color="#FFFFFF" />
        <Text style={styles.saveButtonText}>Save Changes</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  // NORMALIZE VENUE IMAGE URLS

  // const getVenueImages = (item: any): string[] => {
  //   if (!Array.isArray(item?.images)) return [];

  //   return item.images
  //     .map((image: any) => {
  //       if (typeof image === "string") return image;

  //       return (
  //         image?.url ||
  //         image?.uri ||
  //         image?.secure_url ||
  //         image?.imageUrl ||
  //         ""
  //       );
  //     })
  //     .filter(
  //       (url: any) =>
  //         typeof url === "string" &&
  //         /^https?:\/\//i.test(url)
  //     );
  // };

  const getVenueImages = (item: any): string[] => {
  if (!Array.isArray(item?.images)) {
    console.log("Venue images missing:", item?._id, item?.images);
    return [];
  }

  return item.images
    .map((image: any) => {
      let url =
        typeof image === "string"
          ? image
          : image?.url ||
            image?.uri ||
            image?.secure_url ||
            image?.imageUrl ||
            "";

      if (typeof url !== "string") return "";

      url = url.trim();

      // Ignore empty URLs
      if (!url) return "";

      // Already absolute URL
      if (/^https?:\/\//i.test(url)) {
        return url;
      }

      console.log("Relative venue image URL:", url);

      return "";
    })
    .filter(Boolean);
};

  // MANAGE MODAL

  const renderManage = () => {
    const venueImages = getVenueImages(selectedItem);

    return (
      <ScrollView
        style={styles.modalScroll}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.modalDescription}>
          {selectedItem?.name ||
            selectedItem?.venue?.name ||
            "Select an action"}
        </Text>

        {/* USER MANAGEMENT */}

        {activeTab === "users" && (
          <>
            {selectedItem?.role !== "admin" ? (
              <>
                <TouchableOpacity
                  style={styles.modalAction}
                  onPress={() => openEdit(selectedItem)}
                >
                  <Ionicons name="create-outline" size={20} color="#0369A1" />
                  <Text style={styles.modalActionText}>
                    Edit Profile Details
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalAction}
                  onPress={() => changeUserRole(selectedItem, "customer")}
                >
                  <Ionicons name="person-outline" size={20} color="#0369A1" />
                  <Text style={styles.modalActionText}>
                    Change Role: Customer
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalAction}
                  onPress={() => changeUserRole(selectedItem, "owner")}
                >
                  <Ionicons name="business-outline" size={20} color="#0369A1" />
                  <Text style={styles.modalActionText}>
                    Change Role: Owner
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalAction}
                  onPress={() => toggleUserActive(selectedItem)}
                >
                  <Ionicons name="power-outline" size={20} color="#0F766E" />
                  <Text style={styles.modalActionText}>
                    {selectedItem?.active === false
                      ? "Activate User"
                      : "Deactivate User"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalAction, styles.deleteAction]}
                  onPress={() => deleteUser(selectedItem)}
                >
                  <Ionicons name="trash-outline" size={20} color="#DC2626" />
                  <Text style={[styles.modalActionText, { color: "#DC2626" }]}>
                    Delete User
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles.infoText}>
                Admin profiles cannot be edited or deleted here.
              </Text>
            )}
          </>
        )}

        {/* VENUE MANAGEMENT WITH IMAGES */}

        {activeTab === "venues" && (
          <>
            <View style={styles.venuePreviewBox}>
              <View style={styles.venueSectionHeader}>
                <Ionicons name="images-outline" size={20} color="#0F766E" />
                <Text style={styles.venuePreviewTitle}>
                  Venue Photos ({venueImages.length})
                </Text>
              </View>

              {venueImages.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.venueImageList}
                >
                  {venueImages.map((url: string, index: number) => (
                    <View
                      key={`${url}-${index}`}
                      style={styles.venueImageWrapper}
                    >
                      {/* <Image
                        source={{ uri: url }}
                        style={styles.venuePreviewImage}
                        resizeMode="cover"
                        onError={() =>
                          console.log("Venue image failed:", url)
                        }
                      /> */}

                      <Image
  source={{
    uri: url,
    cache: "reload",
  }}
  style={styles.venuePreviewImage}
  resizeMode="cover"
  onLoad={() => {
    console.log("Admin image loaded:", url);
  }}
  onError={(event) => {
    console.log(
      "Admin image loading error:",
      url,
      event.nativeEvent.error
    );
  }}
/>

                      {index === 0 && (
                        <View style={styles.venueCoverBadge}>
                          <Text style={styles.venueCoverText}>COVER</Text>
                        </View>
                      )}

                      <View style={styles.imageNumberBadge}>
                        <Text style={styles.imageNumberText}>
                          {index + 1}
                        </Text>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <View style={styles.noVenueImage}>
                  <Ionicons
                    name="image-outline"
                    size={38}
                    color="#94A3B8"
                  />
                  <Text style={styles.noImageText}>
                    No venue photos uploaded.
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.venueInfoBox}>
              <Text style={styles.venuePreviewTitle}>
                Venue Request Details
              </Text>

              <Detail label="Venue Name" value={selectedItem?.name} />
              <Detail label="City" value={selectedItem?.city} />
              <Detail label="Address" value={selectedItem?.address} />
              <Detail label="Venue Type" value={selectedItem?.venueType} />
              <Detail label="Capacity" value={selectedItem?.capacity} />

              <Detail
                label="Price"
                value={`₹${Number(
                  selectedItem?.pricePerEvent || 0
                ).toLocaleString("en-IN")}`}
              />

              <Detail
                label="Description"
                value={selectedItem?.description}
              />

              <Detail
                label="Amenities"
                value={Array.isArray(selectedItem?.amenities)
                  ? selectedItem.amenities.join(", ")
                  : selectedItem?.amenities}
              />

              <Detail
                label="Owner"
                value={selectedItem?.owner?.name}
              />

              <Detail
                label="Owner Email"
                value={selectedItem?.owner?.email}
              />

              <Detail
                label="Owner Phone"
                value={selectedItem?.owner?.phone}
              />

              <Detail label="Status" value={selectedItem?.status} />
              <Detail
                label="Submitted On"
                value={formatDateTime(selectedItem?.createdAt)}
              />
            </View>

            <TouchableOpacity
              style={styles.modalAction}
              onPress={() => openEdit(selectedItem)}
            >
              <Ionicons name="create-outline" size={20} color="#0369A1" />
              <Text style={styles.modalActionText}>
                Edit Venue Details
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalAction}
              disabled={!!processingId}
              onPress={() => reviewVenue(selectedItem, "approved")}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color="#15803D"
              />
              <Text style={styles.modalActionText}>Approve Venue</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalAction}
              disabled={!!processingId}
              onPress={() => reviewVenue(selectedItem, "rejected")}
            >
              <Ionicons
                name="close-circle-outline"
                size={20}
                color="#DC2626"
              />
              <Text style={styles.modalActionText}>Reject Venue</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalAction, styles.deleteAction]}
              disabled={!!processingId}
              onPress={() => deleteVenue(selectedItem)}
            >
              <Ionicons name="trash-outline" size={20} color="#DC2626" />
              <Text style={[styles.modalActionText, { color: "#DC2626" }]}>
                Delete Venue
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* BOOKING MANAGEMENT */}

        {activeTab === "bookings" && (
          <>
            {[
              "pending",
              "confirmed",
              "rejected",
              "cancelled",
              "completed",
            ].map((status) => (
              <TouchableOpacity
                key={status}
                style={styles.modalAction}
                disabled={!!processingId}
                onPress={() =>
                  changeBookingStatus(selectedItem, status)
                }
              >
                <Ionicons
                  name="calendar-outline"
                  size={20}
                  color="#0F766E"
                />
                <Text style={styles.modalActionText}>
                  Set Status: {status.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.infoText}>
              Payment processing is managed separately.
            </Text>
          </>
        )}
      </ScrollView>
    );
  };

  // MODAL CONTENT

  const renderModalContent = () => {
    if (modalMode === "details") return renderDetails();
    if (modalMode === "manage") return renderManage();
    if (modalMode === "edit") return renderEdit();

    if (modalMode === "confirm") {
      return (
        <View>
          <Ionicons
            name="alert-circle-outline"
            size={45}
            color="#D97706"
            style={styles.confirmIcon}
          />

          <Text style={styles.confirmMessage}>{modalMessage}</Text>

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={closeModal}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmButton}
              onPress={confirmPendingAction}
            >
              <Text style={styles.confirmButtonText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (modalMode === "message") {
      return (
        <View>
          <Text style={styles.confirmMessage}>{modalMessage}</Text>

          <TouchableOpacity
            style={styles.confirmButton}
            onPress={closeModal}
          >
            <Text style={styles.confirmButtonText}>OK</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return null;
  };

  // TABS

  const title =
    activeTab === "users"
      ? "All Users"
      : activeTab === "venues"
      ? "All Venues"
      : "All Bookings";

  const tabs: {
    key: TabType;
    label: string;
    icon: any;
    count: number;
  }[] = [
    {
      key: "users",
      label: "Users",
      icon: "people-outline",
      count: loadedTabs.users ? users.length : 0,
    },
    {
      key: "venues",
      label: "Venues",
      icon: "business-outline",
      count: loadedTabs.venues ? venues.length : 0,
    },
    {
      key: "bookings",
      label: "Bookings",
      icon: "calendar-outline",
      count: loadedTabs.bookings ? bookings.length : 0,
    },
  ];

  // MAIN UI

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          // onPress={() => router.back()}
          onPress={() => router.replace("/(tabs)")}
        >
          <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Database Management</Text>
          <Text style={styles.headerSubtitle}>Full Admin Control</Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => loadDatabase(true)}
        >
          <Ionicons name="refresh" size={21} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDatabase(true)}
            colors={["#0F766E"]}
          />
        }
      >
        <View style={styles.warningBox}>
          <Ionicons name="shield-checkmark" size={21} color="#B45309" />
          <Text style={styles.warningText}>
            Admin controls enabled. Changes are saved to the database.
            Delete actions require confirmation.
          </Text>
        </View>

        {/* SUMMARY */}

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Ionicons name="people" size={22} color="#0F766E" />
            <Text style={styles.summaryNumber}>{loadedTabs.users ? users.length : "—"}</Text>
            <Text style={styles.summaryLabel}>Users</Text>
          </View>

          <View style={styles.summaryCard}>
            <Ionicons name="business" size={22} color="#0369A1" />
            <Text style={styles.summaryNumber}>{loadedTabs.venues ? venues.length : "—"}</Text>
            <Text style={styles.summaryLabel}>Venues</Text>
          </View>

          <View style={styles.summaryCard}>
            <Ionicons name="calendar" size={22} color="#7E22CE" />
            <Text style={styles.summaryNumber}>{loadedTabs.bookings ? bookings.length : "—"}</Text>
            <Text style={styles.summaryLabel}>Bookings</Text>
          </View>
        </View>

        {/* TABS */}

        <View style={styles.tabs}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                activeTab === tab.key && styles.activeTab,
              ]}
              onPress={() => {
                setActiveTab(tab.key);
                setSearch("");
              }}
            >
              <Ionicons
                name={tab.icon}
                size={17}
                color={activeTab === tab.key ? "#FFFFFF" : "#64748B"}
              />

              <Text
                style={[
                  styles.tabText,
                  activeTab === tab.key && styles.activeTabText,
                ]}
              >
                {tab.label}
              </Text>

              <Text
                style={[
                  styles.tabCount,
                  activeTab === tab.key && styles.activeTabCount,
                ]}
              >
                {tab.count}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.totalText}>
            {currentData.length} records
          </Text>
        </View>

        {/* SEARCH */}

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color="#64748B" />

          <TextInput
            style={styles.searchInput}
            placeholder="Search name, email, city, ID..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={19} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* DATABASE LIST */}

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#0F766E" />
            <Text style={styles.loadingText}>Loading database...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyBox}>
            <Ionicons name="warning-outline" size={42} color="#DC2626" />
            <Text style={styles.emptyTitle}>Unable to load records</Text>
            <Text style={styles.emptyText}>{error}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => loadDatabase()}
            >
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : currentData.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="file-tray-outline" size={45} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No records found</Text>
            <Text style={styles.emptyText}>
              No records match your search.
            </Text>
          </View>
        ) : (
          currentData.map((item, index) =>
            activeTab === "users"
              ? renderUser(item, index)
              : activeTab === "venues"
              ? renderVenue(item, index)
              : renderBooking(item, index)
          )
        )}

        <Text style={styles.footerText}>
          Venuecart Admin • Database Management
        </Text>
      </ScrollView>

      {/* MAIN MODAL */}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{modalTitle}</Text>

              <TouchableOpacity onPress={closeModal}>
                <Ionicons
                  name="close-circle"
                  size={27}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>

            {renderModalContent()}

            {(modalMode === "manage" ||
              modalMode === "edit" ||
              modalMode === "details") && (
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={closeModal}
              >
                <Text style={styles.modalCloseText}>Close</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// REUSABLE DETAIL ROW

function Detail({
  label,
  value,
}: {
  label: string;
  value: any;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>

      <Text style={styles.detailValue}>
        {value === null || value === undefined || value === ""
          ? "N/A"
          : typeof value === "object"
          ? JSON.stringify(value, null, 2)
          : String(value)}
      </Text>
    </View>
  );
}

// STYLES

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },

  header: {
    backgroundColor: "#102A43",
   paddingTop: Platform.OS === "android" ? 10 : 48,
    paddingBottom: 20,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  headerInfo: {
    flex: 1,
    marginLeft: 13,
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
  },

  headerSubtitle: {
    color: "#CBD5E1",
    fontSize: 12,
    marginTop: 3,
  },

  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  scroll: {
    flex: 1,
  },

  content: {
    padding: 16,
    paddingBottom: 35,
  },

  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },

  warningText: {
    color: "#92400E",
    fontSize: 12,
    flex: 1,
    fontWeight: "600",
  },

  summaryRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 18,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 10,
    alignItems: "center",
    elevation: 2,
  },

  summaryNumber: {
    fontSize: 22,
    fontWeight: "900",
    color: "#102A43",
    marginTop: 7,
  },

  summaryLabel: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "600",
  },

  tabs: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    padding: 5,
    borderRadius: 14,
    marginBottom: 20,
    elevation: 1,
  },

  tab: {
    flex: 1,
    minHeight: 43,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 3,
  },

  activeTab: {
    backgroundColor: "#0F766E",
  },

  tabText: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
  },

  activeTabText: {
    color: "#FFFFFF",
  },

  tabCount: {
    color: "#475569",
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
    borderRadius: 10,
    paddingHorizontal: 5,
    fontSize: 10,
    fontWeight: "800",
  },

  activeTabCount: {
    color: "#FFFFFF",
    backgroundColor: "#278F87",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 11,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#102A43",
  },

  totalText: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },

  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    paddingHorizontal: 13,
    height: 49,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  searchInput: {
    flex: 1,
    marginLeft: 9,
    fontSize: 14,
    color: "#102A43",
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
  },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 13,
  },

  avatar: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#CCFBF1",
    alignItems: "center",
    justifyContent: "center",
  },

  mainInfo: {
    flex: 1,
    marginLeft: 11,
  },

  cardTitle: {
    color: "#102A43",
    fontSize: 15,
    fontWeight: "800",
  },

  subText: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 4,
  },

  roleBadge: {
    color: "#0369A1",
    backgroundColor: "#E0F2FE",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    fontSize: 10,
    fontWeight: "800",
    overflow: "hidden",
    textTransform: "uppercase",
  },

  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    fontSize: 10,
    fontWeight: "800",
    overflow: "hidden",
    textTransform: "uppercase",
  },

  successBadge: {
    color: "#166534",
    backgroundColor: "#DCFCE7",
  },

  dangerBadge: {
    color: "#991B1B",
    backgroundColor: "#FEE2E2",
  },

  pendingBadge: {
    color: "#92400E",
    backgroundColor: "#FEF3C7",
  },

  infoText: {
    color: "#475569",
    fontSize: 12,
    marginBottom: 8,
  },

  cardBottom: {
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginTop: 6,
    paddingTop: 11,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  idText: {
    color: "#94A3B8",
    fontSize: 10,
    flex: 1,
    marginRight: 5,
  },

  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  linkText: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
  },

  manageButton: {
    backgroundColor: "#0F766E",
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  manageText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },

  centerBox: {
    paddingVertical: 55,
    alignItems: "center",
  },

  loadingText: {
    color: "#64748B",
    marginTop: 12,
    fontSize: 13,
  },

  emptyBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 30,
    alignItems: "center",
    marginTop: 5,
  },

  emptyTitle: {
    color: "#102A43",
    fontSize: 16,
    fontWeight: "800",
    marginTop: 12,
  },

  emptyText: {
    color: "#64748B",
    fontSize: 12,
    textAlign: "center",
    marginTop: 7,
    lineHeight: 19,
  },

  retryButton: {
    backgroundColor: "#0F766E",
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 17,
  },

  retryText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 13,
  },

  footerText: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 22,
  },

  // MODAL

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
  },

  modalCard: {
    width: "100%",
    maxWidth: 480,
    maxHeight: "88%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    elevation: 10,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 13,
    marginBottom: 14,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#102A43",
    flex: 1,
  },

  modalScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },

  detailSectionTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#0F766E",
    marginTop: 14,
    marginBottom: 5,
  },

  detailRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  detailLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F766E",
    marginBottom: 5,
  },

  detailValue: {
    fontSize: 13,
    color: "#334155",
    lineHeight: 19,
  },

  emailBox: {
    padding: 12,
    borderRadius: 11,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 9,
  },

  emailHeading: {
    fontSize: 13,
    color: "#102A43",
    fontWeight: "900",
    marginBottom: 10,
  },

  modalDescription: {
    fontSize: 14,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 12,
  },

  modalAction: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderRadius: 11,
    backgroundColor: "#F1F5F9",
    marginBottom: 9,
    gap: 12,
  },

  modalActionText: {
    color: "#102A43",
    fontSize: 13,
    fontWeight: "700",
    flex: 1,
  },

  deleteAction: {
    backgroundColor: "#FEF2F2",
  },

  field: {
    marginBottom: 12,
  },

  fieldLabel: {
    fontSize: 12,
    color: "#334155",
    fontWeight: "800",
    marginBottom: 6,
  },

  input: {
    minHeight: 45,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#102A43",
    backgroundColor: "#FFFFFF",
    fontSize: 14,
  },

  multilineInput: {
    minHeight: 85,
    textAlignVertical: "top",
  },

  saveButton: {
    backgroundColor: "#0F766E",
    borderRadius: 11,
    padding: 14,
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    marginBottom: 8,
  },

  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  modalCloseButton: {
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginTop: 10,
  },

  modalCloseText: {
    color: "#334155",
    fontWeight: "800",
  },

  confirmIcon: {
    alignSelf: "center",
    marginBottom: 12,
  },

  confirmMessage: {
    fontSize: 14,
    color: "#475569",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20,
  },

  modalButtons: {
    flexDirection: "row",
    gap: 10,
  },

  cancelButton: {
    flex: 1,
    padding: 13,
    borderRadius: 10,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
  },

  cancelButtonText: {
    color: "#334155",
    fontWeight: "800",
  },

  confirmButton: {
    flex: 1,
    padding: 13,
    borderRadius: 10,
    backgroundColor: "#0F766E",
    alignItems: "center",
  },

  confirmButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },

  // VENUE IMAGE GALLERY

  venuePreviewBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 13,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  venueSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },

  venuePreviewTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#102A43",
  },

  venueImageList: {
    gap: 10,
    paddingBottom: 5,
  },

  venueImageWrapper: {
    width: 190,
    height: 135,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
  },

  venuePreviewImage: {
    width: "100%",
    height: "100%",
  },

  venueCoverBadge: {
    position: "absolute",
    bottom: 7,
    left: 7,
    backgroundColor: "#0F766E",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },

  venueCoverText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "900",
  },

  imageNumberBadge: {
    position: "absolute",
    top: 7,
    right: 7,
    backgroundColor: "rgba(0,0,0,0.65)",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  imageNumberText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },

  noVenueImage: {
    minHeight: 110,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    padding: 15,
  },

  noImageText: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 8,
  },

  venueInfoBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
});
