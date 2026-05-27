import React from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useColorScheme } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import CalculatorScreen from '../screens/CalculatorScreen';
import CashbookScreen from '../screens/CashbookScreen';
import AddCashEntryScreen from '../screens/AddCashEntryScreen';
import AddContactsScreen from '../screens/AddContactsScreen';
import ShopListScreen from '../screens/ShopListScreen';
import ShopDetailsScreen from '../screens/ShopDetailsScreen';
import ReportsScreen from '../screens/ReportsScreen';
import CalculatorHistoryScreen from '../screens/CalculatorHistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import OrdersScreen from '../screens/OrdersScreen';
import AddOrderScreen from '../screens/AddOrderScreen';
import EditOrderScreen from '../screens/EditOrderScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const isDark = useColorScheme() === 'dark';

  return (
    <NavigationContainer theme={isDark ? DarkTheme : DefaultTheme}>
      <Stack.Navigator
        initialRouteName="Calculator"
        screenOptions={{
          headerShown: true,
          headerTitleStyle: {
            fontWeight: '800',
          },
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: 'BizTally' }}
        />
        <Stack.Screen
          name="Orders"
          component={OrdersScreen}
          options={{ title: 'Orders' }}
        />
        <Stack.Screen
          name="AddOrder"
          component={AddOrderScreen}
          options={{ title: 'Add Order' }}
        />
        <Stack.Screen
          name="EditOrder"
          component={EditOrderScreen}
          options={{ title: 'Edit Order' }}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Settings' }}
        />
        <Stack.Screen
          name="Calculator"
          component={CalculatorScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CalculatorHistory"
          component={CalculatorHistoryScreen}
          options={{ title: 'Calculator History' }}
        />
        <Stack.Screen
          name="Cashbook"
          component={CashbookScreen}
          options={{ title: 'Cashbook' }}
        />
        <Stack.Screen
          name="AddCashEntry"
          component={AddCashEntryScreen}
          options={{ title: 'Add Entry' }}
        />
        <Stack.Screen
          name="AddContacts"
          component={AddContactsScreen}
          options={{ title: 'Select / Add Contact' }}
        />
        <Stack.Screen
          name="ShopList"
          component={ShopListScreen}
          options={{ title: 'Shops' }}
        />
        <Stack.Screen
          name="ShopDetails"
          component={ShopDetailsScreen}
          options={{ title: 'Shop Details' }}
        />
        <Stack.Screen
          name="Reports"
          component={ReportsScreen}
          options={{ title: 'Reports' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}