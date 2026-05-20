import { View, Text, TextInput, Pressable, StyleSheet, Alert, Image, ScrollView, Linking } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { configService } from '../services/configService';
import ImagePickerModal from '../components/ImagePickerModal';

const Configuracion = ({ navigation }) => {
    
    const [nombreGranja, setNombreGranja] = useState('');
    const [imagenGranja, setImagenGranja] = useState(null);
    const [cargando, setCargando] = useState(false);
    const [modalImagenVisible, setModalImagenVisible] = useState(false);

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        try {
            const [nombre, imagen] = await Promise.all([
                configService.obtenerConfiguracion('NOMBRE_GRANJA'),
                configService.obtenerConfiguracion('IMAGEN_GRANJA')
            ]);
            if (nombre) setNombreGranja(nombre);
            if (imagen) setImagenGranja(imagen);
        } catch (error) {
            console.log(error);
        }
    };

    const seleccionarImagen = () => {
        setModalImagenVisible(true);
    };

    const guardarCambios = async () => {
        if (!nombreGranja.trim()) {
            Alert.alert('Error', 'El nombre de la granja no puede estar vacío');
            return;
        }

        setCargando(true);
        try {
            await Promise.all([
                configService.guardarConfiguracion('NOMBRE_GRANJA', nombreGranja.trim()),
                imagenGranja ? configService.guardarConfiguracion('IMAGEN_GRANJA', imagenGranja) : Promise.resolve()
            ]);

            Alert.alert('Éxito', 'Configuración guardada correctamente', [
                { text: 'OK', onPress: () => navigation.goBack() }
            ]);
        } catch (error) {
            Alert.alert('Error', 'No se pudo guardar la configuración');
        }
        setCargando(false);
    };

    const abrirEnlace = (url) => {
        Linking.openURL(url).catch(err => console.error("Couldn't load page", err));
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable style={styles.btnVolver} onPress={() => navigation.goBack()}>
                    <FontAwesome name="arrow-left" size={20} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitulo}>Configuración</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView
                contentContainerStyle={styles.formContainer}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.seccion}>
                    <Text style={styles.seccionTitulo}>General</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Nombre de la Granja</Text>
                        <TextInput
                            style={styles.input}
                            value={nombreGranja}
                            onChangeText={setNombreGranja}
                            placeholder="Ej. Hacienda La Esperanza"
                            placeholderTextColor="#64748B"
                        />
                        <Text style={styles.helpText}>Este nombre aparecerá en la pantalla principal.</Text>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Logo / Imagen</Text>
                        <View style={styles.imagenContainer}>
                            <Pressable style={styles.btnImagen} onPress={seleccionarImagen}>
                                {imagenGranja ? (
                                    <Image source={{ uri: imagenGranja }} style={styles.imagenPreview} />
                                ) : (
                                    <View style={styles.placeholderImagen}>
                                        <FontAwesome name="image" size={24} color="#64748B" />
                                        <Text style={styles.placeholderText}>Seleccionar</Text>
                                    </View>
                                )}
                            </Pressable>
                            {imagenGranja && (
                                <Pressable style={styles.btnEliminarImagen} onPress={() => setImagenGranja(null)}>
                                    <FontAwesome name="trash" size={16} color="#EF4444" />
                                </Pressable>
                            )}
                        </View>
                    </View>
                </View>

                <Pressable
                    style={[styles.btnGuardar, cargando && styles.btnDisabled]}
                    onPress={guardarCambios}
                    disabled={cargando}
                >
                    <FontAwesome name="save" size={18} color="#fff" />
                    <Text style={styles.btnGuardarText}>
                        {cargando ? 'Guardando...' : 'Guardar Cambios'}
                    </Text>
                </Pressable>

                {/* Sección Creador */}
                <View style={styles.seccionCreador}>
                    <Text style={styles.seccionTitulo}>Acerca del Creador</Text>
                    <View style={styles.creadorCard}>
                        <View style={styles.creadorInfo}>
                            <FontAwesome name="user-circle" size={40} color="#10B981" />
                            <Text style={styles.creadorNombre}>XTheUchyX</Text>
                        </View>
                        <View style={styles.redesContainer}>
                            <Pressable style={[styles.btnRed, { backgroundColor: '#000000' }]} onPress={() => abrirEnlace('https://www.tiktok.com/@xtheuchyx')}>
                                <FontAwesome name="music" size={20} color="#fff" />
                            </Pressable>
                            <Pressable style={[styles.btnRed, { backgroundColor: '#1877F2' }]} onPress={() => abrirEnlace('https://www.facebook.com/XTheUchyX')}>
                                <FontAwesome name="facebook" size={20} color="#fff" />
                            </Pressable>
                            <Pressable style={[styles.btnRed, { backgroundColor: '#FF0000' }]} onPress={() => abrirEnlace('https://www.youtube.com/@XTheUchyX')}>
                                <FontAwesome name="youtube-play" size={20} color="#fff" />
                            </Pressable>
                        </View>
                    </View>
                </View>
            </ScrollView>

            <ImagePickerModal
                visible={modalImagenVisible}
                onClose={() => setModalImagenVisible(false)}
                onImageSelected={(uri) => setImagenGranja(uri)}
            />
        </View>
    );
};

export default Configuracion;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    btnVolver: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#E2E8F0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitulo: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    formContainer: {
        padding: 20,
    },
    seccion: {
        marginBottom: 25,
    },
    seccionTitulo: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 15,
    },
    inputGroup: {
        marginBottom: 15,
    },
    label: {
        color: '#64748B',
        marginBottom: 8,
        fontSize: 14,
    },
    input: {
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        padding: 15,
        color: '#1E293B',
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    helpText: {
        color: '#64748B',
        fontSize: 12,
        marginTop: 6,
    },
    imagenContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15
    },
    btnImagen: {
        width: 100,
        height: 100,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center'
    },
    imagenPreview: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover'
    },
    placeholderImagen: {
        alignItems: 'center',
        gap: 5
    },
    placeholderText: {
        color: '#64748B',
        fontSize: 12
    },
    btnEliminarImagen: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#E2E8F0',
        justifyContent: 'center',
        alignItems: 'center'
    },
    btnGuardar: {
        backgroundColor: '#10B981',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        borderRadius: 12,
        gap: 10,
        marginTop: 10,
    },
    btnDisabled: {
        opacity: 0.7,
    },
    btnGuardarText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    // Estilos Creador
    seccionCreador: {
        marginTop: 20,
    },
    creadorCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        gap: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0'
    },
    creadorInfo: {
        alignItems: 'center',
        gap: 10
    },
    creadorNombre: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B'
    },
    redesContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 15
    },
    btnRed: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    }
});
