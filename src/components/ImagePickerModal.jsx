import React from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { tomarFoto, elegirDeGaleria } from '../utils/imagenPicker';
import { configurarNavegacionSistema } from '../utils/uiUtils';

const ImagePickerModal = ({ visible, onClose, onImageSelected }) => {
    const insets = useSafeAreaInsets();
    const handleCamera = async () => {
        onClose();
        // Agregamos un pequeño timeout para asegurar que el modal se cierre antes de abrir la cámara nativa
        setTimeout(async () => {
            const uri = await tomarFoto();
            if (uri) onImageSelected(uri);
        }, 300);
    };

    const handleGallery = async () => {
        onClose();
        setTimeout(async () => {
            const uri = await elegirDeGaleria();
            if (uri) onImageSelected(uri);
        }, 300);
    };

    return (
        <Modal 
            visible={visible} 
            transparent 
            animationType="fade" 
            onRequestClose={onClose} 
            onShow={configurarNavegacionSistema}
            statusBarTranslucent={true}
            navigationBarTranslucent={true}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={[styles.modalContent, { paddingBottom: 24 + insets.bottom }]} onPress={(e) => e.stopPropagation()}>
                    <Text style={styles.titulo}>Seleccionar imagen</Text>
                    <Text style={styles.subtitulo}>¿Desde dónde quieres obtener la foto?</Text>
                    
                    <View style={styles.opciones}>
                        <Pressable style={styles.btnOpcion} onPress={handleCamera}>
                            <View style={[styles.iconContainer, { backgroundColor: '#10B981' }]}>
                                <FontAwesome name="camera" size={24} color="#fff" />
                            </View>
                            <Text style={styles.textoOpcion}>Cámara</Text>
                        </Pressable>
                        
                        <Pressable style={styles.btnOpcion} onPress={handleGallery}>
                            <View style={[styles.iconContainer, { backgroundColor: '#3B82F6' }]}>
                                <FontAwesome name="image" size={24} color="#fff" />
                            </View>
                            <Text style={styles.textoOpcion}>Galería</Text>
                        </Pressable>
                    </View>
                    
                    <Pressable style={styles.btnCancelar} onPress={onClose}>
                        <Text style={styles.textoCancelar}>Cancelar</Text>
                    </Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

export default ImagePickerModal;

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 40,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    titulo: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 8,
    },
    subtitulo: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 24,
    },
    opciones: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
        marginBottom: 24,
    },
    btnOpcion: {
        alignItems: 'center',
        gap: 12,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 5,
    },
    textoOpcion: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1E293B',
    },
    btnCancelar: {
        width: '100%',
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    textoCancelar: {
        color: '#475569',
        fontWeight: 'bold',
        fontSize: 16,
    }
});
