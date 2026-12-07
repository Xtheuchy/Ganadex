import * as NavigationBar from 'expo-navigation-bar';
import { Platform } from 'react-native';

/**
 * Configura la barra de navegación inferior del sistema en Android.
 * En modo edge-to-edge (predeterminado en Expo moderno), se usa fondo transparente
 * para evitar advertencias de consola y se configuran botones visibles (oscuros).
 */
export const configurarNavegacionSistema = async () => {
    if (Platform.OS === 'android') {
        try {
            await NavigationBar.setBackgroundColorAsync("transparent");
            await NavigationBar.setButtonStyleAsync("dark");
            await NavigationBar.setVisibilityAsync("visible");
        } catch (error) {
            console.log("Error al configurar la barra de navegación del sistema:", error);
        }
    }
};
