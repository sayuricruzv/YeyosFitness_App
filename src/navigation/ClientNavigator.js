import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';

// Pantallas de Cliente
import HomeClient from '../screens/client/HomeClient';
import ScheduleClient from '../screens/client/ScheduleClient';
import SocialWall from '../screens/client/SocialWall';
import RewardsStore from '../screens/client/RewardsStore';
import ProfileClient from '../screens/client/ProfileClient';
import ClassDetails from '../screens/client/ClassDetails';
import MyProgress from '../screens/client/MyProgress';
import Notifications from '../screens/client/Notifications';
import HealthQuestionnaireScreen from '../screens/client/HealthQuestionnaireScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Tabs del cliente
function ClientTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Inicio') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Horarios') iconName = focused ? 'calendar' : 'calendar-outline';
          else if (route.name === 'Comunidad') iconName = focused ? 'people' : 'people-outline';
          else if (route.name === 'Recompensas') iconName = focused ? 'gift' : 'gift-outline';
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
      <Tab.Screen name="Inicio" component={HomeClient} />
      <Tab.Screen name="Horarios" component={ScheduleClient} />
      <Tab.Screen name="Comunidad" component={SocialWall} />
      <Tab.Screen name="Recompensas" component={RewardsStore} />
      <Tab.Screen name="Perfil" component={ProfileClient} />
    </Tab.Navigator>
  );
}

// Navegador principal de cliente
export default function ClientNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ClientTabs" component={ClientTabs} />
      <Stack.Screen name="ClassDetails" component={ClassDetails} />
      <Stack.Screen name="MyProgress" component={MyProgress} />
      <Stack.Screen name="Notifications" component={Notifications} />
      <Stack.Screen name="HealthQuestionnaire" component={HealthQuestionnaireScreen} />
    </Stack.Navigator>
  );
}