import * as NavigationBar from 'expo-navigation-bar';
import { Platform } from 'react-native';

/**
 * Configura la barra de navegación inferior del sistema en Android
 * para que tenga un fondo sólido que combine con la app (#F8FAFC)
 * y los botones sean oscuros (visibles).
 */
export const configurarNavegacionSistema = async () => {
    if (Platform.OS === 'android') {
        try {
            await NavigationBar.setBackgroundColorAsync("#F8FAFC");
            await NavigationBar.setButtonStyleAsync("dark");
            await NavigationBar.setVisibilityAsync("visible");
        } catch (error) {
            console.log("Error al configurar la barra de navegación del sistema:", error);
        }
    }
};
