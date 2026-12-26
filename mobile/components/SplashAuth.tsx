import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field } from '@/components/ui';
import { Brand } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useCatalog } from '@/context/CatalogContext';

export type SplashAuthPhase = 'land' | 'email' | 'otp' | 'profile';

type Props = {
  initialPhase?: SplashAuthPhase;
  skipLand?: boolean;
  onFinished: () => void;
};

const RESEND_SECONDS = 60;

/**
 * Splash → auth gate.
 * Email OTP or Google for both new and returning students.
 */
export function SplashAuth({
  initialPhase = 'land',
  skipLand = false,
  onFinished,
}: Props) {
  const insets = useSafeAreaInsets();
  const {
    requestEmailOtp,
    verifyEmailOtp,
    supabaseConfigured,
    completeSignIn,
    signInWithGoogle,
    googleConfigured,
    user,
    needsProfileSetup,
  } = useAuth();
  const { departments } = useCatalog();

  const [phase, setPhase] = useState<SplashAuthPhase>(
    skipLand ? (initialPhase === 'land' ? 'email' : initialPhase) : 'land'
  );
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [programmeId, setProgrammeId] = useState('mechanical');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (needsProfileSetup) {
      setPhase('profile');
      if (user?.name) setName(user.name);
    }
  }, [needsProfileSetup, user?.name]);

  useEffect(() => {
    if (!departments.some((d) => d.id === programmeId) && departments[0]) {
      setProgrammeId(departments.find((d) => d.id !== 'general')?.id ?? departments[0].id);
    }
  }, [departments, programmeId]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const creditOpacity = useSharedValue(skipLand ? 0.55 : 1);

  useEffect(() => {
    if (skipLand) return;
    const next = initialPhase !== 'land' ? initialPhase : 'email';
    const delay = initialPhase !== 'land' ? 900 : 1400;
    const t = setTimeout(() => {
      setPhase(next);
      creditOpacity.value = withTiming(0.55, { duration: 400 });
    }, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const creditStyle = useAnimatedStyle(() => ({
    opacity: creditOpacity.value,
  }));

  async function sendCode() {
    setError(null);
    setBusy(true);
    const res = await requestEmailOtp(email);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setCode('');
    setPhase('otp');
    setResendIn(RESEND_SECONDS);
  }

  async function onVerify() {
    setError(null);
    setBusy(true);
    const res = await verifyEmailOtp(email, code);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    // Profile step is driven by needsProfileSetup after the session lands.
  }

  async function onGoogle() {
    setError(null);
    setBusy(true);
    const res = await signInWithGoogle();
    setBusy(false);
    if (!res.ok) {
      if (!res.cancelled) setError(res.error);
      return;
    }
  }

  async function onSaveProfile() {
    if (!name.trim()) {
      setError('Enter your name to continue.');
      return;
    }
    setError(null);
    setBusy(true);
    const programme = departments.find((d) => d.id === programmeId)?.name;
    await completeSignIn({
      name: name.trim(),
      programme,
    });
    setBusy(false);
    onFinished();
  }

  const showForm = phase !== 'land';
  const titleSize = phase === 'land' ? 40 : 28;

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: Math.max(insets.bottom, 24),
        },
      ]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <View style={styles.stack}>
          <View style={styles.brandBlock}>
            <Text style={styles.parent}>{Brand.parentBrand}</Text>
            <Text style={[styles.name, { fontSize: titleSize }]}>{Brand.appName}</Text>
          </View>

          {showForm ? (
            <Animated.View entering={FadeIn.duration(280)} style={styles.form}>
              {phase === 'profile' ? (
                <>
                  <Text style={styles.screenTitle}>Your profile</Text>
                  <Field
                    value={name}
                    onChangeText={setName}
                    placeholder="Your name"
                    autoCapitalize="words"
                    accessibilityLabel="Your name"
                  />
                  <View style={[styles.programmeList, { marginTop: 12 }]}>
                    {departments
                      .filter((d) => d.id !== 'general')
                      .map((d) => {
                        const active = d.id === programmeId;
                        return (
                          <Pressable
                            key={d.id}
                            onPress={() => setProgrammeId(d.id)}
                            accessibilityRole="button"
                            accessibilityLabel={d.name}
                            style={[
                              styles.programmeChip,
                              active && styles.programmeChipActive,
                            ]}>
                            <Text
                              style={[
                                styles.programmeChipText,
                                active && styles.programmeChipTextActive,
                              ]}>
                              {d.short}
                            </Text>
                          </Pressable>
                        );
                      })}
                  </View>
                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                  <View style={{ marginTop: 16 }}>
                    <Pressable
                      onPress={onSaveProfile}
                      disabled={busy}
                      style={({ pressed }) => [
                        styles.blackBtn,
                        pressed && styles.blackBtnPressed,
                        busy && { opacity: 0.5 },
                      ]}>
                      <Text style={styles.blackBtnText}>
                        {busy ? 'Saving…' : 'Continue'}
                      </Text>
                    </Pressable>
                  </View>
                </>
              ) : phase === 'otp' ? (
                <>
                  <Text style={styles.screenTitle}>Enter code</Text>
                  <Text style={styles.sentTo}>
                    Sent to {email.trim().toLowerCase()}
                  </Text>
                  <Field
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                    placeholder={supabaseConfigured ? '6-digit code' : '123456'}
                    maxLength={6}
                    autoComplete="one-time-code"
                    accessibilityLabel="6-digit code"
                  />
                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                  <View style={{ marginTop: 16 }}>
                    <Pressable
                      onPress={onVerify}
                      disabled={busy}
                      style={({ pressed }) => [
                        styles.blackBtn,
                        pressed && styles.blackBtnPressed,
                        busy && { opacity: 0.5 },
                      ]}>
                      <Text style={styles.blackBtnText}>
                        {busy ? 'Checking…' : 'Verify'}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.linkRow}>
                    <Pressable
                      onPress={sendCode}
                      disabled={busy || resendIn > 0}
                      accessibilityRole="button"
                      accessibilityLabel="Resend">
                      <Text
                        style={[
                          styles.resendText,
                          (busy || resendIn > 0) && styles.resendDisabled,
                        ]}>
                        {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend'}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setCode('');
                        setError(null);
                        setPhase('email');
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Change email">
                      <Text style={styles.resendText}>Change email</Text>
                    </Pressable>
                  </View>
                </>
              ) : (
                <>
                  <Field
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    placeholder="Email address"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityLabel="Email address"
                  />
                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                  <View style={{ marginTop: 16 }}>
                    <Pressable
                      onPress={sendCode}
                      disabled={busy}
                      style={({ pressed }) => [
                        styles.blackBtn,
                        pressed && styles.blackBtnPressed,
                        busy && { opacity: 0.5 },
                      ]}>
                      <Text style={styles.blackBtnText}>
                        {busy ? 'Sending…' : 'Continue'}
                      </Text>
                    </Pressable>
                  </View>
                  {googleConfigured ? (
                    <>
                      <View style={styles.orRow}>
                        <View style={styles.orLine} />
                        <Text style={styles.orText}>or</Text>
                        <View style={styles.orLine} />
                      </View>
                      <Pressable
                        onPress={onGoogle}
                        disabled={busy}
                        style={({ pressed }) => [
                          styles.googleBtn,
                          pressed && styles.googleBtnPressed,
                          busy && { opacity: 0.5 },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Continue with Google">
                        <Text style={styles.googleBtnText}>
                          {busy ? 'Opening Google…' : 'Continue with Google'}
                        </Text>
                      </Pressable>
                    </>
                  ) : null}
                  <Pressable onPress={onFinished} style={styles.guestLink}>
                    <Text style={styles.guestLinkText}>Browse as guest</Text>
                  </Pressable>
                </>
              )}
            </Animated.View>
          ) : (
            <Animated.View entering={FadeIn.duration(200)} style={styles.landSpacer} />
          )}
        </View>
      </ScrollView>

      <Animated.View style={[styles.bottom, creditStyle]}>
        <Text style={styles.credit}>{Brand.splashCredit}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Brand.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  stack: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    gap: 12,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 4,
  },
  parent: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 11,
    letterSpacing: 1.4,
    color: Brand.accent,
    textTransform: 'uppercase',
  },
  name: {
    fontFamily: 'DMSans_700Bold',
    color: Brand.text,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  landSpacer: {
    height: 8,
  },
  form: {
    width: '100%',
  },
  screenTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 22,
    color: Brand.text,
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  sentTo: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Brand.textMuted,
    marginBottom: 12,
  },
  programmeList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  programmeChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: Brand.bgCard,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Brand.border,
  },
  programmeChipActive: {
    backgroundColor: Brand.heroBg,
    borderColor: Brand.heroBg,
  },
  programmeChipText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Brand.text,
  },
  programmeChipTextActive: {
    color: Brand.textOnDark,
  },
  errorText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Brand.crestRed,
    marginTop: 10,
  },
  blackBtn: {
    backgroundColor: Brand.heroBg,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
  },
  blackBtnPressed: {
    backgroundColor: Brand.bgElevatedDark,
  },
  blackBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 16,
    color: Brand.textOnDark,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
    marginBottom: 12,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Brand.border,
  },
  orText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Brand.textDim,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  googleBtn: {
    backgroundColor: Brand.bgCard,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Brand.border,
  },
  googleBtnPressed: {
    backgroundColor: Brand.bgWash,
  },
  googleBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 16,
    color: Brand.text,
  },
  guestLink: {
    alignItems: 'center',
    marginTop: 18,
    paddingVertical: 4,
  },
  guestLinkText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Brand.textDim,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  resendText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 14,
    color: Brand.accent,
  },
  resendDisabled: {
    color: Brand.textDim,
  },
  bottom: {
    alignItems: 'center',
    paddingTop: 8,
  },
  credit: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Brand.textDim,
  },
});
