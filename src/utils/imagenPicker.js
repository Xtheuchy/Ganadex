import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

/**
 * Toma una foto con la cámara
 */
export const tomarFoto = async () => {
    try {
        // Pedir permiso de cámara
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permiso denegado', 'Necesitamos acceso a la cámara');
            return null;
        }

        const resultado = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });

        if (!resultado.canceled && resultado.assets[0]) {
            return resultado.assets[0].uri;
        }
        return null;
    } catch (error) {
        console.error('Error al tomar foto:', error);
        return null;
    }
};

/**
 * Elige una imagen de la galería
 */
export const elegirDeGaleria = async () => {
    try {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permiso denegado', 'Necesitamos acceso a la galería');
            return null;
        }

        const resultado = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });

        if (!resultado.canceled && resultado.assets[0]) {
            return resultado.assets[0].uri;
        }
        return null;
    } catch (error) {
        console.error('Error al elegir de galería:', error);
        return null;
    }
};
