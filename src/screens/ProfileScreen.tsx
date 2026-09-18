import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, TextField } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { useAppStore } from '../store/useAppStore';
import type { ProfileStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Profile'>;

const NavRow: React.FC<{ label: string; caption?: string; onPress: () => void }> = ({ label, caption, onPress }) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.navRow, { paddingVertical: spacing.md, opacity: pressed ? 0.7 : 1 }]}
    >
      <View>
        <Text style={{ color: colors.textPrimary, fontSize: typography.bodyLarge.fontSize }}>{label}</Text>
        {caption ? (
          <Text style={{ color: colors.textTertiary, fontSize: typography.caption.fontSize, marginTop: 2 }}>{caption}</Text>
        ) : null}
      </View>
      <Text style={{ color: colors.textTertiary, fontSize: 20 }}>{'›'}</Text>
    </Pressable>
  );
};

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing, typography, radii } = useTheme();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [age, setAge] = useState(user?.age ? String(user.age) : '');
  const [heightCm, setHeightCm] = useState(user?.heightCm ? String(user.heightCm) : '');
  const [weightKg, setWeightKg] = useState(user?.weightKg ? String(user.weightKg) : '');

  const startEditing = () => {
    setName(user?.name ?? '');
    setAge(user?.age ? String(user.age) : '');
    setHeightCm(user?.heightCm ? String(user.heightCm) : '');
    setWeightKg(user?.weightKg ? String(user.weightKg) : '');
    setEditing(true);
  };

  const onSave = async () => {
    if (!user) {return;}
    const parsedAge = age.trim() ? parseInt(age, 10) : undefined;
    const parsedHeight = heightCm.trim() ? parseFloat(heightCm) : undefined;
    const parsedWeight = weightKg.trim() ? parseFloat(weightKg) : undefined;
    await setUser({
      ...user,
      name: name.trim() || user.name,
      age: parsedAge && !Number.isNaN(parsedAge) ? parsedAge : undefined,
      heightCm: parsedHeight && !Number.isNaN(parsedHeight) ? parsedHeight : undefined,
      weightKg: parsedWeight && !Number.isNaN(parsedWeight) ? parsedWeight : undefined,
    });
    setEditing(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Text style={{ color: colors.textPrimary, fontSize: typography.h1.fontSize, fontWeight: typography.h1.fontWeight, marginBottom: spacing.lg }}>
          Profile
        </Text>

        <Card>
          {editing ? (
            <View>
              <TextField label="Name" value={name} onChangeText={setName} placeholder="Your name" />
              <View style={{ flexDirection: 'row' }}>
                <View style={{ flex: 1 }}>
                  <TextField label="Age" value={age} onChangeText={setAge} placeholder="—" keyboardType="number-pad" maxLength={3} />
                </View>
                <View style={{ width: spacing.sm }} />
                <View style={{ flex: 1 }}>
                  <TextField label="Height cm" value={heightCm} onChangeText={setHeightCm} placeholder="—" keyboardType="decimal-pad" maxLength={5} />
                </View>
              </View>
              <TextField label="Weight kg" value={weightKg} onChangeText={setWeightKg} placeholder="—" keyboardType="decimal-pad" maxLength={5} />
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
                <View style={{ flex: 1 }}>
                  <Button title="Cancel" variant="secondary" onPress={() => setEditing(false)} fullWidth />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Save" onPress={onSave} fullWidth />
                </View>
              </View>
            </View>
          ) : (
            <View>
              <View style={styles.summaryRow}>
                <View style={[styles.avatar, { backgroundColor: colors.accent, borderRadius: radii.pill }]}>
                  <Text style={{ color: '#FFFFFF', fontSize: typography.h2.fontSize, fontWeight: '700' }}>
                    {(user?.name?.trim()?.[0] ?? '?').toUpperCase()}
                  </Text>
                </View>
                <View style={{ marginLeft: spacing.md, flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight }}>
                    {user?.name?.trim() || 'Add your name'}
                  </Text>
                  <Text style={{ color: colors.textTertiary, fontSize: typography.caption.fontSize, marginTop: 2 }}>
                    {[user?.age ? `${user.age} yrs` : null, user?.heightCm ? `${user.heightCm} cm` : null, user?.weightKg ? `${user.weightKg} kg` : null]
                      .filter(Boolean)
                      .join(' · ') || 'No details added yet'}
                  </Text>
                </View>
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button title="Edit Profile" variant="secondary" onPress={startEditing} fullWidth />
              </View>
            </View>
          )}
        </Card>

        <Card style={{ marginTop: spacing.lg, paddingVertical: 0 }}>
          <NavRow label="Daily Goal" onPress={() => navigation.navigate('Goals')} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <NavRow label="Streak" onPress={() => navigation.navigate('Streak')} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <NavRow label="Connected Health" onPress={() => navigation.navigate('ConnectedHealth')} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <NavRow label="Settings" onPress={() => navigation.navigate('Settings')} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});

export default ProfileScreen;
