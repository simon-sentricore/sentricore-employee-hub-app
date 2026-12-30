import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colours, fonts } from '@/lib/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={styles.container}>
        <Text style={styles.title}>This screen is not in the Hub app.</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Return to the Employee Hub</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colours.navy,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: colours.white,
    fontFamily: fonts.bold,
    fontSize: 18,
    textAlign: 'center',
  },
  link: {
    marginTop: 16,
  },
  linkText: {
    color: colours.cyan,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
});
