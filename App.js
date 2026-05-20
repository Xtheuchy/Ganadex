import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, Animated, Easing } from "react-native";
import iconApp from "./assets/icon-app.png";
import { initDB } from "./src/database/bd";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import { configurarNavegacionSistema } from "./src/utils/uiUtils";
import { notificationService } from "./src/services/notificationService";

import Inicio from "./src/screens/Inicio";
import GanadosStack from "./src/navigation/GanadosStack";
import Sanidad from "./src/screens/Sanidad";
import Finanzas from "./src/screens/Finanzas";
import Footer from "./src/components/Footer";

import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Configuracion from "./src/screens/Configuracion";
import Reproduccion from "./src/screens/Reproduccion";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MyTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <Footer {...props} />}
      screenOptions={{
        headerShown: false,
        lazy: false,
      }}
    >
      <Tab.Screen name="Inicio" component={Inicio} />
      <Tab.Screen name="Ganados" component={GanadosStack} />
      <Tab.Screen name="Sanidad" component={Sanidad} />
      <Tab.Screen name="Reproduccion" component={Reproduccion} />
      <Tab.Screen name="Finanzas" component={Finanzas} />
    </Tab.Navigator>
  );
}

export default function App() {
  /* Estado de carga inicial */
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState(null);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  useEffect(() => {
    async function iniciar() {
      try {
        // 1. Inicializar BD
        await initDB();
        setDbReady(true); // BD lista, montamos navegación para que empiece a cargar screens

        // 2. Iniciar Sistema de Notificaciones (sin bloquear)
        // Controlamos errores para evitar que explote en Expo Go si falla
        notificationService.registerForPushNotificationsAsync()
          .then((success) => {
            if (success) notificationService.reprogramarTodo();
          })
          .catch(err => console.log("Notificaciones desactivadas por entorno:", err));

        // 3. Esperar tiempo mínimo para splash (para que se vea bonito y de tiempo a los fetchs)
        await new Promise(resolve => setTimeout(resolve, 2500));
        setMinTimeElapsed(true); // Ocultar splash
      } catch (e) {
        console.error(e);
        // En caso de error crítico, guardamos el error y NO activamos la app
        setDbError(e);
        setMinTimeElapsed(true);
      }
    }

    iniciar();
  }, []);

  /* Lógica de barras del sistema */
  useEffect(() => {
    configurarNavegacionSistema();
  }, []);

  const MyTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: '#F8FAFC',
      card: '#FFFFFF',
      text: '#1E293B',
      border: '#E2E8F0',
      primary: '#10B981',
    },
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" backgroundColor="#F8FAFC" translucent={false} />

      {dbError ? (
        <View style={{ flex: 1, backgroundColor: '#F8FAFC', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Text style={{ color: '#EF4444', fontSize: 24, fontWeight: 'bold', marginBottom: 10 }}>¡Error Crítico!</Text>
          <Text style={{ color: '#1E293B', textAlign: 'center', marginBottom: 20 }}>No se pudo iniciar la base de datos.</Text>
          <Text style={{ color: '#64748B', textAlign: 'center', fontSize: 12 }}>{dbError.toString()}</Text>
        </View>
      ) : dbReady && (
        <NavigationContainer theme={MyTheme}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }} edges={["top", "left", "right"]}>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Main" component={MyTabs} />
              <Stack.Screen name="Configuracion" component={Configuracion} />
            </Stack.Navigator>
          </SafeAreaView>
        </NavigationContainer>
      )}

      {/* Splash Overlay: Se muestra mientras no pase el tiempo mínimo */}
      {!minTimeElapsed && <SplashScreen />}
    </SafeAreaProvider>
  );
}

// Componente Splash Premium
function SplashScreen() {
  const progress = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current; // Animación de escala (respiración)
  const opacity = useRef(new Animated.Value(0)).current; // Fade in para textos

  useEffect(() => {
    // 1. Barra de Progreso
    Animated.timing(progress, {
      toValue: 1,
      duration: 2500,
      useNativeDriver: false,
      easing: Easing.bezier(0.4, 0.0, 0.2, 1),
    }).start();

    // 2. Logo "Respirando" (Pulse Effect)
    Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.05, duration: 1500, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    ).start();

    // 3. Fade In suave para los textos
    Animated.timing(opacity, {
      toValue: 1,
      duration: 800,
      delay: 300,
      useNativeDriver: true,
    }).start();

  }, []);

  const widthInterpolated = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.splashContainer}>
      <View style={styles.contentContainer}>
        {/* Logo con efecto Pulse */}
        <Animated.Image
          source={iconApp}
          style={[styles.logo, { transform: [{ scale }] }]}
          resizeMode="contain"
        />

        {/* Textos con Fade In */}
        <Animated.View style={{ opacity, alignItems: 'center' }}>
          <Text style={styles.appTitle}>GANADEX</Text>
          <Text style={styles.tagline}>Gestión Inteligente</Text>
        </Animated.View>

        {/* Escenario de la barra */}
        <View style={styles.bottomContainer}>
          <Text style={styles.loadingText}>Cargando...</Text>
          <View style={styles.trackContainer}>
            <View style={styles.trackBackground} />
            <Animated.View style={[styles.progressBar, { width: widthInterpolated }]} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F8FAFC',
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  logo: {
    width: 140,
    height: 140,
    marginBottom: 20,
    borderRadius: 28,
    overflow: 'hidden',
  },
  appTitle: {
    color: '#1E293B',
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 5,
  },
  tagline: {
    color: '#94A3B8',
    fontSize: 16,
    letterSpacing: 1,
    fontStyle: 'italic',
    marginBottom: 50,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 80, // Colocar la barra más abajo para equilibrar
    width: '100%',
    alignItems: 'center',
  },
  loadingText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  trackContainer: {
    width: '60%',
    height: 4,
    justifyContent: 'center',
  },
  trackBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 2,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8, // Más brillo
  }
});