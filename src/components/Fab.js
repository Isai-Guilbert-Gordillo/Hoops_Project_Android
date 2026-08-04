import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { colors } from '../theme/colors';

/**
 * Espacio que hay que dejar en la parte inferior.
 *
 * Dentro de un tab la barra de pestañas ya ocupa el inset del sistema, así que
 * no hay nada que esquivar. En una pantalla de stack el contenido llega hasta
 * el borde y el FAB quedaría encima de los botones de Android.
 * El contexto vale `undefined` fuera de un navegador de tabs.
 */
export function useBottomInset() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = React.useContext(BottomTabBarHeightContext);
  return tabBarHeight === undefined ? insets.bottom : 0;
}

/**
 * FAB de Material 3: 56dp, esquina de 16dp, flotando abajo a la derecha.
 * Una sola accion principal por pantalla (nunca apilar FABs).
 */
export default function Fab({ onPress, icon = 'add', accessibilityLabel }) {
  const bottomInset = useBottomInset();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: 'rgba(0,0,0,0.2)', borderless: false }}
      style={({ pressed }) => [
        styles.shell,
        { bottom: 16 + bottomInset },
        pressed && styles.pressed,
      ]}
    >
      <LinearGradient
        colors={[colors.orange, colors.pink]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.fill}
      >
        <Ionicons name={icon} size={26} color={colors.bgDarker} />
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: {
    position: 'absolute',
    right: 16,
    // `bottom` se calcula en el componente: depende del inset del sistema.
    width: 56,
    height: 56,
    borderRadius: 16,
    overflow: 'hidden',
    // Elevacion Material: sombra con offset y difuminado, no un halo plano.
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  pressed: {
    opacity: 0.9,
  },
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
