# **App Name**: Guardian Angel

## Core Features:

- Authentication: Secure user login using Firebase Authentication with email/password.
- Dashboard: Display a mobile-first dashboard with controls to start and stop tracking, along with status updates.
- Location Capture: Automatically capture GPS coordinates using navigator.geolocation API every 15 seconds.
- Camera Capture: Automatically capture a photo every 15 seconds using the device camera.
- Data Storage: Save location data and image URLs to Firestore with timestamps.
- Telegram Notification: Utilize a Firebase Function to send location coordinates and images to a Telegram bot when new data is available in Firestore. A tool may use reasoning to include the image based on file size and network connectivity.
- Auto Update Interval: Implement a 15-second interval for capturing and sending location and camera data.

## Style Guidelines:

- Primary color: Soft blue (#A0D2EB) evoking calmness and safety.
- Background color: Very light blue (#F0F8FF). A light, desaturated version of the primary blue, nearly white.
- Accent color: Gentle lavender (#B993D6), a harmonious color to complement the primary and add a touch of reassurance.
- Body and headline font: 'PT Sans' (humanist sans-serif) for clarity and readability, ensuring crucial data is easily visible.
- Use clear and recognizable icons to represent actions and data points (e.g., location pin, camera, play/stop). These should follow a minimalist design.
- Mobile-first, with a simple, card-based layout for quick access to tracking controls and status. Focus on intuitive placement and easy navigation.
- Subtle transitions and loading animations to provide feedback during data capture and updates, enhancing the user experience without being distracting.