import React from 'react';
import { StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { Ionicons } from '@expo/vector-icons';

import { colors, fonts } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import LoadingScreen from '../components/LoadingScreen';

// Auth screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import OnboardingScreen from '../screens/OnboardingScreen';

// Main tab screens
import HomeScreen from '../screens/HomeScreen';
import LeaguesScreen from '../screens/LeaguesScreen';
import TeamsScreen from '../screens/TeamsScreen';
import StatsScreen from '../screens/StatsScreen';
import AccountScreen from '../screens/AccountScreen';
import ProfileScreen from '../screens/ProfileScreen';

// Detail screens (stack)
import TournamentDetailScreen from '../screens/TournamentDetailScreen';
import TeamProfileScreen from '../screens/TeamProfileScreen';
import PlayerProfileScreen from '../screens/PlayerProfileScreen';
import MatchDetailScreen from '../screens/MatchDetailScreen';
import CreateTournamentScreen from '../screens/CreateTournamentScreen';
import CreateTeamScreen from '../screens/CreateTeamScreen';
import ManageTeamScreen from '../screens/ManageTeamScreen';
import ManageEnrolledScreen from '../screens/ManageEnrolledScreen';
import ScheduleScreen from '../screens/ScheduleScreen';
import ScoreboardScreen from '../screens/ScoreboardScreen';
import AdminScreen from '../screens/AdminScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';

const AuthStack = createNativeStackNavigator();
const MainStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.orange,
    background: colors.bgDark,
    card: colors.bgDarker,
    text: colors.textMain,
    border: colors.borderSoft,
    notification: colors.pink,
  },
};

// Header minimo: fondo casi negro y separacion apenas perceptible.
const screenOptions = {
  headerStyle: {
    backgroundColor: 'rgba(255, 126, 94, 0.5)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  headerBackground: () => (
  <LinearGradient
    colors={['rgba(177, 107, 67, 0.8)', 'rgba(245, 105, 226, 0.22)']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 0 }}
    style={{ flex: 1 }}
  />
),
  headerShadowVisible: false,
  headerTintColor: colors.orange,
  headerTitleStyle: {
    fontFamily: fonts.arcade,
    fontSize: 10,
    color:'rgba(255, 254, 254, 0.9)',
  },
  headerTitleAlign: 'center',
  contentStyle: { backgroundColor: colors.bgDark },
};

// Contorno cuando esta inactivo y relleno al seleccionar: el estado se lee
// por forma ademas de por color.
function TabIcon({ name, focused }) {
  return (
    <Ionicons
      name={focused ? name : `${name}-outline`}
      size={30}
      color={focused ? colors.orange : colors.navInactive}
    />
  );
}

// La pestaña activa se marca con una pastilla de fondo (estilo barra flotante).
// `aria-selected` es lo que pasa BottomTabItem para indicar el foco.
//
// PlatformPressable (no un Pressable pelado): en web react-navigation renderiza
// el boton como <a href>. PlatformPressable intercepta el clic izquierdo con
// preventDefault y navega en la app; un Pressable normal deja que el navegador
// siga el href y RECARGUE la pagina (por eso se bugeaba al cambiar de pestaña).
function TabButton({ style, ...props }) {
  return (
    <PlatformPressable
      {...props}
      pressOpacity={1}
      android_ripple={{ color: colors.borderSoft, borderless: false }}
      style={[style, tabBarStyles.item, props['aria-selected'] && tabBarStyles.itemActive]}
    />
  );
}

const tabBarStyles = StyleSheet.create({
  // Barra flotante: separada de los bordes, con esquinas redondeadas y sombra.
  bar: {
    marginHorizontal: 30,
    borderRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    backgroundColor: 'rgba(76, 47, 82, 0.9)',
    height: 70,
    paddingTop: 6,
    paddingBottom: 6,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    outlineStyle: 'none',
  },
  item: {
    marginHorizontal: 6,
    borderRadius: 24,
    // Recorta el ripple de Android a la forma de la pastilla.
    overflow: 'hidden',
    // En web, Pressable dibuja un contorno azul de foco al tocar/clicar.
    outlineStyle: 'none',
  },
  itemActive: {
    backgroundColor: colors.borderSoft,
  },
});

