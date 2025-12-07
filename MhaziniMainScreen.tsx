// MhaziniMainScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ScrollView,
  Modal,
  Alert,
  SafeAreaView,
  Dimensions,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated
} from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PieChart } from 'react-native-chart-kit';
import { Picker } from '@react-native-picker/picker';
import { Ionicons, MaterialIcons, FontAwesome } from '@expo/vector-icons';
import RNHTMLtoPDF from 'react-native-html-to-pdf';
import { print } from 'react-native-print';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { PermissionsAndroid } from 'react-native';

// ========== INTERFACE DEFINITIONS ==========
interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  date: string;
  category: string;
  reason: string;
  description?: string;
  ctfAmount: number;
  localAmount: number;
  ctfPercentage: number;
  localPercentage: number;
  memberName?: string;
  memberId?: string;
}

// Baada ya interfaces zingine, ongeza:
interface PDFOptions {
  html: string;
  fileName: string;
  directory: string;
}

interface ReportExportData {
  period: string;
  dateGenerated: string;
  summary: {
    totalIncome: number;
    totalExpense: number;
    netBalance: number;
    ctfTotal: number;
    localTotal: number;
    transactionCount: number;
    incomeCount: number;
    expenseCount: number;
  };
  incomeByCategory: Array<{category: string; amount: number; percentage: number}>;
  expenseByCategory: Array<{category: string; amount: number; percentage: number}>;
  transactions: Transaction[];
  topContributors: Array<{name: string; amount: number; phone?: string}>;
}

interface ExpenseCategory {
  id: string;
  name: string;
  type: 'public' | 'private';
}

interface IncomeCategory {
  id: string;
  label: string;
  ctfPercent: number;
  localPercent: number;
  isDefault?: boolean;
}

interface Source {
  id: string;
  name: string;
  description?: string;
}

interface Member {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  totalContributions: number;
  lastContributionDate?: string;
}

interface BalanceSummary {
  period: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  ctfTotal: number;
  localTotal: number;
}

interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  churchRole: string;
  phone?: string;
  profileImage?: string;
  joinDate: string;
  location?: string;
  department?: string;
}

// ========== STORAGE KEYS ==========
const STORAGE_KEYS = {
  TRANSACTIONS: '@mhazini_transactions',
  EXPENSE_CATEGORIES: '@mhazini_expense_categories',
  INCOME_CATEGORIES: '@mhazini_income_categories',
  SOURCES: '@mhazini_sources',
  MEMBERS: '@mhazini_members',
  USER_PROFILE: '@mhazini_user_profile'
};

// ========== SUCCESS MESSAGES ==========
const SUCCESS_MESSAGES = {
  TRANSACTION_ADDED: 'Muamala umeongezwa kikamilifu!',
  TRANSACTION_UPDATED: 'Muamala umehaririwa kikamilifu!',
  TRANSACTION_DELETED: 'Muamala umeondolewa kikamilifu!',
  MEMBER_ADDED: 'Mshiriki ameongezwa kikamilifu!',
  MEMBER_UPDATED: 'Mshiriki umehaririwa kikamilifu!',
  MEMBER_DELETED: 'Mshiriki amefutwa kikamilifu!',
  CATEGORY_ADDED: 'Aina ya matumizi imeongezwa kikamilifu!',
  CATEGORY_UPDATED: 'Aina ya matumizi imehaririwa kikamilifu!',
  CATEGORY_DELETED: 'Aina ya matumizi imefutwa kikamilifu!',
  INCOME_CATEGORY_ADDED: 'Aina ya mapato imeongezwa kikamilifu!',
  INCOME_CATEGORY_UPDATED: 'Aina ya mapato imehaririwa kikamilifu!',
  INCOME_CATEGORY_DELETED: 'Aina ya mapato imefutwa kikamilifu!',
  SOURCE_ADDED: 'Chanzo kimeongezwa kikamilifu!',
  SOURCE_UPDATED: 'Chanzo kimehaririwa kikamilifu!',
  SOURCE_DELETED: 'Chanzo kimefutwa kikamilifu!',
  DATA_SAVED: 'Data imehifadhiwa kikamilifu!',
  DATA_CLEARED: 'Data zote zimefutwa kikamilifu!',
  PROFILE_UPDATED: 'Wasifu wako umehaririwa kikamilifu!'
};

