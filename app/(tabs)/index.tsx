import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import ManageExpense from '../../screens/ManageExpense';
import RecentExpenses from '../../screens/RecentExpenses';
import AllExpenses from '../../screens/AllExpenses';
import { GlobalStyles } from '../../constants/styles';
import IconButton from '../../components/ui/IconButton';
import ExpensesContextProvider from '../../store/expenses-context';
import {
  setupNotificationsAsync,
  scheduleDailyReminderAsync,
} from '../../util/notifications';

const Stack = createNativeStackNavigator();
const BottomTabs = createBottomTabNavigator();

function ExpensesOverview() {
  return (
    <BottomTabs.Navigator
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: GlobalStyles.colors.primary500 },
        headerTintColor: 'white',
        tabBarStyle: { backgroundColor: GlobalStyles.colors.primary500 },
        tabBarActiveTintColor: GlobalStyles.colors.accent500,
        headerRight: ({ tintColor }) => (
          <IconButton
            icon="add"
            size={24}
            color={tintColor}
            onPress={() => {
              navigation.navigate('ManageExpense');
            }}
          />
        ),
      })}
    >
      <BottomTabs.Screen
        name="RecentExpenses"
        component={RecentExpenses}
        options={{
          title: 'Recent Expenses',
          tabBarLabel: 'Recent',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="hourglass" size={size} color={color} />
          ),
        }}
      />
      <BottomTabs.Screen
        name="AllExpenses"
        component={AllExpenses}
        options={{
          title: 'All Expenses',
          tabBarLabel: 'All Expenses',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={size} color={color} />
          ),
        }}
      />
    </BottomTabs.Navigator>
  );
}

export default function App() {
  // Runs once on app start: asks for notification permission (and creates the
  // Android channel), then schedules the daily 8 PM "log your expenses"
  // reminder. The reminder is only scheduled if permission was granted.
  useEffect(() => {
    async function initNotifications() {
      try {
        const granted = await setupNotificationsAsync();
        if (granted) {
          await scheduleDailyReminderAsync();
        }
      } catch (error) {
        console.warn('Could not set up notifications:', error);
      }
    }

    initNotifications();
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <ExpensesContextProvider>
          <Stack.Navigator
            screenOptions={{
              headerStyle: { backgroundColor: GlobalStyles.colors.primary500 },
              headerTintColor: 'white',
            }}
          >
            <Stack.Screen
              name="ExpensesOverview"
              component={ExpensesOverview}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ManageExpense"
              component={ManageExpense}
              options={{
                presentation: 'modal',
              }}
            />
          </Stack.Navigator>
      </ExpensesContextProvider>
    </>
  );
}
