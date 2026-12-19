import { Tabs } from 'expo-router';

// Placeholder tab bar. Styling and the admin-only "Moderate" tab are added in COOK-40.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="my-recipes" options={{ title: 'My Recipes' }} />
      <Tabs.Screen name="community" options={{ title: 'Community' }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved' }} />
      <Tabs.Screen name="links" options={{ title: 'Links' }} />
      <Tabs.Screen name="admin" options={{ title: 'Moderate' }} />
      <Tabs.Screen name="account" options={{ title: 'Account' }} />
    </Tabs>
  );
}
