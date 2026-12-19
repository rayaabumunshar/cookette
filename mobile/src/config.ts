// EXPO_PUBLIC_* values are bundled into the app: never put secrets here.
// Dev: mobile/.env -> EXPO_PUBLIC_API_URL=http://<PC Wi-Fi IPv4>:4000/api/v1
// Android emulator default: http://10.0.2.2:4000/api/v1
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:4000/api/v1';
