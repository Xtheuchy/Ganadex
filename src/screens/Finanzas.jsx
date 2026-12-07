import { Pressable, StyleSheet, Text, TextInput, View, FlatList, Modal, ActivityIndicator, Animated, InteractionManager } from "react-native"
import Layout from "../Layout/Layout";
import { FontAwesome } from "@expo/vector-icons";
import { useState, useCallback, useEffect, useRef } from "react";
import { useFocusEffect } from '@react-navigation/native';
import { finanzasServicio } from "../services/finanzasService";
import { getDB } from "../database/bd";
import AlertaModal from "../components/AlertaModal";
import FinanzaCard from "../components/FinanzaCard";
import FinanzaDetalleModal from "../components/FinanzaDetalleModal";
import FinanzaFormModal from "../components/Finanzas/FinanzaFormModal";
import { configurarNavegacionSistema } from '../utils/uiUtils';

const Finanzas = () => {

    // Estados principales
    const [finanzas, setFinanzas] = useState([]);
    const [filtroTipo, setFiltroTipo] = useState('todos');
    const [filtroTipoList, setFiltroTipoList] = useState('todos');
    const [modal, setModal] = useState(false);
    const [editandoId, setEditandoId] = useState(null);
    const [formInitialValues, setFormInitialValues] = useState(null);

    // Estados auxiliares
    const [animalesDisponibles, setAnimalesDisponibles] = useState([]);
    const [lotes, setLotes] = useState([]);
    const [limiteFinanzas, setLimiteFinanzas] = useState(15);

    // Stagger/Debounce updates to decouple UI active states from list rendering
    useEffect(() => {
        const timer = setTimeout(() => {
            setFiltroTipoList(filtroTipo);
        }, 50);
        return () => clearTimeout(timer);
    }, [filtroTipo]);

    useEffect(() => {
        setLimiteFinanzas(15);
    }, [filtroTipo]);

    // Estado para alertas
    const [alerta, setAlerta] = useState({
        visible: false,
        tipo: 'info',
        titulo: '',
        mensaje: ''
    });

    // Estado para confirmación de eliminación
    const [modalEliminar, setModalEliminar] = useState(false);
    const [itemAEliminar, setItemAEliminar] = useState(null);
    const [confirmarEliminarTexto, setConfirmarEliminarTexto] = useState('');

    // Estado para detalle
    const [modalDetalle, setModalDetalle] = useState(false);
    const [itemSeleccionado, setItemSeleccionado] = useState(null);

    // Estado de carga inicial
    const [cargando, setCargando] = useState(true);
    const isFirstLoad = useRef(true);
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const hasAnimated = useRef(false);
    const listFadeAnim = useRef(new Animated.Value(1)).current;

    // Fade-in al enfocar o al terminar carga inicial
    useEffect(() => {
        if (!cargando && !hasAnimated.current) {
            hasAnimated.current = true;
            fadeAnim.setValue(0);
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
            }).start();
        }
    }, [cargando]);

    // Fade-in suave en la lista al cambiar filtro
    useEffect(() => {
        if (!cargando) {
            listFadeAnim.setValue(0);
            Animated.timing(listFadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    }, [filtroTipoList]);



    useFocusEffect(
        useCallback(() => {
            setCargando(true);
            const task = InteractionManager.runAfterInteractions(() => {
                cargarFinanzas();
                cargarAnimales();
            });

            return () => {
                task.cancel();
            };
        }, [])
    );

    const cargarFinanzas = async () => {
        if (isFirstLoad.current) {
            setCargando(true);
        }
        try {
            const data = await finanzasServicio.obtenerFinanzas();
            setFinanzas(data);
            isFirstLoad.current = false;
        } catch (error) {
            console.log('Error cargando finanzas', error);
        } finally {
            setCargando(false);
        }
    };

    const cargarAnimales = async (finanzaIdEnEdicion = null) => {
        try {
            const bd = await getDB();
            let query = 'SELECT * FROM animales WHERE estado = "activo" ORDER BY nombre';
            let params = [];

            if (finanzaIdEnEdicion) {
                query = `
                    SELECT a.* FROM animales a 
                    WHERE a.estado = "activo" 
                       OR a.id IN (SELECT fa.animal_id FROM finanzas_animales fa WHERE fa.finanza_id = ?)
                    ORDER BY a.nombre
                `;
                params = [finanzaIdEnEdicion];
            }

            const [animales, lotesDb] = await Promise.all([
                bd.getAllAsync(query, ...params),
                bd.getAllAsync('SELECT id, nombre FROM tipo_animales ORDER BY nombre')
            ]);
            setAnimalesDisponibles(animales);
            setLotes(lotesDb);
        } catch (error) {
            console.log('Error cargando animales/lotes', error);
        }
    };

    const mostrarAlerta = (tipo, titulo, mensaje) => {
        setAlerta({ visible: true, tipo, titulo, mensaje });
    };

    const cerrarAlerta = () => {
        setAlerta({ ...alerta, visible: false });
    };

    const handleModal = () => {
        if (modal) {
            setFormInitialValues(null);
            setEditandoId(null);
            cargarAnimales(); // Recargar la lista limpia de activos
        } else {
            setEditandoId(null);
        }
        setModal(!modal);
    };

    const guardarFinanza = async (values) => {
        try {
            const descLimpia = values.descripcion ? values.descripcion.trim() : '';
            if (editandoId) {
                await finanzasServicio.actualizarFinanza(
                    editandoId,
                    values.tipo,
                    values.razon,
                    parseFloat(values.monto),
                    descLimpia,
                    values.fecha,
                    values.animalesSeleccionados
                );
                mostrarAlerta('success', '¡Actualizado!', 'El movimiento se actualizó correctamente');
            } else {
                await finanzasServicio.crearFinanza(
                    values.tipo,
                    values.razon,
                    parseFloat(values.monto),
                    descLimpia,
                    values.fecha,
                    values.animalesSeleccionados
                );
                mostrarAlerta('success', '¡Registrado!', 'El movimiento se registró correctamente');
            }
            await cargarFinanzas();
            handleModal();
        } catch (error) {
            mostrarAlerta('error', 'Error', error.message || 'No se pudo guardar');
        }
    };

    const abrirEditar = async (item) => {
        try {
            // Recargar animales disponibles incluyendo los ya vinculados a este movimiento
            await cargarAnimales(item.id);

            const animalesVinculados = await finanzasServicio.obtenerAnimalesDeFinanza(item.id);
            const animalesIds = animalesVinculados.map(a => a.id);

            setFormInitialValues({
                tipo: item.tipo,
                razon: item.razon,
                monto: item.monto,
                descripcion: item.descripcion || '',
                fecha: item.fecha,
                animalesSeleccionados: animalesIds
            });
            setEditandoId(item.id);
            setModal(true);
        } catch (error) {
            console.log('Error abriendo editor de finanzas', error);
            mostrarAlerta('error', 'Error', 'No se pudieron cargar los detalles del movimiento');
        }
    };

    const mostrarConfirmacionEliminar = (item) => {
        setItemAEliminar(item);
        setConfirmarEliminarTexto('');
        setModalEliminar(true);
    };

    const confirmarEliminar = async () => {
        try {
            await finanzasServicio.eliminarFinanza(itemAEliminar.id);
            await cargarFinanzas();
            setModalEliminar(false);
            setItemAEliminar(null);
            setConfirmarEliminarTexto('');
            mostrarAlerta('success', '¡Eliminado!', 'El movimiento se eliminó correctamente');
        } catch (error) {
            setModalEliminar(false);
            mostrarAlerta('error', 'Error', 'No se pudo eliminar');
        }
    };

    const abrirDetalle = (item) => {
        setItemSeleccionado(item);
        setModalDetalle(true);
    };

    const renderFinanzaItem = useCallback(({ item }) => (
        <FinanzaCard
            item={item}
            onEditar={abrirEditar}
            onEliminar={mostrarConfirmacionEliminar}
            onPress={abrirDetalle}
        />
    ), [abrirEditar, mostrarConfirmacionEliminar, abrirDetalle]);

    const filtrando = filtroTipo !== filtroTipoList;

    const finanzasFiltradas = filtroTipoList === 'todos'
        ? finanzas
        : finanzas.filter(f => f.tipo === filtroTipoList);

    return (
        <Layout>
            {(cargando && finanzas.length === 0) ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 }}>
                    <ActivityIndicator size="large" color="#10B981" />
                    <Text style={{ color: '#64748B', fontSize: 14, fontWeight: '600' }}>Cargando datos...</Text>
                </View>
            ) : (
                <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
                    {/* Botón agregar */}
                    <Pressable style={styles.btnRegistro} onPress={handleModal}>
                        <FontAwesome name="plus" size={14} color="#fff" />
                        <Text style={styles.btnRegistroText}>Registrar movimiento</Text>
                    </Pressable>

                    {/* Filtros */}
                    <View style={styles.filtros}>
                        <Pressable
                            style={[styles.filtroBtn, filtroTipo === 'todos' && styles.filtroActivo]}
                            onPress={() => setFiltroTipo('todos')}
                        >
                            <Text style={[styles.filtroText, filtroTipo === 'todos' && styles.filtroTextActivo]}>Todos</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.filtroBtn, filtroTipo === 'ingreso' && styles.filtroIngreso]}
                            onPress={() => setFiltroTipo('ingreso')}
                        >
                            <Text style={[styles.filtroText, filtroTipo === 'ingreso' && styles.filtroTextActivo]}>Ingresos</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.filtroBtn, filtroTipo === 'egreso' && styles.filtroEgreso]}
                            onPress={() => setFiltroTipo('egreso')}
                        >
                            <Text style={[styles.filtroText, filtroTipo === 'egreso' && styles.filtroTextActivo]}>Egresos</Text>
                        </Pressable>
                    </View>

                    {/* Contenido (Loader y lista animada) */}
                    <View style={styles.content}>
                        {filtrando ? (
                            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 50 }}>
                                <ActivityIndicator size="large" color="#10B981" />
                                <Text style={{ color: '#64748B', fontSize: 14, fontWeight: '600' }}>Cargando datos...</Text>
                            </View>
                        ) : (
                            <Animated.View style={{ flex: 1, opacity: listFadeAnim }}>
                                <FlatList
                                    data={finanzasFiltradas.slice(0, limiteFinanzas)}
                                    keyExtractor={(item) => item.id.toString()}
                                    contentContainerStyle={{ paddingBottom: 110 }}
                                    showsVerticalScrollIndicator={true}
                                    renderItem={renderFinanzaItem}
                                    initialNumToRender={8}
                                    maxToRenderPerBatch={8}
                                    windowSize={5}
                                    removeClippedSubviews={true}
                                    onEndReached={() => {
                                        if (limiteFinanzas < finanzasFiltradas.length) {
                                            setLimiteFinanzas(prev => prev + 15);
                                        }
                                    }}
                                    onEndReachedThreshold={0.4}
                                    ListEmptyComponent={
                                        <View style={styles.emptyContainer}>
                                            <FontAwesome name="money" size={50} color="#475569" />
                                            <Text style={styles.emptyText}>No hay movimientos registrados</Text>
                                            <Text style={styles.emptySubtext}>Presiona el botón para agregar uno</Text>
                                        </View>
                                    }
                                />
                            </Animated.View>
                        )}
                    </View>
                </Animated.View>
            )}

            {/* Formulario Modal */}
            <FinanzaFormModal
                visible={modal}
                editandoId={editandoId}
                initialValues={formInitialValues}
                onClose={handleModal}
                onSave={guardarFinanza}
                animales={animalesDisponibles}
                lotes={lotes}
            />

            {/* Modal eliminar */}
            <Modal
                visible={modalEliminar}
                transparent
                animationType="fade"
                onRequestClose={() => setModalEliminar(false)}
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalConfirmacion}>
                        <View style={styles.iconoWarning}>
                            <FontAwesome name="exclamation-triangle" size={40} color="#F59E0B" />
                        </View>
                        <Text style={styles.tituloConfirmacion}>¿Eliminar movimiento?</Text>
                        <Text style={styles.mensajeConfirmacion}>Esta acción no se puede deshacer. Para proceder, escribe la palabra "ELIMINAR" abajo:</Text>
                        <TextInput
                            style={styles.inputConfirmarEliminar}
                            value={confirmarEliminarTexto}
                            onChangeText={setConfirmarEliminarTexto}
                            placeholder="Escribe ELIMINAR"
                            placeholderTextColor="#94A3B8"
                            autoCapitalize="characters"
                            autoCorrect={false}
                        />
                        <View style={styles.botonesConfirmacion}>
                            <Pressable style={styles.btnCancelar} onPress={() => setModalEliminar(false)}>
                                <Text style={{ color: '#475569', fontWeight: '600' }}>Cancelar</Text>
                            </Pressable>
                            <Pressable
                                style={[
                                    styles.btnEliminar,
                                    confirmarEliminarTexto.trim().toLowerCase() !== 'eliminar' && styles.btnEliminarDeshabilitado
                                ]}
                                onPress={confirmarEliminar}
                                disabled={confirmarEliminarTexto.trim().toLowerCase() !== 'eliminar'}
                            >
                                <FontAwesome name="trash" size={16} color="#fff" />
                                <Text style={{ color: '#fff', fontWeight: '600' }}>Eliminar</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            <AlertaModal visible={alerta.visible} tipo={alerta.tipo} titulo={alerta.titulo} mensaje={alerta.mensaje} onClose={cerrarAlerta} />
            <FinanzaDetalleModal
                visible={modalDetalle}
                item={itemSeleccionado}
                onClose={() => setModalDetalle(false)}
            />
        </Layout >
    );
};

