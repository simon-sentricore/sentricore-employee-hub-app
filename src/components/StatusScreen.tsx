import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colours, fonts } from '@/lib/theme';

type Props = {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function StatusScreen({ title, body, actionLabel, onAction }: Props) {
  return (
    <View style={styles.screen}>
      <Image
        source={require('@/assets/images/logo-on-dark.png')}
        style={styles.logo}
        contentFit="contain"
        accessibilityLabel="SentriCore"
      />
      <Text style={styles.kicker}>Employee Hub</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          accessibilityRole="button">
          <Text style={styles.buttonLabel}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.navy,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  logo: {
    width: 220,
    height: 68,
    marginBottom: 18,
  },
  kicker: {
    color: colours.cyan,
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 2.4,
    textTransform: 'uppercase',
    marginBottom: 18,
  },
  title: {
    color: colours.white,
    fontFamily: fonts.bold,
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 10,
  },
  body: {
    color: colours.slate,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 340,
  },
  button: {
    marginTop: 24,
    backgroundColor: colours.violet,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonLabel: {
    color: colours.white,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
});
