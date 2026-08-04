import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, Alert, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Badge from '../components/Badge';
import ListItem from '../components/ListItem';
import SearchInput from '../components/SearchInput';
import EmptyState from '../components/EmptyState';
import ActionSheet from '../components/ActionSheet';

const ROLES = ['PLAYER', 'ORGANIZER', 'ADMIN'];
const ROLE_TONE = { PLAYER: 'ended', ORGANIZER: 'open', ADMIN: 'pink' };
const ROLE_LABEL = {
  PLAYER: 'Jugador',
  ORGANIZER: 'Organizador',
  ADMIN: 'Administrador',
};
const ROLE_ICON = {
  PLAYER: 'person-outline',
  ORGANIZER: 'clipboard-outline',
  ADMIN: 'shield-checkmark-outline',
};

export default function AdminScreen() {
  const { user: current } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [target, setTarget] = useState(null); // usuario abierto en el bottom sheet

  const load = useCallback(async () => {
    try {
      setUsers(await api('/api/users'));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function applyRole(userId, role) {
    try {
      await api(`/api/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
      });
      load();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  function confirmDelete(user) {
    Alert.alert(
      'Eliminar usuario',
      `Se borrara ${user.email} junto con sus ligas, equipos y jugadores. Esto no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await api(`/api/users/${user.id}`, { method: 'DELETE' });
              load();
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  }

  function handleAction(key) {
    const user = target;
    setTarget(null);
    if (!user) return;

    if (key === 'delete') {
      // El sheet es un Dialog nativo en Android: se deja cerrar antes de abrir
      // el Alert, o el sistema descarta el segundo.
      setTimeout(() => confirmDelete(user), 250);
      return;
    }
    applyRole(user.id, key.replace('role:', ''));
  }

  const q = search.trim().toLowerCase();
  const filtered = users.filter(
    (u) =>
      !q ||
      u.email.toLowerCase().includes(q) ||
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(q)
  );

  const admins = users.filter((u) => u.role === 'ADMIN').length;
  const organizers = users.filter((u) => u.role === 'ORGANIZER').length;

  const actions = target
    ? [
        ...ROLES.filter((r) => r !== target.role).map((role) => ({
          key: `role:${role}`,
          label: `Hacer ${ROLE_LABEL[role]}`,
          icon: ROLE_ICON[role],
        })),
        {
          key: 'delete',
          label: 'Eliminar usuario',
          icon: 'trash-outline',
          destructive: true,
        },
      ]
    : [];

  return (
    <>
      <Screen onRefresh={onRefresh} refreshing={refreshing}>
        <Text style={styles.summary}>
          {users.length} usuarios · {organizers} organizadores · {admins} admins
        </Text>

        <SearchInput
          placeholder="Buscar usuario..."
          value={search}
          onChangeText={setSearch}
        />

        {filtered.length === 0 ? (
          <EmptyState icon="people-outline" message="No se encontraron usuarios" />
        ) : (
          filtered.map((u, i) => {
            const isSelf = u.id === current?.id;
            return (
              <ListItem
                key={u.id}
                title={`${u.firstName} ${u.lastName}`}
                subtitle={u.email}
                avatarName={u.firstName}
                last={i === filtered.length - 1}
                onPress={isSelf ? undefined : () => setTarget(u)}
                trailing={
                  <View style={styles.trailing}>
                    <Badge label={u.role} tone={ROLE_TONE[u.role] || 'ended'} />
                    {!isSelf && (
                      <Pressable
                        onPress={() => setTarget(u)}
                        hitSlop={12}
                        accessibilityRole="button"
                        accessibilityLabel={`Acciones para ${u.firstName}`}
                      >
                        <Ionicons
                          name="ellipsis-vertical"
                          size={18}
                          color={colors.textMuted}
                        />
                      </Pressable>
                    )}
                  </View>
                }
              />
            );
          })
        )}
      </Screen>

      <ActionSheet
        visible={!!target}
        title={target ? `${target.firstName} ${target.lastName}` : ''}
        subtitle={target?.email}
        actions={actions}
        onSelect={handleAction}
        onClose={() => setTarget(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  summary: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 20,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
