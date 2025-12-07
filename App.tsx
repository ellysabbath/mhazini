// App.tsx
import React, { useState, useEffect } from 'react';
import { NavigationContainer, RouteProp } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, ActivityIndicator, DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import your screens
import Login, { REFRESH_APP_EVENT } from './Auth/login';
import Register from './Auth/register';
import MhaziniMainScreen from './MhaziniMainScreen';

// Import types
import { 
  User, 
  STORAGE_KEYS, 
  RootStackParamList,
  LoginProps,
  MhaziniMainScreenProps 
} from './types';

// Create stack navigator with typed params
const Stack = createNativeStackNavigator<RootStackParamList>();

// Helper type to extract navigation and route from StackScreenProps
type StackScreenProps<T extends keyof RootStackParamList> = {
  route: RouteProp<RootStackParamList, T>;
  navigation: any;
};

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [refreshKey, setRefreshKey] = useState(0); // Key to force re-render

  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const userJSON = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_USER);
        if (userJSON) {
          const user: User = JSON.parse(userJSON);
          setCurrentUser(user);
          setIsLoggedIn(true);
        } else {
          setIsLoggedIn(false);
        }
      } catch (error) {
        console.error('Error checking login status:', error);
        setIsLoggedIn(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkLoginStatus();

    // Listen for refresh event from login screen
    const refreshListener = DeviceEventEmitter.addListener(
      REFRESH_APP_EVENT,
      () => {
        console.log('App refresh triggered from login');
        setRefreshKey(prev => prev + 1); // Force re-render
        // Re-check login status
        checkLoginStatus();
      }
    );

    // Cleanup listener
    return () => {
      refreshListener.remove();
    };
  }, []);

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      setIsLoggedIn(false);
      setCurrentUser(null);
      // Force a refresh after logout
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    // Force a refresh after login
    setRefreshKey(prev => prev + 1);
  };

  if (isLoading) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#f5f5f5' 
      }}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={{ marginTop: 10, fontSize: 14, color: '#666' }}>
          Inapakia mfumo wa Mhazini...
        </Text>
      </View>
    );
  }

  return (
    <NavigationContainer key={`nav-container-${refreshKey}`}>
      <Stack.Navigator
        initialRouteName={isLoggedIn ? "MhaziniMainScreen" : "Login"}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Login">
          {(props) => (
            <Login 
              route={props.route}
              navigation={props.navigation}
              onLoginSuccess={handleLoginSuccess} 
            />
          )}
        </Stack.Screen>
        
        <Stack.Screen name="Register" component={Register} />
        
        <Stack.Screen name="MhaziniMainScreen">
          {(props) => (
            <MhaziniMainScreen 
              key={`mhazini-${refreshKey}-${currentUser?.id || 'no-user'}`}
              route={props.route}
              navigation={props.navigation}
              currentUser={currentUser}
              onLogout={handleLogout}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}