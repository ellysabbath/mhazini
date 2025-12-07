// ProfileDropdown.tsx
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TouchableWithoutFeedback,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ProfileDropdownProps {
  currentUser: {
    fullName: string;
    email: string;
    churchRole: string;
    phone?: string;
  } | null;
  onLogout: () => void;
  onViewProfile?: () => void;
}

const ProfileDropdown = ({ currentUser, onLogout, onViewProfile }: ProfileDropdownProps) => {
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  const dropdownAnim = useRef(new Animated.Value(0)).current;

  if (!currentUser) {
    return null;
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const toggleDropdown = () => {
    if (isDropdownVisible) {
      Animated.timing(dropdownAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start(() => setIsDropdownVisible(false));
    } else {
      setIsDropdownVisible(true);
      Animated.timing(dropdownAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  };

  const closeDropdown = () => {
    Animated.timing(dropdownAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start(() => setIsDropdownVisible(false));
  };

  const handleLogout = () => {
    closeDropdown();
    setTimeout(() => {
      onLogout();
    }, 300);
  };

  const handleViewProfile = () => {
    closeDropdown();
    if (onViewProfile) {
      onViewProfile();
    }
  };

  const dropdownTranslateY = dropdownAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 0],
  });

  const dropdownOpacity = dropdownAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const initials = getInitials(currentUser.fullName);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.profileButton} onPress={toggleDropdown}>
        <View style={styles.profileCircle}>
          <Text style={styles.profileInitials}>{initials}</Text>
        </View>
        <Ionicons 
          name={isDropdownVisible ? "chevron-up" : "chevron-down"} 
          size={16} 
          color="#fff" 
        />
      </TouchableOpacity>

      <Modal
        visible={isDropdownVisible}
        transparent
        animationType="fade"
        onRequestClose={closeDropdown}
      >
        <TouchableWithoutFeedback onPress={closeDropdown}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <Animated.View 
                style={[
                  styles.dropdownContent,
                  {
                    opacity: dropdownOpacity,
                    transform: [{ translateY: dropdownTranslateY }],
                  }
                ]}
              >
                {/* Profile Info */}
                <View style={styles.profileInfo}>
                  <View style={styles.profileCircleLarge}>
                    <Text style={styles.profileInitialsLarge}>{initials}</Text>
                  </View>
                  <View style={styles.profileDetails}>
                    <Text style={styles.profileName}>{currentUser.fullName}</Text>
                    <Text style={styles.profileEmail}>{currentUser.email}</Text>
                    <Text style={styles.profileRole}>{currentUser.churchRole}</Text>
                  </View>
                </View>

                {/* Divider */}
                <View style={styles.divider} />

                {/* Menu Items */}
                <TouchableOpacity 
                  style={styles.menuItem} 
                  onPress={handleViewProfile}
                >
                  <Ionicons name="person-outline" size={20} color="#666" />
                  <Text style={styles.menuItemText}>Angalia Wasifu</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.menuItem}>
                  <Ionicons name="settings-outline" size={20} color="#666" />
                  <Text style={styles.menuItemText}>Mipangilio</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.menuItem}>
                  <Ionicons name="help-circle-outline" size={20} color="#666" />
                  <Text style={styles.menuItemText}>Usaidizi</Text>
                </TouchableOpacity>

                {/* Divider */}
                <View style={styles.divider} />

                {/* Logout Button */}
                <TouchableOpacity 
                  style={styles.logoutButton} 
                  onPress={handleLogout}
                >
                  <Ionicons name="log-out-outline" size={20} color="#D32F2F" />
                  <Text style={styles.logoutButtonText}>Toka</Text>
                </TouchableOpacity>
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 25,
  },
  profileCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  profileInitials: {
    color: '#2E7D32',
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
    paddingRight: 20,
  },
  dropdownContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    width: 280,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileCircleLarge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileInitialsLarge: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  profileRole: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  menuItemText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
    flex: 1,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  logoutButtonText: {
    fontSize: 14,
    color: '#D32F2F',
    marginLeft: 12,
    fontWeight: '600',
    flex: 1,
  },
});

export default ProfileDropdown;