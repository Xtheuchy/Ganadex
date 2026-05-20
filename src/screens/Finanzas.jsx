import { Pressable, StyleSheet, Text, TextInput, View, FlatList, Modal, ScrollView, Platform, ActivityIndicator } from "react-native"
import Layout from "../Layout/Layout";
import { FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { useState, useCallback, useEffect } from "react";
import { useFocusEffect } from '@react-navigation/native';
import { finanzasServicio, RAZONES_FINANZA } from "../services/finanzasService";
import { getDB } from "../database/bd";
import AlertaModal from "../components/AlertaModal";
import FinanzaCard from "../components/FinanzaCard";
import FinanzaDetalleModal from "../components/FinanzaDetalleModal";
import DateTimePicker from '@react-native-community/datetimepicker';
import { obtenerFechaLocal } from "../utils/dateUtils";
import { configurarNavegacionSistema } from '../utils/uiUtils';

const Finanzas = () => {
    // Estados principales
    const [finanzas, setFinanzas] = useState([]);
    const [filtroTipo, setFiltroTipo] = useState('todos');
    const [modal, setModal] = useState(false);

    // Estado para el formulario
    const [formulario, setFormulario] = useState({
        tipo: 'ingreso',
        razon: 'venta_animal',
        monto: '',
        descripcion: '',
        fecha: obtenerFechaLocal(),
        animalesSeleccionados: []
    });

    // Estados auxiliares
    const [animalesDisponibles, setAnimalesDisponibles] = useState([]);
    const [modalAnimales, setModalAnimales] = useState(false);
    const [busquedaAnimal, setBusquedaAnimal] = useState('');
    const [errores, setErrores] = useState({});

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

    // Estado para detalle
    const [modalDetalle, setModalDetalle] = useState(false);
    const [itemSeleccionado, setItemSeleccionado] = useState(null);

    // Estado para DatePicker
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [fechaTempDate, setFechaTempDate] = useState(new Date());

    // Carga inicial en background (cuando lazy: false monta el componente)
    useEffect(() => {
        cargarFinanzas();
        cargarAnimales();
    }, []);

    // Recargar datos al enfocar, pero sin resetear todo visualmente
    useFocusEffect(
        useCallback(() => {
            // Solo recargar datos silenciosamente
            cargarFinanzas();
            cargarAnimales();
        }, [])
    );

    const cargarFinanzas = async () => {
        try {
            const data = await finanzasServicio.obtenerFinanzas();
            setFinanzas(data);
        } catch (error) {
            console.log('Error cargando finanzas', error);
        } finally {
            setCargando(false);
        }
    };

    const cargarAnimales = async () => {
        try {
            const bd = await getDB();
            const animales = await bd.getAllAsync('SELECT * FROM animales WHERE estado = "activo" ORDER BY nombre');
            setAnimalesDisponibles(animales);
        } catch (error) {
            console.log('Error cargando animales', error);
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
            setFormulario({
                tipo: 'ingreso',
                razon: 'venta_animal',
                monto: '',
                descripcion: '',
                fecha: obtenerFechaLocal(),
                animalesSeleccionados: []
            });
            setErrores({});
        }
        setModal(!modal);
    };

    // Funciones para DatePicker
    const abrirDatePicker = () => {
        setFechaTempDate(new Date(formulario.fecha + 'T12:00:00'));
        setShowDatePicker(true);
    };

    const onChangeFecha = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
            if (event.type === 'set' && selectedDate) {
                setFormulario({ ...formulario, fecha: obtenerFechaLocal(selectedDate) });
            }
        } else {
            if (selectedDate) {
                setFechaTempDate(selectedDate);
            }
        }
    };

    const confirmarFechaIOS = () => {
        setFormulario({ ...formulario, fecha: obtenerFechaLocal(fechaTempDate) });
        setShowDatePicker(false);
    };

    const formatearFechaDisplay = (fechaStr) => {
        if (!fechaStr) return '—';
        const [year, month, day] = fechaStr.split('-').map(Number);
        const fecha = new Date(year, month - 1, day);
        return fecha.toLocaleDateString('es-PE', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    };

    const razonesActuales = finanzasServicio.obtenerRazonesPorTipo(formulario.tipo);
    const razonActual = Object.values(RAZONES_FINANZA).find(r => r.key === formulario.razon);
    const permiteAnimales = razonActual?.vinculaAnimal || false;

    const validarFormulario = () => {
        const nuevosErrores = {};
        if (!formulario.monto || parseFloat(formulario.monto) <= 0) {
            nuevosErrores.monto = 'El monto debe ser mayor a 0';
        }
        if (!formulario.fecha) {
            nuevosErrores.fecha = 'La fecha es obligatoria';
        }
        if (formulario.razon === 'venta_animal' && formulario.animalesSeleccionados.length === 0) {
            nuevosErrores.animales = 'Debe seleccionar al menos un animal';
        }
        setErrores(nuevosErrores);
        return Object.keys(nuevosErrores).length === 0;
    };

    const guardarFinanza = async () => {
        if (!validarFormulario()) return;
        try {
            await finanzasServicio.crearFinanza(
                formulario.tipo,
                formulario.razon,
                parseFloat(formulario.monto),
                formulario.descripcion,
                formulario.fecha,
                formulario.animalesSeleccionados
            );
            await cargarFinanzas();
            handleModal();
            mostrarAlerta('success', '¡Registrado!', 'El movimiento se registró correctamente');
        } catch (error) {
            mostrarAlerta('error', 'Error', error.message || 'No se pudo guardar');
        }
    };

    const mostrarConfirmacionEliminar = (item) => {
        setItemAEliminar(item);
        setModalEliminar(true);
    };

    const confirmarEliminar = async () => {
        try {
            await finanzasServicio.eliminarFinanza(itemAEliminar.id);
            await cargarFinanzas();
            setModalEliminar(false);
            setItemAEliminar(null);
            mostrarAlerta('success', '¡Eliminado!', 'El movimiento se eliminó correctamente');
        } catch (error) {
            setModalEliminar(false);
            mostrarAlerta('error', 'Error', 'No se pudo eliminar');
        }
    };

    const toggleAnimal = (animalId) => {
        const seleccionados = [...formulario.animalesSeleccionados];
        const index = seleccionados.indexOf(animalId);
        if (index > -1) {
            seleccionados.splice(index, 1);
        } else {
            seleccionados.push(animalId);
        }
        setFormulario({ ...formulario, animalesSeleccionados: seleccionados });
    };

    const abrirDetalle = (item) => {
        setItemSeleccionado(item);
        setModalDetalle(true);
    };

    // Estado de carga inicial
    const [cargando, setCargando] = useState(true);

    const finanzasFiltradas = filtroTipo === 'todos'
        ? finanzas
        : finanzas.filter(f => f.tipo === filtroTipo);

    return (
        <Layout>
            <View style={{ flex: 1 }}>
                <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 110 }} showsVerticalScrollIndicator={true}>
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

                    {/* Lista de finanzas usando map */}
                    {cargando ? (
                        <View style={{ marginTop: 50, alignItems: 'center' }}>
                            <ActivityIndicator size="large" color="#3B82F6" />
                            <Text style={{ marginTop: 10, color: '#94A3B8' }}>Cargando movimientos...</Text>
                        </View>
                    ) : finanzasFiltradas.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <FontAwesome name="money" size={50} color="#475569" />
                            <Text style={styles.emptyText}>No hay movimientos registrados</Text>
                            <Text style={styles.emptySubtext}>Presiona el botón para agregar uno</Text>
                        </View>
                    ) : (
                        finanzasFiltradas.map((item) => (
                            <FinanzaCard
                                key={item.id}
                                item={item}
                                onEliminar={mostrarConfirmacionEliminar}
                                onPress={abrirDetalle}
                            />
                        ))
                    )}
                </ScrollView>


                <Modal 
                    visible={modal} 
                    transparent 
                    animationType="fade" 
                    onRequestClose={handleModal} 
                    onShow={configurarNavegacionSistema}
                    statusBarTranslucent={true}
                    navigationBarTranslucent={true}
                >
                    <Pressable style={styles.modalOverlay} onPress={handleModal}>
                        <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
                            <ScrollView showsVerticalScrollIndicator={false}>
                                <Text style={styles.modalTitulo}>Nuevo movimiento</Text>

                                {/* Tipo */}
                                <Text style={styles.label}>Tipo</Text>
                                <View style={styles.tipoContainer}>
                                    <Pressable
                                        style={[styles.tipoBtn, formulario.tipo === 'ingreso' && styles.tipoBtnIngreso]}
                                        onPress={() => setFormulario({ ...formulario, tipo: 'ingreso', razon: 'venta_animal', animalesSeleccionados: [] })}
                                    >
                                        <FontAwesome name="arrow-up" size={14} color={formulario.tipo === 'ingreso' ? '#fff' : '#34D399'} />
                                        <Text style={[styles.tipoText, formulario.tipo === 'ingreso' && styles.tipoTextActivo]}>Ingreso</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.tipoBtn, formulario.tipo === 'egreso' && styles.tipoBtnEgreso]}
                                        onPress={() => setFormulario({ ...formulario, tipo: 'egreso', razon: 'alimentacion', animalesSeleccionados: [] })}
                                    >
                                        <FontAwesome name="arrow-down" size={14} color={formulario.tipo === 'egreso' ? '#fff' : '#EF4444'} />
                                        <Text style={[styles.tipoText, formulario.tipo === 'egreso' && styles.tipoTextActivo]}>Egreso</Text>
                                    </Pressable>
                                </View>

                                {/* Razón */}
                                <Text style={styles.label}>Razón</Text>
                                <View style={styles.razonesContainer}>
                                    {razonesActuales.map((razon) => (
                                        <Pressable
                                            key={razon.key}
                                            style={[styles.razonBtn, formulario.razon === razon.key && styles.razonBtnActivo]}
                                            onPress={() => setFormulario({ ...formulario, razon: razon.key, animalesSeleccionados: [] })}
                                        >
                                            <Text style={[styles.razonText, formulario.razon === razon.key && styles.razonTextActivo]}>
                                                {razon.label}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>

                                {/* Monto */}
                                <Text style={styles.label}>Monto (S/.)</Text>
                                <TextInput
                                    style={[styles.input, errores.monto && styles.inputError]}
                                    value={formulario.monto}
                                    onChangeText={(text) => {
                                        setFormulario({ ...formulario, monto: text.replace(/[^0-9.]/g, '') });
                                        if (errores.monto) setErrores({ ...errores, monto: null });
                                    }}
                                    placeholder="0.00"
                                    placeholderTextColor="#64748B"
                                    keyboardType="decimal-pad"
                                />
                                {errores.monto && <Text style={styles.errorText}>{errores.monto}</Text>}

                                {/* Fecha */}
                                <Text style={styles.label}>Fecha</Text>
                                <Pressable style={styles.datePickerBtn} onPress={abrirDatePicker}>
                                    <FontAwesome name="calendar" size={16} color="#3B82F6" />
                                    <Text style={styles.datePickerText}>{formatearFechaDisplay(formulario.fecha)}</Text>
                                </Pressable>

                                {/* Descripción */}
                                <Text style={styles.label}>Descripción (opcional)</Text>
                                <TextInput
                                    style={[styles.input, styles.inputMultiline]}
                                    value={formulario.descripcion}
                                    onChangeText={(text) => setFormulario({ ...formulario, descripcion: text })}
                                    placeholder="Detalles adicionales..."
                                    placeholderTextColor="#64748B"
                                    multiline
                                    numberOfLines={3}
                                />

                                {/* Animales */}
                                {permiteAnimales && (
                                    <View>
                                        <Text style={styles.label}>
                                            Animales {formulario.razon === 'venta_animal' ? '(obligatorio)' : '(opcional)'}
                                        </Text>
                                        <Pressable
                                            style={[styles.btnAnimales, errores.animales && styles.inputError]}
                                            onPress={() => setModalAnimales(true)}
                                        >
                                            <MaterialCommunityIcons name="cow" size={16} color="#fff" />
                                            <Text style={{ color: '#fff' }}>
                                                {formulario.animalesSeleccionados.length > 0
                                                    ? `${formulario.animalesSeleccionados.length} animal(es)`
                                                    : 'Seleccionar animales'
                                                }
                                            </Text>
                                        </Pressable>
                                        {errores.animales && <Text style={styles.errorText}>{errores.animales}</Text>}
                                    </View>
                                )}

                                {/* Botones */}
                                <View style={styles.botonesFormulario}>
                                    <Pressable style={styles.btnCancelar} onPress={handleModal}>
                                        <Text style={{ color: '#475569', fontWeight: '600' }}>Cancelar</Text>
                                    </Pressable>
                                    <Pressable style={styles.btnGuardar} onPress={guardarFinanza}>
                                        <FontAwesome name="save" size={16} color="#fff" />
                                        <Text style={{ color: '#fff', fontWeight: '600' }}>Guardar</Text>
                                    </Pressable>
                                </View>
                            </ScrollView>
                        </Pressable>
                    </Pressable>
                </Modal>

                {/* Modal animales */}
                <Modal 
                    visible={modalAnimales} 
                    transparent 
                    animationType="slide" 
                    onRequestClose={() => setModalAnimales(false)} 
                    onShow={configurarNavegacionSistema}
                    statusBarTranslucent={true}
                    navigationBarTranslucent={true}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalAnimales}>
                            <Text style={styles.modalTitulo}>Seleccionar animales</Text>

                            {/* Buscador de animales */}
                            <View style={styles.buscadorContainer}>
                                <FontAwesome name="search" size={16} color="#94A3B8" />
                                <TextInput
                                    style={styles.buscadorInput}
                                    placeholder="Buscar por nombre..."
                                    placeholderTextColor="#64748B"
                                    value={busquedaAnimal}
                                    onChangeText={setBusquedaAnimal}
                                />
                                {busquedaAnimal.length > 0 && (
                                    <Pressable onPress={() => setBusquedaAnimal('')}>
                                        <FontAwesome name="times-circle" size={16} color="#94A3B8" />
                                    </Pressable>
                                )}
                            </View>

                            <FlatList
                                data={animalesDisponibles.filter(a => a.nombre.toLowerCase().includes(busquedaAnimal.toLowerCase()))}
                                keyExtractor={(item) => item.id.toString()}
                                renderItem={({ item }) => (
                                    <Pressable
                                        style={[styles.animalItem, formulario.animalesSeleccionados.includes(item.id) && styles.animalSeleccionado]}
                                        onPress={() => toggleAnimal(item.id)}
                                    >
                                        <Text style={{ color: '#1E293B' }}>{item.nombre}</Text>
                                        {formulario.animalesSeleccionados.includes(item.id) && (
                                            <FontAwesome name="check" size={16} color="#34D399" />
                                        )}
                                    </Pressable>
                                )}
                                ListEmptyComponent={<Text style={styles.emptyText}>No se encontraron animales</Text>}
                            />
                            <Pressable style={styles.btnConfirmarAnimales} onPress={() => setModalAnimales(false)}>
                                <Text style={{ color: '#fff', fontWeight: '600' }}>Confirmar</Text>
                            </Pressable>
                        </View>
                    </View>
                </Modal>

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
                            <Text style={styles.mensajeConfirmacion}>Esta acción no se puede deshacer.</Text>
                            <View style={styles.botonesConfirmacion}>
                                <Pressable style={styles.btnCancelar} onPress={() => setModalEliminar(false)}>
                                    <Text style={{ color: '#475569', fontWeight: '600' }}>Cancelar</Text>
                                </Pressable>
                                <Pressable style={styles.btnEliminar} onPress={confirmarEliminar}>
                                    <FontAwesome name="trash" size={16} color="#fff" />
                                    <Text style={{ color: '#fff', fontWeight: '600' }}>Eliminar</Text>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>

                {/* DatePicker para iOS */}
                {Platform.OS === 'ios' && showDatePicker && (
                    <Modal 
                        visible={showDatePicker} 
                        transparent 
                        animationType="fade" 
                        onRequestClose={() => setShowDatePicker(false)} 
                        onShow={configurarNavegacionSistema}
                        statusBarTranslucent={true}
                        navigationBarTranslucent={true}
                    >
                        <Pressable style={styles.modalOverlay} onPress={() => setShowDatePicker(false)}>
                            <Pressable style={styles.modalFecha} onPress={(e) => e.stopPropagation()}>
                                <FontAwesome name="calendar" size={40} color="#3B82F6" style={{ marginBottom: 15 }} />
                                <Text style={styles.modalTitulo}>Seleccionar fecha</Text>
                                <DateTimePicker
                                    value={fechaTempDate}
                                    mode="date"
                                    display="spinner"
                                    onChange={onChangeFecha}
                                    textColor="#fff"
                                    style={{ width: '100%', height: 150 }}
                                />
                                <View style={styles.botonesFormulario}>
                                    <Pressable style={styles.btnCancelar} onPress={() => setShowDatePicker(false)}>
                                        <Text style={{ color: '#475569', fontWeight: '600' }}>Cancelar</Text>
                                    </Pressable>
                                    <Pressable style={styles.btnGuardar} onPress={confirmarFechaIOS}>
                                        <FontAwesome name="check" size={16} color="#fff" />
                                        <Text style={{ color: '#fff', fontWeight: '600' }}>Aplicar</Text>
                                    </Pressable>
                                </View>
                            </Pressable>
                        </Pressable>
                    </Modal>
                )}

                {/* DatePicker para Android */}
                {Platform.OS === 'android' && showDatePicker && (
                    <DateTimePicker
                        value={fechaTempDate}
                        mode="date"
                        display="calendar"
                        onChange={onChangeFecha}
                    />
                )}
            </View>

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
    titulo: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#1E293B',
        marginTop: 15,
        marginBottom: 10,
    },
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
    modalContent: { width: '90%', maxHeight: '85%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
    modalTitulo: { color: '#1E293B', fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
    label: { color: '#64748B', fontSize: 13, marginBottom: 8, marginTop: 15 },
    tipoContainer: { flexDirection: 'row', gap: 10 },
    tipoBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
    tipoBtnIngreso: { backgroundColor: '#10B981', borderColor: '#10B981' },
    tipoBtnEgreso: { backgroundColor: '#EF4444', borderColor: '#EF4444' },
    tipoText: { color: '#64748B', fontWeight: '600' },
    tipoTextActivo: { color: '#fff' },
    razonesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    razonBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
    razonBtnActivo: { backgroundColor: '#10B981', borderColor: '#10B981' },
    razonText: { color: '#64748B', fontSize: 12 },
    razonTextActivo: { color: '#fff' },
    input: { backgroundColor: '#F8FAFC', borderRadius: 10, color: '#1E293B', paddingHorizontal: 15, paddingVertical: 12, borderWidth: 1, borderColor: '#E2E8F0' },
    inputMultiline: { textAlignVertical: 'top', minHeight: 80 },
    inputError: { borderColor: '#EF4444' },
    errorText: { color: '#EF4444', fontSize: 12, marginTop: 5 },
    btnAnimales: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#10B981', paddingVertical: 12, borderRadius: 10 },
    botonesFormulario: { flexDirection: 'row', gap: 12, marginTop: 25 },
    btnCancelar: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    btnGuardar: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: '#10B981', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    modalAnimales: { width: '90%', maxHeight: '70%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
    animalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 15, backgroundColor: '#F8FAFC', borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
    animalSeleccionado: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#10B981' },
    btnConfirmarAnimales: { backgroundColor: '#10B981', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 15 },
    modalConfirmacion: { width: '85%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, alignItems: 'center' },
    iconoWarning: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(245,158,11,0.15)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    tituloConfirmacion: { fontSize: 20, fontWeight: 'bold', color: '#1E293B', marginBottom: 8 },
    mensajeConfirmacion: { fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 24 },
    botonesConfirmacion: { flexDirection: 'row', gap: 12, width: '100%' },
    btnEliminar: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: '#EF4444', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    // Estilos buscador
    buscadorContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 10, paddingHorizontal: 15, marginBottom: 15, borderWidth: 1, borderColor: '#E2E8F0' },
    buscadorInput: { flex: 1, color: '#1E293B', paddingVertical: 12, paddingHorizontal: 10, fontSize: 16 },
    // Estilos DatePicker
    datePickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDF4', padding: 14, borderRadius: 10, gap: 12, borderWidth: 1, borderColor: '#10B981' },
    datePickerText: { color: '#10B981', fontSize: 15, fontWeight: '600' },
    modalFecha: { width: '85%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, alignItems: 'center' },
});