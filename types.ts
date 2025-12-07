// types.ts
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  churchRole: string;
  registrationDate: string;
  isActive: boolean;
}

export const STORAGE_KEYS = {
  CURRENT_USER: '@mhazini_current_user',
  USERS: '@mhazini_users'
} as const;

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  MhaziniMainScreen: undefined;
};

// Route prop types for each screen
export type LoginScreenRouteProp = RouteProp<RootStackParamList, 'Login'>;
export type RegisterScreenRouteProp = RouteProp<RootStackParamList, 'Register'>;
export type MainScreenRouteProp = RouteProp<RootStackParamList, 'MhaziniMainScreen'>;

// Navigation prop types for each screen
export type LoginScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Login'>;
export type RegisterScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Register'>;
export type MainScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MhaziniMainScreen'>;

// Screen props interfaces
export interface LoginProps {
  route: LoginScreenRouteProp;
  navigation: LoginScreenNavigationProp;
  onLoginSuccess: (user: User) => void;
}

export interface RegisterProps {
  route: RegisterScreenRouteProp;
  navigation: RegisterScreenNavigationProp;
}

export interface MhaziniMainScreenProps {
  route: MainScreenRouteProp;
  navigation: MainScreenNavigationProp;
  currentUser: User | null;
  onLogout: () => Promise<void>;
}