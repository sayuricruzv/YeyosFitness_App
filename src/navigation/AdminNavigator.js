import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';

// Pantallas de Administrador
import AdminHomeScreen from '../screens/admin/AdminHomeScreen';
import ClientsManagement from '../screens/admin/ClientsManagement';
import Attendance from '../screens/admin/Attendance';
import SocialWallAdmin from '../screens/admin/SocialWallAdmin';
import AdminProfile from '../screens/admin/AdminProfile';
import UsersListScreen from '../screens/admin/UsersListScreen';
import UserDetailScreen from '../screens/admin/UserDetailScreen';
import ScheduleManagement from '../screens/admin/ScheduleManagement';
import Memberships from '../screens/admin/Memberships';
import RewardsManagement from '../screens/admin/RewardsManagement';
import EmergencyView from '../screens/admin/EmergencyView';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Tabs del administrador
function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Dashboard') iconName = focused ? 'grid' : 'grid-outline';
          else if (route.name === 'Clientes') iconName = focused ? 'people' : 'people-outline';
          else if (route.name === 'Asistencia') iconName = focused ? 'checkbox' : 'checkbox-outline';
          else if (route.name === 'Muro') iconName = focused ? 'images' : 'images-outline';
          else if (route.name === 'Perfil') iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.darkGray,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopWidth: 1,
          borderTopColor: colors.lightGray,
          height: 60,
          paddingBottom: 5,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={AdminHomeScreen} />
      <Tab.Screen name="Clientes" component={ClientsManagement} />
      <Tab.Screen name="Asistencia" component={Attendance} />
      <Tab.Screen name="Muro" component={SocialWallAdmin} />
      <Tab.Screen name="Perfil" component={AdminProfile} />
    </Tab.Navigator>
  );
}

// Navegador principal de administrador
export default function AdminNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AdminTabs" component={AdminTabs} />
      <Stack.Screen name="UsersList" component={UsersListScreen} />
      <Stack.Screen name="UserDetail" component={UserDetailScreen} />
      <Stack.Screen name="ScheduleManagement" component={ScheduleManagement} />
      <Stack.Screen name="Memberships" component={Memberships} />
      <Stack.Screen name="RewardsManagement" component={RewardsManagement} />
      <Stack.Screen name="EmergencyView" component={EmergencyView} />
    </Stack.Navigator>
  );
}