import React from 'react';
import { Text } from 'react-native';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { EntriesProvider } from '../src/context/EntriesContext';
import { colors, fontSize } from '../src/theme';

export default function RootLayout() {
  return (
    <EntriesProvider>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTitleStyle: {
            fontSize: fontSize.lg,
            fontWeight: '600',
            color: colors.text,
          },
          tabBarStyle: {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textTertiary,
          tabBarLabelStyle: { fontSize: fontSize.xs },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Record',
            tabBarLabel: 'Record',
            tabBarIcon: ({ color }) => (
              <TabIcon label="●" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="entries"
          options={{
            title: 'Journal',
            headerShown: false,
            tabBarLabel: 'Journal',
            tabBarIcon: ({ color }) => (
              <TabIcon label="☰" color={color} />
            ),
          }}
        />
      </Tabs>
    </EntriesProvider>
  );
}

function TabIcon({ label, color }: { label: string; color: string }) {
  return <Text style={{ fontSize: 20, color }}>{label}</Text>;
}
