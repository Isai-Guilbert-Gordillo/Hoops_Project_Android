import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme/colors';

export default function LoadingScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>RETRO HOOPS</Text>
      <ActivityIndicator size="large" color={colors.orange} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 26,
  },
  logo: {
    fontFamily: fonts.arcade,
    fontSize: 16,
    color: colors.orange,
    textShadowColor: 'rgba(0, 240, 255, 0.5)',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
});
