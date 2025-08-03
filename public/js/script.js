const socket = io();

// Geolocation options for high precision
const geoOptions = {
  enableHighAccuracy: true,
  timeout: 10000, // Wait up to 10s for GPS lock
  maximumAge: 0, // Don't reuse cached positions
};

// Track location with accuracy logging
if (navigator.geolocation) {
  navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude, accuracy } = position.coords;

      console.log(
        `📍 Latitude: ${latitude.toFixed(8)}, Longitude: ${longitude.toFixed(
          8
        )}, Accuracy: ±${accuracy} meters`
      );

      socket.emit("send-location", {
        latitude,
        longitude,
        accuracy,
      });
    },
    (error) => {
      console.error("Geolocation error:", error.message);
    },
    geoOptions
  );
} else {
  console.warn("Geolocation not supported by this browser.");
}

// Initialize Leaflet map
const map = L.map("map").setView([0, 0], 16);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "Map data © OpenStreetMap contributors",
}).addTo(map);

// Marker store
const markers = {};

// Handle incoming location data
socket.on("receive-location", (data) => {
  const { id, latitude, longitude, accuracy } = data;

  // Center map on new data
  map.setView([latitude, longitude]);

  if (markers[id]) {
    markers[id].setLatLng([latitude, longitude]);
  } else {
    const marker = L.marker([latitude, longitude])
      .addTo(map)
      .bindPopup(`User ${id}<br>Accurate to ±${Math.round(accuracy)}m`)
      .openPopup();
    markers[id] = marker;
  }
});

// Handle user disconnect
socket.on("user-disconnected", (id) => {
  if (markers[id]) {
    map.removeLayer(markers[id]);
    delete markers[id];
  }
});
