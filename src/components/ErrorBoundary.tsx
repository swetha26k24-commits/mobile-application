import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { PRIMARY_EMERGENCY_NUMBER } from '../constants/emergency';
import { callPhoneNumber } from '../utils/geo';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: null };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message ? error.message.slice(0, 180) : null,
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Kept quiet in production; could forward to Crashlytics/Sentry
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Ionicons name="alert-circle-outline" size={44} color={COLORS.primary} />
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.body}>
            The app ran into an unexpected display error. Tap below to try again.
            If you need urgent help right now, call {PRIMARY_EMERGENCY_NUMBER} or 1913.
          </Text>
          {this.state.errorMessage ? (
            <Text style={styles.detail}>{this.state.errorMessage}</Text>
          ) : null}
          <Pressable style={styles.primaryBtn} onPress={this.handleRetry}>
            <Text style={styles.primaryText}>Try Again</Text>
          </Pressable>
          <Pressable
            style={styles.emergencyBtn}
            onPress={() => callPhoneNumber(PRIMARY_EMERGENCY_NUMBER, 'Emergency')}
          >
            <Ionicons name="call" size={18} color={COLORS.textInverse} />
            <Text style={styles.primaryText}>Call {PRIMARY_EMERGENCY_NUMBER}</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
    gap: SPACING.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  body: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  detail: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
    width: '100%',
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  emergencyBtn: {
    width: '100%',
    backgroundColor: COLORS.emergency,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: COLORS.textInverse,
    fontSize: 15,
    fontWeight: '700',
  },
});