// ──────────────────────────────────────────────────────────────
// Flujo de autenticación (sin tabs, pantalla completa)
// Se muestra cuando el usuario NO ha iniciado sesion.
// ──────────────────────────────────────────────────────────────
function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
      <AuthStack.Screen name="Onboarding" component={OnboardingScreen} />
    </AuthStack.Navigator>
  );
}

// ──────────────────────────────────────────────────────────────
// Tabs principales (solo visibles cuando esta logueado)
// ──────────────────────────────────────────────────────────────
function MainTabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        ...screenOptions,
        // Header mas bajo que el default (56dp) para una barra mas discreta.
        headerStyle: {
          ...screenOptions.headerStyle,
          height: 48 + insets.top,
        },
        tabBarButton: (props) => <TabButton {...props} />,
        tabBarStyle: [
          tabBarStyles.bar,
          // `absolute` = la barra flota SOBRE el contenido sin reservar layout, asi
          // el fondo (ScreenBg) llega hasta abajo y se ve por los margenes y las
          // esquinas de la pastilla. El contenido esquiva la barra con el padding
          // inferior de Screen (useBottomInset).
          { position: 'absolute', left: 0, right: 0, bottom: 0, marginBottom: 10 + insets.bottom },
        ],
        tabBarLabelStyle: {
          fontFamily: fonts.bodySemi,
          fontSize: 10,
          letterSpacing: 0.2,
          marginTop: 2,
        },
        tabBarActiveTintColor: colors.orange,
        tabBarInactiveTintColor: colors.navInactive,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: 'Inicio',
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="LeaguesTab"
        component={LeaguesScreen}
        options={{
          title: 'Ligas',
          tabBarIcon: ({ focused }) => <TabIcon name="trophy" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="TeamsTab"
        component={TeamsScreen}
        options={{
          title: 'Equipos',
          tabBarIcon: ({ focused }) => <TabIcon name="basketball" focused={focused} />,
        }}
      />

      <Tab.Screen
        name="AccountTab"
        component={AccountScreen}
        options={{
          title: 'Cuenta',
          tabBarIcon: ({ focused }) => <TabIcon name="person-circle" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

// ──────────────────────────────────────────────────────────────
// Navegador raíz: decide si mostrar Auth o Main
// ──────────────────────────────────────────────────────────────
export default function RootNavigator() {
  const { user, loading, pendingRole } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <NavigationContainer theme={navTheme}>
      {user ? (
        pendingRole ? (
          // Usuario de Google sin rol: solo el onboarding hasta que elija.
          <MainStack.Navigator screenOptions={{ headerShown: false }}>
            <MainStack.Screen name="Onboarding" component={OnboardingScreen} />
          </MainStack.Navigator>
        ) : (
        <MainStack.Navigator screenOptions={screenOptions}>
          <MainStack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
          <MainStack.Screen name="Stats" component={StatsScreen} options={{ title: 'Lideres' }} />
          <MainStack.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Mi Perfil' }} />
          <MainStack.Screen name="TournamentDetail" component={TournamentDetailScreen} options={{ title: 'Liga' }} />
          <MainStack.Screen name="TeamProfile" component={TeamProfileScreen} options={{ title: 'Equipo' }} />
          <MainStack.Screen name="PlayerProfile" component={PlayerProfileScreen} options={{ title: 'Jugador' }} />
          <MainStack.Screen name="MatchDetail" component={MatchDetailScreen} options={{ title: 'Partido' }} />
          <MainStack.Screen name="CreateTournament" component={CreateTournamentScreen} options={{ title: 'Nueva Liga' }} />
          <MainStack.Screen name="CreateTeam" component={CreateTeamScreen} options={{ title: 'Nuevo Equipo' }} />
          <MainStack.Screen name="ManageTeam" component={ManageTeamScreen} options={{ title: 'Gestionar Equipo' }} />
          <MainStack.Screen name="ManageEnrolled" component={ManageEnrolledScreen} options={{ title: 'Inscritos' }} />
          <MainStack.Screen name="Schedule" component={ScheduleScreen} options={{ title: 'Calendario' }} />
          <MainStack.Screen name="Scoreboard" component={ScoreboardScreen} options={{ title: 'Mesa de Control' }} />
          <MainStack.Screen name="Admin" component={AdminScreen} options={{ title: 'Admin' }} />
          <MainStack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: 'Contraseña' }} />
        </MainStack.Navigator>
        )
      ) : (
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
}
