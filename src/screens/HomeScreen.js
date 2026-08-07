import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, Pressable, StyleSheet, Animated, Easing, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/colors';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Screen from '../components/Screen';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import SectionHeader from '../components/SectionHeader';
import LeagueMenu from '../components/LeagueMenu';
import Fab from '../components/Fab';

const STATUS = {
  open: { tone: 'open', label: 'Inscripciones' },
  live: { tone: 'green', label: 'En curso' },
  ended: { tone: 'ended', label: 'Finalizado' },
};

// Posicion serial: el slot destacado (primero) es el mas recordado,
// asi que va la liga mas accionable: en curso > inscripciones > finalizada.
const STATUS_RANK = { live: 0, open: 1, ended: 2 };

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const canCreate = user && (user.role === 'ORGANIZER' || user.role === 'ADMIN');
  const [tournaments, setTournaments] = useState([]);
  const [leaders, setLeaders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, l] = await Promise.all([
        api('/api/tournaments'),
        api('/api/stats/leaders').catch(() => null),
      ]);
      setTournaments(
        [...t]
          .sort((a, b) => (STATUS_RANK[a.status] ?? 3) - (STATUS_RANK[b.status] ?? 3))
          .slice(0, 4)
      );
      setLeaders(l);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const topScorers = leaders?.topScorers?.slice(0, 3) ?? [];

  return (
    <Screen
      onRefresh={onRefresh}
      refreshing={refreshing}
      fab={
        <Fab
          accessibilityLabel={canCreate ? 'Nueva liga' : 'Nueva equipo'}
          onPress={() =>
            navigation.navigate(canCreate ? 'CreateTournament' : 'CreateTeam')
          }
        />
      }
    >
      {/* Portada: quien eres y a donde vas, no un argumento de venta. */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.greeting}>
            Hola, <Text style={styles.greetingName}>{user?.firstName}</Text>
          </Text>
          <Text style={styles.tagline}>Listo para dominar la cancha 🏀</Text>
        </View>

        <Pressable
          onPress={() => navigation.navigate('ProfileTab')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Mi perfil"
          style={styles.avatarRing}
        >
          <Avatar name={user?.firstName} size={46} />
        </Pressable>
      </View>

      <SectionHeader
        title="Ligas destacadas"
        icon="star"
        actionLabel="Ver todas"
        onAction={() => navigation.navigate('LeaguesTab')}
      />

      {loading ? (
        <ActivityIndicator color={colors.orange} style={styles.loader} />
      ) : tournaments.length === 0 ? (
        <EmptyState icon="trophy-outline" message="Todavia no hay ligas publicadas" />
      ) : (
        tournaments.map((t, i) => {
          const s = STATUS[t.status] || STATUS.ended;
          const canManage = !!user && (t.organizerId === user.id || user.role === 'ADMIN');
          return (
            <Rise key={t.id} index={i}>
              <AccentCard
                onPress={() => navigation.navigate('TournamentDetail', { id: t.id })}
              >
                <Avatar name={t.name} size={48} />

                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{t.name}</Text>
                  <View style={styles.cardMetaRow}>
                    <Ionicons name="location-outline" size={13} color={colors.textDim} />
                    <Text style={styles.cardMeta} numberOfLines={1}>
                      {t.venue} · {t.category} · {t.enrolledTeams ?? 0}/{t.maxTeams}
                    </Text>
                  </View>
                  <Badge
                    label={s.label}
                    tone={s.tone}
                    dot={t.status === 'live'}
                    pill
                    style={styles.cardBadge}
                  />
                </View>

                {canManage ? (
                  <LeagueMenu
                    tournament={t}
                    onManage={() => navigation.navigate('ManageEnrolled', { id: t.id })}
                    onDeleted={load}
                  />
                ) : (
                  <Ionicons name="chevron-forward" size={16} color={colors.textDim} />
                )}
              </AccentCard>
            </Rise>
          );
        })
      )}

      {topScorers.length > 0 && (
        <>
          <SectionHeader
            title="Lideres de puntos"
            icon="podium"
            actionLabel="Ver tabla"
            onAction={() => navigation.navigate('Stats')}
          />

          {topScorers.map((p, i) => {
            const tone = i === 0 ? colors.orange : colors.cyan;
            return (
              <Rise key={p.id} index={i}>
                <AccentCard
                  tint={i === 0 ? [colors.orange, colors.pink] : [colors.purple, colors.cyan]}
                  onPress={() => navigation.navigate('PlayerProfile', { id: p.id })}
                >
                  <Text style={styles.rank}>{i + 1}</Text>
                  <Avatar name={p.teamName} size={44} />

                  <View style={styles.cardBody}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.cardMeta} numberOfLines={1}>{p.teamName}</Text>
                  </View>

                  <View style={styles.ppgBox}>
                    <Text style={[styles.ppg, { color: tone }]}>{p.ppg}</Text>
                    <Text style={styles.ppgLabel}>PPG</Text>
                  </View>
                </AccentCard>
              </Rise>
            );
          })}
        </>
      )}
    </Screen>
  );
}

/**
 * Tarjeta con filo de color a la izquierda: separa una fila de otra sin una
 * reja de divisores, y el degradado es el mismo de los avatares y el FAB, asi
 * que la pantalla se lee como una sola familia.
 */
function AccentCard({ children, onPress, tint = [colors.orange, colors.pink] }) {
  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: 'rgba(255,106,0,0.12)' }}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <LinearGradient
        colors={tint}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.accent}
      />
      {children}
    </Pressable>
  );
}

/** Entrada unica al llegar los datos: escalonada por fila, nunca al reenfocar. */
function Rise({ children, index = 0 }) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: 360,
      delay: Math.min(index, 5) * 55,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [t, index]);

  return (
    <Animated.View
      style={{
        opacity: t,
        transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 4,
  },
  headerText: { flex: 1, gap: 4 },
  greeting: {
    fontFamily: fonts.body,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textMain,
  },
  // El nombre destaca por peso y color, no por un degradado sobre el texto.
  greetingName: {
    fontFamily: fonts.bodyBold,
    color: colors.pink,
  },
  tagline: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textMuted,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.orange,
  },

  loader: { marginVertical: 28 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.cardBg,
    borderRadius: 16,
    paddingVertical: 14,
    paddingLeft: 20,
    paddingRight: 14,
    marginTop: 10,
    overflow: 'hidden',
    // Elevacion Material: desplazamiento + difuminado, no un halo plano.
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  cardPressed: { backgroundColor: colors.cardBg2 },
  accent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 5,
  },
  cardBody: { flex: 1, gap: 4 },
  cardTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: colors.textMain,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cardMeta: {
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textMuted,
  },
  cardBadge: {
    marginTop: 4,
  },

  rank: {
    fontFamily: fonts.bodyBold,
    fontSize: 18,
    color: colors.orange,
    width: 14,
    textAlign: 'center',
  },
  ppgBox: { alignItems: 'flex-end' },
  ppg: { fontFamily: fonts.arcade, fontSize: 16 },
  ppgLabel: {
    // textDim se queda en 3.86:1 sobre la tarjeta: no llega al minimo de
    // texto pequeno. La jerarquia la marca el tamano, no un gris mas apagado.
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    color: colors.textMuted,
    letterSpacing: 1,
    marginTop: 4,
  },
});
