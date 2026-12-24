import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBanner } from '../components/StatusBanner';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASSWORD,
  useAuth,
} from '../context/AuthContext';

export function AdminLoginScreen() {
  const { signIn, signInDemo, isSupabaseLive } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signInDemo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open Demo Admin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBlock}>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.title}>Shelter Staff Admin</Text>
            <Text style={styles.subtitle}>
              Sign in to update live bed availability, opening hours, rules,
              facilities, and shelter contact details.
            </Text>
          </View>

          <View style={styles.formCard}>
            <View style={styles.modeRow}>
              <Ionicons
                name={isSupabaseLive ? 'cloud-done-outline' : 'flask-outline'}
                size={16}
                color={isSupabaseLive ? COLORS.available : COLORS.limited}
              />
              <Text
                style={[
                  styles.modeText,
                  { color: isSupabaseLive ? COLORS.available : COLORS.limited },
                ]}
              >
                {isSupabaseLive
                  ? 'Connected to Supabase Auth + FastAPI'
                  : 'Offline / Demo Mode (SQLite — configure Supabase in .env)'}
              </Text>
            </View>

            {error ? <StatusBanner variant="error" message={error} /> : null}

            <Text style={styles.label}>Email Address</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={19} color={COLORS.textMuted} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="admin@shelterfinder.org"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={styles.input}
                editable={!isSubmitting}
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={19} color={COLORS.textMuted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                style={styles.input}
                editable={!isSubmitting}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={10}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textMuted}
                />
              </Pressable>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                isSubmitting && styles.btnDisabled,
                pressed && styles.btnPressed,
              ]}
              onPress={handleLogin}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color={COLORS.textInverse} />
              ) : (
                <>
                  <Ionicons name="log-in-outline" size={19} color={COLORS.textInverse} />
                  <Text style={styles.submitBtnText}>Sign In to Admin</Text>
                </>
              )}
            </Pressable>
          </View>

          {!isSupabaseLive ? (
            <View style={styles.demoCard}>
              <Text style={styles.demoTitle}>Quick Demo Access</Text>
              <Text style={styles.demoBody}>
                You can test adding shelters, booking beds, and updating live bed
                counts offline in SQLite before adding your Supabase keys to `.env`.
              </Text>
              <View style={styles.credBox}>
                <Text style={styles.credText}>Email: {DEMO_ADMIN_EMAIL}</Text>
                <Text style={styles.credText}>Password: {DEMO_ADMIN_PASSWORD}</Text>
              </View>
              <Pressable
                style={({ pressed }) => [styles.demoBtn, pressed && styles.btnPressed]}
                onPress={handleDemoLogin}
                disabled={isSubmitting}
              >
                <Ionicons name="flash-outline" size={18} color={COLORS.primary} />
                <Text style={styles.demoBtnText}>Enter Demo Admin</Text>
              </Pressable>
            </View>
          ) : null}

          <Text style={styles.footerNote}>
            Guests experiencing homelessness never need to log in to search shelters,
            view bed counts, get directions, or use emergency help.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
    gap: SPACING.lg,
  },
  headerBlock: {
    alignItems: 'center',
    paddingTop: SPACING.md,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 6,
    maxWidth: 340,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  modeText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
    marginTop: SPACING.sm,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
    backgroundColor: COLORS.background,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: SPACING.sm,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    minHeight: 50,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xl,
  },
  submitBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  btnPressed: {
    opacity: 0.86,
  },
  demoCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    gap: SPACING.sm,
  },
  demoTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  demoBody: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  credBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 3,
  },
  credText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.text,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    marginTop: 4,
  },
  demoBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.primary,
  },
  footerNote: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: SPACING.md,
  },
});
