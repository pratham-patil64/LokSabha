import React, { useContext } from "react";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { Home, Users, Calendar, User } from "lucide-react-native";

import { AuthContext } from "../context/AuthContext";

import LoginScreen from "../screens/Auth/LoginScreen";
import SignupScreen from "../screens/Auth/SignupScreen";
import HomeScreen from "../screens/HomeScreen";
import ComplaintScreen from "../screens/ComplaintScreen";
import ToiletTrackerScreen from "../screens/ToiletTrackerScreen";
import CommunityScreen from "../screens/CommunityScreen";
import ProfileScreen from "../screens/ProfileScreen";
import EventsScreen from "../screens/EventsScreen";
import CreatePostScreen from '../screens/CreatePostScreen'; 
import PostDetailScreen from '../screens/PostDetailScreen';
// --- (1) IMPORT THE NEW MODAL SCREEN ---
import ComplaintDetailModal from '../screens/ComplaintDetailModal';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function HomeTabs() {
  // ... (No changes here)
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let IconComponent;
          size = focused ? 24 : 20;
          color = focused ? '#10B981' : '#6B7280';

          if (route.name === 'Home') {
            IconComponent = Home;
          } else if (route.name === 'Community') {
            IconComponent = Users;
          } else if (route.name === 'Events') {
            IconComponent = Calendar;
          } else if (route.name === 'Profile') {
            IconComponent = User;
          }

          return <IconComponent color={color} size={size} />;
        },
        tabBarActiveTintColor: '#10B981',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
            height: 60,
            paddingBottom: 8,
            paddingTop: 8,
        }
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Community" component={CommunityScreen} />
      <Tab.Screen name="Events" component={EventsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user } = useContext(AuthContext);

  return (
    <NavigationContainer>
      {user ? (
        // --- (2) MODIFY THE MAIN STACK NAVIGATOR ---
        <Stack.Navigator>
          {/* Keep the main tab navigator and other screens with no header */}
          <Stack.Screen 
            name="Main" 
            component={HomeTabs} 
            options={{ headerShown: false }} 
          />
          <Stack.Screen 
            name="Complaint" 
            component={ComplaintScreen} 
            options={{ headerShown: false }} 
          />
          <Stack.Screen 
            name="ToiletTracker" 
            component={ToiletTrackerScreen} 
            options={{ headerShown: false }} 
          />
          <Stack.Screen 
            name="CreatePost" 
            component={CreatePostScreen} 
            options={{ headerShown: false }} 
          />
          <Stack.Screen 
            name="PostDetail" 
            component={PostDetailScreen} 
            options={{ headerShown: false }} 
          />

          {/* Add the new modal screen with modal presentation */}
          <Stack.Screen
            name="ComplaintDetailModal"
            component={ComplaintDetailModal}
            options={{
              headerShown: false,
              presentation: 'modal', // This makes it a pop-up
            }}
          />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}