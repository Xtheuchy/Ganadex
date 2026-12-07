import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, Modal, Image, Alert, Platform, Animated, ActivityIndicator, InteractionManager } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Layout from '../Layout/Layout';
import AlertaModal from '../components/AlertaModal';
import { sanidadService, TIPOS_SANIDAD } from '../services/sanidadService';
import { crearTratamiento, obtenerTodosLosTratamientos, marcarDosisCompletada, cancelarTratamiento, eliminarTratamiento } from '../services/tratamientoService';

import { formatFecha, obtenerFechaLocal, parseFecha } from '../utils/dateUtils';
import { configurarNavegacionSistema } from '../utils/uiUtils';

// Subcomponents
import ResumenSanidad from '../components/Sanidad/ResumenSanidad';
import RegistrarEventoModal from '../components/Sanidad/RegistrarEventoModal';
import TratamientoDetalleModal from '../components/Sanidad/TratamientoDetalleModal';

const TIPOS_EVENTO_UI = [
    { key: TIPOS_SANIDAD.VACUNA, label: 'Vacuna', icon: 'needle', family: 'MaterialCommunityIcons', color: '#3B82F6' },
    { key: TIPOS_SANIDAD.DESPARASITACION, label: 'Desparasitación', icon: 'bug', family: 'FontAwesome', color: '#8B5CF6' },
    { key: TIPOS_SANIDAD.TRATAMIENTO, label: 'Tratamiento', icon: 'pill', family: 'MaterialCommunityIcons', color: '#F59E0B' },
    { key: TIPOS_SANIDAD.ENFERMEDAD, label: 'Enfermedad', icon: 'hospital-box-outline', family: 'MaterialCommunityIcons', color: '#EF4444' },
];

const IconComponent = ({ family, name, size, color, style }) => {
    if (family === 'MaterialCommunityIcons') return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
    return <FontAwesome name={name} size={size} color={color} style={style} />;
};

const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

