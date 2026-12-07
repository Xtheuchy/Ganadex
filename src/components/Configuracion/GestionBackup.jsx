import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, ActivityIndicator, DeviceEventEmitter } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { backupService } from '../../services/backupService';

export default function GestionBackup() {
    const [cargando, setCargando] = useState(false);
    const [tipoOperacion, setTipoOperacion] = useState(''); // 'exportar' | 'importar' | ''

    const handleExport = async () => {
        try {
            setCargando(true);
            setTipoOperacion('exportar');
            await backupService.exportarBaseDatos();
            Alert.alert('Éxito', 'Copia de seguridad exportada correctamente.');
        } catch (error) {
            Alert.alert('Error', error.message || 'No se pudo exportar la base de datos.');
        } finally {
            setCargando(false);
            setTipoOperacion('');
        }
    };

    const handleImport = () => {
        Alert.alert(
            '⚠️ Importar Copia de Seguridad',
            'Esto reemplazará todos tus animales, pesajes, tratamientos y registros financieros actuales por los datos de la copia de seguridad. Esta acción no se puede deshacer.\n\n¿Estás seguro de continuar?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Sí, importar',
                    style: 'destructive',
                    onPress: ejecutarImportacion
                }
            ]
        );
    };

    const ejecutarImportacion = async () => {
        try {
            setCargando(true);
            setTipoOperacion('importar');
            const exito = await backupService.importarBaseDatos();
            if (exito) {
                Alert.alert(
                    '¡Restauración Exitosa!',
                    'Se han cargado todos los datos de la copia de seguridad correctamente. La aplicación se reiniciará ahora para aplicar los cambios.',
                    [{
                        text: 'Entendido',
                        onPress: () => {
                            DeviceEventEmitter.emit('FORCE_RELOAD_APP');
                        }
                    }]
                );
            }
        } catch (error) {
            Alert.alert('Error', error.message || 'No se pudo importar la base de datos. Asegúrate de seleccionar un archivo de base de datos válido.');
        } finally {
            setCargando(false);
            setTipoOperacion('');
        }
    };

    return (
        <View style={styles.seccion}>
            <Text style={styles.seccionTitulo}>Copia de Seguridad</Text>
            <View style={styles.card}>
                <Text style={styles.descripcion}>
                    Guarda una copia de seguridad de toda la información de tu granja (animales, registros sanitarios, finanzas) en tu dispositivo, o restaura una copia guardada anteriormente.
                </Text>

                <View style={styles.btnRow}>
                    <Pressable
                        style={[styles.btn, styles.btnExport, cargando && styles.btnDisabled]}
                        onPress={handleExport}
                        disabled={cargando}
                    >
                        {cargando && tipoOperacion === 'exportar' ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <>
                                <FontAwesome name="share-square-o" size={16} color="#FFFFFF" />
                                <Text style={styles.btnText}>Exportar</Text>
                            </>
                        )}
                    </Pressable>

                    <Pressable
                        style={[styles.btn, styles.btnImport, cargando && styles.btnDisabled]}
                        onPress={handleImport}
                        disabled={cargando}
                    >
                        {cargando && tipoOperacion === 'importar' ? (
                            <ActivityIndicator size="small" color="#1E293B" />
                        ) : (
                            <>
                                <FontAwesome name="folder-open-o" size={16} color="#1E293B" />
                                <Text style={[styles.btnText, styles.btnTextImport]}>Importar</Text>
                            </>
                        )}
                    </Pressable>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    seccion: {
        marginBottom: 25,
    },
    seccionTitulo: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 12,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        gap: 16,
    },
    descripcion: {
        fontSize: 13,
        color: '#64748B',
        lineHeight: 18,
    },
    btnRow: {
        flexDirection: 'row',
        gap: 12,
    },
    btn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        gap: 8,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    btnExport: {
        backgroundColor: '#3B82F6',
    },
    btnImport: {
        backgroundColor: '#F1F5F9',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    btnDisabled: {
        opacity: 0.6,
    },
    btnText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    btnTextImport: {
        color: '#1E293B',
    },
});
