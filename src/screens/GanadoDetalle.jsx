import React, { useState, useCallback, useRef } from 'react';
import { View, Text, Image, StyleSheet, FlatList, Pressable, Modal, TextInput, Platform, ActivityIndicator, ScrollView } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import AnimalCard from '../components/AnimalCard';
import AlertaModal from '../components/AlertaModal';
import { animalIndividualServicio, ESTADOS_ANIMAL } from '../services/animalIndividualService';
import { fichaServicio } from '../services/fichaService';
import ImagePickerModal from '../components/ImagePickerModal';
import { Picker } from '@react-native-picker/picker';
import { obtenerFechaLocal, formatFecha } from '../utils/dateUtils';
import { configurarNavegacionSistema } from '../utils/uiUtils';

const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

const FORM_INICIAL = {
    id: null, nombre: '', arete: '', raza: '', fecha_nacimiento: '',
    genero: 'macho', estado: 'activo', imagen: null, padre_id: null, madre_id: null,
};

const GanadoDetalle = ({ route, navigation }) => {
    const { tipoAnimal } = route.params;

    const [animales, setAnimales] = useState([]);
    const [cargandoMas, setCargandoMas] = useState(false);
    const [hayMas, setHayMas] = useState(true);
    const paginaRef = useRef(0);
    const busquedaActual = useRef('');

    const [modalVisible, setModalVisible] = useState(false);
    const [modoEditar, setModoEditar] = useState(false);
    const [animalForm, setAnimalForm] = useState(FORM_INICIAL);

    // Selector de fecha de nacimiento
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [fechaTemp, setFechaTemp] = useState(new Date());

    const [padresDisponibles, setPadresDisponibles] = useState([]);
    const [madresDisponibles, setMadresDisponibles] = useState([]);

    const [modalEliminar, setModalEliminar] = useState(false);
    const [modalImagenVisible, setModalImagenVisible] = useState(false);
    const [animalAEliminar, setAnimalAEliminar] = useState(null);
    const [busqueda, setBusqueda] = useState('');
    const debounceRef = useRef(null);

    const [alerta, setAlerta] = useState({ visible: false, tipo: 'info', titulo: '', mensaje: '' });

    const mostrarAlerta = (tipo, titulo, mensaje) => setAlerta({ visible: true, tipo, titulo, mensaje });
    const cerrarAlerta = () => setAlerta(prev => ({ ...prev, visible: false }));

    // ── Carga paginada ────────────────────────────────────────────────────────
    const cargarPagina = async (pagina = 0, texto = '') => {
        try {
            const lote = texto
                ? await animalIndividualServicio.buscarAnimales(tipoAnimal.id, texto, pagina)
                : await animalIndividualServicio.obtenerAnimalesPorTipoPaginado(tipoAnimal.id, pagina);

            if (pagina === 0) {
                setAnimales(lote);
            } else {
                setAnimales(prev => [...prev, ...lote]);
            }
            setHayMas(lote.length === 30);
        } catch (_) {
            mostrarAlerta('error', 'Error', 'No se pudieron cargar los animales');
        }
    };

    const cargarMasPagina = async () => {
        if (cargandoMas || !hayMas) return;
        setCargandoMas(true);
        paginaRef.current += 1;
        await cargarPagina(paginaRef.current, busquedaActual.current);
        setCargandoMas(false);
    };

    useFocusEffect(
        useCallback(() => {
            paginaRef.current = 0;
            busquedaActual.current = '';
            setBusqueda('');
            setModalVisible(false);
            setModoEditar(false);
            setModalEliminar(false);
            setAnimalAEliminar(null);
            setAnimalForm(FORM_INICIAL);
            cargarPagina(0, '');
        }, [tipoAnimal.id])
    );

    // ── Búsqueda con debounce ─────────────────────────────────────────────────
    const onCambioBusqueda = (texto) => {
        setBusqueda(texto);
        busquedaActual.current = texto;
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            paginaRef.current = 0;
            cargarPagina(0, texto);
        }, 300);
    };

    // ── Fecha nacimiento picker ───────────────────────────────────────────────
    const abrirDatePicker = () => {
        const base = animalForm.fecha_nacimiento
            ? new Date(animalForm.fecha_nacimiento + 'T12:00:00')
            : new Date();
        setFechaTemp(base);
        setShowDatePicker(true);
    };

     const onChangeFecha = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
            if (event.type === 'set' && selectedDate) {
                setAnimalForm(prev => ({ ...prev, fecha_nacimiento: obtenerFechaLocal(selectedDate) }));
            }
        } else {
            if (selectedDate) setFechaTemp(selectedDate);
        }
    };

    // ── Modal agregar / editar ────────────────────────────────────────────────
    const cargarCandidatos = async (idExcluir = null) => {
        try {
            const padres = await fichaServicio.buscarCandidatosGenealogía(tipoAnimal.id, 'macho', idExcluir);
            const madres = await fichaServicio.buscarCandidatosGenealogía(tipoAnimal.id, 'hembra', idExcluir);
            setPadresDisponibles(padres);
            setMadresDisponibles(madres);
        } catch (e) { console.log('Error candidatos', e); }
    };

    const abrirModalAgregar = async () => {
        setAnimalForm(FORM_INICIAL);
        setModoEditar(false);
        await cargarCandidatos();
        setModalVisible(true);
    };

    const abrirModalEditar = async (animal) => {
        setAnimalForm({
            id: animal.id,
            nombre: animal.nombre,
            arete: animal.arete || '',
            raza: animal.raza || '',
            fecha_nacimiento: animal.fecha_nacimiento || '',
            genero: animal.genero || 'macho',
            estado: animal.estado || 'activo',
            imagen: animal.imagen,
            padre_id: animal.padre_id || null,
            madre_id: animal.madre_id || null,
        });
        setModoEditar(true);
        await cargarCandidatos(animal.id);
        setModalVisible(true);
    };

    const cerrarModal = () => {
        setModalVisible(false);
        setAnimalForm(FORM_INICIAL);
    };

    const seleccionarImagen = () => {
        setModalImagenVisible(true);
    };

    const guardarAnimal = async () => {
        if (animalForm.nombre.trim().length < 3) {
            mostrarAlerta('error', 'Error', 'El nombre debe tener al menos 3 caracteres');
            return;
        }
        const areteStr = animalForm.arete.trim();
        if (areteStr.length < 3) {
            mostrarAlerta('error', 'Error', 'El número de arete debe tener al menos 3 caracteres');
            return;
        }
        if (!/\d/.test(areteStr)) {
            mostrarAlerta('error', 'Error', 'El número de arete debe contener al menos un número');
            return;
        }
        if (animalForm.raza.trim().length < 3) {
            mostrarAlerta('error', 'Error', 'La raza debe tener al menos 3 caracteres');
            return;
        }
        if (!animalForm.fecha_nacimiento) {
            mostrarAlerta('error', 'Error', 'La fecha de nacimiento es obligatoria (usa una aproximada si no la sabes)');
            return;
        }
        try {
            if (modoEditar) {
                await animalIndividualServicio.modificarAnimal(animalForm.id, animalForm);
                mostrarAlerta('success', '¡Modificado!', 'Animal actualizado correctamente');
            } else {
                await animalIndividualServicio.crearAnimal(tipoAnimal.id, animalForm);
                mostrarAlerta('success', '¡Agregado!', 'Animal registrado correctamente');
            }
            cerrarModal();
            paginaRef.current = 0;
            cargarPagina(0, busquedaActual.current);
        } catch (error) {
            mostrarAlerta('error', 'Error', error.message || 'No se pudo guardar');
        }
    };

    // ── Eliminar ──────────────────────────────────────────────────────────────
    const confirmarEliminar = (animal) => { setAnimalAEliminar(animal); setModalEliminar(true); };

    const eliminarAnimal = async () => {
        try {
            await animalIndividualServicio.eliminarAnimal(animalAEliminar.id);
            setModalEliminar(false);
            setAnimalAEliminar(null);
            paginaRef.current = 0;
            cargarPagina(0, busquedaActual.current);
            mostrarAlerta('success', '¡Eliminado!', 'Animal eliminado correctamente');
        } catch (_) {
            mostrarAlerta('error', 'Error', 'No se pudo eliminar');
        }
    };

    // ── renderItem memoizado ──────────────────────────────────────────────────
    const renderItem = useCallback(({ item }) => (
        <AnimalCard
            item={item}
            onEditar={abrirModalEditar}
            onEliminar={confirmarEliminar}
            onPress={(animal) => navigation.navigate('FichaAnimal', { animal })}
        />
    ), []);

    const ESTADOS = [ESTADOS_ANIMAL.ACTIVO, ESTADOS_ANIMAL.VENDIDO, ESTADOS_ANIMAL.MUERTO, ESTADOS_ANIMAL.PERDIDO];
    const estadoColores = { vendido: '#10B981', muerto: '#EF4444', perdido: '#F59E0B', activo: '#3B82F6' };

    return (
        <View style={styles.safeArea}>
            <View style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <Pressable style={styles.btnVolver} onPress={() => navigation.goBack()}>
                        <FontAwesome name="arrow-left" size={18} color="#1E293B" />
                    </Pressable>
                    <View style={styles.headerInfo}>
                        <Image source={{ uri: tipoAnimal.imagen || IMAGEN_DEFAULT }} style={styles.headerImagen} />
                        <View>
                            <Text style={styles.headerTitulo}>{tipoAnimal.nombre}</Text>
                            <Text style={styles.headerSubtitulo}>{animales.length} animal{animales.length !== 1 ? 'es' : ''}</Text>
                        </View>
                    </View>
                    <Pressable style={styles.btnAgregarHeader} onPress={abrirModalAgregar}>
                        <FontAwesome name="plus" size={18} color="#fff" />
                    </Pressable>
                </View>

                {/* Buscador */}
                <View style={styles.buscadorContainer}>
                    <FontAwesome name="search" size={16} color="#64748B" />
                    <TextInput
                        style={styles.buscadorInput}
                        placeholder="Buscar por nombre o arete..."
                        placeholderTextColor="#64748B"
                        value={busqueda}
                        onChangeText={onCambioBusqueda}
                    />
                    {busqueda.length > 0 && (
                        <Pressable onPress={() => onCambioBusqueda('')}>
                            <FontAwesome name="times-circle" size={16} color="#94A3B8" />
                        </Pressable>
                    )}
                </View>

                {/* Lista paginada */}
                <FlatList
                    data={animales}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderItem}
                    initialNumToRender={15}
                    maxToRenderPerBatch={10}
                    windowSize={5}
                    removeClippedSubviews={true}
                    onEndReached={cargarMasPagina}
                    onEndReachedThreshold={0.4}
                    contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}
                    ListFooterComponent={cargandoMas ? (
                        <View style={{ padding: 20, alignItems: 'center' }}>
                            <ActivityIndicator size="small" color="#3B82F6" />
                        </View>
                    ) : null}
                    ListEmptyComponent={
                        <View style={styles.listaVacia}>
                            <MaterialCommunityIcons name="cow" size={50} color="#334155" />
                            <Text style={styles.textoVacio}>
                                {busqueda.length > 0
                                    ? `Sin resultados para "${busqueda}"`
                                    : `No hay animales de tipo "${tipoAnimal.nombre}"`
                                }
                            </Text>
                            {busqueda.length === 0 && (
                                <Pressable style={styles.btnAgregarVacio} onPress={abrirModalAgregar}>
                                    <FontAwesome name="plus" size={14} color="#fff" />
                                    <Text style={styles.btnAgregarTexto}>Agregar primer animal</Text>
                                </Pressable>
                            )}
                        </View>
                    }
                />

                {/* ── Modal Agregar / Editar ─────────────────────────────────────── */}
                <Modal 
                    visible={modalVisible} 
                    transparent 
                    animationType="fade" 
                    onRequestClose={cerrarModal} 
                    onShow={configurarNavegacionSistema}
                    statusBarTranslucent={true}
                    navigationBarTranslucent={true}
                >
                    <Pressable style={styles.modalOverlay} onPress={cerrarModal}>
                        <Pressable style={styles.modalContent} onPress={e => e.stopPropagation()}>
                            <Text style={styles.modalTitulo}>{modoEditar ? 'Editar Animal' : 'Nuevo Animal'}</Text>
                            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 15 }}>
                                {/* Nombre */}
                                <TextInput style={styles.input} placeholder="Nombre del animal *" placeholderTextColor="#64748B"
                                    value={animalForm.nombre} onChangeText={t => setAnimalForm(p => ({ ...p, nombre: t }))} />

                                {/* Arete y Raza en fila */}
                                <View style={styles.fila}>
                                    <TextInput style={[styles.input, { flex: 1 }]} placeholder="N° Arete *" placeholderTextColor="#64748B"
                                        value={animalForm.arete} onChangeText={t => setAnimalForm(p => ({ ...p, arete: t }))} />
                                    <TextInput style={[styles.input, { flex: 1 }]} placeholder="Raza *" placeholderTextColor="#64748B"
                                        value={animalForm.raza} onChangeText={t => setAnimalForm(p => ({ ...p, raza: t }))} />
                                </View>

                                {/* Genealogía en fila */}
                                <View style={styles.fila}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.labelSexo}>Padre (Opcional)</Text>
                                        <View style={styles.pickerContainer}>
                                            <Picker
                                                selectedValue={animalForm.padre_id}
                                                onValueChange={(val) => setAnimalForm(p => ({ ...p, padre_id: val }))}
                                                style={styles.picker}
                                                dropdownIconColor="#fff"
                                            >
                                                <Picker.Item label="Desconocido" value={null} color="#64748B" />
                                                {padresDisponibles.map(padre => (
                                                    <Picker.Item key={padre.id} label={`${padre.nombre} ${padre.arete ? `(#${padre.arete})` : ''}`} value={padre.id} color="#000" />
                                                ))}
                                            </Picker>
                                        </View>
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.labelSexo}>Madre (Opcional)</Text>
                                        <View style={styles.pickerContainer}>
                                            <Picker
                                                selectedValue={animalForm.madre_id}
                                                onValueChange={(val) => setAnimalForm(p => ({ ...p, madre_id: val }))}
                                                style={styles.picker}
                                                dropdownIconColor="#fff"
                                            >
                                                <Picker.Item label="Desconocida" value={null} color="#64748B" />
                                                {madresDisponibles.map(madre => (
                                                    <Picker.Item key={madre.id} label={`${madre.nombre} ${madre.arete ? `(#${madre.arete})` : ''}`} value={madre.id} color="#000" />
                                                ))}
                                            </Picker>
                                        </View>
                                    </View>
                                </View>

                                {/* Nacimiento y Género en fila */}
                                <View style={styles.fila}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.labelSexo}>F. Nac. * (o aprox)</Text>
                                        <Pressable style={styles.dateBtn} onPress={abrirDatePicker}>
                                            <Text style={styles.dateBtnText}>{animalForm.fecha_nacimiento ? formatFecha(animalForm.fecha_nacimiento) : 'Seleccionar fecha'}</Text>
                                        </Pressable>
                                    </View>

                                    <View style={{ flex: 1.2 }}>
                                        <Text style={styles.labelSexo}>Género</Text>
                                        <View style={styles.sexoBotones}>
                                            <Pressable style={[styles.sexoBtn, animalForm.genero === 'macho' && styles.sexoBtnActivo]}
                                                onPress={() => setAnimalForm(p => ({ ...p, genero: 'macho' }))}>
                                                <FontAwesome name="mars" size={14} color={animalForm.genero === 'macho' ? '#fff' : '#64748B'} />
                                                <Text style={[styles.sexoTexto, animalForm.genero === 'macho' && styles.sexoTextoActivo]}>Macho</Text>
                                            </Pressable>
                                            <Pressable style={[styles.sexoBtn, animalForm.genero === 'hembra' && styles.sexoBtnActivoHembra]}
                                                onPress={() => setAnimalForm(p => ({ ...p, genero: 'hembra' }))}>
                                                <FontAwesome name="venus" size={14} color={animalForm.genero === 'hembra' ? '#fff' : '#64748B'} />
                                                <Text style={[styles.sexoTexto, animalForm.genero === 'hembra' && styles.sexoTextoActivo]}>Hembra</Text>
                                            </Pressable>
                                        </View>
                                    </View>
                                </View>

                                {/* Estado (solo editar) */}
                                {modoEditar && (
                                    <View style={styles.sexoContainer}>
                                        <Text style={styles.labelSexo}>Estado:</Text>
                                        <View style={styles.estadoGrid}>
                                            {ESTADOS.map(est => (
                                                <Pressable key={est}
                                                    style={[styles.estadoBtn, animalForm.estado === est && { backgroundColor: estadoColores[est], borderColor: estadoColores[est] }]}
                                                    onPress={() => setAnimalForm(p => ({ ...p, estado: est }))}>
                                                    <Text style={[styles.estadoTexto, animalForm.estado === est && styles.estadoTextoActivo]}>
                                                        {est.charAt(0).toUpperCase() + est.slice(1)}
                                                    </Text>
                                                </Pressable>
                                            ))}
                                        </View>
                                    </View>
                                )}

                                {/* Foto en fila */}
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 12, gap: 15 }}>
                                    <Pressable style={[styles.btnFoto, { flex: 1 }]} onPress={seleccionarImagen}>
                                        <FontAwesome name="camera" size={16} color="#fff" />
                                        <Text style={styles.btnFotoTexto}>Cambiar foto</Text>
                                    </Pressable>
                                    <View style={styles.previewContainer}>
                                        <Image source={{ uri: animalForm.imagen || IMAGEN_DEFAULT }} style={styles.previewImage} />
                                    </View>
                                </View>

                                <View style={styles.modalBotones}>
                                    <Pressable style={styles.btnCancelar} onPress={cerrarModal}>
                                        <Text style={styles.btnCancelarTexto}>Cancelar</Text>
                                    </Pressable>
                                    <Pressable style={styles.btnGuardar} onPress={guardarAnimal}>
                                        <FontAwesome name={modoEditar ? 'pencil' : 'save'} size={16} color="#fff" />
                                        <Text style={styles.btnGuardarTexto}>{modoEditar ? 'Guardar' : 'Agregar'}</Text>
                                    </Pressable>
                                </View>
                            </ScrollView>
                        </Pressable>
                    </Pressable>
                </Modal>

                {/* DatePicker nacimiento */}
                {Platform.OS === 'android' && showDatePicker && (
                    <DateTimePicker value={fechaTemp} mode="date" display="calendar" onChange={onChangeFecha} maximumDate={new Date()} />
                )}

                {/* ── Modal Confirmar Eliminación ─────────────────────────────── */}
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
                            <Text style={styles.confirmTitulo}>¿Eliminar animal?</Text>
                            <Text style={styles.confirmMensaje}>Se eliminará "{animalAEliminar?.nombre}" permanentemente.</Text>
                            <View style={styles.confirmBotones}>
                                <Pressable style={styles.btnCancelar} onPress={() => setModalEliminar(false)}>
                                    <Text style={styles.btnCancelarTexto}>Cancelar</Text>
                                </Pressable>
                                <Pressable style={styles.btnEliminar} onPress={eliminarAnimal}>
                                    <FontAwesome name="trash" size={16} color="#fff" />
                                    <Text style={styles.btnEliminarTexto}>Eliminar</Text>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>

                <AlertaModal visible={alerta.visible} tipo={alerta.tipo} titulo={alerta.titulo} mensaje={alerta.mensaje} onClose={cerrarAlerta} />
            </View>

            <ImagePickerModal
                visible={modalImagenVisible}
                onClose={() => setModalImagenVisible(false)}
                onImageSelected={(uri) => setAnimalForm(prev => ({ ...prev, imagen: uri }))}
            />
        </View>
    );
};

