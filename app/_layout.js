import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { initDatabase } from '../utils/database';
import { setupNotifications, addSnoozeListener } from '../utils/notifications';
import { colors } from '../constants/theme';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function bootstrap() {
      try {
        await initDatabase();
      } catch (error) {
        console.warn('Database init failed:', error?.message ?? error);
      }
      try {
        await setupNotifications();
      } catch (error) {
        console.warn('Notification setup failed:', error?.message ?? error);
      }
      setReady(true);
    }
    bootstrap();

    // Listens for the "Snooze" button tap on a fired notification for as
    // long as the app is mounted, and cleans up when it unmounts.
    let subscription;
    try {
      subscription = addSnoozeListener();
    } catch (error) {
      console.warn('Snooze listener setup failed:', error?.message ?? error);
    }
    return () => subscription?.remove?.();
  }, []);

  if (!ready) {
    return (
      <GestureHandlerRootView style={styles.flexFill}>
        <SafeAreaProvider>
          <View style={styles.loadingScreen}>
            <ActivityIndicator size="large" color={colors.textPrimary} />
          </View>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.flexFill}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.textPrimary,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Calendar' }} />
          <Stack.Screen
            name="task/[id]"
            options={{ title: 'Task', presentation: 'modal' }}
          />
          <Stack.Screen
            name="task/new"
            options={{ title: 'New Task', presentation: 'modal' }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flexFill: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