// ========== MAIN APP COMPONENT ==========
export default function MhaziniMainScreen({ navigation }: any) {
  // ========== STATE VARIABLES ==========
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [sources, setSources] = useState<Source[]>([
    { id: '1', name: 'Mshiriki' },
    { id: '2', name: 'Wageni' },
    { id: '3', name: 'Kampuni' },
    { id: '4', name: 'Kanisa' },
    { id: '5', name: 'Mengineyo' }
  ]);
  
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategory[]>([
    { id: '1', name: 'Ukarabati', type: 'public' },
    { id: '2', name: 'Mafunzo', type: 'public' },
    { id: '3', name: 'Mafuta', type: 'private' },
    { id: '4', name: 'Umeme', type: 'public' },
  ]);
  
  const [incomeCategories, setIncomeCategories] = useState<IncomeCategory[]>([
    { id: '1', label: 'Zaka', ctfPercent: 100, localPercent: 0, isDefault: true },
    { id: '2', label: 'Sadaka', ctfPercent: 54, localPercent: 46, isDefault: true },
    { id: '3', label: 'Sadaka ya Kambi', ctfPercent: 100, localPercent: 0, isDefault: true },
    { id: '4', label: 'Shukrani', ctfPercent: 54, localPercent: 46, isDefault: true },
    { id: '5', label: 'Mengineyo', ctfPercent: 0, localPercent: 100, isDefault: true }
  ]);
  
  // Form States
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [showExpenseCategoryForm, setShowExpenseCategoryForm] = useState(false);
  const [showIncomeCategoryForm, setShowIncomeCategoryForm] = useState(false);
  const [showSourceForm, setShowSourceForm] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  
  const [successMessage, setSuccessMessage] = useState('');
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [confirmationAction, setConfirmationAction] = useState<(() => void) | null>(null);
  
  // Editing States
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editingExpenseCategoryId, setEditingExpenseCategoryId] = useState<string | null>(null);
  const [editingIncomeCategoryId, setEditingIncomeCategoryId] = useState<string | null>(null);
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  
  // Transaction Form States
  const [transactionType, setTransactionType] = useState<'income' | 'expense'>('income');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('');
  const [source, setSource] = useState('');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  
  // Member Form States
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  
  // Expense Category Form States
  const [expenseCategoryName, setExpenseCategoryName] = useState('');
  const [expenseCategoryType, setExpenseCategoryType] = useState<'public' | 'private'>('public');
  
  // Income Category Form States
  const [incomeCategoryName, setIncomeCategoryName] = useState('');
  const [incomeCtfPercent, setIncomeCtfPercent] = useState('0');
  const [incomeLocalPercent, setIncomeLocalPercent] = useState('100');
  
  // Source Form States
  const [sourceName, setSourceName] = useState('');
  const [sourceDescription, setSourceDescription] = useState('');
  
  // UI States
  const [reportPeriod, setReportPeriod] = useState<'wiki' | 'mwezi' | 'robo' | 'mwaka'>('wiki');
  const [showCalendar, setShowCalendar] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'transactions' | 'categories' | 'sources'>('overview');
  
  // Profile States
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showProfileScreen, setShowProfileScreen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    id: '1',
    fullName: 'John Doe',
    email: 'john.doe@example.com',
    churchRole: 'Mhazini',
    phone: '+255123456789',
    joinDate: '2023-01-15',
    location: 'Ng\'ong\'honah',
    department: 'Fedha'
  });
  
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    email: '',
    churchRole: '',
    phone: '',
    location: '',
    department: ''
  });

  // Animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // Refs
  const amountRef = useRef<TextInput>(null);
  const descriptionRef = useRef<TextInput>(null);
  const memberNameRef = useRef<TextInput>(null);
  const memberPhoneRef = useRef<TextInput>(null);
  const memberEmailRef = useRef<TextInput>(null);
  const reasonRef = useRef<TextInput>(null);
  const expenseCategoryNameRef = useRef<TextInput>(null);
  const incomeCategoryNameRef = useRef<TextInput>(null);
  const sourceNameRef = useRef<TextInput>(null);
  const sourceDescriptionRef = useRef<TextInput>(null);
  
  const { width, height } = Dimensions.get('window');
  const formWidth = Math.min(width * 0.9, 400);
  const formHeight = Math.min(height * 0.7, 600);

  // ========== CONSTANTS ==========
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'];
  const CHART_COLORS = [
    '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', 
    '#FF9F40', '#8AC926', '#1982C4', '#6A4C93', '#F15BB5'
  ];

  // ========== INITIAL LOAD ==========
  useEffect(() => {
    loadAllData();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  // ========== DATA LOADING FUNCTIONS ==========
  const loadAllData = async () => {
    try {
      setIsLoading(true);
      await Promise.all([
        loadTransactionsFromStorage(),
        loadMembersFromStorage(),
        loadExpenseCategoriesFromStorage(),
        loadIncomeCategoriesFromStorage(),
        loadSourcesFromStorage(),
        loadUserProfile()
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Hitilafu', 'Imeshindikana kupakua data. Tafadhali jaribu tena.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadTransactionsFromStorage = async () => {
    try {
      const savedTransactions = await AsyncStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (savedTransactions) {
        setTransactions(JSON.parse(savedTransactions));
      }
    } catch (error) {
      console.error('Hitilafu katika kupakua muamala:', error);
    }
  };

  const loadMembersFromStorage = async () => {
    try {
      const savedMembers = await AsyncStorage.getItem(STORAGE_KEYS.MEMBERS);
      if (savedMembers) {
        setMembers(JSON.parse(savedMembers));
      }
    } catch (error) {
      console.error('Hitilafu katika kupakua washiriki:', error);
    }
  };

  const loadExpenseCategoriesFromStorage = async () => {
    try {
      const savedCategories = await AsyncStorage.getItem(STORAGE_KEYS.EXPENSE_CATEGORIES);
      if (savedCategories) {
        setExpenseCategories(JSON.parse(savedCategories));
      }
    } catch (error) {
      console.error('Hitilafu katika kupakua aina za matumizi:', error);
    }
  };

  const loadIncomeCategoriesFromStorage = async () => {
    try {
      const savedCategories = await AsyncStorage.getItem(STORAGE_KEYS.INCOME_CATEGORIES);
      if (savedCategories) {
        const parsedCategories: IncomeCategory[] = JSON.parse(savedCategories);
        const defaultCategories = [
          { id: '1', label: 'Zaka', ctfPercent: 100, localPercent: 0, isDefault: true },
          { id: '2', label: 'Sadaka', ctfPercent: 54, localPercent: 46, isDefault: true },
          { id: '3', label: 'Sadaka ya Kambi', ctfPercent: 100, localPercent: 0, isDefault: true },
          { id: '4', label: 'Shukrani', ctfPercent: 54, localPercent: 46, isDefault: true },
          { id: '5', label: 'Mengineyo', ctfPercent: 0, localPercent: 100, isDefault: true }
        ];
        const userCategories = parsedCategories.filter(cat => !cat.isDefault);
        setIncomeCategories([...defaultCategories, ...userCategories]);
      }
    } catch (error) {
      console.error('Hitilafu katika kupakua aina za mapato:', error);
    }
  };

  const loadSourcesFromStorage = async () => {
    try {
      const savedSources = await AsyncStorage.getItem(STORAGE_KEYS.SOURCES);
      if (savedSources) {
        setSources(JSON.parse(savedSources));
      }
    } catch (error) {
      console.error('Hitilafu katika kupakua vyanzo:', error);
    }
  };

  const loadUserProfile = async () => {
    try {
      const savedProfile = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      if (savedProfile) {
        setUserProfile(JSON.parse(savedProfile));
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  // ========== DATA SAVING FUNCTIONS ==========
  const saveTransactionsToStorage = async (data: Transaction[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(data));
    } catch (error) {
      console.error('Hitilafu katika kuhifadhi muamala:', error);
    }
  };

  const saveMembersToStorage = async (data: Member[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(data));
    } catch (error) {
      console.error('Hitilafu katika kuhifadhi washiriki:', error);
    }
  };

  const saveExpenseCategoriesToStorage = async (data: ExpenseCategory[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.EXPENSE_CATEGORIES, JSON.stringify(data));
    } catch (error) {
      console.error('Hitilafu katika kuhifadhi aina za matumizi:', error);
    }
  };

  const saveIncomeCategoriesToStorage = async (data: IncomeCategory[]) => {
    try {
      const userCategories = data.filter(cat => !cat.isDefault);
      await AsyncStorage.setItem(STORAGE_KEYS.INCOME_CATEGORIES, JSON.stringify(userCategories));
    } catch (error) {
      console.error('Hitilafu katika kuhifadhi aina za mapato:', error);
    }
  };

  const saveSourcesToStorage = async (data: Source[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SOURCES, JSON.stringify(data));
    } catch (error) {
      console.error('Hitilafu katika kuhifadhi vyanzo:', error);
    }
  };

  const saveUserProfile = async (profile: UserProfile) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
      setUserProfile(profile);
    } catch (error) {
      console.error('Error saving profile:', error);
    }
  };

  // ========== SUCCESS MESSAGE ==========
  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setShowSuccessMessage(true);
    setTimeout(() => {
      setShowSuccessMessage(false);
    }, 3000);
  };

  // ========== CALCULATION FUNCTIONS ==========
  const calculateAllocations = (selectedCategory: string, amt: string | number) => {
    const amountNum = typeof amt === 'string' ? parseFloat(amt) || 0 : amt;
    
    if (transactionType === 'expense') {
      return { ctfAmount: 0, localAmount: amountNum, ctfPercentage: 0, localPercentage: 100 };
    }
    
    const categoryData = incomeCategories.find(cat => cat.label === selectedCategory);
    
    if (!categoryData) {
      return { ctfAmount: 0, localAmount: amountNum, ctfPercentage: 0, localPercentage: 100 };
    }

    return { 
      ctfAmount: (amountNum * categoryData.ctfPercent) / 100,
      localAmount: (amountNum * categoryData.localPercent) / 100,
      ctfPercentage: categoryData.ctfPercent,
      localPercentage: categoryData.localPercent
    };
  };

  const filterTransactionsByPeriod = (): Transaction[] => {
    const now = new Date();
    const currentDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    return transactions.filter(transaction => {
      const transDate = new Date(transaction.date);
      
      switch(reportPeriod) {
        case 'wiki':
          const weekAgo = new Date(currentDate);
          weekAgo.setDate(weekAgo.getDate() - 7);
          return transDate >= weekAgo;
        case 'mwezi':
          const monthAgo = new Date(currentDate);
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          return transDate >= monthAgo;
        case 'robo':
          const quarterAgo = new Date(currentDate);
          quarterAgo.setMonth(quarterAgo.getMonth() - 3);
          return transDate >= quarterAgo;
        case 'mwaka':
          const yearAgo = new Date(currentDate);
          yearAgo.setFullYear(yearAgo.getFullYear() - 1);
          return transDate >= yearAgo;
        default:
          return true;
      }
    });
  };

  // ========== REPORT FUNCTIONS ==========
  const getReportData = () => {
    const filteredTransactions = filterTransactionsByPeriod();
    
    const totalIncome = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
      
    const totalExpense = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
      
    const ctfTotal = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.ctfAmount, 0);
      
    const localTotal = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.localAmount, 0);
      
    const netBalance = totalIncome - totalExpense;
    
    // Income by category
    const incomeByCategory: {[key: string]: number} = {};
    filteredTransactions
      .filter(t => t.type === 'income')
      .forEach(t => {
        incomeByCategory[t.category] = (incomeByCategory[t.category] || 0) + t.amount;
      });
      
    // Expense by category
    const expenseByCategory: {[key: string]: number} = {};
    filteredTransactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
      });
    
    return {
      period: reportPeriod,
      totalIncome,
      totalExpense,
      netBalance,
      ctfTotal,
      localTotal,
      incomeByCategory,
      expenseByCategory,
      transactionCount: filteredTransactions.length,
      incomeCount: filteredTransactions.filter(t => t.type === 'income').length,
      expenseCount: filteredTransactions.filter(t => t.type === 'expense').length
    };
  };

  // ========== CRUD OPERATIONS - TRANSACTIONS ==========
  const handleCreateOrUpdateTransaction = () => {
    if (!amount || !date || !category) {
      Alert.alert('Hitilafu', 'Tafadhali jaza sehemu zote muhimu');
      return;
    }

    if (transactionType === 'income' && !source) {
      Alert.alert('Hitilafu', 'Tafadhali chagua chanzo cha mapato');
      return;
    }

    const { ctfAmount, localAmount, ctfPercentage, localPercentage } = calculateAllocations(category, amount);
    const amountNum = parseFloat(amount);
    
    let memberInfo = {};
    if (selectedMemberId && transactionType === 'income') {
      const member = members.find(m => m.id === selectedMemberId);
      if (member) {
        memberInfo = {
          memberId: selectedMemberId,
          memberName: member.name
        };
      }
    }
    
    const transactionData: Transaction = {
      id: editingId || Date.now().toString(),
      type: transactionType,
      amount: amountNum,
      date,
      category,
      reason: transactionType === 'expense' ? (reason || 'Mengineyo') : source,
      description,
      ctfAmount,
      localAmount,
      ctfPercentage,
      localPercentage,
      ...memberInfo
    };

    showConfirmationDialog(
      editingId ? 'Hariri Muamala' : 'Ongeza Muamala Mpya',
      `Una uhakika unataka ${editingId ? 'kuhariri' : 'kuongeza'} muamala huu wa TSh ${amountNum.toLocaleString()}?`,
      async () => {
        try {
          let updatedTransactions: Transaction[];
          
          if (editingId) {
            updatedTransactions = transactions.map(t => 
              t.id === editingId ? transactionData : t
            );
            showSuccess(SUCCESS_MESSAGES.TRANSACTION_UPDATED);
          } else {
            updatedTransactions = [...transactions, transactionData];
            
            if (selectedMemberId && transactionType === 'income') {
              const updatedMembers = members.map(member => {
                if (member.id === selectedMemberId) {
                  return {
                    ...member,
                    totalContributions: member.totalContributions + amountNum,
                    lastContributionDate: date
                  };
                }
                return member;
              });
              setMembers(updatedMembers);
              await saveMembersToStorage(updatedMembers);
            }
            
            showSuccess(SUCCESS_MESSAGES.TRANSACTION_ADDED);
          }
          
          setTransactions(updatedTransactions);
          await saveTransactionsToStorage(updatedTransactions);
          resetTransactionForm();
        } catch (error) {
          console.error('Hitilafu katika kuhifadhi muamala:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kuhifadhi muamala.');
        }
      }
    );
  };

  const handleEditTransaction = (id: string) => {
    const transaction = transactions.find(t => t.id === id);
    if (transaction) {
      setEditingId(id);
      setTransactionType(transaction.type);
      setAmount(transaction.amount.toString());
      setDate(transaction.date);
      setCategory(transaction.category);
      if (transaction.type === 'expense') {
        setReason(transaction.reason);
      } else {
        setSource(transaction.reason);
      }
      setDescription(transaction.description || '');
      setSelectedMemberId(transaction.memberId || '');
      setShowTransactionForm(true);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;

    showConfirmationDialog(
      'Futa Muamala',
      `Una uhakika unataka kufuta muamala huu wa TSh ${transaction.amount.toLocaleString()}?`,
      async () => {
        try {
          const updatedTransactions = transactions.filter(t => t.id !== id);
          setTransactions(updatedTransactions);
          
          if (transaction.memberId && transaction.type === 'income') {
            const updatedMembers = members.map(member => {
              if (member.id === transaction.memberId) {
                return {
                  ...member,
                  totalContributions: Math.max(0, member.totalContributions - transaction.amount)
                };
              }
              return member;
            });
            setMembers(updatedMembers);
            await saveMembersToStorage(updatedMembers);
          }
          
          await saveTransactionsToStorage(updatedTransactions);
          showSuccess(SUCCESS_MESSAGES.TRANSACTION_DELETED);
        } catch (error) {
          console.error('Hitilafu katika kufuta muamala:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kufuta muamala.');
        }
      }
    );
  };

  // ========== CRUD OPERATIONS - MEMBERS ==========
  const handleCreateOrUpdateMember = () => {
    if (!memberName.trim()) {
      Alert.alert('Hitilafu', 'Tafadhali ingiza jina la mwanachama');
      return;
    }

    const memberData: Member = {
      id: editingMemberId || Date.now().toString(),
      name: memberName.trim(),
      phone: memberPhone.trim() || undefined,
      email: memberEmail.trim() || undefined,
      totalContributions: 0,
    };

    if (editingMemberId) {
      const existingMember = members.find(m => m.id === editingMemberId);
      if (existingMember) {
        memberData.totalContributions = existingMember.totalContributions;
        memberData.lastContributionDate = existingMember.lastContributionDate;
      }
    }

    showConfirmationDialog(
      editingMemberId ? 'Hariri Mwanachama' : 'Ongeza Mwanachama Mpya',
      `Una uhakika unataka ${editingMemberId ? 'kuhariri' : 'kuongeza'} mwanachama "${memberData.name}"?`,
      async () => {
        try {
          let updatedMembers: Member[];
          
          if (editingMemberId) {
            updatedMembers = members.map(m => 
              m.id === editingMemberId ? memberData : m
            );
            showSuccess(SUCCESS_MESSAGES.MEMBER_UPDATED);
          } else {
            updatedMembers = [...members, memberData];
            showSuccess(SUCCESS_MESSAGES.MEMBER_ADDED);
          }
          
          setMembers(updatedMembers);
          await saveMembersToStorage(updatedMembers);
          resetMemberForm();
        } catch (error) {
          console.error('Hitilafu katika kuhifadhi mwanachama:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kuhifadhi mwanachama.');
        }
      }
    );
  };

  const handleEditMember = (id: string) => {
    const member = members.find(m => m.id === id);
    if (member) {
      setEditingMemberId(id);
      setMemberName(member.name);
      setMemberPhone(member.phone || '');
      setMemberEmail(member.email || '');
      setShowMemberForm(true);
    }
  };

  const handleDeleteMember = (id: string) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    const memberTransactions = transactions.filter(t => t.memberId === id);
    if (memberTransactions.length > 0) {
      Alert.alert(
        'Hawezi Kufutwa',
        'Mwanachama huyu ana muamala. Tafadhali futa muamala wake kwanza.'
      );
      return;
    }

    showConfirmationDialog(
      'Futa Mwanachama',
      `Una uhakika unataka kufuta mwanachama "${member.name}"?`,
      async () => {
        try {
          const updatedMembers = members.filter(m => m.id !== id);
          setMembers(updatedMembers);
          await saveMembersToStorage(updatedMembers);
          showSuccess(SUCCESS_MESSAGES.MEMBER_DELETED);
        } catch (error) {
          console.error('Hitilafu katika kufuta mwanachama:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kufuta mwanachama.');
        }
      }
    );
  };

  // ========== CRUD OPERATIONS - EXPENSE CATEGORIES ==========
  const handleCreateOrUpdateExpenseCategory = () => {
    if (!expenseCategoryName.trim()) {
      Alert.alert('Hitilafu', 'Tafadhali ingiza jina la aina ya matumizi');
      return;
    }

    const categoryData: ExpenseCategory = {
      id: editingExpenseCategoryId || Date.now().toString(),
      name: expenseCategoryName.trim(),
      type: expenseCategoryType
    };

    showConfirmationDialog(
      editingExpenseCategoryId ? 'Hariri Aina ya Matumizi' : 'Ongeza Aina ya Matumizi',
      `Una uhakika unataka ${editingExpenseCategoryId ? 'kuhariri' : 'kuongeza'} aina ya matumizi "${categoryData.name}"?`,
      async () => {
        try {
          let updatedCategories: ExpenseCategory[];
          
          if (editingExpenseCategoryId) {
            updatedCategories = expenseCategories.map(cat => 
              cat.id === editingExpenseCategoryId ? categoryData : cat
            );
            showSuccess(SUCCESS_MESSAGES.CATEGORY_UPDATED);
          } else {
            updatedCategories = [...expenseCategories, categoryData];
            showSuccess(SUCCESS_MESSAGES.CATEGORY_ADDED);
          }
          
          setExpenseCategories(updatedCategories);
          await saveExpenseCategoriesToStorage(updatedCategories);
          resetExpenseCategoryForm();
        } catch (error) {
          console.error('Hitilafu katika kuhifadhi aina ya matumizi:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kuhifadhi aina ya matumizi.');
        }
      }
    );
  };

  const handleEditExpenseCategory = (id: string) => {
    const category = expenseCategories.find(c => c.id === id);
    if (category) {
      setEditingExpenseCategoryId(id);
      setExpenseCategoryName(category.name);
      setExpenseCategoryType(category.type);
      setShowExpenseCategoryForm(true);
    }
  };

  const handleDeleteExpenseCategory = (id: string) => {
    const category = expenseCategories.find(c => c.id === id);
    if (!category) return;

    const categoryTransactions = transactions.filter(t => 
      t.type === 'expense' && t.category === category.name
    );
    
    if (categoryTransactions.length > 0) {
      Alert.alert(
        'Hawezi Kufutwa',
        'Aina hii ya matumizi inatumika kwenye muamala. Tafadhali futa muamala wake kwanza.'
      );
      return;
    }

    showConfirmationDialog(
      'Futa Aina ya Matumizi',
      `Una uhakika unataka kufuta aina ya matumizi "${category.name}"?`,
      async () => {
        try {
          const updatedCategories = expenseCategories.filter(c => c.id !== id);
          setExpenseCategories(updatedCategories);
          await saveExpenseCategoriesToStorage(updatedCategories);
          showSuccess(SUCCESS_MESSAGES.CATEGORY_DELETED);
        } catch (error) {
          console.error('Hitilafu katika kufuta aina ya matumizi:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kufuta aina ya matumizi.');
        }
      }
    );
  };

  // ========== CRUD OPERATIONS - INCOME CATEGORIES ==========
  const handleCreateOrUpdateIncomeCategory = () => {
    if (!incomeCategoryName.trim()) {
      Alert.alert('Hitilafu', 'Tafadhali ingiza jina la aina ya mapato');
      return;
    }

    const ctfPercent = parseFloat(incomeCtfPercent) || 0;
    const localPercent = parseFloat(incomeLocalPercent) || 0;

    if (ctfPercent + localPercent !== 100) {
      Alert.alert('Hitilafu', 'Jumla ya asilimia za CTF na Kanisa lazima iwe 100%');
      return;
    }

    const categoryData: IncomeCategory = {
      id: editingIncomeCategoryId || Date.now().toString(),
      label: incomeCategoryName.trim(),
      ctfPercent,
      localPercent,
      isDefault: false
    };

    showConfirmationDialog(
      editingIncomeCategoryId ? 'Hariri Aina ya Mapato' : 'Ongeza Aina ya Mapato',
      `Una uhakika unataka ${editingIncomeCategoryId ? 'kuhariri' : 'kuongeza'} aina ya mapato "${categoryData.label}"?`,
      async () => {
        try {
          let updatedCategories: IncomeCategory[];
          
          if (editingIncomeCategoryId) {
            updatedCategories = incomeCategories.map(cat => 
              cat.id === editingIncomeCategoryId ? categoryData : cat
            );
            showSuccess(SUCCESS_MESSAGES.INCOME_CATEGORY_UPDATED);
          } else {
            updatedCategories = [...incomeCategories, categoryData];
            showSuccess(SUCCESS_MESSAGES.INCOME_CATEGORY_ADDED);
          }
          
          setIncomeCategories(updatedCategories);
          await saveIncomeCategoriesToStorage(updatedCategories);
          resetIncomeCategoryForm();
        } catch (error) {
          console.error('Hitilafu katika kuhifadhi aina ya mapato:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kuhifadhi aina ya mapato.');
        }
      }
    );
  };

  const handleEditIncomeCategory = (id: string) => {
    const category = incomeCategories.find(c => c.id === id);
    if (category && !category.isDefault) {
      setEditingIncomeCategoryId(id);
      setIncomeCategoryName(category.label);
      setIncomeCtfPercent(category.ctfPercent.toString());
      setIncomeLocalPercent(category.localPercent.toString());
      setShowIncomeCategoryForm(true);
    }
  };

  const handleDeleteIncomeCategory = (id: string) => {
    const category = incomeCategories.find(c => c.id === id);
    if (!category) return;

    if (category.isDefault) {
      Alert.alert(
        'Hawezi Kufutwa',
        'Aina hii ya mapato ni ya kawaida na haiwezi kufutwa.'
      );
      return;
    }

    const categoryTransactions = transactions.filter(t => 
      t.type === 'income' && t.category === category.label
    );
    
    if (categoryTransactions.length > 0) {
      Alert.alert(
        'Hawezi Kufutwa',
        'Aina hii ya mapato inatumika kwenye muamala. Tafadhali futa muamala wake kwanza.'
      );
      return;
    }

    showConfirmationDialog(
      'Futa Aina ya Mapato',
      `Una uhakika unataka kufuta aina ya mapato "${category.label}"?`,
      async () => {
        try {
          const updatedCategories = incomeCategories.filter(c => c.id !== id);
          setIncomeCategories(updatedCategories);
          await saveIncomeCategoriesToStorage(updatedCategories);
          showSuccess(SUCCESS_MESSAGES.INCOME_CATEGORY_DELETED);
        } catch (error) {
          console.error('Hitilafu katika kufuta aina ya mapato:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kufuta aina ya mapato.');
        }
      }
    );
  };

  // ========== CRUD OPERATIONS - SOURCES ==========
  const handleCreateOrUpdateSource = () => {
    if (!sourceName.trim()) {
      Alert.alert('Hitilafu', 'Tafadhali ingiza jina la chanzo');
      return;
    }

    const sourceData: Source = {
      id: editingSourceId || Date.now().toString(),
      name: sourceName.trim(),
      description: sourceDescription.trim() || undefined
    };

    showConfirmationDialog(
      editingSourceId ? 'Hariri Chanzo' : 'Ongeza Chanzo Kipya',
      `Una uhakika unataka ${editingSourceId ? 'kuhariri' : 'kuongeza'} chanzo "${sourceData.name}"?`,
      async () => {
        try {
          let updatedSources: Source[];
          
          if (editingSourceId) {
            updatedSources = sources.map(s => 
              s.id === editingSourceId ? sourceData : s
            );
            showSuccess(SUCCESS_MESSAGES.SOURCE_UPDATED);
          } else {
            updatedSources = [...sources, sourceData];
            showSuccess(SUCCESS_MESSAGES.SOURCE_ADDED);
          }
          
          setSources(updatedSources);
          await saveSourcesToStorage(updatedSources);
          resetSourceForm();
        } catch (error) {
          console.error('Hitilafu katika kuhifadhi chanzo:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kuhifadhi chanzo.');
        }
      }
    );
  };

  const handleEditSource = (id: string) => {
    const sourceItem = sources.find(s => s.id === id);
    if (sourceItem) {
      setEditingSourceId(id);
      setSourceName(sourceItem.name);
      setSourceDescription(sourceItem.description || '');
      setShowSourceForm(true);
    }
  };

  const handleDeleteSource = (id: string) => {
    const sourceItem = sources.find(s => s.id === id);
    if (!sourceItem) return;

    const sourceTransactions = transactions.filter(t => 
      t.type === 'income' && t.reason === sourceItem.name
    );
    
    if (sourceTransactions.length > 0) {
      Alert.alert(
        'Hawezi Kufutwa',
        'Chanzo hiki kinatumika kwenye muamala. Tafadhali futa muamala wake kwanza.'
      );
      return;
    }

    showConfirmationDialog(
      'Futa Chanzo',
      `Una uhakika unataka kufuta chanzo "${sourceItem.name}"?`,
      async () => {
        try {
          const updatedSources = sources.filter(s => s.id !== id);
          setSources(updatedSources);
          await saveSourcesToStorage(updatedSources);
          showSuccess(SUCCESS_MESSAGES.SOURCE_DELETED);
        } catch (error) {
          console.error('Hitilafu katika kufuta chanzo:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kufuta chanzo.');
        }
      }
    );
  };

  // ========== FORM RESET FUNCTIONS ==========
  const resetTransactionForm = () => {
    setEditingId(null);
    setTransactionType('income');
    setAmount('');
    setDate(new Date().toISOString().split('T')[0]);
    setCategory('');
    setSource('');
    setReason('');
    setDescription('');
    setSelectedMemberId('');
    setShowTransactionForm(false);
  };

  const resetMemberForm = () => {
    setEditingMemberId(null);
    setMemberName('');
    setMemberPhone('');
    setMemberEmail('');
    setShowMemberForm(false);
  };

  const resetExpenseCategoryForm = () => {
    setEditingExpenseCategoryId(null);
    setExpenseCategoryName('');
    setExpenseCategoryType('public');
    setShowExpenseCategoryForm(false);
  };

  const resetIncomeCategoryForm = () => {
    setEditingIncomeCategoryId(null);
    setIncomeCategoryName('');
    setIncomeCtfPercent('0');
    setIncomeLocalPercent('100');
    setShowIncomeCategoryForm(false);
  };

  const resetSourceForm = () => {
    setEditingSourceId(null);
    setSourceName('');
    setSourceDescription('');
    setShowSourceForm(false);
  };

  // ========== UTILITY FUNCTIONS ==========
  const showConfirmationDialog = (title: string, message: string, onConfirm: () => void) => {
    setConfirmationMessage(message);
    setConfirmationAction(() => onConfirm);
    setShowConfirmation(true);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const clearAllData = async () => {
    showConfirmationDialog(
      'Futa Data Zote',
      'Una uhakika unataka kufuta data zote? Kitendo hiki hakiwezi kutenduliwa.',
      async () => {
        try {
          await Promise.all([
            AsyncStorage.removeItem(STORAGE_KEYS.TRANSACTIONS),
            AsyncStorage.removeItem(STORAGE_KEYS.EXPENSE_CATEGORIES),
            AsyncStorage.removeItem(STORAGE_KEYS.INCOME_CATEGORIES),
            AsyncStorage.removeItem(STORAGE_KEYS.SOURCES),
            AsyncStorage.removeItem(STORAGE_KEYS.MEMBERS),
          ]);
          
          setTransactions([]);
          setMembers([]);
          setSources([
            { id: '1', name: 'Mshiriki' },
            { id: '2', name: 'Wageni' },
            { id: '3', name: 'Kampuni' },
            { id: '4', name: 'Kanisa' },
            { id: '5', name: 'Mengineyo' }
          ]);
          setExpenseCategories([
            { id: '1', name: 'Ukarabati', type: 'public' },
            { id: '2', name: 'Mafunzo', type: 'public' },
            { id: '3', name: 'Mafuta', type: 'private' },
            { id: '4', name: 'Umeme', type: 'public' },
          ]);
          setIncomeCategories([
            { id: '1', label: 'Zaka', ctfPercent: 100, localPercent: 0, isDefault: true },
            { id: '2', label: 'Sadaka', ctfPercent: 54, localPercent: 46, isDefault: true },
            { id: '3', label: 'Sadaka ya Kambi', ctfPercent: 100, localPercent: 0, isDefault: true },
            { id: '4', label: 'Shukrani', ctfPercent: 54, localPercent: 46, isDefault: true },
            { id: '5', label: 'Mengineyo', ctfPercent: 0, localPercent: 100, isDefault: true }
          ]);
          
          showSuccess(SUCCESS_MESSAGES.DATA_CLEARED);
        } catch (error) {
          console.error('Hitilafu katika kufuta data:', error);
          Alert.alert('Hitilafu', 'Imeshindikana kufuta data.');
        }
      }
    );
  };

  // ========== PROFILE FUNCTIONS ==========
  const handleLogout = () => {
    Alert.alert(
      'Toka',
      'Unahakika unataka kutoka?',
      [
        { text: 'Ghairi', style: 'cancel' },
        {
          text: 'Toka',
          style: 'destructive',
          onPress: () => navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          }),
        },
      ]
    );
  };

  const openProfileScreen = () => {
    setProfileForm({
      fullName: userProfile.fullName,
      email: userProfile.email,
      churchRole: userProfile.churchRole,
      phone: userProfile.phone || '',
      location: userProfile.location || '',
      department: userProfile.department || ''
    });
    setShowProfileDropdown(false);
    setTimeout(() => {
      setShowProfileScreen(true);
    }, 300);
  };

  const updateProfile = () => {
    if (!profileForm.fullName.trim() || !profileForm.email.trim() || !profileForm.churchRole.trim()) {
      Alert.alert('Hitilafu', 'Tafadhali jaza sehemu zote muhimu');
      return;
    }

    const updatedProfile: UserProfile = {
      ...userProfile,
      fullName: profileForm.fullName.trim(),
      email: profileForm.email.trim(),
      churchRole: profileForm.churchRole.trim(),
      phone: profileForm.phone.trim() || undefined,
      location: profileForm.location.trim() || undefined,
      department: profileForm.department.trim() || undefined
    };

    saveUserProfile(updatedProfile);
    showSuccess(SUCCESS_MESSAGES.PROFILE_UPDATED);
    setShowProfileScreen(false);
  };

  // ========== RENDER FUNCTIONS - MODALS ==========
  const renderTransactionForm = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showTransactionForm}
      onRequestClose={resetTransactionForm}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContentContainer}>
          <View style={[styles.modalContent, { width: formWidth, maxHeight: formHeight }]}>
            <ScrollView 
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingId ? 'Hariri Muamala' : 'Ongeza Muamala Mpya'}
                </Text>
                <TouchableOpacity onPress={resetTransactionForm}>
                  <Ionicons name="close" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {/* Transaction Type */}
              <View style={styles.typeContainer}>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    transactionType === 'income' && styles.typeButtonActive
                  ]}
                  onPress={() => {
                    setTransactionType('income');
                    setCategory('');
                    setSource('');
                    setSelectedMemberId('');
                  }}
                >
                  <Ionicons 
                    name="arrow-down-circle" 
                    size={16} 
                    color={transactionType === 'income' ? '#fff' : '#666'} 
                  />
                  <Text style={[
                    styles.typeButtonText,
                    transactionType === 'income' && styles.typeButtonTextActive
                  ]}>
                    Mapato
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    transactionType === 'expense' && styles.typeButtonActive
                  ]}
                  onPress={() => {
                    setTransactionType('expense');
                    setCategory('');
                    setReason('');
                  }}
                >
                  <Ionicons 
                    name="arrow-up-circle" 
                    size={16} 
                    color={transactionType === 'expense' ? '#fff' : '#666'} 
                  />
                  <Text style={[
                    styles.typeButtonText,
                    transactionType === 'expense' && styles.typeButtonTextActive
                  ]}>
                    Matumizi
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Amount Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="cash-outline" size={14} color="#666" /> Kiasi (TSh) *
                </Text>
                <TextInput
                  ref={amountRef}
                  style={styles.input}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                  placeholder="Ingiza kiasi"
                  returnKeyType="next"
                />
              </View>
              
              {/* Date Picker */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="calendar-outline" size={14} color="#666" /> Tarehe *
                </Text>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => setShowCalendar(true)}
                >
                  <Text style={styles.dateButtonText}>{date}</Text>
                  <Ionicons name="chevron-down" size={14} color="#666" />
                </TouchableOpacity>
              </View>

              {/* Member Selection (for income only) */}
              {transactionType === 'income' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    <Ionicons name="people-outline" size={14} color="#666" /> Mwanachama
                  </Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={selectedMemberId}
                      onValueChange={setSelectedMemberId}
                      style={styles.picker}
                      dropdownIconColor="#2196F3"
                    >
                      <Picker.Item label="Chagua mwanachama..." value="" />
                      <Picker.Item label="Hakuna / Wageni" value="" />
                      {members.map((member) => (
                        <Picker.Item 
                          key={member.id} 
                          label={`${member.name}`} 
                          value={member.id} 
                        />
                      ))}
                    </Picker>
                  </View>
                </View>
              )}

              {/* Category Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="pricetags-outline" size={14} color="#666" /> Aina ya {transactionType === 'income' ? 'Mapato' : 'Matumizi'} *
                </Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={category}
                    onValueChange={setCategory}
                    style={styles.picker}
                    dropdownIconColor="#2196F3"
                  >
                    <Picker.Item label={`Chagua aina...`} value="" />
                    {transactionType === 'income' ? (
                      incomeCategories.map((option) => (
                        <Picker.Item 
                          key={option.id} 
                          label={option.label} 
                          value={option.label} 
                        />
                      ))
                    ) : (
                      expenseCategories.map((option) => (
                        <Picker.Item 
                          key={option.id} 
                          label={option.name} 
                          value={option.name} 
                        />
                      ))
                    )}
                  </Picker>
                </View>
              </View>

              {/* Source/Reason Selection */}
              {transactionType === 'income' ? (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    <Ionicons name="business-outline" size={14} color="#666" /> Chanzo *
                  </Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={source}
                      onValueChange={setSource}
                      style={styles.picker}
                      dropdownIconColor="#2196F3"
                    >
                      <Picker.Item label="Chagua chanzo..." value="" />
                      {sources.map((option) => (
                        <Picker.Item key={option.id} label={option.name} value={option.name} />
                      ))}
                    </Picker>
                  </View>
                </View>
              ) : (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    <Ionicons name="document-text-outline" size={14} color="#666" /> Sababu ya Matumizi
                  </Text>
                  <TextInput
                    ref={reasonRef}
                    style={styles.input}
                    value={reason}
                    onChangeText={setReason}
                    placeholder="Ingiza sababu ya matumizi"
                  />
                </View>
              )}

              {/* Description Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="chatbubble-outline" size={14} color="#666" /> Maelezo ya Ziada
                </Text>
                <TextInput
                  ref={descriptionRef}
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Ingiza maelezo mengine..."
                  multiline={true}
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Allocation Preview */}
              {transactionType === 'income' && category && amount && (
                <View style={styles.allocationPreview}>
                  <Text style={styles.allocationTitle}>MGAWANYIKO WA FEDHA:</Text>
                  <View style={styles.allocationRow}>
                    <Text style={styles.allocationLabel}>CTF:</Text>
                    <Text style={[styles.allocationValue, { color: '#FF6384' }]}>
                      TSh {calculateAllocations(category, amount).ctfAmount.toLocaleString()}
                      <Text style={styles.allocationPercent}> ({calculateAllocations(category, amount).ctfPercentage}%)</Text>
                    </Text>
                  </View>
                  <View style={styles.allocationRow}>
                    <Text style={styles.allocationLabel}>Kanisa Mahalia:</Text>
                    <Text style={[styles.allocationValue, { color: '#36A2EB' }]}>
                      TSh {calculateAllocations(category, amount).localAmount.toLocaleString()}
                      <Text style={styles.allocationPercent}> ({calculateAllocations(category, amount).localPercentage}%)</Text>
                    </Text>
                  </View>
                </View>
              )}

              {/* Form Actions */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={resetTransactionForm}
                >
                  <Text style={styles.cancelButtonText}>Ghairi</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.submitButton]}
                  onPress={handleCreateOrUpdateTransaction}
                >
                  <Text style={styles.submitButtonText}>
                    {editingId ? 'Hariri' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderMemberForm = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showMemberForm}
      onRequestClose={resetMemberForm}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContentContainer}>
          <View style={[styles.modalContent, { width: formWidth, maxHeight: formHeight }]}>
            <ScrollView 
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingMemberId ? 'Hariri Mwanachama' : 'Ongeza Mwanachama Mpya'}
                </Text>
                <TouchableOpacity onPress={resetMemberForm}>
                  <Ionicons name="close" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {/* Name Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="person-outline" size={14} color="#666" /> Jina Kamili *
                </Text>
                <TextInput
                  ref={memberNameRef}
                  style={styles.input}
                  value={memberName}
                  onChangeText={setMemberName}
                  placeholder="Ingiza jina kamili"
                  returnKeyType="next"
                  onSubmitEditing={() => memberPhoneRef.current?.focus()}
                />
              </View>

              {/* Phone Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="call-outline" size={14} color="#666" /> Namba ya Simu
                </Text>
                <TextInput
                  ref={memberPhoneRef}
                  style={styles.input}
                  value={memberPhone}
                  onChangeText={setMemberPhone}
                  keyboardType="phone-pad"
                  placeholder="Ingiza namba ya simu"
                  returnKeyType="next"
                  onSubmitEditing={() => memberEmailRef.current?.focus()}
                />
              </View>

              {/* Email Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="mail-outline" size={14} color="#666" /> Barua Pepe
                </Text>
                <TextInput
                  ref={memberEmailRef}
                  style={styles.input}
                  value={memberEmail}
                  onChangeText={setMemberEmail}
                  keyboardType="email-address"
                  placeholder="Ingiza barua pepe"
                  returnKeyType="done"
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={resetMemberForm}
                >
                  <Text style={styles.cancelButtonText}>Ghairi</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.submitButton]}
                  onPress={handleCreateOrUpdateMember}
                >
                  <Text style={styles.submitButtonText}>
                    {editingMemberId ? 'Hariri' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderExpenseCategoryForm = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showExpenseCategoryForm}
      onRequestClose={resetExpenseCategoryForm}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContentContainer}>
          <View style={[styles.modalContent, { width: formWidth, maxHeight: formHeight }]}>
            <ScrollView 
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingExpenseCategoryId ? 'Hariri Aina ya Matumizi' : 'Ongeza Aina ya Matumizi'}
                </Text>
                <TouchableOpacity onPress={resetExpenseCategoryForm}>
                  <Ionicons name="close" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {/* Category Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="pricetag-outline" size={14} color="#666" /> Jina la Aina ya Matumizi *
                </Text>
                <TextInput
                  ref={expenseCategoryNameRef}
                  style={styles.input}
                  value={expenseCategoryName}
                  onChangeText={setExpenseCategoryName}
                  placeholder="Ingiza jina la aina ya matumizi"
                  autoFocus={true}
                />
              </View>
              
              {/* Category Type */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="business-outline" size={14} color="#666" /> Aina ya Matumizi *
                </Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={expenseCategoryType}
                    onValueChange={setExpenseCategoryType}
                    style={styles.picker}
                    dropdownIconColor="#2196F3"
                  >
                    <Picker.Item label="Ya Umma" value="public" />
                    <Picker.Item label="Ya Kibinafsi" value="private" />
                  </Picker>
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={resetExpenseCategoryForm}
                >
                  <Text style={styles.cancelButtonText}>Ghairi</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.submitButton]}
                  onPress={handleCreateOrUpdateExpenseCategory}
                >
                  <Text style={styles.submitButtonText}>
                    {editingExpenseCategoryId ? 'Hariri' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderIncomeCategoryForm = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showIncomeCategoryForm}
      onRequestClose={resetIncomeCategoryForm}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContentContainer}>
          <View style={[styles.modalContent, { width: formWidth, maxHeight: formHeight }]}>
            <ScrollView 
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingIncomeCategoryId ? 'Hariri Aina ya Mapato' : 'Ongeza Aina ya Mapato'}
                </Text>
                <TouchableOpacity onPress={resetIncomeCategoryForm}>
                  <Ionicons name="close" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {/* Category Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="pricetag-outline" size={14} color="#666" /> Jina la Aina ya Mapato *
                </Text>
                <TextInput
                  ref={incomeCategoryNameRef}
                  style={styles.input}
                  value={incomeCategoryName}
                  onChangeText={setIncomeCategoryName}
                  placeholder="Ingiza jina la aina ya mapato"
                  autoFocus={true}
                />
              </View>
              
              {/* CTF Percentage */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="trending-up-outline" size={14} color="#666" /> Asilimia ya CTF *
                </Text>
                <TextInput
                  style={styles.input}
                  value={incomeCtfPercent}
                  onChangeText={setIncomeCtfPercent}
                  keyboardType="numeric"
                  placeholder="Ingiza asilimia ya CTF"
                />
              </View>
              
              {/* Local Percentage */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="home-outline" size={14} color="#666" /> Asilimia ya Kanisa Mahalia *
                </Text>
                <TextInput
                  style={styles.input}
                  value={incomeLocalPercent}
                  onChangeText={setIncomeLocalPercent}
                  keyboardType="numeric"
                  placeholder="Ingiza asilimia ya Kanisa"
                />
              </View>

              {/* Validation */}
              <View style={styles.validationContainer}>
                <Text style={[
                  styles.validationText,
                  { color: (parseFloat(incomeCtfPercent) || 0) + (parseFloat(incomeLocalPercent) || 0) === 100 ? '#4CAF50' : '#F44336' }
                ]}>
                  Jumla ya asilimia: {(parseFloat(incomeCtfPercent) || 0) + (parseFloat(incomeLocalPercent) || 0)}%
                  {(parseFloat(incomeCtfPercent) || 0) + (parseFloat(incomeLocalPercent) || 0) === 100 ? ' ✓' : ' ✗'}
                </Text>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={resetIncomeCategoryForm}
                >
                  <Text style={styles.cancelButtonText}>Ghairi</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.submitButton]}
                  onPress={handleCreateOrUpdateIncomeCategory}
                  disabled={(parseFloat(incomeCtfPercent) || 0) + (parseFloat(incomeLocalPercent) || 0) !== 100}
                >
                  <Text style={styles.submitButtonText}>
                    {editingIncomeCategoryId ? 'Hariri' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderSourceForm = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showSourceForm}
      onRequestClose={resetSourceForm}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContentContainer}>
          <View style={[styles.modalContent, { width: formWidth, maxHeight: formHeight }]}>
            <ScrollView 
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingSourceId ? 'Hariri Chanzo' : 'Ongeza Chanzo Kipya'}
                </Text>
                <TouchableOpacity onPress={resetSourceForm}>
                  <Ionicons name="close" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {/* Source Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="business-outline" size={14} color="#666" /> Jina la Chanzo *
                </Text>
                <TextInput
                  ref={sourceNameRef}
                  style={styles.input}
                  value={sourceName}
                  onChangeText={setSourceName}
                  placeholder="Ingiza jina la chanzo"
                  autoFocus={true}
                />
              </View>
              
              {/* Source Description */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Ionicons name="document-text-outline" size={14} color="#666" /> Maelezo
                </Text>
                <TextInput
                  ref={sourceDescriptionRef}
                  style={[styles.input, styles.textArea]}
                  value={sourceDescription}
                  onChangeText={setSourceDescription}
                  placeholder="Ingiza maelezo ya chanzo..."
                  multiline={true}
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={resetSourceForm}
                >
                  <Text style={styles.cancelButtonText}>Ghairi</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.submitButton]}
                  onPress={handleCreateOrUpdateSource}
                >
                  <Text style={styles.submitButtonText}>
                    {editingSourceId ? 'Hariri' : 'Hifadhi'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );





  

  const renderReportModal = () => {
    const reportData = getReportData();
    const periodText = {
      wiki: 'WIKI HII',
      mwezi: 'MWEZI HUU',
      robo: 'ROBO MWAKA',
      mwaka: 'MWAKA HUU'
    }[reportPeriod];
    
    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={showReportModal}
        onRequestClose={() => setShowReportModal(false)}
      >
        <SafeAreaView style={styles.reportModalContainer}>
          <View style={styles.reportScreenContent}>
            <View style={styles.reportScreenHeader}>
              <Text style={styles.reportScreenTitle}>RIPOTI YA {periodText}</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setShowReportModal(false)}
              >
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.reportScrollView}>
              {/* Period Selector */}
              <View style={styles.reportPeriodContainer}>
                {(['wiki', 'mwezi', 'robo', 'mwaka'] as const).map((period) => (
                  <TouchableOpacity
                    key={period}
                    style={[
                      styles.reportPeriodButton,
                      reportPeriod === period && styles.reportPeriodButtonActive
                    ]}
                    onPress={() => setReportPeriod(period)}
                  >
                    <Text style={[
                      styles.reportPeriodText,
                      reportPeriod === period && styles.reportPeriodTextActive
                    ]}>
                      {period.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Summary Cards */}
              <View style={styles.reportSummaryContainer}>
                <View style={[styles.reportSummaryCard, { backgroundColor: '#4CAF50' }]}>
                  <Text style={styles.reportSummaryLabel}>MAPATO JUMLA</Text>
                  <Text style={styles.reportSummaryValue}>
                    TSh {reportData.totalIncome.toLocaleString()}
                  </Text>
                </View>
                
                <View style={[styles.reportSummaryCard, { backgroundColor: '#F44336' }]}>
                  <Text style={styles.reportSummaryLabel}>MATUMIZI JUMLA</Text>
                  <Text style={styles.reportSummaryValue}>
                    TSh {reportData.totalExpense.toLocaleString()}
                  </Text>
                </View>
                
                <View style={[styles.reportSummaryCard, { 
                  backgroundColor: reportData.netBalance >= 0 ? '#2196F3' : '#FF9800'
                }]}>
                  <Text style={styles.reportSummaryLabel}>SALIO LA WAZI</Text>
                  <Text style={styles.reportSummaryValue}>
                    TSh {reportData.netBalance.toLocaleString()}
                  </Text>
                </View>
              </View>

              {/* Income Distribution */}
              <View style={styles.reportSection}>
                <Text style={styles.reportSectionTitle}>MGAWANYIKO WA MAPATO</Text>
                <View style={styles.distributionRow}>
                  <Text style={styles.distributionLabel}>CTF:</Text>
                  <Text style={[styles.distributionValue, { color: '#FF6384' }]}>
                    TSh {reportData.ctfTotal.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.distributionRow}>
                  <Text style={styles.distributionLabel}>Kanisa Mahalia:</Text>
                  <Text style={[styles.distributionValue, { color: '#36A2EB' }]}>
                    TSh {reportData.localTotal.toLocaleString()}
                  </Text>
                </View>
              </View>

              {/* Income by Category */}
              {Object.keys(reportData.incomeByCategory).length > 0 && (
                <View style={styles.reportSection}>
                  <Text style={styles.reportSectionTitle}>MAPATO KULINGANA NA AINA</Text>
                  {Object.entries(reportData.incomeByCategory)
                    .sort(([,a], [,b]) => b - a)
                    .map(([category, amount], index) => (
                      <View key={category} style={styles.categoryItem}>
                        <View style={styles.categoryInfo}>
                          <Text style={styles.categoryName}>{category}</Text>
                          <Text style={styles.categoryAmount}>TSh {amount.toLocaleString()}</Text>
                        </View>
                        <View style={styles.categoryBarContainer}>
                          <View style={[
                            styles.categoryBar,
                            { 
                              width: `${(amount / reportData.totalIncome) * 100}%`,
                              backgroundColor: CHART_COLORS[index % CHART_COLORS.length]
                            }
                          ]} />
                        </View>
                      </View>
                    ))}
                </View>
              )}

              {/* Expense by Category */}
              {Object.keys(reportData.expenseByCategory).length > 0 && (
                <View style={styles.reportSection}>
                  <Text style={styles.reportSectionTitle}>MATUMIZI KULINGANA NA AINA</Text>
                  {Object.entries(reportData.expenseByCategory)
                    .sort(([,a], [,b]) => b - a)
                    .map(([category, amount], index) => (
                      <View key={category} style={styles.categoryItem}>
                        <View style={styles.categoryInfo}>
                          <Text style={styles.categoryName}>{category}</Text>
                          <Text style={styles.categoryAmount}>TSh {amount.toLocaleString()}</Text>
                        </View>
                        <View style={styles.categoryBarContainer}>
                          <View style={[
                            styles.categoryBar,
                            { 
                              width: `${(amount / (reportData.totalExpense || 1)) * 100}%`,
                              backgroundColor: CHART_COLORS[(index + 3) % CHART_COLORS.length]
                            }
                          ]} />
                        </View>
                      </View>
                    ))}
                </View>
              )}

              {/* Transaction Stats */}
              <View style={styles.reportSection}>
                <Text style={styles.reportSectionTitle}>TAARIFA ZA MUAMALA</Text>
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Jumla ya Muamala</Text>
                    <Text style={styles.statValue}>{reportData.transactionCount}</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Muamala ya Mapato</Text>
                    <Text style={styles.statValue}>{reportData.incomeCount}</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Muamala ya Matumizi</Text>
                    <Text style={styles.statValue}>{reportData.expenseCount}</Text>
                  </View>
                </View>
              </View>

              {/* Export/Share Section */}
              <View style={styles.exportSection}>
                <Text style={styles.exportTitle}>Toa Ripoti</Text>
                <View style={styles.exportButtons}>
                  <TouchableOpacity style={styles.exportButton}>
                    <Ionicons name="share-outline" size={20} color="#1976D2" />
                    <Text style={styles.exportButtonText}>Shiriki</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.exportButton}>
                    <Ionicons name="print-outline" size={20} color="#2E7D32" />
                    <Text style={styles.exportButtonText}>Print</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.exportButton}>
                    <Ionicons name="download-outline" size={20} color="#FF9800" />
                    <Text style={styles.exportButtonText}>Pakua PDF</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    );
  };

  const renderCalendar = () => (
    <Modal
      transparent={true}
      visible={showCalendar}
      animationType="fade"
    >
      <View style={styles.calendarContainer}>
        <View style={[styles.calendarContent, { width: formWidth }]}>
          <Calendar
            onDayPress={(day: DateData) => {
              setDate(day.dateString);
              setShowCalendar(false);
            }}
            markedDates={{
              [date]: { selected: true, selectedColor: '#2196F3' }
            }}
            theme={{
              arrowColor: '#2196F3',
              todayTextColor: '#2196F3',
              selectedDayBackgroundColor: '#2196F3',
              selectedDayTextColor: '#ffffff',
            }}
          />
          <TouchableOpacity
            style={styles.calendarCloseButton}
            onPress={() => setShowCalendar(false)}
          >
            <Text style={styles.calendarCloseText}>Funga</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const renderConfirmation = () => (
    <Modal
      transparent={true}
      visible={showConfirmation}
      animationType="fade"
    >
      <View style={styles.confirmationContainer}>
        <View style={[styles.confirmationContent, { width: formWidth }]}>
          <View style={styles.confirmationIcon}>
            <Ionicons name="warning" size={40} color="#FF9800" />
          </View>
          <Text style={styles.confirmationTitle}>Thibitisha Kitendo</Text>
          <Text style={styles.confirmationMessage}>{confirmationMessage}</Text>
          <View style={styles.confirmationButtons}>
            <TouchableOpacity
              style={[styles.confirmationButton, styles.cancelButton]}
              onPress={() => setShowConfirmation(false)}
            >
              <Text style={styles.cancelButtonText}>Ghairi</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmationButton, styles.confirmButton]}
              onPress={() => {
                if (confirmationAction) confirmationAction();
                setShowConfirmation(false);
              }}
            >
              <Text style={styles.confirmButtonText}>Thibitisha</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderSuccessMessage = () => (
    <Modal
      transparent={true}
      visible={showSuccessMessage}
      animationType="fade"
    >
      <View style={styles.successContainer}>
        <View style={styles.successContent}>
          <View style={styles.successIconContainer}>
            <Ionicons name="checkmark-circle" size={40} color="#4CAF50" />
          </View>
          <Text style={styles.successText}>{successMessage}</Text>
        </View>
      </View>
    </Modal>
  );

  const renderProfileDropdown = () => (
    <Modal
      transparent={true}
      visible={showProfileDropdown}
      animationType="fade"
      onRequestClose={() => setShowProfileDropdown(false)}
    >
      <TouchableOpacity 
        style={styles.dropdownOverlay}
        activeOpacity={1}
        onPress={() => setShowProfileDropdown(false)}
      >
        <View style={styles.dropdownContainer}>
          <View style={styles.dropdownContent}>
            <View style={styles.profileHeader}>
              <View style={styles.profileAvatar}>
                <Text style={styles.profileInitials}>{getInitials(userProfile.fullName)}</Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{userProfile.fullName}</Text>
                <Text style={styles.profileEmail}>{userProfile.email}</Text>
                <Text style={styles.profileRole}>{userProfile.churchRole}</Text>
              </View>
            </View>

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={openProfileScreen}
            >
              <Ionicons name="person-outline" size={18} color="#666" />
              <Text style={styles.menuItemText}>Wasifu wangu</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity 
              style={styles.logoutMenuItem}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={18} color="#D32F2F" />
              <Text style={styles.logoutMenuItemText}>Toka</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  const renderProfileScreen = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showProfileScreen}
      onRequestClose={() => setShowProfileScreen(false)}
    >
      <SafeAreaView style={styles.profileModalContainer}>
        <View style={styles.profileScreenContent}>
          <View style={styles.profileScreenHeader}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setShowProfileScreen(false)}
            >
              <Ionicons name="arrow-back" size={22} color="#333" />
            </TouchableOpacity>
            <Text style={styles.profileScreenTitle}>Wasifu Wangu</Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView style={styles.profileScrollView}>
            <View style={styles.profileForm}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Jina Kamili *</Text>
                <TextInput
                  style={styles.formInput}
                  value={profileForm.fullName}
                  onChangeText={(text) => setProfileForm({...profileForm, fullName: text})}
                  placeholder="Jina lako kamili"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Barua Pepe *</Text>
                <TextInput
                  style={styles.formInput}
                  value={profileForm.email}
                  onChangeText={(text) => setProfileForm({...profileForm, email: text})}
                  placeholder="barua@pepe.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Jukumu Kanisani *</Text>
                <TextInput
                  style={styles.formInput}
                  value={profileForm.churchRole}
                  onChangeText={(text) => setProfileForm({...profileForm, churchRole: text})}
                  placeholder="Mhazini / Mchungaji / N.k"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Namba ya Simu</Text>
                <TextInput
                  style={styles.formInput}
                  value={profileForm.phone}
                  onChangeText={(text) => setProfileForm({...profileForm, phone: text})}
                  placeholder="+255 123 456 789"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Mahali</Text>
                <TextInput
                  style={styles.formInput}
                  value={profileForm.location}
                  onChangeText={(text) => setProfileForm({...profileForm, location: text})}
                  placeholder="Ng'ong'honah"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Idara</Text>
                <TextInput
                  style={styles.formInput}
                  value={profileForm.department}
                  onChangeText={(text) => setProfileForm({...profileForm, department: text})}
                  placeholder="Fedha"
                />
              </View>
            </View>

            <View style={styles.profileActions}>
              <TouchableOpacity
                style={[styles.profileButton, styles.cancelButton]}
                onPress={() => setShowProfileScreen(false)}
              >
                <Text style={styles.cancelButtonText}>Ghairi</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.profileButton, styles.saveButton]}
                onPress={updateProfile}
              >
                <Text style={styles.saveButtonText}>Hifadhi Mabadiliko</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );

  // ========== RENDER FUNCTIONS - TABS ==========
  const renderOverviewTab = () => {
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const netBalance = totalIncome - totalExpense;
    
    return (
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Quick Stats */}
          <View style={styles.quickStatsContainer}>
            <View style={[styles.quickStatCard, { backgroundColor: '#4CAF50' }]}>
              <Ionicons name="arrow-down-circle" size={20} color="#fff" />
              <Text style={styles.quickStatLabel}>Mapato Jumla</Text>
              <Text style={styles.quickStatValue}>
                TSh {totalIncome.toLocaleString()}
              </Text>
            </View>
            <View style={[styles.quickStatCard, { backgroundColor: '#F44336' }]}>
              <Ionicons name="arrow-up-circle" size={20} color="#fff" />
              <Text style={styles.quickStatLabel}>Matumizi Jumla</Text>
              <Text style={styles.quickStatValue}>
                TSh {totalExpense.toLocaleString()}
              </Text>
            </View>
            <View style={[styles.quickStatCard, { backgroundColor: '#2196F3' }]}>
              <Ionicons name="people" size={20} color="#fff" />
              <Text style={styles.quickStatLabel}>Washiriki</Text>
              <Text style={styles.quickStatValue}>{members.length}</Text>
            </View>
            <View style={[styles.quickStatCard, { 
              backgroundColor: netBalance >= 0 ? '#2E7D32' : '#D32F2F'
            }]}>
              <Ionicons name="pie-chart" size={20} color="#fff" />
              <Text style={styles.quickStatLabel}>Salio la Wazi</Text>
              <Text style={styles.quickStatValue}>
                TSh {netBalance.toLocaleString()}
              </Text>
            </View>
          </View>
          
          {/* Recent Transactions */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>MUAMALA YA HIIKARIBU</Text>
              <TouchableOpacity
                style={styles.viewAllButton}
                onPress={() => setActiveTab('transactions')}
              >
                <Text style={styles.viewAllButtonText}>Angalia Zote</Text>
              </TouchableOpacity>
            </View>
            
            {transactions.length > 0 ? (
              transactions.slice(-5).reverse().map((transaction, index) => (
                <View key={transaction.id} style={[
                  styles.transactionItem,
                  index % 2 === 0 ? styles.transactionItemEven : styles.transactionItemOdd
                ]}>
                  <View style={styles.transactionIcon}>
                    <Ionicons 
                      name={transaction.type === 'income' ? 'arrow-down-circle' : 'arrow-up-circle'} 
                      size={20} 
                      color={transaction.type === 'income' ? '#4CAF50' : '#F44336'} 
                    />
                  </View>
                  <View style={styles.transactionInfo}>
                    <Text style={styles.transactionCategory}>{transaction.category}</Text>
                    <Text style={styles.transactionDate}>
                      {transaction.date.split('-').reverse().join('/')}
                      {transaction.memberName && ` • ${transaction.memberName.split(' ')[0]}`}
                    </Text>
                  </View>
                  <View style={styles.transactionAmount}>
                    <Text style={[
                      styles.transactionAmountText,
                      { color: transaction.type === 'income' ? '#4CAF50' : '#F44336' }
                    ]}>
                      TSh {transaction.amount.toLocaleString()}
                    </Text>
                    <Text style={styles.transactionSource}>{transaction.reason}</Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="receipt-outline" size={40} color="#ccc" />
                <Text style={styles.emptyStateText}>
                  Hakuna muamala bado. Bonyeza "Muamala" kuanza.
                </Text>
              </View>
            )}
          </View>
          
          {/* Top Contributors */}
          {members.length > 0 && (
            <View style={styles.sectionContainer}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>WACHANGIAJI WAKUU</Text>
              </View>
              
              {members
                .filter(m => m.totalContributions > 0)
                .sort((a, b) => b.totalContributions - a.totalContributions)
                .slice(0, 3)
                .map((member, index) => (
                  <View key={member.id} style={[
                    styles.contributorItem,
                    index % 2 === 0 ? styles.contributorItemEven : styles.contributorItemOdd
                  ]}>
                    <View style={styles.contributorRank}>
                      <Text style={styles.contributorRankText}>{index + 1}</Text>
                    </View>
                    <View style={styles.contributorInfo}>
                      <Text style={styles.contributorName}>{member.name}</Text>
                      <Text style={styles.contributorContact}>
                        {member.phone || 'Hakuna namba ya simu'}
                      </Text>
                    </View>
                    <View style={styles.contributorAmount}>
                      <Text style={styles.contributorAmountText}>
                        TSh {member.totalContributions.toLocaleString()}
                      </Text>
                    </View>
                  </View>
                ))}
            </View>
          )}
        </ScrollView>
      </Animated.View>
    );
  };

  const renderMembersTab = () => {
    return (
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableTitle}>ORODHA YA WASHIRIKI ({members.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  resetMemberForm();
                  setShowMemberForm(true);
                }}
              >
                <Ionicons name="add-circle" size={18} color="#fff" />
                <Text style={styles.addButtonText}>Ongeza</Text>
              </TouchableOpacity>
            </View>
            
            {members.length > 0 ? (
              <>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>#</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 3 }]}>JINA</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 2 }]}>MUUNGANISHO</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 2 }]}>MICHANGANO</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>VITENDO</Text>
                </View>
                
                {members.map((member, index) => (
                  <View key={member.id} style={[
                    styles.tableRow,
                    index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd
                  ]}>
                    <Text style={[styles.tableCell, { flex: 1 }]}>{index + 1}</Text>
                    <Text style={[styles.tableCell, { flex: 3 }]}>{member.name}</Text>
                    <Text style={[styles.tableCell, { flex: 2 }]}>{member.phone || '-'}</Text>
                    <Text style={[
                      styles.tableCell, 
                      { 
                        flex: 2,
                        color: member.totalContributions > 0 ? '#4CAF50' : '#666',
                        fontWeight: 'bold'
                      }
                    ]}>
                      TSh {member.totalContributions.toLocaleString()}
                    </Text>
                    <View style={[styles.tableCell, { flex: 1, flexDirection: 'row' }]}>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.editButton]}
                        onPress={() => handleEditMember(member.id)}
                      >
                        <Ionicons name="create-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.deleteButton]}
                        onPress={() => handleDeleteMember(member.id)}
                      >
                        <Ionicons name="trash-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            ) : (
              <View style={styles.emptyTable}>
                <Ionicons name="people-outline" size={40} color="#ccc" />
                <Text style={styles.emptyTableText}>
                  Hakuna washiriki bado. Bonyeza "Ongeza" kuongeza mshiriki wa kwanza.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>
    );
  };

  const renderTransactionsTab = () => {
    const filteredTransactions = filterTransactionsByPeriod();
    
    return (
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Period Selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.periodSelector}>
              {(['wiki', 'mwezi', 'robo', 'mwaka'] as const).map((period) => (
                <TouchableOpacity
                  key={period}
                  style={[
                    styles.periodButton,
                    reportPeriod === period && styles.periodButtonActive
                  ]}
                  onPress={() => setReportPeriod(period)}
                >
                  <Text style={[
                    styles.periodButtonText,
                    reportPeriod === period && styles.periodButtonTextActive
                  ]}>
                    {period.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          
          {/* Summary */}
          <View style={styles.summaryContainer}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Mapato</Text>
              <Text style={[styles.summaryValue, { color: '#4CAF50' }]}>
                TSh {filteredTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0).toLocaleString()}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Matumizi</Text>
              <Text style={[styles.summaryValue, { color: '#F44336' }]}>
                TSh {filteredTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0).toLocaleString()}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Muamala</Text>
              <Text style={[styles.summaryValue, { color: '#2196F3' }]}>
                {filteredTransactions.length}
              </Text>
            </View>
          </View>
          
          {/* Transactions Table */}
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableTitle}>
                MUAMALA WA {reportPeriod.toUpperCase()} ({filteredTransactions.length})
              </Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  resetTransactionForm();
                  setShowTransactionForm(true);
                }}
              >
                <Ionicons name="add-circle" size={18} color="#fff" />
                <Text style={styles.addButtonText}>Ongeza</Text>
              </TouchableOpacity>
            </View>
            
            {filteredTransactions.length > 0 ? (
              <>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>#</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 2 }]}>TAREHE</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 3 }]}>AINA</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 2 }]}>KIASI</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>VITENDO</Text>
                </View>
                
                {filteredTransactions.map((transaction, index) => (
                  <View key={transaction.id} style={[
                    styles.tableRow,
                    index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd
                  ]}>
                    <Text style={[styles.tableCell, { flex: 1 }]}>{index + 1}</Text>
                    <Text style={[styles.tableCell, { flex: 2 }]}>
                      {transaction.date.split('-').reverse().join('/')}
                    </Text>
                    <View style={[styles.tableCell, { flex: 3 }]}>
                      <Text style={styles.transactionCategory}>
                        {transaction.type === 'income' ? '📥 ' : '📤 '}{transaction.category}
                      </Text>
                      <Text style={styles.transactionSource}>
                        {transaction.memberName ? `${transaction.memberName.split(' ')[0]}` : transaction.reason}
                      </Text>
                    </View>
                    <Text style={[
                      styles.tableCell, 
                      { 
                        flex: 2,
                        color: transaction.type === 'income' ? '#4CAF50' : '#F44336',
                        fontWeight: 'bold'
                      }
                    ]}>
                      TSh {transaction.amount.toLocaleString()}
                    </Text>
                    <View style={[styles.tableCell, { flex: 1, flexDirection: 'row' }]}>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.editButton]}
                        onPress={() => handleEditTransaction(transaction.id)}
                      >
                        <Ionicons name="create-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.deleteButton]}
                        onPress={() => handleDeleteTransaction(transaction.id)}
                      >
                        <Ionicons name="trash-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            ) : (
              <View style={styles.emptyTable}>
                <Ionicons name="receipt-outline" size={40} color="#ccc" />
                <Text style={styles.emptyTableText}>
                  Hakuna muamala katika kipindi hiki. Bonyeza "Ongeza" kuongeza muamala mpya.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>
    );
  };

  const renderCategoriesTab = () => {
    const defaultIncomeCategories = incomeCategories.filter(c => c.isDefault);
    const customIncomeCategories = incomeCategories.filter(c => !c.isDefault);
    
    return (
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Expense Categories */}
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableTitle}>AINA ZA MATUMIZI ({expenseCategories.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  resetExpenseCategoryForm();
                  setShowExpenseCategoryForm(true);
                }}
              >
                <Ionicons name="add-circle" size={18} color="#fff" />
                <Text style={styles.addButtonText}>Ongeza</Text>
              </TouchableOpacity>
            </View>
            
            {expenseCategories.length > 0 ? (
              <>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>#</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 3 }]}>JINA</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 2 }]}>AINA</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>VITENDO</Text>
                </View>
                
                {expenseCategories.map((category, index) => (
                  <View key={category.id} style={[
                    styles.tableRow,
                    index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd
                  ]}>
                    <Text style={[styles.tableCell, { flex: 1 }]}>{index + 1}</Text>
                    <Text style={[styles.tableCell, { flex: 3 }]}>{category.name}</Text>
                    <View style={[styles.tableCell, { flex: 2 }]}>
                      <View style={[
                        styles.categoryBadge,
                        { backgroundColor: category.type === 'public' ? '#4CAF50' : '#FF9800' }
                      ]}>
                        <Text style={styles.categoryBadgeText}>
                          {category.type === 'public' ? 'Ya Umma' : 'Ya Kibinafsi'}
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.tableCell, { flex: 1, flexDirection: 'row' }]}>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.editButton]}
                        onPress={() => handleEditExpenseCategory(category.id)}
                      >
                        <Ionicons name="create-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.deleteButton]}
                        onPress={() => handleDeleteExpenseCategory(category.id)}
                      >
                        <Ionicons name="trash-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            ) : (
              <View style={styles.emptyTable}>
                <Ionicons name="pricetags-outline" size={40} color="#ccc" />
                <Text style={styles.emptyTableText}>
                  Hakuna aina za matumizi bado. Bonyeza "Ongeza" kuongeza aina mpya.
                </Text>
              </View>
            )}
          </View>
          
          {/* Default Income Categories */}
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableTitle}>AINA ZA MAPATO ZA KAWAIDA</Text>
            </View>
            
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.tableHeaderCell, { flex: 1 }]}>#</Text>
              <Text style={[styles.tableHeaderCell, { flex: 3 }]}>JINA</Text>
              <Text style={[styles.tableHeaderCell, { flex: 3 }]}>MGAWANYIKO</Text>
              <Text style={[styles.tableHeaderCell, { flex: 1 }]}>STATUS</Text>
            </View>
            
            {defaultIncomeCategories.map((category, index) => (
              <View key={category.id} style={[
                styles.tableRow,
                index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd
              ]}>
                <Text style={[styles.tableCell, { flex: 1 }]}>{index + 1}</Text>
                <Text style={[styles.tableCell, { flex: 3 }]}>{category.label}</Text>
                <View style={[styles.tableCell, { flex: 3 }]}>
                  <Text style={styles.allocationText}>
                    CTF: {category.ctfPercent}% | Kanisa: {category.localPercent}%
                  </Text>
                </View>
                <View style={[styles.tableCell, { flex: 1 }]}>
                  <View style={styles.defaultBadge}>
                    <Ionicons name="shield-checkmark" size={14} color="#4CAF50" />
                    <Text style={styles.defaultBadgeText}>Kawaida</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
          
          {/* Custom Income Categories */}
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableTitle}>AINA ZA MAPATO ZILIZOONGEWA ({customIncomeCategories.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  resetIncomeCategoryForm();
                  setShowIncomeCategoryForm(true);
                }}
              >
                <Ionicons name="add-circle" size={18} color="#fff" />
                <Text style={styles.addButtonText}>Ongeza</Text>
              </TouchableOpacity>
            </View>
            
            {customIncomeCategories.length > 0 ? (
              <>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>#</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 3 }]}>JINA</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 3 }]}>MGAWANYIKO</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>VITENDO</Text>
                </View>
                
                {customIncomeCategories.map((category, index) => (
                  <View key={category.id} style={[
                    styles.tableRow,
                    index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd
                  ]}>
                    <Text style={[styles.tableCell, { flex: 1 }]}>{index + 1}</Text>
                    <Text style={[styles.tableCell, { flex: 3 }]}>{category.label}</Text>
                    <View style={[styles.tableCell, { flex: 3 }]}>
                      <Text style={styles.allocationText}>
                        CTF: {category.ctfPercent}% | Kanisa: {category.localPercent}%
                      </Text>
                    </View>
                    <View style={[styles.tableCell, { flex: 1, flexDirection: 'row' }]}>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.editButton]}
                        onPress={() => handleEditIncomeCategory(category.id)}
                      >
                        <Ionicons name="create-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.deleteButton]}
                        onPress={() => handleDeleteIncomeCategory(category.id)}
                      >
                        <Ionicons name="trash-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            ) : (
              <View style={styles.emptyTable}>
                <Ionicons name="add-circle-outline" size={40} color="#ccc" />
                <Text style={styles.emptyTableText}>
                  Hakuna aina za mapato zilizoongezwa bado. Bonyeza "Ongeza" kuongeza aina mpya.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>
    );
  };

  const renderSourcesTab = () => {
    return (
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableTitle}>VYANZO VYA MAPATO ({sources.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  resetSourceForm();
                  setShowSourceForm(true);
                }}
              >
                <Ionicons name="add-circle" size={18} color="#fff" />
                <Text style={styles.addButtonText}>Ongeza</Text>
              </TouchableOpacity>
            </View>
            
            {sources.length > 0 ? (
              <>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>#</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 3 }]}>JINA</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 3 }]}>MAELEZO</Text>
                  <Text style={[styles.tableHeaderCell, { flex: 1 }]}>VITENDO</Text>
                </View>
                
                {sources.map((sourceItem, index) => (
                  <View key={sourceItem.id} style={[
                    styles.tableRow,
                    index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd
                  ]}>
                    <Text style={[styles.tableCell, { flex: 1 }]}>{index + 1}</Text>
                    <Text style={[styles.tableCell, { flex: 3 }]}>{sourceItem.name}</Text>
                    <Text style={[styles.tableCell, { flex: 3 }]}>
                      {sourceItem.description || 'Hakuna maelezo'}
                    </Text>
                    <View style={[styles.tableCell, { flex: 1, flexDirection: 'row' }]}>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.editButton]}
                        onPress={() => handleEditSource(sourceItem.id)}
                      >
                        <Ionicons name="create-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.iconButton, styles.deleteButton]}
                        onPress={() => handleDeleteSource(sourceItem.id)}
                      >
                        <Ionicons name="trash-outline" size={14} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            ) : (
              <View style={styles.emptyTable}>
                <Ionicons name="business-outline" size={40} color="#ccc" />
                <Text style={styles.emptyTableText}>
                  Hakuna vyanzo bado. Bonyeza "Ongeza" kuongeza chanzo kipya.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>
    );
  };

  // ========== MAIN RENDER ==========
  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Inapakua data...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.churchName}>KANISA LA WAADVENTISTA WA SABATO</Text>
          <Text style={styles.appSubtitle}>Mfumo wa Mhazini - Ng'ong'honah</Text>
        </View>
        
        <TouchableOpacity 
          style={styles.profileButton}
          onPress={() => setShowProfileDropdown(true)}
        >
          <View style={styles.profileAvatar}>
            <Text style={styles.profileInitials}>{getInitials(userProfile.fullName)}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Data Info */}
      <TouchableOpacity 
        style={styles.dataInfoButton}
        onPress={clearAllData}
      >
        <Text style={styles.dataInfoText}>
          washiriki: {members.length} | Muamala: {transactions.length} | Aina: {incomeCategories.length + expenseCategories.length} | Vyanzo: {sources.length}
        </Text>
      </TouchableOpacity>

      {/* Navigation Tabs */}
      <View style={styles.tabContainer}>
        {(['overview', 'members', 'transactions', 'categories', 'sources'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Ionicons 
              name={
                tab === 'overview' ? 'home' :
                tab === 'members' ? 'people' :
                tab === 'transactions' ? 'receipt' :
                tab === 'categories' ? 'pricetags' : 'business'
              } 
              size={14} 
              color={activeTab === tab ? '#fff' : '#666'} 
            />
            <Text style={[
              styles.tabButtonText,
              activeTab === tab && styles.tabButtonTextActive
            ]}>
              {tab === 'overview' ? 'Mfumo' : 
               tab === 'members' ? 'washiriki' : 
               tab === 'transactions' ? 'Muamala' :
               tab === 'categories' ? 'Aina' : 'Vyanzo'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtonsContainer}>
        <TouchableOpacity
          style={[styles.mainButton, styles.reportButton]}
          onPress={() => setShowReportModal(true)}
        >
          <Ionicons name="stats-chart" size={18} color="#fff" />
          <Text style={styles.mainButtonText}>Ripoti</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.mainButton, styles.addButton]}
          onPress={() => {
            resetTransactionForm();
            setShowTransactionForm(true);
          }}
        >
          <Ionicons name="add-circle" size={18} color="#fff" />
          <Text style={styles.mainButtonText}>Muamala</Text>
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      {activeTab === 'overview' && renderOverviewTab()}
      {activeTab === 'members' && renderMembersTab()}
      {activeTab === 'transactions' && renderTransactionsTab()}
      {activeTab === 'categories' && renderCategoriesTab()}
      {activeTab === 'sources' && renderSourcesTab()}

      {/* Modals */}
      {renderTransactionForm()}
      {renderMemberForm()}
      {renderExpenseCategoryForm()}
      {renderIncomeCategoryForm()}
      {renderSourceForm()}
      {renderReportModal()}
      {renderCalendar()}
      {renderConfirmation()}
      {renderSuccessMessage()}
      {renderProfileDropdown()}
      {renderProfileScreen()}
    </SafeAreaView>
  );
}

// ========== STYLES ==========
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
  },
  scrollContent: {
    padding: 10,
    paddingBottom: 20,
  },
  
  // Header Styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2E7D32',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  headerLeft: {
    flex: 1,
  },
  churchName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
  appSubtitle: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  profileButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  profileAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitials: {
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: 'bold',
  },
  dataInfoButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  dataInfoText: {
    fontSize: 9,
    color: 'white',
    textAlign: 'center',
  },
  
  // Tab Styles
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 5,
    paddingVertical: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    marginHorizontal: 2,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#2E7D32',
    borderRadius: 4,
  },
  tabButtonText: {
    color: '#666',
    fontSize: 10,
    fontWeight: '500',
    marginLeft: 4,
  },
  tabButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  
  // Action Buttons
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginVertical: 8,
    gap: 8,
  },
  mainButton: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  reportButton: {
    backgroundColor: '#FF9800',
  },
  addButton: {
    backgroundColor: '#2196F3',
  },
  mainButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  
  // Overview Styles
  quickStatsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  quickStatCard: {
    width: '48%',
    padding: 10,
    marginBottom: 8,
    alignItems: 'center',
    elevation: 1,
    borderRadius: 6,
  },
  quickStatLabel: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    marginBottom: 4,
  },
  quickStatValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
  },
  
  sectionContainer: {
    backgroundColor: 'white',
    marginBottom: 12,
    padding: 12,
    borderRadius: 6,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  viewAllButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#E3F2FD',
    borderRadius: 4,
  },
  viewAllButtonText: {
    color: '#1976D2',
    fontSize: 10,
    fontWeight: 'bold',
  },
  
  transactionItem: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'center',
  },
  transactionItemEven: {
    backgroundColor: '#f9f9f9',
  },
  transactionItemOdd: {
    backgroundColor: 'white',
  },
  transactionIcon: {
    marginRight: 8,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionCategory: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 9,
    color: '#666',
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
  transactionAmountText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  transactionSource: {
    fontSize: 9,
    color: '#666',
    marginTop: 2,
  },
  
  contributorItem: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'center',
  },
  contributorItemEven: {
    backgroundColor: '#f9f9f9',
  },
  contributorItemOdd: {
    backgroundColor: 'white',
  },
  contributorRank: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  contributorRankText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  contributorInfo: {
    flex: 1,
  },
  contributorName: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  contributorContact: {
    fontSize: 9,
    color: '#666',
  },
  contributorAmount: {
    alignItems: 'flex-end',
  },
  contributorAmountText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  
  emptyState: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  
  // Table Styles
  tableContainer: {
    backgroundColor: 'white',
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 1,
    borderRadius: 6,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },
  tableTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addButtonText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#2E7D32',
    minHeight: 30,
    alignItems: 'center',
  },
  tableHeaderCell: {
    paddingHorizontal: 6,
    paddingVertical: 6,
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    minHeight: 30,
    alignItems: 'center',
  },
  tableRowEven: {
    backgroundColor: '#f9f9f9',
  },
  tableRowOdd: {
    backgroundColor: 'white',
  },
  tableCell: {
    paddingHorizontal: 6,
    paddingVertical: 6,
    fontSize: 9,
    textAlign: 'center',
  },
  iconButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
  },
  editButton: {
    backgroundColor: '#FFC107',
  },
  deleteButton: {
    backgroundColor: '#F44336',
  },
  emptyTable: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTableText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  
  // Category Badges
  categoryBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  categoryBadgeText: {
    color: 'white',
    fontSize: 8,
    fontWeight: 'bold',
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  defaultBadgeText: {
    fontSize: 8,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  allocationText: {
    fontSize: 8,
    color: '#666',
  },
  
  // Period Selector
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 8,
  },
  periodButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginHorizontal: 4,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
  },
  periodButtonActive: {
    backgroundColor: '#2196F3',
  },
  periodButtonText: {
    color: '#666',
    fontSize: 10,
    fontWeight: '500',
  },
  periodButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  
  // Summary Container
  summaryContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 6,
    marginBottom: 8,
    elevation: 1,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 10,
    color: '#666',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  
  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContentContainer: {
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
  },
  modalScrollView: {
    width: '100%',
  },
  modalScrollContent: {
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  
  typeContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  typeButtonActive: {
    backgroundColor: '#2196F3',
  },
  typeButtonText: {
    color: '#666',
    fontSize: 12,
    fontWeight: 'bold',
  },
  typeButtonTextActive: {
    color: 'white',
  },
  
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    marginBottom: 6,
    color: '#333',
    fontSize: 12,
    fontWeight: '500',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    borderRadius: 6,
    backgroundColor: 'white',
  },
  textArea: {
    height: 60,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    backgroundColor: 'white',
    overflow: 'hidden',
  },
  picker: {
    height: 40,
    fontSize: 14,
  },
  dateButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: 'white',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateButtonText: {
    color: '#333',
    fontSize: 14,
  },
  
  allocationPreview: {
    backgroundColor: '#E8F5E9',
    padding: 12,
    marginBottom: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#c8e6c9',
  },
  allocationTitle: {
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#2E7D32',
    fontSize: 12,
  },
  allocationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  allocationLabel: {
    color: '#333',
    fontSize: 11,
  },
  allocationValue: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  allocationPercent: {
    fontSize: 9,
    color: '#666',
  },
  
  validationContainer: {
    backgroundColor: '#FFF3E0',
    padding: 10,
    borderRadius: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFB74D',
  },
  validationText: {
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  
  modalActions: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 12,
    fontWeight: 'bold',
  },
  submitButton: {
    backgroundColor: '#4CAF50',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  
  // Calendar Styles
  calendarContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  calendarContent: {
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
  },
  calendarCloseButton: {
    padding: 12,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#f8f8f8',
  },
  calendarCloseText: {
    color: '#2196F3',
    fontSize: 12,
    fontWeight: 'bold',
  },
  
  // Confirmation Modal
  confirmationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  confirmationContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmationIcon: {
    marginBottom: 12,
  },
  confirmationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  confirmationMessage: {
    fontSize: 12,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 18,
  },
  confirmationButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  confirmationButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  confirmButton: {
    backgroundColor: '#4CAF50',
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  
  // Success Message
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  successContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 180,
  },
  successIconContainer: {
    marginBottom: 12,
  },
  successText: {
    fontSize: 14,
    color: '#333',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  
  // Profile Dropdown
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 50,
    paddingRight: 8,
  },
  dropdownContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    width: 240,
    elevation: 3,
  },
  dropdownContent: {
    padding: 12,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 10,
  },
  profileName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 10,
    color: '#666',
    marginBottom: 2,
  },
  profileRole: {
    fontSize: 9,
    color: '#2E7D32',
    fontWeight: '600',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  menuItemText: {
    fontSize: 12,
    color: '#333',
    marginLeft: 10,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 6,
  },
  logoutMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  logoutMenuItemText: {
    fontSize: 12,
    color: '#D32F2F',
    marginLeft: 10,
    fontWeight: '600',
    flex: 1,
  },
  
  // Profile Screen
  profileModalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  profileScreenContent: {
    flex: 1,
  },
  profileScreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
  },
  backButton: {
    padding: 6,
  },
  profileScreenTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  profileScrollView: {
    flex: 1,
  },
  profileForm: {
    padding: 16,
  },
  formGroup: {
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    fontWeight: '500',
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    backgroundColor: 'white',
  },
  profileActions: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 8,
    gap: 10,
  },
  profileButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  
  // Report Modal
  reportModalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  reportScreenContent: {
    flex: 1,
  },
  reportScreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
  },
  reportScreenTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 6,
  },
  reportScrollView: {
    flex: 1,
    padding: 12,
  },
  reportPeriodContainer: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  reportPeriodButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginHorizontal: 4,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
  },
  reportPeriodButtonActive: {
    backgroundColor: '#2196F3',
  },
  reportPeriodText: {
    color: '#666',
    fontSize: 10,
    fontWeight: '500',
  },
  reportPeriodTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  reportSummaryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  reportSummaryCard: {
    width: '48%',
    padding: 10,
    marginBottom: 8,
    borderRadius: 6,
    elevation: 1,
  },
  reportSummaryLabel: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 4,
  },
  reportSummaryValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
  reportSection: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 6,
    marginBottom: 12,
    elevation: 1,
  },
  reportSectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  distributionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  distributionLabel: {
    fontSize: 12,
    color: '#333',
  },
  distributionValue: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  categoryItem: {
    marginBottom: 8,
  },
  categoryInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  categoryName: {
    fontSize: 11,
    color: '#333',
  },
  categoryAmount: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#333',
  },
  categoryBarContainer: {
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  categoryBar: {
    height: '100%',
    borderRadius: 3,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  exportSection: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 6,
    marginBottom: 20,
    elevation: 1,
  },
  exportTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  exportButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  exportButton: {
    alignItems: 'center',
    padding: 8,
  },
  exportButtonText: {
    fontSize: 10,
    color: '#333',
    marginTop: 4,
  },
});