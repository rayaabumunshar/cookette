import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { useAuth } from '../../src/auth/AuthContext';
import { colors, typography } from '../../src/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

// Filled icon when the tab is selected, outline when it is not.
function tabIcon(filled: IconName, outline: IconName) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    // React Navigation always passes a plain colour string here; its type just also allows null.
    return <Ionicons name={focused ? filled : outline} size={24} color={color as string} />;
  };
}

export default function TabsLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // primaryPressed on white is 7.3:1; the lighter primary is kept for fills, not small text.
        tabBarActiveTintColor: colors.primaryPressed,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingTop: 6,
        },
        tabBarLabelStyle: { ...typography.caption, fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="my-recipes"
        options={{ title: 'My Recipes', tabBarIcon: tabIcon('book', 'book-outline') }}
      />
      <Tabs.Screen
        name="community"
        options={{ title: 'Community', tabBarIcon: tabIcon('people', 'people-outline') }}
      />
      <Tabs.Screen
        name="saved"
        options={{ title: 'Saved', tabBarIcon: tabIcon('bookmark', 'bookmark-outline') }}
      />
      <Tabs.Screen
        name="links"
        options={{ title: 'Links', tabBarIcon: tabIcon('link', 'link-outline') }}
      />
      {/* Moderation is for administrators only: the tab is hidden for everyone else (href: null). */}
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Moderate',
          tabBarIcon: tabIcon('shield-checkmark', 'shield-checkmark-outline'),
          href: isAdmin ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: 'Account', tabBarIcon: tabIcon('person', 'person-outline') }}
      />
    </Tabs>
  );
}
