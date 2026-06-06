import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  cta?: string;
  onCtaPress?: () => void;
}

export default function EmptyState({ icon = 'cube-outline', title, subtitle, cta, onCtaPress }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={64} color="#3a3a5e" />
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      {cta && onCtaPress && (
        <Button title={cta} onPress={onCtaPress} variant="primary" style={styles.cta} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    color: '#6a6a8e',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  cta: {
    marginTop: 24,
    paddingHorizontal: 32,
  },
});
