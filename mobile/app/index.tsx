import { Redirect } from 'expo-router';

// Placeholder entry point. The auth route guard (COOK-40) replaces this redirect logic.
export default function Index() {
  return <Redirect href="/(tabs)/my-recipes" />;
}
