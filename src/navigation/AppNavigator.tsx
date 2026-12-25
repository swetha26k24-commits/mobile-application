import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, ToastAndroid } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DefaultTheme,
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { SplashScreen } from '../screens/SplashScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { SignUpScreen } from '../screens/SignUpScreen';
import { ShelterListScreen } from '../screens/ShelterListScreen';
import { ShelterDetailScreen } from '../screens/ShelterDetailScreen';
import { BookingsScreen } from '../screens/BookingsScreen';
import { MapScreen } from '../screens/MapScreen';
import { EmergencyScreen } from '../screens/EmergencyScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { AdminDashboardScreen } from '../screens/AdminDashboardScreen';
import { AdminShelterFormScreen } from '../screens/AdminShelterFormScreen';
import type {
  AuthStackParamList,
  ProfileStackParamList,
  RootTabParamList,
  SheltersStackParamList,
} from '../types/shelter';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();
const SheltersStack = createNativeStackNavigator<SheltersStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

/** Memoized navigation theme prevents white flashes between Android screens. */
const NAV_THEME = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.surface,
    text: COLORS.text,
    border: COLORS.borderLight,
    notification: COLORS.emergency,
  },
};

const stackHeaderOptions = {
  headerStyle: {
    backgroundColor: COLORS.surface,
  },
  headerTintColor: COLORS.text,
  headerTitleStyle: {
    fontWeight: '800' as const,
    fontSize: 18,
  },
  headerShadowVisible: false,
  contentStyle: {
    backgroundColor: COLORS.background,
  },
  animation: 'slide_from_right' as const,
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator
      screenOptions={{
        ...stackHeaderOptions,
        animation: 'fade_from_bottom',
      }}
    >
      <AuthStack.Screen
        name="Login"
        component={LoginScreen}
        options={{ headerShown: false }}
      />
      <AuthStack.Screen
        name="SignUp"
        component={SignUpScreen}
        options={{ title: 'Create Account' }}
      />
    </AuthStack.Navigator>
  );
}

function SheltersNavigator() {
  return (
    <SheltersStack.Navigator screenOptions={stackHeaderOptions}>
      <SheltersStack.Screen
        name="ShelterList"
        component={ShelterListScreen}
        options={{ title: 'Shelter Finder' }}
      />
      <SheltersStack.Screen
        name="ShelterDetail"
        component={ShelterDetailScreen}
        options={{ title: 'Shelter Details' }}
      />
    </SheltersStack.Navigator>
  );
}

function ProfileNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={stackHeaderOptions}>
      <ProfileStack.Screen
        name="ProfileHome"
        component={ProfileScreen}
        options={{ title: 'My Profile' }}
      />
      <ProfileStack.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
        options={{ title: 'Admin Dashboard' }}
      />
      <ProfileStack.Screen
        name="AdminShelterForm"
        component={AdminShelterFormScreen}
        options={{ title: 'Manage Shelter' }}
      />
    </ProfileStack.Navigator>
  );
}

function MainTabs() {
  const insets = useSafeAreaInsets();
  const tabBottomPadding = Math.max(8, insets.bottom);

  return (
    <Tab.Navigator
      backBehavior="initialRoute"
      screenOptions={({ route }) => ({
        headerShown: false,
        lazy: true,
        sceneStyle: { backgroundColor: COLORS.background },
        tabBarActiveTintColor:
          route.name === 'EmergencyTab' ? COLORS.emergency : COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.borderLight,
          borderTopWidth: 1,
          height: 58 + tabBottomPadding,
          paddingBottom: tabBottomPadding,
          paddingTop: 6,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11.5,
          fontWeight: '700',
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: React.ComponentProps<typeof Ionicons>['name'] = 'home-outline';
          if (route.name === 'SheltersTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'BookingsTab') {
            iconName = focused ? 'time' : 'time-outline';
          } else if (route.name === 'MapTab') {
            iconName = focused ? 'map' : 'map-outline';
          } else if (route.name === 'EmergencyTab') {
            iconName = focused ? 'alert-circle' : 'alert-circle-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="SheltersTab"
        component={SheltersNavigator}
        options={{ title: 'Home' }}
      />
      <Tab.Screen
        name="BookingsTab"
        component={BookingsScreen}
        options={{
          title: 'History',
          headerShown: true,
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
          headerTitleStyle: { fontWeight: '800', fontSize: 18 },
          headerShadowVisible: false,
          headerTitle: 'Saved History',
        }}
      />
      <Tab.Screen
        name="MapTab"
        component={MapScreen}
        options={{
          title: 'Map',
          headerShown: true,
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
          headerTitleStyle: { fontWeight: '800', fontSize: 18 },
          headerShadowVisible: false,
          headerTitle: 'Nearby Shelters Map',
        }}
      />
      <Tab.Screen
        name="EmergencyTab"
        component={EmergencyScreen}
        options={{
          title: 'Emergency',
          headerShown: true,
          headerStyle: { backgroundColor: COLORS.emergency },
          headerTintColor: COLORS.textInverse,
          headerTitleStyle: { fontWeight: '800', fontSize: 18 },
          headerShadowVisible: false,
          headerTitle: 'Emergency Help',
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={{ title: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { user, isLoading } = useAuth();
  const navigationRef = useNavigationContainerRef();
  const lastBackPressRef = useRef<number>(0);
  const [splashMinElapsed, setSplashMinElapsed] = useState(false);

  // Brief steady splash hold prevents any launch flicker / blink on Android
  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashMinElapsed(true);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Native Android double-tap back-to-exit when on root screens
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const onBackPress = () => {
      if (navigationRef.isReady() && navigationRef.canGoBack()) {
        return false; // Let React Navigation pop nested stack / switch tab to Home
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        return false; // Allow app exit on second quick tap
      }

      lastBackPressRef.current = now;
      ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);
      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [navigationRef]);

  const showSplash = !splashMinElapsed || isLoading;

  if (showSplash) {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen />
      </>
    );
  }

  return (
    <NavigationContainer ref={navigationRef} theme={NAV_THEME}>
      <StatusBar style="dark" />
      {user ? <MainTabs /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
