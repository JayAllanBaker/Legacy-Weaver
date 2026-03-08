import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { api } from '../api/client';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'> & {
  onLogout: () => void;
};

const WEEKS = [
  { id: 1, title: 'Early Childhood', description: 'Your earliest memories and family life' },
  { id: 2, title: 'Growing Up', description: 'School years and childhood friendships' },
  { id: 3, title: 'Teen Years', description: 'High school, first jobs, and coming of age' },
  { id: 4, title: 'Young Adulthood', description: 'College, career beginnings, and independence' },
  { id: 5, title: 'Love & Family', description: 'Relationships, marriage, and starting a family' },
  { id: 6, title: 'Career Journey', description: 'Professional life and accomplishments' },
  { id: 7, title: 'Parenting', description: 'Raising children and family memories' },
  { id: 8, title: 'Life Lessons', description: 'Wisdom and advice for future generations' },
  { id: 9, title: 'Challenges', description: 'Hardships faced and how you overcame them' },
  { id: 10, title: 'Celebrations', description: 'Joy, achievements, and proud moments' },
  { id: 11, title: 'Faith & Values', description: 'Beliefs, spirituality, and core values' },
  { id: 12, title: 'Legacy & Hope', description: 'Your hopes and dreams for the future' },
];

export default function DashboardScreen({ navigation, onLogout }: Props) {
  const [weekProgress, setWeekProgress] = useState<Record<number, boolean>>({});
  const [profile, setProfile] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [progressResult, profileResult] = await Promise.all([
      api.getWeekProgress(),
      api.getProfile(),
    ]);

    if (progressResult.data) {
      const progressMap: Record<number, boolean> = {};
      progressResult.data.forEach((p: any) => {
        progressMap[p.weekId] = p.isCompleted;
      });
      setWeekProgress(progressMap);
    }

    if (profileResult.data) {
      setProfile(profileResult.data);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const completedCount = Object.values(weekProgress).filter(Boolean).length;
  const progressPercent = Math.round((completedCount / 12) * 100);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            Hello, {profile?.firstName || 'there'}
          </Text>
          <Text style={styles.subGreeting}>Continue your journey</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Entries')}
          >
            <Text style={styles.settingsIcon}>📖</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Export')}
          >
            <Text style={styles.settingsIcon}>📤</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.progressCard}>
        <Text style={styles.progressTitle}>Your Progress</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {completedCount} of 12 chapters completed
        </Text>
      </View>

      <ScrollView
        style={styles.weeksList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {WEEKS.map((week, index) => {
          const isCompleted = weekProgress[week.id];
          const isLocked = index > 0 && !weekProgress[WEEKS[index - 1].id];

          return (
            <TouchableOpacity
              key={week.id}
              style={[
                styles.weekCard,
                isCompleted && styles.weekCardCompleted,
                isLocked && styles.weekCardLocked,
              ]}
              onPress={() => !isLocked && navigation.navigate('Session', { weekId: week.id })}
              disabled={isLocked}
            >
              <View style={styles.weekNumber}>
                <Text style={styles.weekNumberText}>
                  {isCompleted ? '✓' : week.id}
                </Text>
              </View>
              <View style={styles.weekContent}>
                <Text style={[styles.weekTitle, isLocked && styles.lockedText]}>
                  {week.title}
                </Text>
                <Text style={[styles.weekDescription, isLocked && styles.lockedText]}>
                  {week.description}
                </Text>
              </View>
              {isLocked && <Text style={styles.lockIcon}>🔒</Text>}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  subGreeting: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 4,
  },
  settingsButton: {
    padding: 8,
  },
  settingsIcon: {
    fontSize: 24,
  },
  progressCard: {
    margin: 20,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#eee',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#8B4513',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  weeksList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  weekCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  weekCardCompleted: {
    backgroundColor: 'rgba(139, 69, 19, 0.05)',
    borderWidth: 1,
    borderColor: '#8B4513',
  },
  weekCardLocked: {
    opacity: 0.5,
  },
  weekNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8B4513',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  weekNumberText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  weekContent: {
    flex: 1,
  },
  weekTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  weekDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  lockedText: {
    color: '#999',
  },
  lockIcon: {
    fontSize: 18,
  },
  logoutButton: {
    padding: 16,
    alignItems: 'center',
    marginVertical: 20,
  },
  logoutText: {
    color: '#999',
    fontSize: 16,
  },
});