export default GanadoDetalle;

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
    container: { flex: 1, paddingHorizontal: 15 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, marginTop: 10, gap: 12 },
    btnVolver: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
    headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    headerImagen: { width: 45, height: 45, borderRadius: 10 },
    headerTitulo: { fontSize: 20, fontWeight: 'bold', color: '#1E293B' },
    headerSubtitulo: { fontSize: 12, color: '#64748B' },
    btnAgregarHeader: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#10B981', justifyContent: 'center', alignItems: 'center' },
    listaVacia: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 50, gap: 12 },
    textoVacio: { fontSize: 14, color: '#64748B', textAlign: 'center' },
    btnAgregarVacio: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#10B981', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 10, marginTop: 10 },
    btnAgregarTexto: { color: '#fff', fontWeight: '600' },
    buscadorContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 15, marginBottom: 15, borderWidth: 1, borderColor: '#E2E8F0' },
    buscadorInput: { flex: 1, color: '#1E293B', paddingVertical: 12, paddingHorizontal: 10, fontSize: 16 },
    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: '92%', maxHeight: '90%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
    modalTitulo: { fontSize: 20, fontWeight: 'bold', color: '#1E293B', textAlign: 'center', marginBottom: 16 },
    input: { backgroundColor: '#F8FAFC', borderRadius: 10, padding: 12, color: '#1E293B', marginBottom: 10, fontSize: 13, borderWidth: 1, borderColor: '#E2E8F0' },
    fila: { flexDirection: 'row', gap: 10, marginBottom: 5 },
    dateBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: '#F0FDF4', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#10B981', flex: 1 },
    dateBtnText: { color: '#10B981', fontSize: 12, fontWeight: '600' },
    labelSexo: { color: '#64748B', fontSize: 12, marginBottom: 5, marginLeft: 2 },
    sexoContainer: { marginBottom: 10 },
    sexoBotones: { flexDirection: 'row', gap: 8, flex: 1 },
    sexoBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 11, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
    sexoBtnActivo: { backgroundColor: '#10B981', borderColor: '#10B981' },
    sexoBtnActivoHembra: { backgroundColor: '#EC4899', borderColor: '#EC4899' },
    sexoTexto: { color: '#64748B', fontWeight: '600', fontSize: 13 },
    sexoTextoActivo: { color: '#fff' },
    estadoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    estadoBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
    estadoTexto: { color: '#64748B', fontSize: 12, fontWeight: '600' },
    estadoTextoActivo: { color: '#fff' },
    btnFoto: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
    btnFotoTexto: { color: '#475569', fontWeight: '600', fontSize: 13 },
    previewContainer: { alignItems: 'center' },
    previewImage: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
    modalBotones: { flexDirection: 'row', gap: 12, marginTop: 5 },
    btnCancelar: { flex: 1, padding: 13, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    btnCancelarTexto: { color: '#475569', fontWeight: '600', fontSize: 14 },
    btnGuardar: { flex: 1, padding: 13, borderRadius: 10, backgroundColor: '#10B981', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    btnGuardarTexto: { color: '#fff', fontWeight: '600', fontSize: 14 },
    modalConfirmacion: { width: '85%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, alignItems: 'center' },
    iconoWarning: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(245, 158, 11, 0.15)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    confirmTitulo: { fontSize: 20, fontWeight: 'bold', color: '#1E293B', marginBottom: 8 },
    confirmMensaje: { fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 20 },
    confirmBotones: { flexDirection: 'row', gap: 12, width: '100%' },
    btnEliminar: { flex: 1, padding: 14, borderRadius: 10, backgroundColor: '#EF4444', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    btnEliminarTexto: { color: '#fff', fontWeight: '600' },
    pickerContainer: { backgroundColor: '#F8FAFC', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden', height: 52, justifyContent: 'center' },
    picker: { color: '#1E293B', height: 52, marginTop: Platform.OS === 'android' ? -2 : 0 }
});
