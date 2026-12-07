import { Image, Pressable, StyleSheet, Text, TextInput, View, FlatList, Modal, ActivityIndicator, Animated, InteractionManager } from "react-native"
import Layout from "../Layout/Layout";
import { FontAwesome } from "@expo/vector-icons";
import { useState, useCallback, useRef, useEffect } from "react";
import { useFocusEffect } from '@react-navigation/native';
import { animalServicio } from "../services/animalService";
import TipoAnimalCard from "../components/TipoAnimalCard";
import AlertaModal from "../components/AlertaModal";
import ImagePickerModal from '../components/ImagePickerModal';
import { configurarNavegacionSistema } from '../utils/uiUtils';

// Imagen por defecto cuando no hay foto
const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

const Ganados = ({ navigation }) => {
    const [modal, setModal] = useState(false);
    const [modificar, setModificar] = useState(false);
    const [tipoAnimales, setTipoAnimales] = useState([]);
    const [tipoAnimal, setTipoAnimal] = useState({
        id: null,
        nombre: '',
        foto: null,
        diasGestacion: '283'
    });

    const [cargando, setCargando] = useState(true);
    const isFirstLoad = useRef(true);
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const hasAnimated = useRef(false);

    const [modalEliminar, setModalEliminar] = useState(false);
    const [itemAEliminar, setItemAEliminar] = useState(null);
    const [modalImagenVisible, setModalImagenVisible] = useState(false);
    const [numAnimales, setNumAnimales] = useState(0);
    const [textoConfirmacion, setTextoConfirmacion] = useState('');

    // Estado para errores de validación
    const [errores, setErrores] = useState({});

    // Estado para alertas atractivas
    const [alerta, setAlerta] = useState({
        visible: false,
        tipo: 'info',
        titulo: '',
        mensaje: ''
    });

    // Función para mostrar alertas
    const mostrarAlerta = (tipo, titulo, mensaje) => {
        setAlerta({ visible: true, tipo, titulo, mensaje });
    };

    const cerrarAlerta = () => {
        setAlerta({ ...alerta, visible: false });
    };

    //Abre y cierra el modal
    const handleModal = useCallback(() => {
        setModal(prev => {
            if (prev) {
                // Limpiar todo el formulario al cerrar
                setModificar(false)
                setErrores({})
                setTipoAnimal({ id: null, nombre: '', foto: null, diasGestacion: '283' })
            }
            return !prev;
        });
    }, []);

    // Función de validación
    const validarFormulario = () => {
        const nuevosErrores = {};
        const nombre = tipoAnimal.nombre.trim();
        const dias = parseInt(tipoAnimal.diasGestacion, 10);

        // Validar que no esté vacío
        if (!nombre) {
            nuevosErrores.nombre = 'El nombre es obligatorio';
        }
        // Validar longitud mínima
        else if (nombre.length < 2) {
            nuevosErrores.nombre = 'El nombre debe tener al menos 2 caracteres';
        }
        // Validar longitud máxima
        else if (nombre.length > 30) {
            nuevosErrores.nombre = 'El nombre no puede exceder 30 caracteres';
        }
        // Validar que solo contenga letras y espacios
        else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(nombre)) {
            nuevosErrores.nombre = 'Solo se permiten letras y espacios';
        }

        if (isNaN(dias) || dias < 1 || dias > 700) {
            nuevosErrores.diasGestacion = 'Días de gestación inválidos (1 - 700)';
        }

        setErrores(nuevosErrores);
        return Object.keys(nuevosErrores).length === 0;
    }

    //Seleccionar imagen (cámara o galería)
    const seleccionarImagen = () => {
        setModalImagenVisible(true);
    };

    //Carga de metodos de la bd
    const cargarTipoAnimales = async () => {
        if (isFirstLoad.current) {
            setCargando(true);
        }
        try {
            const animales = await animalServicio.obtenerTipos();
            setTipoAnimales(animales);
            isFirstLoad.current = false;
        } catch (error) {
            alert("Error: No se pudo obtener los animales");
        } finally {
            setCargando(false);
        }
    }

    // Fade-in suave al enfocar o cuando termina la carga
    useEffect(() => {
        if (!cargando && !hasAnimated.current) {
            hasAnimated.current = true;
            fadeAnim.setValue(0);
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
            }).start();
        }
    }, [cargando]);

    // Cargar datos y resetear al enfocar
    useFocusEffect(
        useCallback(() => {
            // Resetear estados y modales
            setModal(false);
            setModificar(false);
            setModalEliminar(false);
            setItemAEliminar(null);
            setErrores({});
            setAlerta({ visible: false, tipo: 'info', titulo: '', mensaje: '' });
            setTipoAnimal({ id: null, nombre: '', foto: null, diasGestacion: '283' });

            setCargando(true);
            const task = InteractionManager.runAfterInteractions(() => {
                cargarTipoAnimales();
            });

            return () => {
                task.cancel();
            };
        }, [])
    );


    //Registrar tipo de animal 
    const RegistrarTipo = async () => {
        // Validar antes de proceder
        if (!validarFormulario()) return;

        try {
            const nombreLimpio = tipoAnimal.nombre.trim();
            const diasGestacionNum = parseInt(tipoAnimal.diasGestacion, 10) || 283;

            if (tipoAnimal.id) {
                await animalServicio.modificarTipo(tipoAnimal.id, nombreLimpio, tipoAnimal.foto, diasGestacionNum)
                await cargarTipoAnimales()
                setTipoAnimal({ id: null, nombre: '', foto: null, diasGestacion: '283' })
                setErrores({})
                handleModal()
                mostrarAlerta('success', '¡Modificado!', 'La especie se modificó correctamente')
            } else {
                await animalServicio.crearTipo(nombreLimpio, tipoAnimal.foto, diasGestacionNum);
                await cargarTipoAnimales()
                setTipoAnimal({ id: null, nombre: '', foto: null, diasGestacion: '283' })
                setErrores({})
                handleModal()
                mostrarAlerta('success', '¡Registrado!', 'La especie se registró correctamente')
            }
        } catch (error) {
            mostrarAlerta('error', 'Error', error.message || 'Ocurrió un error')
        }
    }

    // Mostrar modal de confirmación para eliminar
    const mostrarConfirmacionEliminar = useCallback(async (item) => {
        try {
            const count = await animalServicio.contarAnimalesPorTipo(item.id);
            setNumAnimales(count);
            setTextoConfirmacion('');
            setItemAEliminar(item);
            setModalEliminar(true);
        } catch (error) {
            console.log("Error al contar animales para eliminar:", error);
            setItemAEliminar(item);
            setNumAnimales(0);
            setTextoConfirmacion('');
            setModalEliminar(true);
        }
    }, []);

    // Confirmar eliminación
    const confirmarEliminar = async () => {
        try {
            await animalServicio.eliminarTipo(itemAEliminar.id);
            await cargarTipoAnimales();
            setModalEliminar(false);
            setItemAEliminar(null);
            setNumAnimales(0);
            setTextoConfirmacion('');
            mostrarAlerta('success', '¡Eliminado!', 'La especie se eliminó correctamente')
        } catch (error) {
            setModalEliminar(false);
            mostrarAlerta('error', 'Error', error.message || 'No se pudo eliminar')
        }
    }

    // Cancelar eliminación
    const cancelarEliminar = () => {
        setModalEliminar(false);
        setItemAEliminar(null);
        setNumAnimales(0);
        setTextoConfirmacion('');
    }

    //Modificar tipo de animal 
    const modificarTipo = useCallback(async (item) => {
        setModificar(true)
        handleModal()
        setTipoAnimal({
            id: item.id,
            nombre: item.nombre,
            foto: item.imagen,
            diasGestacion: item.dias_gestacion ? item.dias_gestacion.toString() : '283'
        })
    }, [handleModal]);


    // Navegar al detalle del tipo de animal
    const irATipoDetalle = useCallback((item) => {
        navigation.navigate('GanadoDetalle', { tipoAnimal: item });
    }, [navigation]);

    // Renderizar cada tipo de animal usando el componente de card
    const renderItem = useCallback(({ item }) => (
        <TipoAnimalCard
            item={item}
            onEliminar={mostrarConfirmacionEliminar}
            onEditar={modificarTipo}
            onPress={irATipoDetalle}
        />
    ), [mostrarConfirmacionEliminar, modificarTipo, irATipoDetalle]);

    const esConfirmacionValida = !itemAEliminar || numAnimales === 0 || (textoConfirmacion.trim().toLowerCase() === itemAEliminar.nombre.trim().toLowerCase());

    return (
        <Layout>
            <View style={{ flex: 1 }}>
                <Pressable
                    style={styles.btnRegistro}
                    onPress={handleModal}
                >
                    <FontAwesome name="plus" size={14} color="#fff" />
                    <Text style={{ color: "#fff" }}>
                        Registrar nueva especie
                    </Text>
                </Pressable>
                {(cargando && tipoAnimales.length === 0) ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <ActivityIndicator size="large" color="#10B981" />
                        <Text style={{ color: '#64748B', marginTop: 10 }}>Cargando especies...</Text>
                    </View>
                ) : (
                    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
                        <FlatList
                            data={tipoAnimales}
                            keyExtractor={(item) => item.id.toString()}
                            renderItem={renderItem}
                            contentContainerStyle={{ paddingBottom: 120 }}
                            initialNumToRender={8}
                            maxToRenderPerBatch={8}
                            windowSize={5}
                            removeClippedSubviews={true}
                            ListEmptyComponent={
                                <Text style={{ color: '#64748B', textAlign: 'center', marginTop: 20 }}>
                                    No hay especies registradas.
                                </Text>
                            }
                        />
                    </Animated.View>
                )}
                {/* Modal de registro/modificación */}
                <Modal
                    visible={modal}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={handleModal}
                    onShow={configurarNavegacionSistema}
                    statusBarTranslucent={true}
                    navigationBarTranslucent={true}
                >
                    <Pressable
                        style={styles.modalOverlay}
                        onPress={handleModal}
                    >
                        <Pressable
                            style={styles.modalRegistro}
                            onPress={(e) => e.stopPropagation()}
                        >
                            <Text style={styles.modalTitulo}>
                                {modificar ? 'Modificar especie' : 'Nueva especie'}
                            </Text>

                            {/* Campo nombre con validación */}
                            <View style={styles.inputContainer}>
                                <TextInput
                                    style={[
                                        styles.input,
                                        errores.nombre && styles.inputError
                                    ]}
                                    value={tipoAnimal.nombre}
                                    onChangeText={(texto) => {
                                        setTipoAnimal({ ...tipoAnimal, nombre: texto })
                                        // Limpiar error mientras escribe
                                        if (errores.nombre) setErrores({})
                                    }}
                                    placeholderTextColor='#94A3B8'
                                    placeholder="Ej. Oveja"
                                    maxLength={30}
                                    autoFocus={true}
                                />
                                {errores.nombre && (
                                    <View style={styles.errorContainer}>
                                        <FontAwesome name="exclamation-circle" size={12} color="#EF4444" />
                                        <Text style={styles.errorText}>{errores.nombre}</Text>
                                    </View>
                                )}
                                <Text style={styles.charCount}>
                                    {tipoAnimal.nombre.length}/30
                                </Text>
                            </View>

                            {/* Campo Días de Gestación */}
                            <View style={styles.inputContainer}>
                                <Text style={{ color: '#64748B', fontSize: 13, marginBottom: 4 }}>Días promedio de gestación</Text>
                                <TextInput
                                    style={[
                                        styles.input,
                                        errores.diasGestacion && styles.inputError
                                    ]}
                                    value={tipoAnimal.diasGestacion}
                                    onChangeText={(texto) => {
                                        setTipoAnimal({ ...tipoAnimal, diasGestacion: texto.replace(/[^0-9]/g, '') })
                                        if (errores.diasGestacion) setErrores({ ...errores, diasGestacion: undefined })
                                    }}
                                    placeholderTextColor='#94A3B8'
                                    placeholder="Ej. 283"
                                    keyboardType="numeric"
                                    maxLength={3}
                                />
                                {errores.diasGestacion && (
                                    <View style={styles.errorContainer}>
                                        <FontAwesome name="exclamation-circle" size={12} color="#EF4444" />
                                        <Text style={styles.errorText}>{errores.diasGestacion}</Text>
                                    </View>
                                )}
                            </View>

                            <Pressable style={styles.btnSeleccionarFoto} onPress={seleccionarImagen}>
                                <FontAwesome name="camera" size={16} color="#fff" />
                                <Text style={styles.btnSeleccionarFotoText}>Seleccionar foto</Text>
                            </Pressable>

                            {/* Vista previa: Muestra imagen seleccionada o placeholder */}
                            <View style={styles.previewContainer}>
                                <Image
                                    source={{ uri: tipoAnimal.foto || IMAGEN_DEFAULT }}
                                    style={styles.previewImage}
                                />
                                {!tipoAnimal.foto && (
                                    <Text style={styles.previewText}>Imagen por defecto</Text>
                                )}
                            </View>

                            <View style={styles.botonesFormulario}>
                                <Pressable
                                    onPress={handleModal}
                                    style={styles.btnCancelarForm}
                                >
                                    <Text style={styles.textoCancelar}>Cancelar</Text>
                                </Pressable>
                                <Pressable
                                    onPress={RegistrarTipo}
                                    style={styles.btnGuardarForm}
                                >
                                    <FontAwesome name={modificar ? "pencil" : "save"} size={16} color="#fff" />
                                    <Text style={styles.textoGuardar}>{modificar ? 'Modificar' : 'Guardar'}</Text>
                                </Pressable>
                            </View>
                        </Pressable>
                    </Pressable>
                </Modal>

                {/* Modal de confirmación de eliminación */}
                <Modal
                    visible={modalEliminar}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={cancelarEliminar}
                    onShow={configurarNavegacionSistema}
                    statusBarTranslucent={true}
                    navigationBarTranslucent={true}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalConfirmacion}>
                            {/* Icono de advertencia */}
                            <View style={styles.iconoWarning}>
                                <FontAwesome name="exclamation-triangle" size={40} color="#F59E0B" />
                            </View>

                            {/* Título */}
                            <Text style={styles.tituloConfirmacion}>
                                ¿Eliminar especie?
                            </Text>

                            {/* Mensaje */}
                            <Text style={styles.mensajeConfirmacion}>
                                {itemAEliminar
                                    ? numAnimales > 0
                                        ? `Se eliminará "${itemAEliminar.nombre}" y todos sus ${numAnimales} animales asociados. Esta acción no se puede deshacer.`
                                        : `Se eliminará "${itemAEliminar.nombre}" de la aplicación. Esta acción no se puede deshacer.`
                                    : ''}
                            </Text>

                            {numAnimales > 0 && itemAEliminar && (
                                <View style={{ width: '100%' }}>
                                    <Text style={styles.textoInstruccionConfirmacion}>
                                        Escribe el nombre de la especie <Text style={{ fontWeight: 'bold', color: '#1E293B' }}>"{itemAEliminar.nombre}"</Text> para confirmar:
                                    </Text>
                                    <TextInput
                                        style={styles.inputConfirmacion}
                                        placeholder="Nombre de la especie"
                                        value={textoConfirmacion}
                                        onChangeText={setTextoConfirmacion}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                    />
                                </View>
                            )}

                            {/* Botones */}
                            <View style={styles.botonesConfirmacion}>
                                <Pressable
                                    style={styles.btnCancelar}
                                    onPress={cancelarEliminar}
                                >
                                    <Text style={styles.textoCancelar}>Cancelar</Text>
                                </Pressable>

                                <Pressable
                                    style={[styles.btnEliminar, !esConfirmacionValida && styles.btnEliminarDeshabilitado]}
                                    onPress={confirmarEliminar}
                                    disabled={!esConfirmacionValida}
                                >
                                    <FontAwesome name="trash" size={16} color="#fff" />
                                    <Text style={styles.textoEliminar}>Eliminar</Text>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>
            </View>

            {/* Alerta Modal Atractiva */}
            <AlertaModal
                visible={alerta.visible}
                tipo={alerta.tipo}
                titulo={alerta.titulo}
                mensaje={alerta.mensaje}
                onClose={cerrarAlerta}
            />

            <ImagePickerModal
                visible={modalImagenVisible}
                onClose={() => setModalImagenVisible(false)}
                onImageSelected={(uri) => setTipoAnimal({ ...tipoAnimal, foto: uri })}
            />
        </Layout>
    )
}
export default Ganados;
const styles = StyleSheet.create({
    text: {
        color: "#fff"
    },
    btnRegistro: {
        marginTop: 10,
        backgroundColor: "#10B981",
        paddingVertical: 10,
        justifyContent: "center",
        alignItems: "center",
        gap: 10,
        flexDirection: "row",
        borderRadius: 5,
    },
    modalRegistro: {
        width: '85%',
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 20,
    },
    botonesFormulario: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
        marginTop: 10,
    },
    btnCancelarForm: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    btnGuardarForm: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: '#10B981',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    textoGuardar: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    // Estilos para modal de confirmación de eliminación
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalConfirmacion: {
        width: '85%',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 20,
    },
    iconoWarning: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(245, 158, 11, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    tituloConfirmacion: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 8,
        textAlign: 'center',
    },
    mensajeConfirmacion: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 20,
    },
    botonesConfirmacion: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    btnCancelar: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    textoCancelar: {
        color: '#475569',
        fontWeight: '600',
        fontSize: 16,
    },
    btnEliminar: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        backgroundColor: '#EF4444',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    textoEliminar: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    // Estilos para formulario con validación
    modalTitulo: {
        color: '#1E293B',
        textAlign: 'center',
        marginVertical: 10,
        fontWeight: 'bold',
        fontSize: 16,
    },
    inputContainer: {
        width: '100%',
        marginBottom: 10,
    },
    input: {
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        color: '#1E293B',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    inputError: {
        borderColor: '#EF4444',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 6,
    },
    errorText: {
        color: '#EF4444',
        fontSize: 12,
    },
    charCount: {
        color: '#64748B',
        fontSize: 11,
        textAlign: 'right',
        marginTop: 4,
    },
    btnSeleccionarFoto: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#10B981',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
        marginVertical: 10,
    },
    btnSeleccionarFotoText: {
        color: '#fff',
        fontWeight: '600',
    },
    previewContainer: {
        alignItems: 'center',
        marginVertical: 10,
    },
    previewImage: {
        width: 120,
        height: 120,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#E2E8F0',
    },
    previewText: {
        color: '#64748B',
        fontSize: 11,
        marginTop: 4,
    },
    cardImage: {
        width: 100,
        height: 100,
        borderRadius: 8,
    },
    btnEliminarDeshabilitado: {
        backgroundColor: '#FDA4AF',
    },
    textoInstruccionConfirmacion: {
        fontSize: 13,
        color: '#64748B',
        textAlign: 'center',
        marginBottom: 8,
    },
    inputConfirmacion: {
        width: '100%',
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        color: '#1E293B',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 18,
        textAlign: 'center',
        fontSize: 15,
    },
});