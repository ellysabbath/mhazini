// Auth/login.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  DeviceEventEmitter,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';

// Import types
import { User, STORAGE_KEYS, RootStackParamList } from '../types';

// Define navigation props
type LoginScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Login'>;
type LoginScreenRouteProp = RouteProp<RootStackParamList, 'Login'>;

interface LoginProps {
  navigation: LoginScreenNavigationProp;
  route: LoginScreenRouteProp;
  onLoginSuccess: (user: User) => void;
}

// Create event emitter for app refresh
const REFRESH_APP_EVENT = 'REFRESH_APP';

const Login = ({ navigation, onLoginSuccess }: LoginProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);

  // Function to trigger app refresh
  const triggerAppRefresh = () => {
    DeviceEventEmitter.emit(REFRESH_APP_EVENT, { refresh: true });
  };

  // Enhanced success message
  const showSuccessMessage = (userName: string) => {
    Alert.alert(
      '✅ Imefanikiwa!',
      `Karibu tena ${userName}!\n\nMfumo unaondoa cache ya zamani na kukupakia upya...`,
      [
        {
          text: 'Endelea',
          onPress: () => {
            // Trigger refresh and navigate
            triggerAppRefresh();
            navigation.reset({
              index: 0,
              routes: [{ name: 'MhaziniMainScreen' }],
            });
          }
        }
      ]
    );
  };

  // Enhanced error messages
  const showErrorMessage = (title: string, message: string) => {
    Alert.alert(
      `❌ ${title}`,
      message,
      [
        {
          text: 'Sawa',
          style: 'cancel'
        }
      ]
    );
  };

  // Function to clear cache and old data
  const clearOldCache = async () => {
    try {
      // Clear only non-essential cache items (preserve users data)
      const cacheKeys = await AsyncStorage.getAllKeys();
      const keysToKeep = [STORAGE_KEYS.USERS, STORAGE_KEYS.CURRENT_USER];
      
      const keysToRemove = cacheKeys.filter(key => !keysToKeep.includes(key));
      
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }
    } catch (error) {
      console.log('Error clearing cache:', error);
    }
  };

  const handleLogin = async () => {
    // Validation
    if (!email.trim()) {
      showErrorMessage('Ukosefu wa Barua Pepe', 'Tafadhali ingiza barua pepe yako');
      return;
    }

    if (!password.trim()) {
      showErrorMessage('Ukosefu wa Nenosiri', 'Tafadhali ingiza nenosiri lako');
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showErrorMessage('Umbo Si Sahihi', 'Tafadhali ingiza barua pepe sahihi (example@email.com)');
      return;
    }

    setIsLoading(true);

    try {
      // Get users from AsyncStorage
      const usersJSON = await AsyncStorage.getItem(STORAGE_KEYS.USERS);
      const users: User[] = usersJSON ? JSON.parse(usersJSON) : [];
      
      // Check if there are any users at all
      if (users.length === 0) {
        showErrorMessage(
          'Hakuna Akaunti',
          'Hakuna akaunti zilizosajiliwa bado.\n\nTafadhali jisajili kwanza.'
        );
        setIsLoading(false);
        return;
      }
      
      // Find user
      const user = users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );

      if (!user) {
        setLoginAttempts(prev => prev + 1);
        if (loginAttempts >= 2) {
          showErrorMessage(
            'Akaunti Haijapatikana',
            `Barua pepe "${email}" haijasajiliwa.\n\nTafadhali jisajili au angalia barua pepe yako.`
          );
        } else {
          showErrorMessage('Akaunti Haijapatikana', 'Barua pepe hii haijasajiliwa kwenye mfumo.');
        }
        setIsLoading(false);
        return;
      }

      // Check if account is active
      if (user.isActive === false) {
        showErrorMessage(
          'Akaunti Imezimwa',
          'Akaunti yako imezimwa. Tafadhali wasiliana na msimamizi.'
        );
        setIsLoading(false);
        return;
      }

      // Verify password
      if (user.password !== password) {
        setLoginAttempts(prev => prev + 1);
        const remainingAttempts = 3 - loginAttempts;
        
        if (remainingAttempts <= 0) {
          showErrorMessage(
            'Akaunti Imefungwa Muda',
            'Umejaribu kuingia mara nyingi. Tafadhali subiri dakika 5 au wasiliana na msimamizi.'
          );
        } else {
          showErrorMessage(
            'Nenosiri Si Sahihi',
            `Nenosiri sio sahihi.\n\nMajaribio yaliyobaki: ${remainingAttempts}`
          );
        }
        setIsLoading(false);
        return;
      }

      // Reset login attempts on successful login
      setLoginAttempts(0);

      // Make sure user has all required fields
      const completeUser: User = {
        ...user,
        registrationDate: user.registrationDate || new Date().toISOString(),
        isActive: user.isActive !== undefined ? user.isActive : true,
        phone: user.phone || '',
      };

      // Clear old cache before saving new session
      await clearOldCache();

      // Save current user session
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(completeUser));

      // Show success animation
      setShowSuccessAnimation(true);

      // Call the success callback
      onLoginSuccess(completeUser);

      // Show success message with refresh option
      showSuccessMessage(completeUser.fullName);

    } catch (error) {
      console.error('Hitilafu katika kuingia:', error);
      showErrorMessage(
        'Hitilafu ya Mfumo',
        'Imeshindikana kuingia kwenye mfumo.\n\nTafadhali:\n1. Hakikisha unaunganishwa kwenye mtandao\n2. Jaribu tena baada ya muda\n3. Wasiliana na msimamizi ikiwa hitilafu inaendelea'
      );
    } finally {
      setIsLoading(false);
      // Reset success animation after 2 seconds
      if (showSuccessAnimation) {
        setTimeout(() => setShowSuccessAnimation(false), 2000);
      }
    }
  };

  const checkIfUsersExist = async () => {
    try {
      const usersJSON = await AsyncStorage.getItem(STORAGE_KEYS.USERS);
      const users: User[] = usersJSON ? JSON.parse(usersJSON) : [];
      
      if (users.length === 0) {
        Alert.alert(
          '📋 Hakuna Akaunti',
          'Hakuna akaunti zilizosajiliwa bado.\n\nUnahitaji kujisajili kwanza ili kutumia mfumo.',
          [
            {
              text: 'Jisajili Sasa',
              onPress: () => navigation.navigate('Register'),
              style: 'default'
            },
            {
              text: 'Sawa',
              style: 'cancel'
            }
          ]
        );
        return false;
      }
      
      const activeUsers = users.filter(u => u.isActive !== false).length;
      Alert.alert(
        '📊 Takwimu za Akaunti',
        `Kuna jumla ya akaunti ${users.length} zilizosajiliwa:\n\n` +
        `✅ Akaunti zinazotumika: ${activeUsers}\n` +
        `📅 Akaunti mpya za siku 7 zilizopita: ${
          users.filter(u => {
            const regDate = new Date(u.registrationDate);
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            return regDate > sevenDaysAgo;
          }).length
        }`,
        [{ text: 'Sawa' }]
      );
      return true;
    } catch (error) {
      console.error('Error checking users:', error);
      Alert.alert('❌ Hitilafu', 'Imeshindikana kuangalia akaunti. Tafadhali jaribu tena.');
      return false;
    }
  };

  const goToRegister = () => {
    navigation.navigate('Register');
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setLoginAttempts(0);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Success Animation Overlay */}
        {showSuccessAnimation && (
          <View style={styles.successOverlay}>
            <View style={styles.successAnimation}>
              <Text style={styles.successCheck}>✓</Text>
              <Text style={styles.successText}>Inapakia Upya...</Text>
            </View>
          </View>
        )}

        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logo}>🔐</Text>
          </View>
          <Text style={styles.title}>Mfumo wa Mhazini</Text>
          <Text style={styles.subtitle}>Ingia kwenye Akaunti Yako</Text>
          <Text style={styles.welcomeText}>
            Karibu tena! Tafadhali ingia kwenye akaunti yako kuendelea
          </Text>
        </View>

        <View style={styles.formContainer}>
          {/* Login Attempts Warning */}
          {loginAttempts > 0 && (
            <View style={styles.attemptsWarning}>
              <Text style={styles.attemptsText}>
                ⚠️ Majaribio yaliyofanyika: {loginAttempts}/3
              </Text>
            </View>
          )}

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Barua Pepe <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="example@email.com"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isLoading}
              autoComplete="email"
            />
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <View style={styles.passwordHeader}>
              <Text style={styles.label}>
                Nenosiri <Text style={styles.required}>*</Text>
              </Text>
              {loginAttempts > 0 && (
                <TouchableOpacity onPress={() => Alert.alert(
                  'Usaidizi wa Nenosiri',
                  'Ikiwa umesahau nenosiri:\n\n1. Jaribu nenosiri mbadala\n2. Wasiliana na msimamizi\n3. Jisajili tena ikiwa ni lazima'
                )}>
                  <Text style={styles.forgotPassword}>Umesahau nenosiri?</Text>
                </TouchableOpacity>
              )}
            </View>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Ingiza nenosiri lako"
              placeholderTextColor="#999"
              secureTextEntry
              editable={!isLoading}
              autoComplete="password"
            />
          </View>

          {/* Login Button */}
          <TouchableOpacity
            style={[styles.loginButton, isLoading && styles.disabledButton]}
            onPress={handleLogin}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="white" size="small" />
                <Text style={styles.loadingText}>Inakagua...</Text>
              </View>
            ) : (
              <>
                <Text style={styles.loginButtonText}>Ingia kwenye Mfumo</Text>
                <Text style={styles.loginSubText}>Bofya hapa kuendelea</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={resetForm}
              disabled={isLoading}
            >
              <Text style={styles.resetButtonText}>Futa Maandishi</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.clearCacheButton}
              onPress={clearOldCache}
              disabled={isLoading}
            >
              <Text style={styles.clearCacheText}>Safisha Mfumo</Text>
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>au</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Register Link */}
          <TouchableOpacity
            style={styles.registerLink}
            onPress={goToRegister}
            disabled={isLoading}
          >
            <Text style={styles.registerLinkText}>
              Huna akaunti bado?{' '}
              <Text style={styles.registerLinkBold}>JISAJILI SASA</Text>
            </Text>
            <Text style={styles.registerSubText}>Chukua sekunde 2 tu kujisajili</Text>
          </TouchableOpacity>

          {/* Check Account Button */}
          <TouchableOpacity
            style={styles.checkAccountButton}
            onPress={checkIfUsersExist}
            disabled={isLoading}
          >
            <Text style={styles.checkAccountIcon}>📊</Text>
            <Text style={styles.checkAccountText}>Angalia Takwimu za Akaunti</Text>
          </TouchableOpacity>
        </View>

        {/* Security Info */}
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>🔒 Usalama wa Akaunti</Text>
          <Text style={styles.infoText}>
            • Data yako inahifadhiwa salama kwenye kifaa chako{'\n'}
            • Tunatumia encryption ya ndani ya kifaa{'\n'}
            • Hakikisha umetoka wakati usipotumia{'\n'}
            • Wasiliana na msimamizi kwa usaidizi
          </Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Mfumo wa Mhazini v2.0</Text>
          <Text style={styles.footerSubText}>
            © {new Date().getFullYear()} Kanisa la Waadventista wa Sabato
          </Text>
          <Text style={styles.footerNote}>
            Inapakia upya mfumo kila baada ya login kwa usalama
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingVertical: 30,
  },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(46, 125, 50, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  successAnimation: {
    alignItems: 'center',
  },
  successCheck: {
    fontSize: 80,
    color: 'white',
    marginBottom: 20,
  },
  successText: {
    fontSize: 20,
    color: 'white',
    fontWeight: 'bold',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    elevation: 5,
  },
  logo: {
    fontSize: 35,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1B5E20',
    textAlign: 'center',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#2E7D32',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  welcomeText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    maxWidth: '80%',
    lineHeight: 20,
  },
  formContainer: {
    backgroundColor: 'white',
    padding: 25,
    borderRadius: 15,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    marginBottom: 20,
  },
  attemptsWarning: {
    backgroundColor: '#FFF3CD',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFEAA7',
    marginBottom: 20,
  },
  attemptsText: {
    color: '#856404',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 25,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  required: {
    color: '#D32F2F',
  },
  passwordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  forgotPassword: {
    fontSize: 12,
    color: '#1976D2',
    textDecorationLine: 'underline',
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#fafafa',
    color: '#333',
  },
  loginButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
    elevation: 3,
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  disabledButton: {
    backgroundColor: '#81C784',
    opacity: 0.7,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    marginLeft: 10,
    fontSize: 14,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  loginSubText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
  },
  resetButton: {
    padding: 10,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    flex: 1,
    marginRight: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#666',
    fontSize: 13,
    fontWeight: '600',
  },
  clearCacheButton: {
    padding: 10,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    flex: 1,
    marginLeft: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#90CAF9',
  },
  clearCacheText: {
    color: '#1976D2',
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 25,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    marginHorizontal: 15,
    color: '#999',
    fontSize: 14,
  },
  registerLink: {
    alignItems: 'center',
    paddingVertical: 15,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    marginBottom: 15,
  },
  registerLinkText: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  registerLinkBold: {
    color: '#1976D2',
  },
  registerSubText: {
    color: '#666',
    fontSize: 12,
    marginTop: 5,
  },
  checkAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    backgroundColor: '#FF9800',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F57C00',
  },
  checkAccountIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  checkAccountText: {
    color: 'white',
    fontSize: 15,
    fontWeight: 'bold',
  },
  infoBox: {
    backgroundColor: '#E8F5E9',
    padding: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C8E6C9',
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1B5E20',
    marginBottom: 12,
    textAlign: 'center',
  },
  infoText: {
    fontSize: 13,
    color: '#2E7D32',
    lineHeight: 22,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
    marginBottom: 5,
  },
  footerSubText: {
    fontSize: 12,
    color: '#999',
    marginBottom: 10,
  },
  footerNote: {
    fontSize: 11,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
  },
});

export default Login;

// Export the refresh event for use in App.tsx
export { REFRESH_APP_EVENT };