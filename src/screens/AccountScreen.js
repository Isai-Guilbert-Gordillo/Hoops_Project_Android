import React from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import { colors, fonts, RADIUS } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import ListItem from '../components/ListItem';
import { Ionicons } from '@expo/vector-icons';

const ROLE_LABEL = {
  PLAYER: 'Jugador',
  ORGANIZER: 'Organizador',
  ADMIN: 'Administrador',
};
const ROLE_TONE = { PLAYER: 'ended', ORGANIZER: 'open', ADMIN: 'pink' };

// Fila de ajustes tipo Android: plana, con divisor, sin tarjeta por elemento.
function MenuRow({ icon, iconColor, label, onPress, danger, last }) {
  const tint = danger ? colors.danger : iconColor || colors.orange;
  return (
    <ListItem
      title={label}
      showAvatar={false}
      last={last}
      onPress={onPress}
      leading={
        <View style={[styles.menuIcon, { backgroundColor: `${tint}1F` }]}>
          <Ionicons name={icon} color={tint} size={19} />
        </View>
      }
      trailing={!danger && <Text style={styles.chevron}>›</Text>}
      titleColor={danger ? colors.danger : undefined}
    />
  );
}

export default function AccountScreen({ navigation }) {
  const { user, logout } = useAuth();

  function confirmLogout() {
    Alert.alert('Cerrar sesion', '¿Seguro que quieres salir?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: logout },
    ]);
  }

  if (!user) return null;

  return (
    <Screen>
      {/* Header con avatar y datos */}
      <View style={styles.header}>
        <Avatar name={user.firstName} size={84} />
        <Text style={styles.name}>{user.firstName} {user.lastName}</Text>
        <Text style={globalStyles.textMuted}>{user.email}</Text>
        <Badge label={ROLE_LABEL[user.role] || user.role} tone={ROLE_TONE[user.role] || 'ended'} />
      </View>

      {/* Seccion: Mi perfil */}
      <Text style={globalStyles.sectionTitle}>Mi perfil</Text>
      <MenuRow
        icon="person-outline"
        label="Ver mi perfil completo"
        last
        onPress={() => navigation.navigate('ProfileTab')}
      />

      {/* Seccion: Configuracion */}
      <Text style={globalStyles.sectionTitle}>Configuracion</Text>
      <MenuRow
        icon="key-outline"
        label="Cambiar contrasena"
        last
        onPress={() => navigation.navigate('ChangePassword')}
      />

      {/* Admin */}
      {user.role === 'ADMIN' && (
        <>
          <Text style={globalStyles.sectionTitle}>Administracion</Text>
          <MenuRow
            icon="stats-chart-outline"
            iconColor={colors.pink}
            label="Panel de administracion"
            last
            onPress={() => navigation.navigate('Admin')}
          />
        </>
      )}

      {/* Cerrar sesion: accion, no navegacion (sin chevron) */}
      <View style={styles.logoutSection}>
        <MenuRow
          icon="log-out-outline"
          label="Cerrar sesion"
          danger
          last
          onPress={confirmLogout}
        />
      </View>

      {/* Version */}
      <Text style={styles.version}>KP Hoops v1.0.0</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 28,
    gap: 9,
  },
  // Nombres de usuario en Outfit: la fuente pixel no tiene acentos ni ñ.
  name: {
    fontFamily: fonts.bodyBold,
    fontSize: 22,
    lineHeight: 28,
    color: colors.textMain,
    textTransform: 'uppercase',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    fontFamily: fonts.bodyBold,
    fontSize: 22,
    color: colors.textDim,
  },
  logoutSection: {
    marginTop: 30,
  },
  version: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textDim,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
});
