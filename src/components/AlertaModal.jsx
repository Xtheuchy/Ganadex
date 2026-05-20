import { View, Text, Pressable, StyleSheet, Modal } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { configurarNavegacionSistema } from '../utils/uiUtils';

/**
 * Componente de Alerta Atractiva
 * @param {boolean} visible - Si el modal es visible
 * @param {string} tipo - 'success' | 'error' | 'warning' | 'info'
 * @param {string} titulo - Título del mensaje
 * @param {string} mensaje - Mensaje a mostrar
 * @param {function} onClose - Función al cerrar
 */
const AlertaModal = ({ visible, tipo = 'info', titulo, mensaje, onClose }) => {
    // Configuración según el tipo de alerta
    const config = {
        success: {
            icon: 'check-circle',
            color: '#10B981',
            bgColor: 'rgba(16, 185, 129, 0.15)',
        },
        error: {
            icon: 'times-circle',
            color: '#EF4444',
            bgColor: 'rgba(239, 68, 68, 0.15)',
        },
        warning: {
            icon: 'exclamation-triangle',
            color: '#F59E0B',
            bgColor: 'rgba(245, 158, 11, 0.15)',
        },
        info: {
            icon: 'info-circle',
            color: '#3B82F6',
            bgColor: 'rgba(59, 130, 246, 0.15)',
        },
    };

    const { icon, color, bgColor } = config[tipo] || config.info;

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
            onShow={configurarNavegacionSistema}
            statusBarTranslucent={true}
            navigationBarTranslucent={true}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={styles.container} onPress={(e) => e.stopPropagation()}>
                    {/* Icono */}
                    <View style={[styles.iconContainer, { backgroundColor: bgColor }]}>
                        <FontAwesome name={icon} size={45} color={color} />
                    </View>

                    {/* Título */}
                    <Text style={styles.titulo}>{titulo}</Text>

                    {/* Mensaje */}
                    <Text style={styles.mensaje}>{mensaje}</Text>

                    {/* Botón */}
                    <Pressable
                        style={[styles.boton, { backgroundColor: color }]}
                        onPress={onClose}
                    >
                        <Text style={styles.botonTexto}>Aceptar</Text>
                    </Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

export default AlertaModal;

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        width: '85%',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 28,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 20,
    },
    iconContainer: {
        width: 90,
        height: 90,
        borderRadius: 45,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    titulo: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 10,
        textAlign: 'center',
    },
    mensaje: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    boton: {
        width: '100%',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    botonTexto: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
