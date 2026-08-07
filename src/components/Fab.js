import React from 'react';
import { Pressable, Image, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { colors } from '../theme/colors';

// Alto de la barra flotante = alto de la pastilla + su margen inferior base.
// Debe coincidir con `tabBarStyles.bar` (height 60) y su marginBottom (10) en
// RootNavigator; si cambian alli, cambia aqui.
const FLOATING_TAB_BAR = 60 + 10;

/**
 * Espacio que hay que dejar en la parte inferior del contenido.
 *
 * Dentro de un tab la barra FLOTA (position:absolute) y no reserva layout, asi
 * que el contenido y el FAB deben esquivar su alto + margen + inset del sistema.
 * En una pantalla de stack no hay barra: solo el inset inferior.
 * El contexto vale `undefined` fuera de un navegador de tabs.
 */
export function useBottomInset() {
  const insets = useSafeAreaInsets();
  const inTabs = React.useContext(BottomTabBarHeightContext) !== undefined;
  return inTabs ? FLOATING_TAB_BAR + insets.bottom : insets.bottom;
}

/**
 * FAB de Material 3: 56dp, esquina de 16dp, flotando abajo a la derecha.
 * Una sola accion principal por pantalla (nunca apilar FABs).
 */
// Gradiantes de colores.

export default function Fab({ onPress, icon = 'add', image, accessibilityLabel }) {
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
        colors={['rgba(74, 48, 87, 0.9)', 'rgba(247, 83, 83, 0.9)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.fill}
      >
        {image ? (
          <Image source={image} style={styles.image} resizeMode="contain" />
        ) : (
          <Ionicons name={icon} size={26} color={colors.bgDarker} />
        )}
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
  // Aspecto real del PNG (513x534) para que no se deforme aunque el web lo
  // pinte con object-fit:fill.
  image: {
    width: 33,
    height: 34,
  },
});