const Sanidad = ({ navigation }) => {

    const insets = useSafeAreaInsets();
    
    // Estados principales de carga y flujo
    const [cargando, setCargando] = useState(true);
    const isFirstLoad = useRef(true);
    const [tabActiva, setTabActiva] = useState('historial'); // 'historial' | 'tratamientos'
    const [tabActivaList, setTabActivaList] = useState('historial');
    const [eventos, setEventos] = useState([]);
    const [todosLosTratamientos, setTodosLosTratamientos] = useState([]);
    const [limiteEventos, setLimiteEventos] = useState(5);
    const [limiteTratamientos, setLimiteTratamientos] = useState(10);
    const [resumen, setResumen] = useState({ vacunas: 0, desparasitaciones: 0, tratamientos: 0, enfermedades: 0 });
    const [filtroTipo, setFiltroTipo] = useState(null);
    const [filtroTipoList, setFiltroTipoList] = useState(null);

    // Filtros de fecha
    const [fechaDesde, setFechaDesde] = useState(null);
    const [fechaDesdeList, setFechaDesdeList] = useState(null);
    const [fechaHasta, setFechaHasta] = useState(null);
    const [fechaHastaList, setFechaHastaList] = useState(null);
    const [showDatePicker, setShowDatePicker] = useState(''); // '' | 'desde' | 'hasta'
    const [fechaTemp, setFechaTemp] = useState(new Date());

    // Modals visibility
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedEvento, setSelectedEvento] = useState(null);
    const [selectedTratamiento, setSelectedTratamiento] = useState(null);

    // Catalogs
    const [animales, setAnimales] = useState([]);
    const [lotes, setLotes] = useState([]);

    const [alerta, setAlerta] = useState({ visible: false, tipo: 'info', titulo: '', mensaje: '' });
    
    // Animaciones
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const hasAnimated = useRef(false);
    const listFadeAnim = useRef(new Animated.Value(1)).current;

    // Stagger/Debounce updates to decouple UI active states from list rendering
    useEffect(() => {
        const timer = setTimeout(() => {
            setTabActivaList(tabActiva);
        }, 50);
        return () => clearTimeout(timer);
    }, [tabActiva]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setFiltroTipoList(filtroTipo);
        }, 50);
        return () => clearTimeout(timer);
    }, [filtroTipo]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setFechaDesdeList(fechaDesde);
        }, 50);
        return () => clearTimeout(timer);
    }, [fechaDesde]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setFechaHastaList(fechaHasta);
        }, 50);
        return () => clearTimeout(timer);
    }, [fechaHasta]);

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

    // Fade-in suave solo en la lista al cambiar filtros/tabs
    useEffect(() => {
        if (!cargando) {
            listFadeAnim.setValue(0);
            Animated.timing(listFadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    }, [tabActivaList, filtroTipoList, fechaDesdeList, fechaHastaList]);

    const mostrarAlerta = (tipo, titulo, mensaje) => setAlerta({ visible: true, tipo, titulo, mensaje });

    useEffect(() => {
        setLimiteTratamientos(10);
        setLimiteEventos(5);
    }, [tabActiva, filtroTipo]);

    const cargarEventos = useCallback(async () => {
        try {
            const evs = await sanidadService.obtenerEventosSanitarios(50, {
                tipo_evento: filtroTipoList,
                fechaDesde: fechaDesdeList,
                fechaHasta: fechaHastaList
            });
            setEventos(evs);
        } catch (error) {
            console.log("Error al cargar eventos filtrados:", error);
        }
    }, [filtroTipoList, fechaDesdeList, fechaHastaList]);

    useEffect(() => {
        cargarEventos();
    }, [cargarEventos]);

    useFocusEffect(
        useCallback(() => {
            setCargando(true);
            const task = InteractionManager.runAfterInteractions(() => {
                cargarDatos(isFirstLoad.current);
                cargarCatalogos();
            });

            return () => {
                task.cancel();
            };
        }, [])
    );

    const cargarDatos = async (mostrarSpinner = true) => {
        if (mostrarSpinner) setCargando(true);
        try {
            const [res, trats] = await Promise.all([
                sanidadService.obtenerResumenSanidad(),
                obtenerTodosLosTratamientos()
            ]);
            setResumen(res);
            setTodosLosTratamientos(trats);
            await cargarEventos();
            isFirstLoad.current = false;
        } catch (error) {
            console.log(error);
        } finally {
            if (mostrarSpinner) setCargando(false);
        }
    };

    const cargarCatalogos = async () => {
        try {
            const [anim, lts] = await Promise.all([
                sanidadService.obtenerAnimalesActivos(),
                sanidadService.obtenerTiposLotes()
            ]);
            setAnimales(anim);
            setLotes(lts);
        } catch (error) {
            console.log(error);
        }
    };

    const guardarEvento = async (formValues) => {
        if (formValues.alcance === 'individual' && formValues.animalesSeleccionados.length === 0) {
            mostrarAlerta('error', 'Faltan datos', 'Debes seleccionar al menos un animal');
            return;
        }
        if (formValues.alcance === 'lote' && !formValues.objetivoId) {
            mostrarAlerta('error', 'Faltan datos', 'Debes seleccionar un lote');
            return;
        }

        if (formValues.alcance === 'individual' && formValues.esTratamiento) {
            if (!formValues.descripcion.trim()) {
                mostrarAlerta('error', 'Faltan datos', 'El medicamento es obligatorio');
                return;
            }
            if (!formValues.dosis.trim()) {
                mostrarAlerta('error', 'Faltan datos', 'La dosis por aplicación es obligatoria');
                return;
            }
            if (!formValues.enfermedad.trim()) {
                mostrarAlerta('error', 'Faltan datos', 'El motivo o enfermedad es obligatorio');
                return;
            }
            if (!formValues.intervalo || !formValues.intervalo.trim()) {
                mostrarAlerta('error', 'Faltan datos', 'La frecuencia de aplicación es obligatoria');
                return;
            }
            if (!formValues.fecha) {
                mostrarAlerta('error', 'Faltan datos', 'La fecha de inicio es obligatoria');
                return;
            }
            if (!formValues.fechaFinal) {
                mostrarAlerta('error', 'Faltan datos', 'La fecha final es obligatoria');
                return;
            }
        } else {
            if (!formValues.descripcion.trim()) {
                mostrarAlerta('error', 'Faltan datos', 'Debes ingresar una descripción o medicamento');
                return;
            }
        }

        try {
            if (formValues.alcance === 'lote') {
                const cantidad = await sanidadService.registrarSanidadLote(formValues.objetivoId, formValues.tipo, formValues.descripcion.trim(), formValues.fecha);
                mostrarAlerta('success', 'Lote Registrado', `Se registró para ${cantidad} animales.`);
            } else if (formValues.esTratamiento) {
                const fInicio = new Date(formValues.fecha + 'T12:00:00');
                const fFinal = new Date(formValues.fechaFinal + 'T12:00:00');
                if (fFinal < fInicio) {
                    mostrarAlerta('error', 'Error', 'La fecha final no puede ser anterior a la fecha de inicio');
                    return;
                }
                const intVal = Math.max(1, parseInt(formValues.intervalo, 10) || 1);

                if (formValues.fecha === formValues.fechaFinal && intVal > 1) {
                    mostrarAlerta('error', 'Incongruencia de Fechas', 'El tratamiento no se podrá aplicar según la frecuencia establecida ya que inicia y termina el mismo día.');
                    return;
                }

                const msPorDia = 1000 * 60 * 60 * 24;
                const diasDuracion = Math.floor((fFinal - fInicio) / msPorDia);
                if (diasDuracion > 0 && intVal > diasDuracion) {
                    mostrarAlerta('error', 'Error', `El intervalo (${intVal} días) no puede ser mayor que la duración del tratamiento (${diasDuracion} días)`);
                    return;
                }

                for (const animalId of formValues.animalesSeleccionados) {
                    await crearTratamiento(animalId, formValues.enfermedad.trim(), formValues.descripcion.trim(), formValues.dosis.trim(), formValues.fecha, formValues.fechaFinal, intVal);
                }
                mostrarAlerta('success', '¡Tratamiento Agendado!', `Se programó para ${formValues.animalesSeleccionados.length} animal(es).`);
            } else {
                for (const animalId of formValues.animalesSeleccionados) {
                    await sanidadService.registrarSanidadAnimal(animalId, formValues.tipo, formValues.descripcion.trim(), formValues.fecha);
                }
                mostrarAlerta('success', '¡Éxito!', `Registrado para ${formValues.animalesSeleccionados.length} animal(es).`);
            }
            setModalVisible(false);
            cargarDatos(false);
        } catch (error) {
            mostrarAlerta('error', 'Error', 'No se pudo guardar el registro');
        }
    };

    const handleMarcarDosisCompletada = async (doseId, fechaProgramada) => {
        if (!selectedTratamiento) return;
        try {
            await marcarDosisCompletada(
                doseId,
                selectedTratamiento.id,
                selectedTratamiento.animal_id,
                selectedTratamiento.medicamento,
                fechaProgramada
            );
            await cargarDatos(false);
            const updatedTrats = await obtenerTodosLosTratamientos();
            const freshT = updatedTrats.find(t => t.id === selectedTratamiento.id);
            setSelectedTratamiento(freshT || null);
        } catch (err) {
            console.log("Error al aplicar la dosis:", err);
        }
    };

    const handleCancelarTratamiento = async (tratamientoId) => {
        Alert.alert('Suspender Tratamiento', '¿Deseas suspender este tratamiento? Se cancelarán las dosis pendientes.', [
            { text: 'No', style: 'cancel' },
            {
                text: 'Sí, suspender',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await cancelarTratamiento(tratamientoId);
                        await cargarDatos(false);
                        setSelectedTratamiento(null);
                        mostrarAlerta('success', 'Tratamiento Suspendido', 'El tratamiento se ha suspendido correctamente.');
                    } catch (err) {
                        console.log("Error al suspender el tratamiento:", err);
                        mostrarAlerta('error', 'Error', 'No se pudo suspender el tratamiento.');
                    }
                }
            }
        ]);
    };

    const handleEliminarTratamiento = async (tratamientoId) => {
        Alert.alert('Eliminar Tratamiento', '¿Estás seguro de eliminar este registro de tratamiento y todas sus dosis programadas? Esta acción no se puede deshacer.', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Eliminar',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await eliminarTratamiento(tratamientoId);
                        await cargarDatos(false);
                        setSelectedTratamiento(null);
                        mostrarAlerta('success', 'Tratamiento Eliminado', 'El tratamiento se ha eliminado correctamente.');
                    } catch (err) {
                        console.log("Error al eliminar el tratamiento:", err);
                        mostrarAlerta('error', 'Error', 'No se pudo eliminar el tratamiento.');
                    }
                }
            }
        ]);
    };

    // Render list items
    const renderItem = ({ item }) => {
        const ui = TIPOS_EVENTO_UI.find(t => t.key === item.tipo_evento) || TIPOS_EVENTO_UI[0];
        return (
            <Pressable
                style={[styles.eventoCard, { borderLeftColor: ui.color, borderLeftWidth: 4 }]}
                onPress={() => setSelectedEvento(item)}
            >
                <View style={[styles.eventoIconBg, { backgroundColor: ui.color + '15' }]}>
                    <IconComponent family={ui.family} name={ui.icon} size={18} color={ui.color} />
                </View>
                <View style={styles.eventoInfo}>
                    <Text style={styles.eventoTitulo} numberOfLines={1}>{ui.label}: {item.descripcion}</Text>
                    <Text style={styles.eventoAnimal}>{item.animal_nombre} {item.animal_arete ? `(#${item.animal_arete})` : ''}</Text>
                </View>
                <Text style={styles.eventoFecha}>{formatFecha(item.fecha)}</Text>
            </Pressable>
        );
    };

    const renderTratamientoItem = ({ item }) => {
        const completadas = item.dosis_lista ? item.dosis_lista.filter(d => d.estado === 'completado').length : 0;
        const total = item.dosis_lista ? item.dosis_lista.length : 0;
        const progress = total > 0 ? completadas / total : 0;

        let proximaDosisStr = 'Finalizado';
        if (item.estado === 'activo') {
            const hoy = obtenerFechaLocal();
            const proxima = item.dosis_lista?.find(d => d.estado === 'pendiente');
            if (proxima) {
                if (proxima.fecha_programada === hoy) {
                    proximaDosisStr = 'Hoy';
                } else if (proxima.fecha_programada < hoy) {
                    proximaDosisStr = `Atrasada (${formatFecha(proxima.fecha_programada)})`;
                } else {
                    proximaDosisStr = formatFecha(proxima.fecha_programada);
                }
            } else {
                proximaDosisStr = 'Ninguna';
            }
        } else if (item.estado === 'cancelado') {
            proximaDosisStr = 'Suspendido';
        }

        return (
            <Pressable
                style={[
                    styles.eventoCard,
                    { borderLeftColor: item.estado === 'activo' ? '#F59E0B' : item.estado === 'finalizado' ? '#10B981' : '#94A3B8', borderLeftWidth: 4 }
                ]}
                onPress={() => setSelectedTratamiento(item)}
            >
                <View style={styles.eventoInfo}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <Text style={[styles.eventoTitulo, { color: '#0F766E', flex: 1 }]} numberOfLines={1}>
                            {item.medicamento}
                        </Text>
                        <View style={[
                            styles.estadoBadgeT,
                            item.estado === 'activo' ? { backgroundColor: '#F59E0B20' } : item.estado === 'finalizado' ? { backgroundColor: '#10B98120' } : { backgroundColor: '#E2E8F0' }
                        ]}>
                            <Text style={[
                                styles.estadoBadgeTText,
                                item.estado === 'activo' ? { color: '#F59E0B' } : item.estado === 'finalizado' ? { color: '#10B981' } : { color: '#64748B' }
                            ]}>
                                {item.estado.toUpperCase()}
                            </Text>
                        </View>
                    </View>

                    <Text style={{ fontSize: 13, color: '#475569', fontWeight: '600' }}>
                        Animal: {item.animal_nombre} {item.animal_arete ? `(#${item.animal_arete})` : ''}
                    </Text>
                    <Text style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>
                        Motivo: {item.enfermedad || 'Tratamiento rutinario'}
                    </Text>

                    <View style={{ marginTop: 10 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                            <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '600' }}>
                                Progreso: {completadas} de {total} dosis
                            </Text>
                            <Text style={{
                                fontSize: 11,
                                color: proximaDosisStr === 'Hoy' || proximaDosisStr.startsWith('Atrasada') ? '#EF4444' : '#64748B',
                                fontWeight: '700'
                            }}>
                                Próxima: {proximaDosisStr}
                            </Text>
                        </View>
                        <View style={{ height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, overflow: 'hidden' }}>
                            <View style={{
                                width: `${progress * 100}%`,
                                height: '100%',
                                backgroundColor: item.estado === 'activo' ? '#F59E0B' : item.estado === 'finalizado' ? '#10B981' : '#94A3B8',
                                borderRadius: 3
                            }} />
                        </View>
                    </View>
                </View>
            </Pressable>
        );
    };

    const abrirDatePicker = (modo) => {
        const base = modo === 'desde'
            ? (fechaDesde ? parseFecha(fechaDesde) : new Date())
            : (fechaHasta ? parseFecha(fechaHasta) : new Date());
        setFechaTemp(base);
        setShowDatePicker(modo);
    };

    const handleDateChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            const currentMode = showDatePicker;
            setShowDatePicker('');
            if (event.type === 'set' && selectedDate) {
                const dateStr = obtenerFechaLocal(selectedDate);
                if (currentMode === 'desde') setFechaDesde(dateStr);
                if (currentMode === 'hasta') setFechaHasta(dateStr);
            }
        } else {
            if (selectedDate) setFechaTemp(selectedDate);
        }
    };

    const limpiarFiltroFechas = () => {
        setFechaDesde(null);
        setFechaHasta(null);
    };

    const getEmptyText = () => {
        if (!filtroTipo) return "No hay registros sanitarios recientes.";
        const ui = TIPOS_EVENTO_UI.find(t => t.key === filtroTipo);
        return `No hay registros de ${ui ? ui.label.toLowerCase() + 's' : 'este tipo'} recientes.`;
    };

    const renderFooter = () => {
        if (!eventos || eventos.length <= 5) return null;
        return (
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20, paddingVertical: 10 }}>
                {limiteEventos > 5 && (
                    <Pressable onPress={() => setLimiteEventos(5)} style={{ padding: 8 }}>
                        <Text style={{ color: '#64748B', fontWeight: 'bold' }}>Ver menos</Text>
                    </Pressable>
                )}
                {eventos.length > limiteEventos && (
                    <Pressable onPress={() => setLimiteEventos(l => l + 10)} style={{ padding: 8 }}>
                        <Text style={{ color: '#3B82F6', fontWeight: 'bold' }}>Ver más ({eventos.length - limiteEventos})</Text>
                    </Pressable>
                )}
            </View>
        );
    };

            const filtrando = tabActiva !== tabActivaList || filtroTipo !== filtroTipoList || fechaDesde !== fechaDesdeList || fechaHasta !== fechaHastaList;

            return (
                <Layout>
                    <View style={styles.header}>
                        {tabActiva === 'historial' ? (
                            <View style={styles.headerDateFilter}>
                                <Pressable
                                    style={[styles.headerDateBtn, fechaDesde && styles.headerDateBtnActivo]}
                                    onPress={() => abrirDatePicker('desde')}
                                >
                                    <FontAwesome name="calendar" size={11} color={fechaDesde ? '#fff' : '#64748B'} />
                                    <Text style={[styles.headerDateBtnText, fechaDesde && styles.headerDateBtnTextActivo]} numberOfLines={1}>
                                        {fechaDesde ? formatFecha(fechaDesde).replace(/\s\d{4}$/, '') : 'Desde'}
                                    </Text>
                                </Pressable>

                                <Text style={styles.headerDateSeparator}>a</Text>

                                <Pressable
                                    style={[styles.headerDateBtn, fechaHasta && styles.headerDateBtnActivo]}
                                    onPress={() => abrirDatePicker('hasta')}
                                >
                                    <FontAwesome name="calendar" size={11} color={fechaHasta ? '#fff' : '#64748B'} />
                                    <Text style={[styles.headerDateBtnText, fechaHasta && styles.headerDateBtnTextActivo]} numberOfLines={1}>
                                        {fechaHasta ? formatFecha(fechaHasta).replace(/\s\d{4}$/, '') : 'Hasta'}
                                    </Text>
                                </Pressable>

                                {(fechaDesde || fechaHasta) && (
                                    <Pressable style={styles.headerDateClear} onPress={limpiarFiltroFechas}>
                                        <FontAwesome name="times-circle" size={16} color="#EF4444" />
                                    </Pressable>
                                )}
                            </View>
                        ) : (
                            <View>
                                <Text style={styles.headerSubtitle}>Tratamientos programados</Text>
                            </View>
                        )}
                        <Pressable style={styles.btnNuevo} onPress={() => setModalVisible(true)}>
                            <FontAwesome name="plus" size={14} color="#fff" />
                            <Text style={styles.btnNuevoText}>Registro</Text>
                        </Pressable>
                    </View>

                    {/* Selector de Tabs */}
                    <View style={[styles.tabContainer, { marginHorizontal: 20 }]}>
                        <Pressable
                            style={[styles.tabBtn, tabActiva === 'historial' && styles.tabBtnActive]}
                            onPress={() => setTabActiva('historial')}
                        >
                            <MaterialCommunityIcons
                                name="history"
                                size={18}
                                color={tabActiva === 'historial' ? '#10B981' : '#64748B'}
                            />
                            <Text style={[styles.tabText, tabActiva === 'historial' && styles.tabTextActive]}>
                                Historial
                            </Text>
                        </Pressable>

                        <Pressable
                            style={[styles.tabBtn, tabActiva === 'tratamientos' && styles.tabBtnActive]}
                            onPress={() => setTabActiva('tratamientos')}
                        >
                            <MaterialCommunityIcons
                                name="pill"
                                size={18}
                                color={tabActiva === 'tratamientos' ? '#10B981' : '#64748B'}
                            />
                            <Text style={[styles.tabText, tabActiva === 'tratamientos' && styles.tabTextActive]}>
                                Tratamientos ({todosLosTratamientos.filter(t => t.estado === 'activo').length})
                            </Text>
                        </Pressable>
                    </View>

                    {tabActiva === 'historial' && (
                        <ResumenSanidad
                            resumen={resumen}
                            filtroTipo={filtroTipo}
                            onSelectFiltro={setFiltroTipo}
                        />
                    )}

                    {/* Contenido (Loader y lista animada) */}
                    <View style={styles.content}>
                        {((cargando && eventos.length === 0 && todosLosTratamientos.length === 0) || filtrando) ? (
                            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 50 }}>
                                <ActivityIndicator size="large" color="#10B981" />
                                <Text style={{ color: '#64748B', fontSize: 14, fontWeight: '600' }}>Cargando datos...</Text>
                            </View>
                        ) : (
                            <Animated.View style={{ flex: 1, opacity: Animated.multiply(fadeAnim, listFadeAnim) }}>
                                {tabActivaList === 'historial' ? (
                                    <FlatList
                                        data={eventos.slice(0, limiteEventos)}
                                        keyExtractor={item => item.id.toString()}
                                        ListFooterComponent={renderFooter}
                                        renderItem={renderItem}
                                        contentContainerStyle={styles.listContainer}
                                        showsVerticalScrollIndicator={false}
                                        initialNumToRender={8}
                                        maxToRenderPerBatch={8}
                                        windowSize={5}
                                        removeClippedSubviews={true}
                                        ListEmptyComponent={<Text style={styles.emptyText}>{getEmptyText()}</Text>}
                                    />
                                ) : (
                                    <FlatList
                                        data={todosLosTratamientos.slice(0, limiteTratamientos)}
                                        keyExtractor={item => item.id.toString()}
                                        renderItem={renderTratamientoItem}
                                        contentContainerStyle={styles.listContainer}
                                        showsVerticalScrollIndicator={false}
                                        initialNumToRender={8}
                                        maxToRenderPerBatch={8}
                                        windowSize={5}
                                        removeClippedSubviews={true}
                                        onEndReached={() => {
                                            if (limiteTratamientos < todosLosTratamientos.length) {
                                                setLimiteTratamientos(prev => prev + 10);
                                            }
                                        }}
                                        onEndReachedThreshold={0.4}
                                        ListEmptyComponent={<Text style={styles.emptyText}>No hay tratamientos registrados.</Text>}
                                    />
                                )}
                            </Animated.View>
                        )}
                    </View>

            {/* Modals */}
            <RegistrarEventoModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSave={guardarEvento}
                animales={animales}
                lotes={lotes}
            />

            {/* DETALLE EVENTO HISTÓRICO */}
            <Modal
                visible={selectedEvento !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setSelectedEvento(null)}
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <Pressable style={styles.modalOverlay} onPress={() => setSelectedEvento(null)}>
                    <Pressable style={[styles.modalContent, { paddingBottom: 24 + insets.bottom }]} onPress={e => e.stopPropagation()}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Detalle del Registro</Text>
                            <Pressable onPress={() => setSelectedEvento(null)} style={styles.btnClose}>
                                <FontAwesome name="times" size={20} color="#64748B" />
                            </Pressable>
                        </View>
                        {selectedEvento && (
                            <View style={{ gap: 16 }}>
                                <Pressable
                                    style={({ pressed }) => [
                                        styles.detailAnimalRow,
                                        pressed && { backgroundColor: '#F1F5F9' }
                                    ]}
                                    onPress={() => {
                                        setSelectedEvento(null);
                                        navigation.navigate('Ganados', {
                                            screen: 'FichaAnimal',
                                            params: {
                                                animal: {
                                                    id: selectedEvento.animal_id,
                                                    nombre: selectedEvento.animal_nombre,
                                                    arete: selectedEvento.animal_arete,
                                                    imagen: selectedEvento.animal_imagen
                                                },
                                                origen: 'Sanidad'
                                            }
                                        });
                                    }}
                                >
                                    <Image 
                                        source={{ uri: selectedEvento.animal_imagen || IMAGEN_DEFAULT }} 
                                        style={styles.detailAnimalFoto} 
                                    />
                                    <View style={{ flex: 1 }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <Text style={styles.detailAnimalNombre}>{selectedEvento.animal_nombre}</Text>
                                            <FontAwesome name="external-link" size={12} color="#10B981" />
                                        </View>
                                        {selectedEvento.animal_arete && (
                                            <Text style={styles.detailAnimalArete}>Arete: #{selectedEvento.animal_arete}</Text>
                                        )}
                                    </View>
                                    <View style={[
                                        styles.chipCard,
                                        {
                                            backgroundColor: (TIPOS_EVENTO_UI.find(t => t.key === selectedEvento.tipo_evento)?.color || '#64748B') + '15',
                                            borderColor: TIPOS_EVENTO_UI.find(t => t.key === selectedEvento.tipo_evento)?.color || '#64748B',
                                            borderWidth: 1,
                                            elevation: 0
                                        }
                                    ]}>
                                        <Text style={{
                                            color: TIPOS_EVENTO_UI.find(t => t.key === selectedEvento.tipo_evento)?.color || '#64748B',
                                            fontWeight: 'bold',
                                            textTransform: 'capitalize',
                                            fontSize: 12
                                        }}>
                                            {selectedEvento.tipo_evento}
                                        </Text>
                                    </View>
                                </Pressable>

                                <View style={styles.detailMedInfo}>
                                    <Text style={{ fontSize: 14, color: '#64748B', fontWeight: '500' }}>Descripción / Medicamento:</Text>
                                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginTop: 4 }}>{selectedEvento.descripcion}</Text>
                                    <Text style={{ fontSize: 14, color: '#64748B', fontWeight: '500', marginTop: 12 }}>Fecha de Aplicación:</Text>
                                    <Text style={{ fontSize: 15, fontWeight: '600', color: '#1E293B', marginTop: 4 }}>{formatFecha(selectedEvento.fecha)}</Text>
                                </View>

                                <Pressable
                                    style={styles.btnEliminarEventoDetalle}
                                    onPress={() => {
                                        Alert.alert(
                                            'Eliminar Registro',
                                            '¿Estás seguro de eliminar este registro sanitario?',
                                            [
                                                { text: 'Cancelar', style: 'cancel' },
                                                {
                                                    text: 'Eliminar',
                                                    style: 'destructive',
                                                    onPress: async () => {
                                                        try {
                                                            await sanidadService.eliminarEvento(selectedEvento.id);
                                                            await cargarDatos();
                                                            setSelectedEvento(null);
                                                        } catch (err) {
                                                            console.log("Error al eliminar evento:", err);
                                                        }
                                                    }
                                                }
                                            ]
                                        );
                                    }}
                                >
                                    <FontAwesome name="trash" size={16} color="#EF4444" />
                                    <Text style={styles.btnEliminarEventoDetalleText}>Eliminar Registro</Text>
                                </Pressable>
                            </View>
                        )}
                    </Pressable>
                </Pressable>
            </Modal>

            {/* DETALLE DE TRATAMIENTO (TIMELINE REUSABLE) */}
            <TratamientoDetalleModal
                visible={selectedTratamiento !== null}
                selectedTratamiento={selectedTratamiento}
                onClose={() => setSelectedTratamiento(null)}
                esInactivo={false}
                animalInfo={selectedTratamiento ? {
                    nombre: selectedTratamiento.animal_nombre,
                    arete: selectedTratamiento.animal_arete,
                    imagen: selectedTratamiento.animal_imagen,
                    id: selectedTratamiento.animal_id
                } : null}
                onMarcarDosisCompletada={handleMarcarDosisCompletada}
                onCancelarTratamiento={handleCancelarTratamiento}
                onEliminarTratamiento={handleEliminarTratamiento}
                onNavigateToAnimal={(animal) => {
                    setSelectedTratamiento(null);
                    navigation.navigate('Ganados', {
                        screen: 'FichaAnimal',
                        params: { animal, origen: 'Sanidad' }
                    });
                }}
            />

            <AlertaModal visible={alerta.visible} tipo={alerta.tipo} titulo={alerta.titulo} mensaje={alerta.mensaje} onClose={() => setAlerta({ ...alerta, visible: false })} />

            {/* DatePicker para el Filtro por Fecha */}
            {showDatePicker !== '' && (
                Platform.OS === 'ios' ? (
                    <Modal visible={true} transparent={true} animationType="fade">
                        <View style={styles.pickerModalBg}>
                            <View style={styles.pickerModalCont}>
                                <DateTimePicker
                                    value={fechaTemp}
                                    mode="date"
                                    display="spinner"
                                    onChange={handleDateChange}
                                />
                                <View style={styles.pickerAcciones}>
                                    <Pressable
                                        style={[styles.btnPicker, { backgroundColor: '#EF4444' }]}
                                        onPress={() => setShowDatePicker('')}
                                    >
                                        <Text style={styles.btnPickerText}>Cancelar</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.btnPicker, { backgroundColor: '#10B981' }]}
                                        onPress={() => {
                                            const formatted = obtenerFechaLocal(fechaTemp);
                                            if (showDatePicker === 'desde') setFechaDesde(formatted);
                                            if (showDatePicker === 'hasta') setFechaHasta(formatted);
                                            setShowDatePicker('');
                                        }}
                                    >
                                        <Text style={styles.btnPickerText}>Confirmar</Text>
                                    </Pressable>
                                </View>
                            </View>
                        </View>
                    </Modal>
                ) : (
                    <DateTimePicker
                        value={fechaTemp}
                        mode="date"
                        display="default"
                        onChange={handleDateChange}
                    />
                )
            )}
        </Layout>
    );
};

