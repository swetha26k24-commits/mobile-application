import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { ShelterListScreen } from '../screens/ShelterListScreen';
import { ShelterDetailScreen } from '../screens/ShelterDetailScreen';
import { BookingsScreen } from '../screens/BookingsScreen';
import { MapScreen } from '../screens/MapScreen';
import { EmergencyScreen } from '../screens/EmergencyScreen';
import { AdminLoginScreen } from '../screens/AdminLoginScreen';
import { AdminDashboardScreen } from '../screens/AdminDashboardScreen';
import { AdminShelterFormScreen } from '../screens/AdminShelterFormScreen';
import type {
  AdminStackParamList,
  RootTabParamList,
  SheltersStackParamList,
} from '../types/shelter';

const Tab = createBottomTabNavigator<RootTabParamList>();
const SheltersStack = createNativeStackNavigator<SheltersStackParamList>();
const AdminStack = createNativeStackNavigator<AdminStackParamList>();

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
};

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

function AdminNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.authLoading}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <AdminStack.Navigator screenOptions={stackHeaderOptions}>
      {!user ? (
        <AdminStack.Screen
          name="AdminLogin"
          component={AdminLoginScreen}
          options={{ title: 'Admin Sign In' }}
        />
      ) : (
        <>
          <AdminStack.Screen
            name="AdminDashboard"
            component={AdminDashboardScreen}
            options={{ title: 'Admin Dashboard' }}
          />
          <AdminStack.Screen
            name="AdminShelterForm"
            component={AdminShelterFormScreen}
            options={{ title: 'Manage Shelter' }}
          />
        </>
      )}
    </AdminStack.Navigator>
  );
}

export function AppNavigator() {
  const insets = useSafeAreaInsets();
  const tabBottomPadding = Math.max(8, insets.bottom);

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor:
            route.name === 'EmergencyTab' ? COLORS.emergency : COLORS.primary,
          tabBarInactiveTintColor: COLORS.textMuted,
          tabBarStyle: {
            backgroundColor: COLORS.surface,
            borderTopColor: COLORS.borderLight,
            borderTopWidth: 1,
            height: 58 + tabBottomPadding,
            paddingBottom: tabBottomPadding,
            paddingTop: 6,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '700',
          },
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: React.ComponentProps<typeof Ionicons>['name'] = 'home-outline';
            if (route.name === 'SheltersTab') {
              iconName = focused ? 'bed' : 'bed-outline';
            } else if (route.name === 'BookingsTab') {
              iconName = focused ? 'receipt' : 'receipt-outline';
            } else if (route.name === 'MapTab') {
              iconName = focused ? 'map' : 'map-outline';
            } else if (route.name === 'EmergencyTab') {
              iconName = focused ? 'alert-circle' : 'alert-circle-outline';
            } else if (route.name === 'AdminTab') {
              iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="SheltersTab"
          component={SheltersNavigator}
          options={{ title: 'Shelters' }}
        />
        <Tab.Screen
          name="BookingsTab"
          component={BookingsScreen}
          options={{
            title: 'Bookings',
            headerShown: true,
            headerStyle: { backgroundColor: COLORS.surface },
            headerTintColor: COLORS.text,
            headerTitleStyle: { fontWeight: '800', fontSize: 18 },
            headerShadowVisible: false,
            headerTitle: 'My Bed Bookings',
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
          name="AdminTab"
          component={AdminNavigator}
          options={{ title: 'Admin' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  authLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
});