export default Finanzas;

const styles = StyleSheet.create({
    content: { flex: 1 },
    btnRegistro: {
        marginTop: 10,
        backgroundColor: "#10B981",
        paddingVertical: 12,
        justifyContent: "center",
        alignItems: "center",
        gap: 10,
        flexDirection: "row",
        borderRadius: 8,
    },
    btnRegistroText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 15,
    },
    filtros: { flexDirection: 'row', marginVertical: 15, gap: 10 },
    filtroBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    filtroActivo: { backgroundColor: '#10B981', borderColor: '#10B981' },
    filtroIngreso: { backgroundColor: '#10B981', borderColor: '#10B981' },
    filtroEgreso: { backgroundColor: '#EF4444', borderColor: '#EF4444' },
    filtroText: { color: '#64748B', fontWeight: '600', fontSize: 14 },
    filtroTextActivo: { color: '#fff' },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 60,
        padding: 20,
    },
    emptyText: {
        color: '#94A3B8',
        textAlign: 'center',
        marginTop: 15,
        fontSize: 16,
        fontWeight: '600',
    },
    emptySubtext: {
        color: '#64748B',
        textAlign: 'center',
        marginTop: 5,
        fontSize: 13,
    },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    btnCancelar: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    modalConfirmacion: { width: '85%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, alignItems: 'center' },
    iconoWarning: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(245,158,11,0.15)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    tituloConfirmacion: { fontSize: 20, fontWeight: 'bold', color: '#1E293B', marginBottom: 8 },
    mensajeConfirmacion: { fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 24 },
    botonesConfirmacion: { flexDirection: 'row', gap: 12, width: '100%' },
    btnEliminar: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: '#EF4444', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    btnEliminarDeshabilitado: { backgroundColor: '#FCA5A5', opacity: 0.6 },
    inputConfirmarEliminar: {
        width: '100%',
        backgroundColor: '#F8FAFC',
        borderRadius: 10,
        color: '#1E293B',
        paddingHorizontal: 15,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 20,
        textAlign: 'center',
        fontWeight: 'bold',
        fontSize: 16,
    },
});