export default Sanidad;

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 10,
    },
    content: {
        flex: 1,
    },
    headerSubtitle: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '600',
    },
    btnNuevo: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#10B981',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        gap: 8,
    },
    btnNuevoText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    listContainer: {
        paddingVertical: 10,
        paddingBottom: 100,
    },
    eventoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        marginHorizontal: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 0,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    eventoIconBg: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    eventoInfo: {
        flex: 1,
    },
    eventoTitulo: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1E293B',
    },
    eventoAnimal: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 4,
    },
    eventoFecha: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500',
        alignSelf: 'flex-start',
    },
    emptyText: {
        textAlign: 'center',
        color: '#94A3B8',
        marginTop: 40,
        paddingHorizontal: 20,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    btnClose: {
        padding: 4,
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        borderRadius: 14,
        padding: 4,
        marginBottom: 16,
    },
    tabBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 6,
    },
    tabBtnActive: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 0,
    },
    tabText: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
    },
    tabTextActive: {
        color: '#1E293B',
        fontWeight: '700',
    },
    estadoBadgeT: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    estadoBadgeTText: {
        fontSize: 10,
        fontWeight: '800',
    },
    // Detalle Evento
    detailAnimalRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        marginBottom: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    detailAnimalFoto: {
        width: 50,
        height: 50,
        borderRadius: 10,
        backgroundColor: '#E2E8F0',
    },
    detailAnimalNombre: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    detailAnimalArete: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 2,
    },
    chipCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    detailMedInfo: {
        backgroundColor: '#F8FAFC',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 10,
    },
    btnEliminarEventoDetalle: {
        backgroundColor: '#FFF1F2',
        borderWidth: 1,
        borderColor: '#FEE2E2',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 14,
        marginVertical: 12,
        borderRadius: 12,
        gap: 8,
    },
    btnEliminarEventoDetalleText: {
        color: '#EF4444',
        fontWeight: 'bold',
        fontSize: 15,
    },
    headerDateFilter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
        marginRight: 10,
    },
    headerDateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        paddingVertical: 6,
        paddingHorizontal: 8,
        borderRadius: 8,
        gap: 4,
        flex: 1,
        justifyContent: 'center',
    },
    headerDateBtnActivo: {
        backgroundColor: '#3B82F6',
        borderColor: '#3B82F6',
    },
    headerDateBtnText: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
    },
    headerDateBtnTextActivo: {
        color: '#FFFFFF',
    },
    headerDateSeparator: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '600',
    },
    headerDateClear: {
        padding: 4,
    },
    pickerModalBg: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pickerModalCont: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 20,
        width: 320,
    },
    pickerAcciones: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    btnPicker: {
        flex: 1,
        padding: 12,
        borderRadius: 10,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    btnPickerText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
});
