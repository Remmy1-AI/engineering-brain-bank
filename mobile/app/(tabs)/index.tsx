import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Field,
  LetterMark,
  ListRow,
  SectionHeader,
  TypeDot,
} from '@/components/ui';
import { Brand } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useCatalog } from '@/context/CatalogContext';

const SCREEN_H = Dimensions.get('window').height;
/** Sticky top color slab — 22% of screen height */
const HERO_H = Math.round(SCREEN_H * 0.22);
const SEARCH_H = 48;
const SEARCH_OVERLAP = SEARCH_H / 2;

function greetingForHour(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function displayName(
  isSignedIn: boolean,
  phone?: string | null,
  fullName?: string | null,
  email?: string | null
) {
  if (!isSignedIn) return 'there';
  const first = (fullName || '').trim().split(/\s+/)[0];
  if (first) return first;
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length >= 4) return `…${digits.slice(-4)}`;
    return phone;
  }
  if (email) return email.split('@')[0] || email;
  return 'there';
}

function initialsFrom(
  isSignedIn: boolean,
  phone?: string | null,
  fullName?: string | null,
  email?: string | null
) {
  if (!isSignedIn) return '?';
  const parts = (fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length) return parts.slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  const digits = (phone || '').replace(/\D/g, '');
  if (digits) return digits.slice(-2);
  const local = (email || '').trim();
  return local.slice(0, 2).toUpperCase() || 'BB';
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { isSignedIn, user } = useAuth();
  const {
    courses,
    departments,
    searchCatalog,
    getCourse,
    getMaterial,
    recentlyAdded,
    trending,
  } = useCatalog();
  const [query, setQuery] = useState('');

  const results = useMemo(() => searchCatalog(query), [query, searchCatalog]);
  const greeting = greetingForHour(new Date().getHours());
  const name = displayName(isSignedIn, user?.phone, user?.name, user?.email);
  const continueMaterial =
    (isSignedIn && recentlyAdded[0]) || getMaterial('m2') || recentlyAdded[0];
  const continueCourse = continueMaterial
    ? getCourse(continueMaterial.courseId)
    : null;

  const trendingMaterials = trending;

  // Clear status bar / notch; content itself is bottom-aligned toward the search
  const heroPadTop = Math.max(insets.top, 12);
  // Sticky block = hero + overlapping search; only carousel/trending scroll under
  const stickyBottom = HERO_H + SEARCH_OVERLAP;
  const contentPadTop = stickyBottom + 12;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: contentPadTop, paddingBottom: 100 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never">
        {query.trim() ? (
          <View>
            <SectionHeader title="Search results" />
            {results.courses.length === 0 && results.materials.length === 0 ? (
              <Text style={styles.emptySearch}>No matches.</Text>
            ) : null}
            {results.courses.map((c) => (
              <ListRow
                key={c.id}
                title={`${c.code} · ${c.name}`}
                subtitle={departments.find((d) => d.id === c.department)?.name}
                leading={<LetterMark letters={c.code.replace(/\s/g, '').slice(0, 3)} />}
                onPress={() => router.push(`/browse/course/${c.id}`)}
              />
            ))}
            {results.materials.map((m) => (
              <ListRow
                key={m.id}
                title={m.title}
                subtitle={`${m.course_code} · ${m.topic}`}
                leading={<TypeDot type={m.type} />}
                onPress={() => router.push(`/material/${m.id}`)}
              />
            ))}
          </View>
        ) : (
          <>
            <SectionHeader
              title="Courses"
              action={
                <Text style={styles.seeAll} onPress={() => router.push('/(tabs)/browse')}>
                  See all
                </Text>
              }
            />
            <ScrollView
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.courseRow}
              style={styles.courseScroll}>
              {courses.slice(0, 8).map((c) => {
                const dept = departments.find((d) => d.id === c.department);
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => router.push(`/browse/course/${c.id}`)}
                    style={({ pressed }) => [
                      styles.courseCard,
                      pressed && { opacity: 0.9 },
                    ]}>
                    <LetterMark letters={c.code.replace(/\s/g, '').slice(0, 3)} />
                    <Text style={styles.courseCode}>{c.code}</Text>
                    <Text style={styles.courseName} numberOfLines={2}>
                      {c.name}
                    </Text>
                    <Text style={styles.courseMeta} numberOfLines={1}>
                      {dept?.short ?? c.department} · L{c.level}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <SectionHeader title="Trending" />
            <Text style={styles.feedHint}>
              Learning materials people are reading and opening
            </Text>
            {trendingMaterials.map((row) => (
              <ListRow
                key={row.id}
                title={row.material.title}
                subtitle={`${row.material.course_code} · ${row.material.topic}`}
                meta={`${row.material.downloads} opens · ${row.when}`}
                leading={<TypeDot type={row.material.type} />}
                onPress={() => router.push(`/material/${row.material.id}`)}
              />
            ))}
          </>
        )}
      </ScrollView>

      {/* Sticky hero + search — carousel/trending scroll under this block */}
      <View pointerEvents="box-none" style={styles.stickyBlock}>
        <View style={[styles.hero, { height: HERO_H, paddingTop: heroPadTop }]}>
          <View style={styles.heroRow} pointerEvents="box-none">
            <View style={styles.heroLeft}>
              <Text style={styles.greeting}>{greeting}</Text>
              <Text style={styles.heroName} numberOfLines={1}>
                {name}
              </Text>
              <Pressable
                onPress={() => {
                  if (isSignedIn && continueMaterial) {
                    router.push(`/material/${continueMaterial.id}`);
                  } else {
                    router.push('/(tabs)/browse');
                  }
                }}
                style={({ pressed }) => [
                  styles.heroBtn,
                  pressed && { opacity: 0.88 },
                ]}>
                <Text style={styles.heroBtnText}>
                  {isSignedIn && continueCourse
                    ? `Continue · ${continueCourse.code}`
                    : 'Browse courses'}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              accessibilityLabel="Profile"
              style={({ pressed }) => [styles.avatar, pressed && { opacity: 0.85 }]}>
              <Text style={styles.avatarText}>
                {initialsFrom(isSignedIn, user?.phone, user?.name, user?.email)}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Half on blue slab, half on paper — sticky with hero */}
        <View style={[styles.searchWrap, { top: HERO_H - SEARCH_OVERLAP }]}>
          <Field
            value={query}
            onChangeText={setQuery}
            placeholder="Search courses or materials…"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.searchField}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Brand.bg,
  },
  stickyBlock: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 12,
  },
  hero: {
    backgroundColor: Brand.heroBg,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 20,
    // Keep greeting/CTA just above the sticky search (half of which sits on the slab)
    paddingBottom: SEARCH_OVERLAP + 4,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  searchWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 21,
  },
  heroRow: {
    flex: 1,
    flexDirection: 'row',
    // Sit greeting / CTA / avatar near the search, not under the status bar
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 16,
  },
  heroLeft: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  greeting: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Brand.textMutedOnDark,
  },
  heroName: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 24,
    color: Brand.textOnDark,
    letterSpacing: -0.4,
    marginTop: 1,
    marginBottom: 8,
  },
  heroBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Brand.accent,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  heroBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: Brand.accentInk,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,184,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  avatarText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: Brand.textOnDark,
  },
  searchField: {
    height: SEARCH_H,
    borderRadius: 14,
    shadowColor: '#1A1A1A',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  scroll: {
    flex: 1,
    backgroundColor: Brand.bg,
    zIndex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  courseScroll: {
    marginHorizontal: -20,
  },
  courseRow: {
    paddingHorizontal: 20,
    gap: 12,
    paddingVertical: 4,
  },
  courseCard: {
    width: 148,
    backgroundColor: Brand.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 14,
    gap: 8,
  },
  courseCode: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: Brand.accent,
    marginTop: 4,
  },
  courseName: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Brand.text,
    lineHeight: 20,
  },
  courseMeta: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Brand.textDim,
  },
  seeAll: {
    fontFamily: 'DMSans_500Medium',
    color: Brand.accent,
    fontSize: 13,
  },
  feedHint: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Brand.textDim,
    marginBottom: 4,
  },
  emptySearch: {
    fontFamily: 'DMSans_400Regular',
    color: Brand.textDim,
    marginTop: 8,
  },
});
