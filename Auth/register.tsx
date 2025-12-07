// Auth/register.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../types'; // Import your param list type

// User interface should match the one in types.ts
interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  churchRole: string;
  registrationDate: string;
  isActive: boolean;
}

const Register = () => {
  // Properly type the navigation hook
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [isLoading, setIsLoading] = useState(false);
  
  // Form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [churchRole, setChurchRole] = useState('mwanajumuiya');

  const STORAGE_KEYS = {
    USERS: '@mhazini_users',
    CURRENT_USER: '@mhazini_current_user'
  };

  const showSuccessMessage = (name: string) => {
    Alert.alert(
      '✅ Usajili Umefanikiwa!',
      `Karibu ndugu ${name}! Akaunti yako imesanikishwa kikamilifu. Sasa unaweza kutumia mfumo wa Mhazini kikamilifu.`,
      [
        {
          text: 'Endelea kwenye Mfumo',
          onPress: () => {
            // Navigate to main screen - now properly typed
            navigation.navigate('MhaziniMainScreen');
          }
        }
      ]
    );
  };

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

  const handleRegister = async () => {
    // Validation
    if (!fullName || !email || !password || !confirmPassword) {
      showErrorMessage('Hitilafu ya Kujaza', 'Tafadhali jaza sehemu zote zilizo na alama ya nyota (*)');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showErrorMessage('Hitilafu ya Barua Pepe', 'Tafadhali ingiza barua pepe sahihi');
      return;
    }

    if (password !== confirmPassword) {
      showErrorMessage('Hitilafu ya Nenosiri', 'Nenosiri na uhakiki wa nenosiri hazifanani. Tafadhali hakikisha umeweka nenosiri sawa.');
      return;
    }

    if (password.length < 6) {
      showErrorMessage('Nenosiri Dhaifu', 'Nenosiri lazima liwe na herufi 6 au zaidi kwa usalama wa akaunti yako');
      return;
    }

    // Strong password validation (optional)
    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
    if (!strongPasswordRegex.test(password)) {
      showErrorMessage(
        'Nenosiri Dhaifu',
        'Kwa usalama mzuri, tafadhali tumia nenosiri lenye:\n• Herufi kubwa na ndogo\n• Nambari\n• Angalau herufi 6'
      );
      return;
    }

    setIsLoading(true);

    try {
      // Get existing users
      const usersJSON = await AsyncStorage.getItem(STORAGE_KEYS.USERS);
      const existingUsers: User[] = usersJSON ? JSON.parse(usersJSON) : [];

      // Check if email already exists
      const emailExists = existingUsers.some(
        (user) => user.email.toLowerCase() === email.toLowerCase()
      );

      if (emailExists) {
        showErrorMessage(
          'Barua Pepe Imeshatumika',
          'Barua pepe hii tayari imesajiliwa kwenye mfumo. Tafadhali tumia barua pepe nyingine au ingia kwenye akaunti yako.'
        );
        setIsLoading(false);
        return;
      }

      // Create new user with ALL required fields
      const newUser: User = {
        id: Date.now().toString(),
        fullName,
        email,
        phone: phone || undefined,
        password,
        churchRole,
        registrationDate: new Date().toISOString(),
        isActive: true
      };

      // Save to users list
      const updatedUsers = [...existingUsers, newUser];
      await AsyncStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));

      // Auto login after registration
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(newUser));

      // Show success message with user details
      showSuccessMessage(fullName);
      
      // Reset form
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setConfirmPassword('');
      setChurchRole('mwanajumuiya');

    } catch (error) {
      console.error('Hitilafu katika kusajili:', error);
      showErrorMessage(
        'Hitilafu ya Mfumo',
        'Imeshindikana kusajili akaunti. Tafadhali:\n1. Hakikisha una mtandao\n2. Jaribu tena baada ya muda\n3. Wasiliana na msaada ikiwa hitilafu inaendelea'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Navigate to login screen
  const goToLogin = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logo}>✝️</Text>
          </View>
          <Text style={styles.title}>Kanisa la Waadventista wa Sabato</Text>
          <Text style={styles.subtitle}>Jisajili kwenye Mfumo wa Mhazini</Text>
          <View style={styles.successIndicator}>
            <Text style={styles.successIndicatorText}>
              Usajili wa Akaunti - Hatua 1 ya 1
            </Text>
          </View>
        </View>

        <View style={styles.formContainer}>
          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Jina Kamili *</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Ingiza jina lako kamili"
              placeholderTextColor="#999"
            />
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Barua Pepe *</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="example@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor="#999"
            />
          </View>

          {/* Phone (Optional) */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Namba ya Simu (Si lazima)</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="0712 345 678"
              keyboardType="phone-pad"
              placeholderTextColor="#999"
            />
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nenosiri *</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Angalau herufi 6"
              secureTextEntry
              placeholderTextColor="#999"
            />
            {password.length > 0 && password.length < 6 && (
              <Text style={styles.passwordWarning}>
                ⚠️ Nenosiri ni fupi sana
              </Text>
            )}
          </View>

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Hakiki Nenosiri *</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Ingiza nenosiri tena"
              secureTextEntry
              placeholderTextColor="#999"
            />
            {confirmPassword.length > 0 && password !== confirmPassword && (
              <Text style={styles.passwordWarning}>
                ⚠️ Nenosiri hazifanani
              </Text>
            )}
          </View>

          {/* Church Role */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Jukumu Kanisani</Text>
            <Text style={styles.roleSubtitle}>Chagua jukumu lako kuwezesha utumishi</Text>
            <View style={styles.roleContainer}>
              {[
                { id: 'mwanajumuiya', label: 'Mwanajumuiya', description: 'Mwanachama wa kawaida' },
                { id: 'mchungaji', label: 'Mchungaji', description: 'Kiongozi wa kiroho' },
                { id: 'mkaguzi', label: 'Mkaguzi', description: 'Anasimamia usimamizi' },
                { id: 'mwenyekiti', label: 'Mwenyekiti', description: 'Kiongozi wa bodi' }
              ].map((role) => (
                <TouchableOpacity
                  key={role.id}
                  style={[
                    styles.roleButton,
                    churchRole === role.id && styles.selectedRoleButton
                  ]}
                  onPress={() => setChurchRole(role.id)}
                >
                  <View style={styles.roleContent}>
                    <Text style={[
                      styles.roleButtonText,
                      churchRole === role.id && styles.selectedRoleButtonText
                    ]}>
                      {role.label}
                    </Text>
                    <Text style={[
                      styles.roleDescription,
                      churchRole === role.id && styles.selectedRoleDescription
                    ]}>
                      {role.description}
                    </Text>
                  </View>
                  {churchRole === role.id && (
                    <View style={styles.selectedIndicator}>
                      <Text style={styles.selectedIndicatorText}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Terms and Conditions */}
          <View style={styles.termsContainer}>
            <Text style={styles.termsText}>
              Kwa kubonyeza "Sajili", unakubali{' '}
              <Text style={styles.termsLink}>Sheria na Masharti</Text>{' '}
              yetu na <Text style={styles.termsLink}>Sera ya Faragha</Text>.
            </Text>
          </View>

          {/* Register Button */}
          <TouchableOpacity
            style={[styles.registerButton, isLoading && styles.disabledButton]}
            onPress={handleRegister}
            disabled={isLoading}
          >
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Inasajili...</Text>
                <View style={styles.loadingDots}>
                  <Text style={styles.loadingDot}>.</Text>
                  <Text style={styles.loadingDot}>.</Text>
                  <Text style={styles.loadingDot}>.</Text>
                </View>
              </View>
            ) : (
              <>
                <Text style={styles.registerButtonText}>Sajili Akaunti</Text>
                <Text style={styles.registerButtonSubtext}>
                  Bofya hapa kukamilisha usajili
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>au</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Login Link */}
          <TouchableOpacity
            style={styles.loginLink}
            onPress={goToLogin}
          >
            <Text style={styles.loginLinkText}>
              Tayari una akaunti? <Text style={styles.loginLinkBold}>Ingia hapa</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>🔒 Usalama wa Akaunti Yako</Text>
          <Text style={styles.infoText}>
            • Data yako inahifadhiwa kwenye kifaa chako pekee{'\n'}
            • Tunapendekeza nenosiri changamano{'\n'}
            • Usishiriki nenosiri lako na mtu yeyote{'\n'}
            • Unaweza kuhariri akaunti yako wakati wowote
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            © {new Date().getFullYear()} Mfumo wa Mhazini. Haki zote zimehifadhiwa.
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
    paddingBottom: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  logo: {
    fontSize: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1B5E20',
    textAlign: 'center',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
  },
  successIndicator: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  successIndicatorText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '600',
  },
  formContainer: {
    backgroundColor: 'white',
    padding: 25,
    borderRadius: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  roleSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#fafafa',
    color: '#333',
  },
  passwordWarning: {
    fontSize: 12,
    color: '#FF9800',
    marginTop: 5,
    marginLeft: 5,
  },
  roleContainer: {
    marginTop: 5,
  },
  roleButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
  },
  selectedRoleButton: {
    backgroundColor: '#E8F5E9',
    borderColor: '#2E7D32',
    borderWidth: 2,
  },
  roleContent: {
    flex: 1,
  },
  roleButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444',
    marginBottom: 2,
  },
  selectedRoleButtonText: {
    color: '#1B5E20',
  },
  roleDescription: {
    fontSize: 11,
    color: '#777',
  },
  selectedRoleDescription: {
    color: '#2E7D32',
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedIndicatorText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  termsContainer: {
    marginTop: 10,
    marginBottom: 25,
    padding: 15,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
  },
  termsText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: '#2196F3',
    fontWeight: '600',
  },
  registerButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 18,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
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
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 5,
  },
  loadingDots: {
    flexDirection: 'row',
  },
  loadingDot: {
    color: 'white',
    fontSize: 20,
    marginHorizontal: 1,
  },
  registerButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  registerButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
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
  loginLink: {
    alignItems: 'center',
    paddingVertical: 15,
  },
  loginLinkText: {
    color: '#666',
    fontSize: 14,
  },
  loginLinkBold: {
    color: '#2196F3',
    fontWeight: 'bold',
    fontSize: 15,
  },
  infoBox: {
    backgroundColor: '#E8F5E9',
    padding: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C8E6C9',
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1B5E20',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#2E7D32',
    lineHeight: 20,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 15,
  },
  footerText: {
    fontSize: 11,
    color: '#999',
    textAlign: 'center',
  },
});

export default Register;