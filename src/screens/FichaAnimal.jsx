import React, { useState, useCallback } from 'react';
import {
    View, Text, ScrollView, Image, Pressable, Modal, TextInput,
    StyleSheet, ActivityIndicator, FlatList, Platform, Alert
} from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { fichaServicio, calcularMeses, calcularEtapa, calcularEdadTexto } from '../services/fichaService';
import { obtenerTratamientosPorAnimal, crearTratamiento, cancelarTratamiento } from '../services/tratamientoService';
import { reproduccionService } from '../services/reproduccionService';
import { notificationService } from '../services/notificationService';
import AlertaModal from '../components/AlertaModal';
import { Picker } from '@react-native-picker/picker';
import { obtenerFechaLocal, formatFecha, parseFecha } from '../utils/dateUtils';
import { configurarNavegacionSistema } from '../utils/uiUtils';

const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

const TIPOS_EVENTO = [
    { key: 'vacuna',       label: 'Vacuna',       icon: 'needle',              family: 'MaterialCommunityIcons', color: '#3B82F6' },
    { key: 'enfermedad',   label: 'Enfermedad',   icon: 'hospital-box-outline',family: 'MaterialCommunityIcons', color: '#EF4444' },
    { key: 'tratamiento',  label: 'Tratamiento',  icon: 'pill',                family: 'MaterialCommunityIcons', color: '#F59E0B' },
    { key: 'parto',        label: 'Parto',        icon: 'heart-pulse',         family: 'MaterialCommunityIcons', color: '#10B981' },
    { key: 'otro',         label: 'Otro',         icon: 'file-document-edit',  family: 'MaterialCommunityIcons', color: '#64748B' },
];

const IconComponent = ({ family, name, size, color, style }) => {
    if (family === 'MaterialCommunityIcons') return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
    return <FontAwesome name={name} size={size} color={color} style={style} />;
};

export default function FichaAnimal({ route, navigation }) {
    const { animal: animalBase } = route.params;

    const [ficha, setFicha] = useState(null);
    const [tratamientos, setTratamientos] = useState([]);
    const [cargando, setCargando] = useState(true);

    // Modal de nuevo evento
    const [modalEvento, setModalEvento] = useState(false);
    const [formEvento, setFormEvento] = useState({ tipo: 'vacuna', descripcion: '', fecha: obtenerFechaLocal() });

    // Modal de nuevo peso
    const [modalPeso, setModalPeso] = useState(false);
    const [formPeso, setFormPeso] = useState({ peso: '', fecha: obtenerFechaLocal(), obs: '' });

    // Modal de tratamiento
    const [modalTratamiento, setModalTratamiento] = useState(false);
    const [formTrat, setFormTrat] = useState({ enfermedad: '', medicamento: '', dosis: '', fechaInicio: obtenerFechaLocal(), fechaFinal: obtenerFechaLocal(), intervalo: '1' });

    // Modales de Reproducción
    const [modalGestacion, setModalGestacion] = useState(false);
    const [formGestacion, setFormGestacion] = useState({ fechaInicio: obtenerFechaLocal(), obs: '', tipoServicio: 'Monta Natural', semental: '', padre_id: null });

    const [modalParto, setModalParto] = useState(false);
    const [formParto, setFormParto] = useState({ gestacionId: null, fechaParto: obtenerFechaLocal(), genero: 'macho', nombre: '', arete: '', raza: '' });

    const [showDatePicker, setShowDatePicker] = useState(''); // '' means false, otherwise 'peso', 'evento', 'trat_inicio', 'trat_final', 'gest_inicio', 'parto_fecha'
    const [fechaTemp, setFechaTemp] = useState(new Date());

    const [limiteTratamientos, setLimiteTratamientos] = useState(3);
    const [machosDisponibles, setMachosDisponibles] = useState([]);
    const [sementalOpcion, setSementalOpcion] = useState('interno');
    const [busquedaSemental, setBusquedaSemental] = useState('');
    const [paginaMacho, setPaginaMacho] = useState(0);
    const [limiteHistorial, setLimiteHistorial] = useState(5);

    const [alerta, setAlerta] = useState({ visible: false, tipo: 'info', titulo: '', mensaje: '' });

    const cargar = async () => {
        try {
            setCargando(true);
            const [datos, trats] = await Promise.all([
                fichaServicio.obtenerFichaCompleta(animalBase.id),
                obtenerTratamientosPorAnimal(animalBase.id)
            ]);
            
            let machos = [];
            if (datos?.animal?.tipo_id) {
                machos = await fichaServicio.buscarCandidatosGenealogía(datos.animal.tipo_id, 'macho', null);
            }
            
            setFicha(datos);
            setTratamientos(trats);
            setMachosDisponibles(machos || []);
        } catch (e) {
            console.log('Error cargando ficha', e);
        } finally {
            setCargando(false);
        }
    };

    useFocusEffect(useCallback(() => { cargar(); }, [animalBase.id]));

    const mostrarAlerta = (tipo, titulo, mensaje) => setAlerta({ visible: true, tipo, titulo, mensaje });

    // ── Peso ──────────────────────────────────────────────────────────────────
    const guardarPeso = async () => {
        const p = parseFloat(formPeso.peso);
        if (!p || p <= 0) { mostrarAlerta('error', 'Error', 'Ingresa un peso válido'); return; }
        try {
            await fichaServicio.registrarPeso(animalBase.id, p, formPeso.fecha, formPeso.obs || null);
            setModalPeso(false);
            setFormPeso({ peso: '', fecha: obtenerFechaLocal(), obs: '' });
            cargar();
            mostrarAlerta('success', '¡Guardado!', 'Peso registrado correctamente');
        } catch (e) {
            mostrarAlerta('error', 'Error', 'No se pudo guardar el peso');
        }
    };

    const confirmarEliminarPeso = (idPeso) => {
        Alert.alert('Eliminar Peso', '¿Estás seguro de eliminar este registro?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: async () => {
                try {
                    await fichaServicio.eliminarPeso(idPeso);
                    cargar();
                    mostrarAlerta('success', 'Eliminado', 'Registro de peso eliminado');
                } catch (e) {
                    mostrarAlerta('error', 'Error', 'No se pudo eliminar');
                }
            }}
        ]);
    };

    const confirmarEliminarEvento = (idEvento) => {
        Alert.alert('Eliminar Evento', '¿Estás seguro de eliminar este registro clínico?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: async () => {
                try {
                    await fichaServicio.eliminarEventoHistorial(idEvento);
                    cargar();
                    mostrarAlerta('success', 'Eliminado', 'Registro clínico eliminado');
                } catch (e) {
                    mostrarAlerta('error', 'Error', 'No se pudo cancelar el tratamiento');
                }
            }}
        ]);
    };

    // ── Reproducción ──────────────────────────────────────────────────────────
    const abrirModalGestacion = () => {
        if (ficha?.animal?.fecha_nacimiento) {
            const fechaNac = new Date(ficha.animal.fecha_nacimiento + 'T12:00:00');
            const unMesDespues = new Date(fechaNac);
            unMesDespues.setMonth(unMesDespues.getMonth() + 1);
            
            if (new Date() < unMesDespues) {
                mostrarAlerta('error', 'Edad Insuficiente', 'La hembra debe tener al menos 1 mes de edad para registrar una gestación.');
                return;
            }
        }
        setModalGestacion(true);
    };

    const guardarGestacion = async () => {
        try {
            // Calcular fecha estimada basada en dias_gestacion de la especie (por defecto 283)
            const diasGestacion = ficha?.animal?.dias_gestacion || 283;
            const fechaEstimada = parseFecha(formGestacion.fechaInicio);
            fechaEstimada.setDate(fechaEstimada.getDate() + diasGestacion);
            const fechaEstISO = obtenerFechaLocal(fechaEstimada);

            await reproduccionService.registrarGestacion(
                animalBase.id,
                formGestacion.fechaInicio,
                fechaEstISO,
                formGestacion.obs,
                formGestacion.tipoServicio,
                formGestacion.semental,
                formGestacion.padre_id
            );
            setModalGestacion(false);
            setSementalOpcion('interno');
            setFormGestacion({ fechaInicio: obtenerFechaLocal(), obs: '', tipoServicio: 'Monta Natural', semental: '', padre_id: null });
            cargar();
            mostrarAlerta('success', '¡Gestación Registrada!', `Fecha de parto estimada: ${formatFecha(fechaEstISO)}`);
        } catch (e) {
            mostrarAlerta('error', 'Error', e.message || 'No se pudo registrar la gestación');
        }
    };

    const confirmarEliminarGestacion = (id) => {
        Alert.alert('Eliminar Gestación', '¿Estás seguro de eliminar este registro?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: async () => {
                try {
                    await reproduccionService.eliminarGestacion(id);
                    cargar();
                    mostrarAlerta('success', 'Eliminado', 'Registro de gestación eliminado');
                } catch (e) {
                    mostrarAlerta('error', 'Error', 'No se pudo eliminar la gestación');
                }
            }}
        ]);
    };

    const actualizarEstadoGestacion = async (id, estado) => {
        try {
            await reproduccionService.actualizarGestacion(id, estado);
            cargar();
            mostrarAlerta('success', 'Actualizado', `Gestación marcada como ${estado}`);
        } catch (e) {
            mostrarAlerta('error', 'Error', 'No se pudo actualizar el estado');
        }
    };

    const guardarParto = async () => {
        if (!formParto.gestacionId) {
            mostrarAlerta('error', 'Error', 'No hay gestación seleccionada'); return;
        }

        if (formParto.nombre.trim().length < 3) {
            mostrarAlerta('error', 'Error', 'El nombre debe tener al menos 3 caracteres'); return;
        }
        
        const areteStr = formParto.arete.trim();
        if (areteStr.length < 3) {
            mostrarAlerta('error', 'Error', 'El número de arete debe tener al menos 3 caracteres'); return;
        }
        if (!/\d/.test(areteStr)) {
            mostrarAlerta('error', 'Error', 'El número de arete debe contener al menos un número'); return;
        }
        
        if (formParto.raza.trim().length < 3) {
            mostrarAlerta('error', 'Error', 'La raza debe tener al menos 3 caracteres'); return;
        }

        if (!formParto.fechaParto) {
            mostrarAlerta('error', 'Error', 'La fecha de parto es obligatoria'); return;
        }

        try {
            const datosCria = {
                nombre: formParto.nombre,
                arete: formParto.arete,
                raza: formParto.raza,
                genero: formParto.genero
            };

            await reproduccionService.registrarParto(
                formParto.gestacionId,
                formParto.fechaParto,
                datosCria
            );
            setModalParto(false);
            setFormParto({ gestacionId: null, fechaParto: obtenerFechaLocal(), genero: 'macho', nombre: '', arete: '', raza: '' });
            cargar();
            mostrarAlerta('success', '¡Parto Registrado!', 'El parto y la cría se guardaron correctamente');
        } catch (e) {
            mostrarAlerta('error', 'Error', e.message || 'No se pudo registrar el parto');
        }
    };

    // ── Fechas ────────────────────────────────────────────────────────────────
    const guardarEvento = async () => {
        if (!formEvento.descripcion.trim()) {
            mostrarAlerta('error', 'Error', 'Ingresa una descripción');
            return;
        }
        try {
            await fichaServicio.agregarEventoHistorial(
                animalBase.id,
                formEvento.tipo,
                formEvento.descripcion.trim(),
                formEvento.fecha
            );
            setModalEvento(false);
            setFormEvento({ tipo: 'vacuna', descripcion: '', fecha: obtenerFechaLocal() });
            cargar();
            mostrarAlerta('success', '¡Guardado!', 'Evento registrado');
        } catch (e) {
            mostrarAlerta('error', 'Error', 'No se pudo guardar el evento');
        }
    };

    // ── Tratamiento ───────────────────────────────────────────────────────────
    const guardarTratamiento = async () => {
        if (!formTrat.medicamento.trim() || !formTrat.fechaInicio || !formTrat.fechaFinal) {
            mostrarAlerta('error', 'Error', 'Faltan datos obligatorios'); return;
        }
        
        const fInicio = new Date(formTrat.fechaInicio + 'T12:00:00');
        const fFinal = new Date(formTrat.fechaFinal + 'T12:00:00');
        if (fFinal < fInicio) {
            mostrarAlerta('error', 'Error', 'La fecha final no puede ser anterior a la fecha de inicio');
            return;
        }
        
        const intVal = Math.max(1, parseInt(formTrat.intervalo, 10) || 1);
        const msPorDia = 1000 * 60 * 60 * 24;
        const diasDuracion = Math.floor((fFinal - fInicio) / msPorDia);
        if (diasDuracion > 0 && intVal > diasDuracion) {
            mostrarAlerta('error', 'Error', `El intervalo (${intVal} días) no puede ser mayor que la duración del tratamiento (${diasDuracion} días)`);
            return;
        }

        try {
            await crearTratamiento(animalBase.id, formTrat.enfermedad, formTrat.medicamento.trim(), formTrat.dosis, formTrat.fechaInicio, formTrat.fechaFinal, intVal);
            setModalTratamiento(false);
            setFormTrat({ enfermedad: '', medicamento: '', dosis: '', fechaInicio: obtenerFechaLocal(), fechaFinal: obtenerFechaLocal(), intervalo: '1' });
            cargar();
            notificationService.reprogramarTodo();
            mostrarAlerta('success', '¡Agendado!', 'Tratamiento programado correctamente');
        } catch (e) {
            mostrarAlerta('error', 'Error', 'No se pudo agendar el tratamiento');
        }
    };

    const confirmarCancelarTratamiento = (id) => {
        Alert.alert('Suspender Tratamiento', '¿Deseas suspender este tratamiento? Se cancelarán las dosis pendientes.', [
            { text: 'No', style: 'cancel' },
            { text: 'Sí, suspender', style: 'destructive', onPress: async () => {
                await cancelarTratamiento(id);
                cargar();
                notificationService.reprogramarTodo();
            }}
        ]);
    };

    // ── Date Picker ───────────────────────────────────────────────────────────
    const onChangeFecha = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            const currentSelector = showDatePicker;
            setShowDatePicker('');
            if (event.type === 'set' && selectedDate) {
                const dateStr = obtenerFechaLocal(selectedDate);
                if (currentSelector === 'peso') setFormPeso({ ...formPeso, fecha: dateStr });
                if (currentSelector === 'evento') setFormEvento({ ...formEvento, fecha: dateStr });
                if (currentSelector === 'trat_inicio') setFormTrat({ ...formTrat, fechaInicio: dateStr });
                if (currentSelector === 'trat_final') setFormTrat({ ...formTrat, fechaFinal: dateStr });
                if (currentSelector === 'gest_inicio') setFormGestacion({ ...formGestacion, fechaInicio: dateStr });
                if (currentSelector === 'parto_fecha') setFormParto({ ...formParto, fechaParto: dateStr });
            }
        } else {
            if (selectedDate) setFechaTemp(selectedDate);
        }
    };

    if (cargando) {
        return (
            <View style={styles.safeArea}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#3B82F6" />
                    <Text style={styles.loadingText}>Cargando ficha...</Text>
                </View>
            </View>
        );
    }

    const { animal, historial, pesos, gestacion } = ficha || {};
    const meses = calcularMeses(animal || animalBase);
    const { etapa, color: etapaColor, icono: etapaIcono, familia: etapaFamilia } = calcularEtapa(meses);
    const edadTexto = calcularEdadTexto(animal || animalBase);
    const ultimoPeso = pesos?.[0];

    const machosFiltrados = busquedaSemental.trim()
        ? machosDisponibles.filter(m =>
            m.nombre.toLowerCase().includes(busquedaSemental.toLowerCase()) ||
            (m.arete && m.arete.toLowerCase().includes(busquedaSemental.toLowerCase()))
          )
        : machosDisponibles;

    const PAGE_SIZE = 3;
    const totalPaginas = Math.ceil((machosFiltrados.length + 1) / PAGE_SIZE); // +1 for "Otro"
    const machosPagina = machosFiltrados.slice(paginaMacho * PAGE_SIZE, paginaMacho * PAGE_SIZE + PAGE_SIZE);
    const hayPrev = paginaMacho > 0;
    const hayNext = (paginaMacho + 1) * PAGE_SIZE < machosFiltrados.length;

    return (
        <View style={styles.safeArea}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable style={styles.btnVolver} onPress={() => navigation.goBack()}>
                    <FontAwesome name="arrow-left" size={18} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitulo}>Ficha del Animal</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

                {/* ── IDENTIFICACIÓN ── */}
                <View style={styles.idCard}>
                    <Image
                        source={{ uri: animal?.imagen || IMAGEN_DEFAULT }}
                        style={styles.idFoto}
                    />
                    <View style={styles.idInfo}>
                        <Text style={styles.idNombre}>{animal?.nombre || animalBase.nombre}</Text>
                        {animal?.arete ? (
                            <View style={styles.areteRow}>
                                <MaterialCommunityIcons name="tag" size={14} color="#F59E0B" />
                                <Text style={styles.areteText}>Arete: {animal.arete}</Text>
                            </View>
                        ) : null}
                        <Text style={styles.idRaza}>{animal?.raza || 'Sin raza registrada'}</Text>
                        <Text style={styles.idTipo}>{animal?.tipo_nombre || ''}</Text>
                    </View>
                    {/* Badge de género */}
                    <View style={[styles.generoBadge, { backgroundColor: animal?.genero === 'hembra' ? '#EC489920' : '#3B82F620' }]}>
                        <FontAwesome
                            name={animal?.genero === 'hembra' ? 'venus' : 'mars'}
                            size={20}
                            color={animal?.genero === 'hembra' ? '#EC4899' : '#3B82F6'}
                        />
                    </View>
                </View>

                {/* ── EDAD Y ETAPA ── */}
                <View style={styles.seccion}>
                    <View style={styles.seccionTitleRow}>
                        <FontAwesome name="calendar" size={16} color="#10B981" />
                        <Text style={styles.seccionTituloText}>Edad y Etapa</Text>
                    </View>
                    <View style={styles.etapaRow}>
                        <View style={[styles.etapaChip, { backgroundColor: etapaColor + '25', borderColor: etapaColor }]}>
                            <IconComponent family={etapaFamilia} name={etapaIcono} size={18} color={etapaColor} />
                            <Text style={[styles.etapaLabel, { color: etapaColor }]}>{etapa}</Text>
                        </View>
                        <View style={styles.edadInfo}>
                            <Text style={styles.edadTexto}>{edadTexto}</Text>
                            {animal?.fecha_nacimiento ? (
                                <Text style={styles.fechaNac}>Nacimiento: {formatFecha(animal.fecha_nacimiento)}</Text>
                            ) : null}
                        </View>
                    </View>
                    {/* Barra de progreso de etapa */}
                    <View style={styles.etapaBarBg}>
                        <View style={[styles.etapaBarFill, {
                            width: `${Math.min((meses / 24) * 100, 100)}%`,
                            backgroundColor: etapaColor
                        }]} />
                    </View>
                    <View style={styles.etapaBarLabels}>
                        <Text style={styles.etapaBarLabel}>Cría</Text>
                        <Text style={styles.etapaBarLabel}>Joven</Text>
                        <Text style={styles.etapaBarLabel}>Adulto</Text>
                    </View>
                </View>

                {/* ── PESO ── */}
                <View style={styles.seccion}>
                    <View style={styles.seccionHeader}>
                        <View style={styles.seccionTitleRowMarginless}>
                            <FontAwesome name="balance-scale" size={16} color="#10B981" />
                            <Text style={styles.seccionTituloM}>Peso</Text>
                        </View>
                        <Pressable style={styles.btnSeccionAdd} onPress={() => setModalPeso(true)}>
                            <FontAwesome name="plus" size={12} color="#fff" />
                            <Text style={styles.btnSeccionAddText}>Registrar</Text>
                        </Pressable>
                    </View>
                    {pesos?.length > 0 ? (
                        <View style={styles.pesoHistorial}>
                            {pesos.map((p, index) => {
                                const prevP = pesos[index + 1];
                                let gdp = null;
                                if (prevP) {
                                    const dias = (new Date(p.fecha) - new Date(prevP.fecha)) / 86400000;
                                    if (dias > 0) gdp = ((p.peso_kg - prevP.peso_kg) / dias).toFixed(2);
                                }
                                return (
                                    <View key={p.id} style={styles.pesoItem}>
                                        <View>
                                            <Text style={styles.pesoItemKg}>{p.peso_kg} kg</Text>
                                            <Text style={styles.pesoItemFecha}>{formatFecha(p.fecha)}</Text>
                                        </View>
                                        <View style={styles.pesoItemRight}>
                                            {gdp && (
                                                <View style={[styles.gdpBadge, { backgroundColor: gdp >= 0 ? '#10B98120' : '#EF444420' }]}>
                                                    <FontAwesome name={gdp >= 0 ? 'arrow-up' : 'arrow-down'} size={10} color={gdp >= 0 ? '#10B981' : '#EF4444'} />
                                                    <Text style={[styles.gdpText, { color: gdp >= 0 ? '#10B981' : '#EF4444' }]}>{Math.abs(gdp)} kg/d</Text>
                                                </View>
                                            )}
                                            <Pressable onPress={() => confirmarEliminarPeso(p.id)} style={styles.btnEliminarPeso}>
                                                <FontAwesome name="trash" size={16} color="#EF4444" />
                                            </Pressable>
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    ) : (
                        <Text style={styles.sinDatos}>Sin peso registrado</Text>
                    )}
                </View>

                {/* ── GENEALOGÍA ── */}
                <View style={styles.seccion}>
                    <View style={styles.seccionTitleRow}>
                        <FontAwesome name="sitemap" size={16} color="#10B981" />
                        <Text style={styles.seccionTituloText}>Genealogía</Text>
                    </View>
                    <View style={styles.genealogiaRow}>
                        {/* Padre */}
                        <Pressable 
                            style={[styles.genealogiaCard, animal?.padre_id && { borderColor: '#3B82F6', borderWidth: 1 }]}
                            onPress={() => animal?.padre_id && navigation.push('FichaAnimal', { animal: { id: animal.padre_id } })}
                        >
                            <FontAwesome name="mars" size={16} color="#3B82F6" />
                            <Text style={styles.genealogiaRol}>Padre</Text>
                            {animal?.padre_nombre ? (
                                <>
                                    <Text style={styles.genealogiaNombre}>{animal.padre_nombre}</Text>
                                    {animal.padre_arete ? (
                                        <Text style={styles.genealogiaArete}>#{animal.padre_arete}</Text>
                                    ) : null}
                                </>
                            ) : (
                                <Text style={styles.sinDatos}>No registrado</Text>
                            )}
                        </Pressable>
                        {/* Animal */}
                        <MaterialCommunityIcons name="cow" size={32} color="#334155" />
                        {/* Madre */}
                        <Pressable 
                            style={[styles.genealogiaCard, animal?.madre_id && { borderColor: '#EC4899', borderWidth: 1 }]}
                            onPress={() => animal?.madre_id && navigation.push('FichaAnimal', { animal: { id: animal.madre_id } })}
                        >
                            <FontAwesome name="venus" size={16} color="#EC4899" />
                            <Text style={styles.genealogiaRol}>Madre</Text>
                            {animal?.madre_nombre ? (
                                <>
                                    <Text style={styles.genealogiaNombre}>{animal.madre_nombre}</Text>
                                    {animal.madre_arete ? (
                                        <Text style={styles.genealogiaArete}>#{animal.madre_arete}</Text>
                                    ) : null}
                                </>
                            ) : (
                                <Text style={styles.sinDatos}>No registrada</Text>
                            )}
                        </Pressable>
                    </View>
                </View>

                {/* ── GESTACIÓN (solo si es hembra) ── */}
                {animal?.genero === 'hembra' && (
                    <View style={styles.seccion}>
                        <View style={styles.seccionHeader}>
                            <View style={styles.seccionTitleRowMarginless}>
                                <MaterialCommunityIcons name="heart-plus" size={16} color="#10B981" />
                                <Text style={styles.seccionTituloM}>Historial de Gestaciones</Text>
                            </View>
                            {(!ficha?.gestaciones || ficha.gestaciones.length === 0 || !['pendiente', 'confirmado'].includes(ficha.gestaciones[0].estado)) && (
                                <Pressable style={[styles.btnSeccionAdd, { backgroundColor: '#3B82F6' }]} onPress={abrirModalGestacion}>
                                    <FontAwesome name="plus" size={12} color="#fff" />
                                    <Text style={styles.btnSeccionAddText}>Nueva Gestación</Text>
                                </Pressable>
                            )}
                        </View>
                        {ficha?.gestaciones?.length > 0 ? (
                            ficha.gestaciones.map((g, idx) => {
                                let borderColor = '#94A3B8';
                                if (g.estado === 'pendiente') borderColor = '#FCD34D';
                                if (g.estado === 'confirmado') borderColor = '#F59E0B';
                                if (g.estado === 'finalizado') borderColor = '#10B981';
                                if (g.estado === 'rechazado') borderColor = '#EF4444';

                                return (
                                    <View key={g.id} style={[styles.gestacionCard, { borderLeftColor: borderColor, marginBottom: 10 }]}>
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Text style={styles.gestacionEstado}>Estado: <Text style={{ textTransform: 'capitalize' }}>{g.estado}</Text></Text>
                                            <Pressable onPress={() => confirmarEliminarGestacion(g.id)} style={{ padding: 4 }}>
                                                <FontAwesome name="trash" size={16} color="#EF4444" />
                                            </Pressable>
                                        </View>
                                        <Text style={styles.gestacionFecha}>
                                            Inicio: {formatFecha(g.fecha_inicio)}
                                        </Text>
                                        <Text style={styles.gestacionFecha}>
                                            Parto estimado: {formatFecha(g.fecha_estimada_parto)}
                                        </Text>
                                        <Text style={styles.gestacionFecha}>
                                            Servicio: {g.tipo_servicio || 'Monta Natural'} {g.semental ? `(${g.semental})` : ''}
                                        </Text>
                                        {g.observaciones ? (
                                            <Text style={styles.gestacionObs}>{g.observaciones}</Text>
                                        ) : null}

                                        {g.estado === 'pendiente' && (
                                            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, justifyContent: 'flex-end' }}>
                                                <Pressable 
                                                    style={[styles.btnSeccionAdd, { backgroundColor: '#EF4444', paddingHorizontal: 15 }]} 
                                                    onPress={() => actualizarEstadoGestacion(g.id, 'rechazado')}
                                                >
                                                    <FontAwesome name="times" size={14} color="#fff" />
                                                    <Text style={styles.btnSeccionAddText}>Rechazar</Text>
                                                </Pressable>
                                                <Pressable 
                                                    style={[styles.btnSeccionAdd, { backgroundColor: '#10B981', paddingHorizontal: 15 }]} 
                                                    onPress={() => actualizarEstadoGestacion(g.id, 'confirmado')}
                                                >
                                                    <FontAwesome name="check" size={14} color="#fff" />
                                                    <Text style={styles.btnSeccionAddText}>Confirmar</Text>
                                                </Pressable>
                                            </View>
                                        )}

                                        {g.estado === 'confirmado' && (
                                            <View style={{ marginTop: 10, alignItems: 'flex-end' }}>
                                                <Pressable 
                                                    style={[styles.btnSeccionAdd, { backgroundColor: '#10B981', paddingHorizontal: 15 }]} 
                                                    onPress={() => {
                                                        setFormParto({ ...formParto, gestacionId: g.id });
                                                        setModalParto(true);
                                                    }}
                                                >
                                                    <MaterialCommunityIcons name="baby-carriage" size={16} color="#fff" />
                                                    <Text style={styles.btnSeccionAddText}>Registrar Parto</Text>
                                                </Pressable>
                                            </View>
                                        )}
                                    </View>
                                );
                            })
                        ) : (
                            <Text style={styles.sinDatos}>Sin historial de gestaciones</Text>
                        )}
                    </View>
                )}

                {/* ── TRATAMIENTOS MÉDICOS ── */}
                <View style={styles.seccion}>
                    <View style={styles.seccionHeader}>
                        <View style={styles.seccionTitleRowMarginless}>
                            <FontAwesome name="stethoscope" size={16} color="#F59E0B" />
                            <Text style={styles.seccionTituloM}>Tratamientos</Text>
                        </View>
                        <Pressable style={[styles.btnSeccionAdd, { backgroundColor: '#F59E0B' }]} onPress={() => setModalTratamiento(true)}>
                            <FontAwesome name="plus" size={12} color="#fff" />
                            <Text style={styles.btnSeccionAddText}>Agendar</Text>
                        </Pressable>
                    </View>
                    {tratamientos?.length > 0 ? (
                        <>
                            {tratamientos.slice(0, limiteTratamientos).map((t) => (
                                <View key={t.id} style={[styles.eventoCard, { borderLeftColor: t.estado === 'activo' ? '#F59E0B' : '#94A3B8' }]}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Text style={[styles.eventoTipo, { color: t.estado === 'activo' ? '#1E293B' : '#94A3B8' }]}>{t.medicamento}</Text>
                                        <View style={[styles.estadoBadgeT, t.estado === 'activo' ? { backgroundColor: '#F59E0B20' } : { backgroundColor: '#E2E8F0' }]}>
                                            <Text style={[styles.estadoBadgeTText, t.estado === 'activo' ? { color: '#F59E0B' } : { color: '#64748B' }]}>{t.estado}</Text>
                                        </View>
                                    </View>
                                    <Text style={styles.eventoDesc}>{t.enfermedad || 'Tratamiento rutinario'} • Dosis: {t.dosis || 'N/A'}</Text>
                                    <Text style={styles.eventoFecha}>{formatFecha(t.fecha_inicio)} al {formatFecha(t.fecha_final)}</Text>
                                    
                                    {t.estado === 'activo' && (
                                        <Pressable onPress={() => confirmarCancelarTratamiento(t.id)} style={{ marginTop: 8 }}>
                                            <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: 'bold' }}>Suspender tratamiento</Text>
                                        </Pressable>
                                    )}
                                </View>
                            ))}
                            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20, paddingVertical: 5 }}>
                                {limiteTratamientos > 3 && (
                                    <Pressable onPress={() => setLimiteTratamientos(3)} style={{ padding: 8 }}>
                                        <Text style={{ color: '#64748B', fontWeight: 'bold' }}>Ver menos</Text>
                                    </Pressable>
                                )}
                                {tratamientos.length > limiteTratamientos && (
                                    <Pressable onPress={() => setLimiteTratamientos(l => l + 5)} style={{ padding: 8 }}>
                                        <Text style={{ color: '#3B82F6', fontWeight: 'bold' }}>Ver más ({tratamientos.length - limiteTratamientos})</Text>
                                    </Pressable>
                                )}
                            </View>
                        </>
                    ) : (
                        <Text style={styles.sinDatos}>Sin tratamientos registrados</Text>
                    )}
                </View>

                {/* ── HISTORIAL CLÍNICO ── */}
                <View style={styles.seccion}>
                    <View style={styles.seccionHeader}>
                        <View style={styles.seccionTitleRowMarginless}>
                            <FontAwesome name="medkit" size={16} color="#10B981" />
                            <Text style={styles.seccionTituloM}>Historial Clínico</Text>
                        </View>
                        <Pressable style={styles.btnSeccionAdd} onPress={() => setModalEvento(true)}>
                            <FontAwesome name="plus" size={12} color="#fff" />
                            <Text style={styles.btnSeccionAddText}>Agregar</Text>
                        </Pressable>
                    </View>
                    {historial?.length > 0 ? (
                        <>
                            {historial.slice(0, limiteHistorial).map((ev) => {
                                const tipoEvento = TIPOS_EVENTO.find(t => t.key === ev.tipo_evento) || TIPOS_EVENTO[4];
                                return (
                                    <View key={ev.id} style={[styles.eventoCard, { borderLeftColor: tipoEvento?.color || '#64748B', flexDirection: 'row', alignItems: 'center' }]}>
                                        <View style={{ flex: 1 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                {tipoEvento ? <IconComponent family={tipoEvento.family} name={tipoEvento.icon} size={14} color={tipoEvento.color} /> : null}
                                                <Text style={styles.eventoTipo}>{tipoEvento?.label || ev.tipo_evento}</Text>
                                            </View>
                                            <Text style={styles.eventoDesc}>{ev.descripcion}</Text>
                                            <Text style={styles.eventoFecha}>{formatFecha(ev.fecha)}</Text>
                                        </View>
                                        <Pressable onPress={() => confirmarEliminarEvento(ev.id)} style={{ padding: 8 }}>
                                            <FontAwesome name="trash" size={18} color="#EF4444" />
                                        </Pressable>
                                    </View>
                                );
                            })}
                            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20, paddingVertical: 5 }}>
                                {limiteHistorial > 5 && (
                                    <Pressable onPress={() => setLimiteHistorial(5)} style={{ padding: 8 }}>
                                        <Text style={{ color: '#64748B', fontWeight: 'bold' }}>Ver menos</Text>
                                    </Pressable>
                                )}
                                {historial.length > limiteHistorial && (
                                    <Pressable onPress={() => setLimiteHistorial(l => l + 10)} style={{ padding: 8 }}>
                                        <Text style={{ color: '#3B82F6', fontWeight: 'bold' }}>Ver más ({historial.length - limiteHistorial})</Text>
                                    </Pressable>
                                )}
                            </View>
                        </>
                    ) : (
                        <Text style={styles.sinDatos}>Sin registros clínicos</Text>
                    )}
                </View>

            </ScrollView>

            {/* Modal: Registrar Peso */}
            <Modal 
                visible={modalPeso} 
                transparent 
                animationType="fade" 
                onRequestClose={() => setModalPeso(false)} 
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <Pressable style={styles.overlay} onPress={() => setModalPeso(false)}>
                    <Pressable style={styles.modalBox} onPress={e => e.stopPropagation()}>
                        <View style={styles.modalTituloRow}>
                            <FontAwesome name="balance-scale" size={20} color="#10B981" />
                            <Text style={styles.modalTituloText}>Registrar Peso</Text>
                        </View>
                        <Text style={styles.modalLabel}>Peso (kg)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="0.0"
                            placeholderTextColor="#64748B"
                            keyboardType="decimal-pad"
                            value={formPeso.peso}
                            onChangeText={t => setFormPeso({ ...formPeso, peso: t.replace(/[^0-9.]/g, '') })}
                        />
                        <Text style={styles.modalLabel}>Fecha</Text>
                        <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(formPeso.fecha + 'T12:00:00')); setShowDatePicker('peso'); }}>
                            <FontAwesome name="calendar" size={16} color="#3B82F6" />
                            <Text style={styles.dateBtnText}>{formatFecha(formPeso.fecha)}</Text>
                        </Pressable>
                        <Text style={styles.modalLabel}>Observaciones (opcional)</Text>
                        <TextInput
                            style={[styles.input, { minHeight: 60, textAlignVertical: 'top' }]}
                            placeholder="Notas..."
                            placeholderTextColor="#64748B"
                            multiline
                            value={formPeso.obs}
                            onChangeText={t => setFormPeso({ ...formPeso, obs: t })}
                        />
                        <View style={styles.modalBotones}>
                            <Pressable style={styles.btnCancelar} onPress={() => setModalPeso(false)}>
                                <Text style={styles.btnCancelarText}>Cancelar</Text>
                            </Pressable>
                            <Pressable style={styles.btnGuardar} onPress={guardarPeso}>
                                <Text style={styles.btnGuardarText}>Guardar</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* Modal: Agendar Tratamiento */}
            <Modal 
                visible={modalTratamiento} 
                transparent 
                animationType="fade" 
                onRequestClose={() => setModalTratamiento(false)} 
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <Pressable style={styles.overlay} onPress={() => setModalTratamiento(false)}>
                    <Pressable style={styles.modalBox} onPress={e => e.stopPropagation()}>
                        <View style={styles.modalTituloRow}>
                            <FontAwesome name="stethoscope" size={20} color="#F59E0B" />
                            <Text style={styles.modalTituloText}>Agendar Tratamiento</Text>
                        </View>
                        
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalLabel}>Medicamento *</Text>
                                <TextInput style={styles.input} placeholder="Ej. Penicilina" placeholderTextColor="#64748B" value={formTrat.medicamento} onChangeText={t => setFormTrat({ ...formTrat, medicamento: t })} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalLabel}>Dosis por aplicación</Text>
                                <TextInput style={styles.input} placeholder="Ej. 20ml" placeholderTextColor="#64748B" value={formTrat.dosis} onChangeText={t => setFormTrat({ ...formTrat, dosis: t })} />
                            </View>
                        </View>

                        <Text style={styles.modalLabel}>Motivo o Enfermedad</Text>
                        <TextInput style={styles.input} placeholder="Ej. Infección" placeholderTextColor="#64748B" value={formTrat.enfermedad} onChangeText={t => setFormTrat({ ...formTrat, enfermedad: t })} />

                        <Text style={styles.modalLabel}>Frecuencia de aplicación</Text>
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 10 }}>
                            <Pressable
                                style={[{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' }, 
                                         formTrat.intervalo === '1' && { backgroundColor: '#F59E0B', borderColor: '#F59E0B' }]}
                                onPress={() => setFormTrat({ ...formTrat, intervalo: '1' })}
                            >
                                <Text style={[{ fontSize: 13, color: '#64748B', fontWeight: '600' }, formTrat.intervalo === '1' && { color: '#fff' }]}>Diario</Text>
                            </Pressable>
                            <Pressable
                                style={[{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' }, 
                                         formTrat.intervalo === '2' && { backgroundColor: '#F59E0B', borderColor: '#F59E0B' }]}
                                onPress={() => setFormTrat({ ...formTrat, intervalo: '2' })}
                            >
                                <Text style={[{ fontSize: 13, color: '#64748B', fontWeight: '600' }, formTrat.intervalo === '2' && { color: '#fff' }]}>Cada 2 días</Text>
                            </Pressable>
                            <Pressable
                                style={[{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' }, 
                                         (formTrat.intervalo !== '1' && formTrat.intervalo !== '2') && { backgroundColor: '#F59E0B', borderColor: '#F59E0B' }]}
                                onPress={() => setFormTrat({ ...formTrat, intervalo: '3' })}
                            >
                                <Text style={[{ fontSize: 13, color: '#64748B', fontWeight: '600' }, (formTrat.intervalo !== '1' && formTrat.intervalo !== '2') && { color: '#fff' }]}>Personalizado</Text>
                            </Pressable>
                        </View>

                        {(formTrat.intervalo !== '1' && formTrat.intervalo !== '2') && (
                            <View style={{ marginBottom: 10 }}>
                                <Text style={styles.modalLabel}>Repetir cada (días)</Text>
                                <TextInput
                                    style={styles.input}
                                    keyboardType="numeric"
                                    placeholder="Ej. 10"
                                    placeholderTextColor="#64748B"
                                    value={formTrat.intervalo}
                                    onChangeText={t => setFormTrat({ ...formTrat, intervalo: t.replace(/[^0-9]/g, '') })}
                                />
                            </View>
                        )}

                        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalLabel}>Fecha Inicio</Text>
                                <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(formTrat.fechaInicio + 'T12:00:00')); setShowDatePicker('trat_inicio'); }}>
                                    <Text style={[styles.dateBtnText, { fontSize: 13 }]}>{formatFecha(formTrat.fechaInicio)}</Text>
                                </Pressable>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalLabel}>Fecha Final</Text>
                                <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(formTrat.fechaFinal + 'T12:00:00')); setShowDatePicker('trat_final'); }}>
                                    <Text style={[styles.dateBtnText, { fontSize: 13 }]}>{formatFecha(formTrat.fechaFinal)}</Text>
                                </Pressable>
                            </View>
                        </View>

                        <Text style={{ fontSize: 11, color: '#64748B', marginTop: 10, textAlign: 'center' }}>
                            Se generará un recordatorio por cada día del tratamiento.
                        </Text>

                        <View style={styles.modalBotones}>
                            <Pressable style={styles.btnCancelar} onPress={() => setModalTratamiento(false)}>
                                <Text style={styles.btnCancelarText}>Cancelar</Text>
                            </Pressable>
                            <Pressable style={[styles.btnGuardar, { backgroundColor: '#F59E0B' }]} onPress={guardarTratamiento}>
                                <Text style={styles.btnGuardarText}>Agendar</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* DatePicker global */}
            {Platform.OS === 'android' && showDatePicker !== '' && (
                <DateTimePicker value={fechaTemp} mode="date" display="calendar" onChange={onChangeFecha} />
            )}

            {/* Modal: Nuevo Evento */}
            <Modal 
                visible={modalEvento} 
                transparent 
                animationType="fade" 
                onRequestClose={() => setModalEvento(false)} 
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <Pressable style={styles.overlay} onPress={() => setModalEvento(false)}>
                    <Pressable style={styles.modalBox} onPress={e => e.stopPropagation()}>
                        <View style={styles.modalTituloRow}>
                            <FontAwesome name="pencil-square-o" size={20} color="#10B981" />
                            <Text style={styles.modalTituloText}>Nuevo Evento</Text>
                        </View>
                        <Text style={styles.modalLabel}>Tipo de evento</Text>
                        <View style={styles.tiposEvento}>
                            {TIPOS_EVENTO.map(t => (
                                <Pressable
                                    key={t.key}
                                    style={[styles.tipoChip, formEvento.tipo === t.key && { backgroundColor: t.color + '30', borderColor: t.color }]}
                                    onPress={() => setFormEvento({ ...formEvento, tipo: t.key })}
                                >
                                    <IconComponent family={t.family} name={t.icon} size={12} color={formEvento.tipo === t.key ? t.color : '#94A3B8'} />
                                    <Text style={[styles.tipoChipText, formEvento.tipo === t.key && { color: t.color }]}>{t.label}</Text>
                                </Pressable>
                            ))}
                        </View>
                        <Text style={styles.modalLabel}>Descripción</Text>
                        <TextInput
                            style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
                            placeholder="Descripción del evento..."
                            placeholderTextColor="#64748B"
                            multiline
                            value={formEvento.descripcion}
                            onChangeText={t => setFormEvento({ ...formEvento, descripcion: t })}
                        />
                        <Text style={styles.modalLabel}>Fecha</Text>
                        <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(formEvento.fecha + 'T12:00:00')); setShowDatePicker('evento'); }}>
                            <FontAwesome name="calendar" size={16} color="#3B82F6" />
                            <Text style={styles.dateBtnText}>{formatFecha(formEvento.fecha)}</Text>
                        </Pressable>
                        <View style={styles.modalBotones}>
                            <Pressable style={styles.btnCancelar} onPress={() => setModalEvento(false)}>
                                <Text style={styles.btnCancelarText}>Cancelar</Text>
                            </Pressable>
                            <Pressable style={styles.btnGuardar} onPress={guardarEvento}>
                                <Text style={styles.btnGuardarText}>Guardar</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* Modal: Nueva Gestación */}
            <Modal 
                visible={modalGestacion} 
                transparent 
                animationType="fade" 
                onRequestClose={() => setModalGestacion(false)} 
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <Pressable style={styles.overlay} onPress={() => setModalGestacion(false)}>
                    <Pressable style={styles.modalBox} onPress={e => e.stopPropagation()}>
                        <View style={styles.modalTituloRow}>
                            <MaterialCommunityIcons name="heart-plus" size={20} color="#3B82F6" />
                            <Text style={styles.modalTituloText}>Registrar Servicio / Monta</Text>
                        </View>
                        <Text style={styles.modalLabel}>Fecha de Servicio/Monta</Text>
                        <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(formGestacion.fechaInicio + 'T12:00:00')); setShowDatePicker('gest_inicio'); }}>
                            <FontAwesome name="calendar" size={16} color="#3B82F6" />
                            <Text style={styles.dateBtnText}>{formatFecha(formGestacion.fechaInicio)}</Text>
                        </Pressable>

                        <Text style={styles.modalLabel}>Tipo de Servicio</Text>
                        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 15 }}>
                            <Pressable 
                                style={[styles.tipoChip, formGestacion.tipoServicio === 'Monta Natural' && { backgroundColor: '#3B82F620', borderColor: '#3B82F6' }]}
                                onPress={() => setFormGestacion({...formGestacion, tipoServicio: 'Monta Natural'})}
                            >
                                <MaterialCommunityIcons name="cow" size={14} color={formGestacion.tipoServicio === 'Monta Natural' ? '#3B82F6' : '#94A3B8'} />
                                <Text style={[styles.tipoChipText, formGestacion.tipoServicio === 'Monta Natural' && { color: '#3B82F6' }]}>Monta Natural</Text>
                            </Pressable>
                            <Pressable 
                                style={[styles.tipoChip, formGestacion.tipoServicio === 'Inseminación Artificial' && { backgroundColor: '#8B5CF620', borderColor: '#8B5CF6' }]}
                                onPress={() => setFormGestacion({...formGestacion, tipoServicio: 'Inseminación Artificial'})}
                            >
                                <MaterialCommunityIcons name="needle" size={14} color={formGestacion.tipoServicio === 'Inseminación Artificial' ? '#8B5CF6' : '#94A3B8'} />
                                <Text style={[styles.tipoChipText, formGestacion.tipoServicio === 'Inseminación Artificial' && { color: '#8B5CF6' }]}>Inseminación</Text>
                            </Pressable>
                        </View>

                        <Text style={styles.modalLabel}>Macho / Semental (Opcional)</Text>
                        {formGestacion.tipoServicio === 'Monta Natural' ? (
                            <>
                                {/* Búsqueda + lista scrolleable custom — sin Picker, sin RAM extra */}
                                <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, backgroundColor: '#F8FAFC', marginBottom: sementalOpcion === 'otro' ? 10 : 15, overflow: 'hidden' }}>
                                    {/* Buscador integrado */}
                                    <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 10, gap: 6 }}>
                                        <FontAwesome name="search" size={13} color="#94A3B8" />
                                        <TextInput
                                            style={{ flex: 1, paddingVertical: 10, fontSize: 13, color: '#1E293B' }}
                                            placeholder="Buscar por nombre o arete..."
                                            placeholderTextColor="#94A3B8"
                                            value={busquedaSemental}
                                            onChangeText={v => { setBusquedaSemental(v); setPaginaMacho(0); }}
                                        />
                                        {busquedaSemental.length > 0 && (
                                            <Pressable onPress={() => { setBusquedaSemental(''); setPaginaMacho(0); }}>
                                                <FontAwesome name="times-circle" size={14} color="#94A3B8" />
                                            </Pressable>
                                        )}
                                    </View>

                                    {/* Filas — máximo 3 visibles */}
                                    {machosFiltrados.length === 0 ? (
                                        <Text style={{ textAlign: 'center', color: '#94A3B8', paddingVertical: 14, fontSize: 13 }}>Sin resultados</Text>
                                    ) : (
                                        machosPagina.map(macho => {
                                            const seleccionado = formGestacion.padre_id === macho.id;
                                            return (
                                                <Pressable
                                                    key={macho.id}
                                                    onPress={() => {
                                                        setSementalOpcion(macho.id);
                                                        setBusquedaSemental('');
                                                        setFormGestacion({
                                                            ...formGestacion,
                                                            semental: macho.nombre + (macho.arete ? ` (#${macho.arete})` : ''),
                                                            padre_id: macho.id
                                                        });
                                                    }}
                                                    style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: seleccionado ? '#EFF6FF' : 'transparent', gap: 8, borderBottomWidth: 1, borderColor: '#F1F5F9' }}
                                                >
                                                    <MaterialCommunityIcons name="cow" size={16} color={seleccionado ? '#3B82F6' : '#94A3B8'} />
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={{ fontSize: 13, fontWeight: '600', color: seleccionado ? '#3B82F6' : '#1E293B' }}>{macho.nombre}</Text>
                                                        {macho.arete ? <Text style={{ fontSize: 11, color: '#64748B' }}>Arete: #{macho.arete}</Text> : null}
                                                    </View>
                                                    {seleccionado && <FontAwesome name="check-circle" size={16} color="#3B82F6" />}
                                                </Pressable>
                                            );
                                        })
                                    )}

                                    {/* Fila "Otro" — solo en la última página */}
                                    {!hayNext && (
                                        <Pressable
                                            onPress={() => { setSementalOpcion('otro'); setFormGestacion({ ...formGestacion, semental: '', padre_id: null }); }}
                                            style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: sementalOpcion === 'otro' ? '#FFF7ED' : 'transparent', gap: 8 }}
                                        >
                                            <FontAwesome name="pencil" size={14} color={sementalOpcion === 'otro' ? '#F59E0B' : '#94A3B8'} />
                                            <Text style={{ fontSize: 13, fontWeight: '600', color: sementalOpcion === 'otro' ? '#F59E0B' : '#64748B' }}>Otro (escribir manual)</Text>
                                            {sementalOpcion === 'otro' && <FontAwesome name="check-circle" size={16} color="#F59E0B" style={{ marginLeft: 'auto' }} />}
                                        </Pressable>
                                    )}

                                    {/* Flechas de navegación */}
                                    {(hayPrev || hayNext) && (
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderTopWidth: 1, borderColor: '#E2E8F0' }}>
                                            <Pressable onPress={() => setPaginaMacho(p => p - 1)} disabled={!hayPrev} style={{ padding: 6, opacity: hayPrev ? 1 : 0.3 }}>
                                                <FontAwesome name="chevron-left" size={14} color="#3B82F6" />
                                            </Pressable>
                                            <Text style={{ fontSize: 11, color: '#94A3B8' }}>{paginaMacho + 1} / {Math.ceil(machosFiltrados.length / PAGE_SIZE)}</Text>
                                            <Pressable onPress={() => setPaginaMacho(p => p + 1)} disabled={!hayNext} style={{ padding: 6, opacity: hayNext ? 1 : 0.3 }}>
                                                <FontAwesome name="chevron-right" size={14} color="#3B82F6" />
                                            </Pressable>
                                        </View>
                                    )}
                                </View>

                                {/* Muestra selección actual o campo para "Otro" */}
                                {formGestacion.padre_id && sementalOpcion !== 'otro' ? (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EFF6FF', borderRadius: 8, padding: 10, marginBottom: 15 }}>
                                        <FontAwesome name="check-circle" size={14} color="#3B82F6" />
                                        <Text style={{ fontSize: 13, color: '#3B82F6', fontWeight: '600', flex: 1 }}>{formGestacion.semental}</Text>
                                        <Pressable onPress={() => { setSementalOpcion('interno'); setFormGestacion({ ...formGestacion, semental: '', padre_id: null }); }}>
                                            <FontAwesome name="times" size={14} color="#3B82F6" />
                                        </Pressable>
                                    </View>
                                ) : sementalOpcion === 'otro' ? (
                                    <TextInput
                                        style={[styles.input, { marginBottom: 15 }]}
                                        placeholder="Nombre del semental externo..."
                                        placeholderTextColor="#64748B"
                                        value={formGestacion.semental}
                                        onChangeText={t => setFormGestacion({ ...formGestacion, semental: t })}
                                    />
                                ) : null}
                            </>
                        ) : (
                            <TextInput
                                style={[styles.input, { marginBottom: 15 }]}
                                placeholder="Código de Pajuela / Toro..."
                                placeholderTextColor="#64748B"
                                value={formGestacion.semental}
                                onChangeText={t => setFormGestacion({ ...formGestacion, semental: t })}
                            />
                        )}

                        <Text style={styles.modalLabel}>Observaciones</Text>
                        <TextInput
                            style={[styles.input, { minHeight: 40, textAlignVertical: 'top' }]}
                            placeholder="Comentarios adicionales..."
                            placeholderTextColor="#64748B"
                            multiline
                            value={formGestacion.obs}
                            onChangeText={t => setFormGestacion({ ...formGestacion, obs: t })}
                        />
                        <View style={styles.modalBotones}>
                            <Pressable style={styles.btnCancelar} onPress={() => setModalGestacion(false)}>
                                <Text style={styles.btnCancelarText}>Cancelar</Text>
                            </Pressable>
                            <Pressable style={[styles.btnGuardar, { backgroundColor: '#3B82F6' }]} onPress={guardarGestacion}>
                                <Text style={styles.btnGuardarText}>Registrar</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* Modal: Registrar Parto */}
            <Modal 
                visible={modalParto} 
                transparent 
                animationType="fade" 
                onRequestClose={() => setModalParto(false)} 
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <Pressable style={styles.overlay} onPress={() => setModalParto(false)}>
                    <Pressable style={styles.modalBox} onPress={e => e.stopPropagation()}>
                        <View style={styles.modalTituloRow}>
                            <MaterialCommunityIcons name="baby-carriage" size={20} color="#10B981" />
                            <Text style={styles.modalTituloText}>Registrar Parto</Text>
                        </View>
                        
                        <Text style={styles.modalLabel}>Fecha de Parto</Text>
                        <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(formParto.fechaParto + 'T12:00:00')); setShowDatePicker('parto_fecha'); }}>
                            <FontAwesome name="calendar" size={16} color="#10B981" />
                            <Text style={styles.dateBtnText}>{formatFecha(formParto.fechaParto)}</Text>
                        </Pressable>

                        <Text style={styles.modalLabel}>Sexo de la cría</Text>
                        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
                            <Pressable 
                                style={[styles.tipoChip, formParto.genero === 'macho' && { backgroundColor: '#3B82F620', borderColor: '#3B82F6' }]}
                                onPress={() => setFormParto({...formParto, genero: 'macho'})}
                            >
                                <FontAwesome name="mars" size={14} color={formParto.genero === 'macho' ? '#3B82F6' : '#94A3B8'} />
                                <Text style={[styles.tipoChipText, formParto.genero === 'macho' && { color: '#3B82F6' }]}>Macho</Text>
                            </Pressable>
                            <Pressable 
                                style={[styles.tipoChip, formParto.genero === 'hembra' && { backgroundColor: '#EC489920', borderColor: '#EC4899' }]}
                                onPress={() => setFormParto({...formParto, genero: 'hembra'})}
                            >
                                <FontAwesome name="venus" size={14} color={formParto.genero === 'hembra' ? '#EC4899' : '#94A3B8'} />
                                <Text style={[styles.tipoChipText, formParto.genero === 'hembra' && { color: '#EC4899' }]}>Hembra</Text>
                            </Pressable>
                        </View>

                        <Text style={styles.modalLabel}>Nombre *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Ej. Manchas"
                            placeholderTextColor="#64748B"
                            value={formParto.nombre}
                            onChangeText={t => setFormParto({ ...formParto, nombre: t })}
                        />

                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalLabel}>Arete *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej. 101"
                                    placeholderTextColor="#64748B"
                                    value={formParto.arete}
                                    onChangeText={t => setFormParto({ ...formParto, arete: t })}
                                />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalLabel}>Raza *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej. Angus"
                                    placeholderTextColor="#64748B"
                                    value={formParto.raza}
                                    onChangeText={t => setFormParto({ ...formParto, raza: t })}
                                />
                            </View>
                        </View>

                        <Text style={{ fontSize: 11, color: '#10B981', marginTop: 10, textAlign: 'center' }}>
                            Se creará automáticamente la ficha de la cría y se cerrará la gestación actual.
                        </Text>

                        <View style={styles.modalBotones}>
                            <Pressable style={styles.btnCancelar} onPress={() => setModalParto(false)}>
                                <Text style={styles.btnCancelarText}>Cancelar</Text>
                            </Pressable>
                            <Pressable style={[styles.btnGuardar, { backgroundColor: '#10B981' }]} onPress={guardarParto}>
                                <Text style={styles.btnGuardarText}>Finalizar</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            <AlertaModal visible={alerta.visible} tipo={alerta.tipo} titulo={alerta.titulo} mensaje={alerta.mensaje} onClose={() => setAlerta({ ...alerta, visible: false })} />
        </View>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { color: '#94A3B8', marginTop: 10 },

    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 12 },
    btnVolver: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
    headerTitulo: { color: '#1E293B', fontSize: 18, fontWeight: 'bold' },

    // Identificación
    idCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', margin: 15, borderRadius: 16, padding: 15, gap: 12, borderWidth: 1, borderColor: '#E2E8F0' },
    idFoto: { width: 80, height: 80, borderRadius: 12, backgroundColor: '#E2E8F0' },
    idInfo: { flex: 1 },
    idNombre: { color: '#1E293B', fontSize: 20, fontWeight: 'bold' },
    areteRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    areteText: { color: '#F59E0B', fontSize: 12, fontWeight: '600' },
    idRaza: { color: '#94A3B8', fontSize: 13, marginTop: 2 },
    idTipo: { color: '#64748B', fontSize: 11, marginTop: 2 },
    generoBadge: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },

    // Secciones
    seccion: { marginHorizontal: 15, marginBottom: 15, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 15, borderWidth: 1, borderColor: '#E2E8F0' },
    seccionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    seccionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    seccionTitleRowMarginless: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    seccionTituloText: { color: '#1E293B', fontSize: 15, fontWeight: 'bold' },
    seccionTitulo: { color: '#1E293B', fontSize: 15, fontWeight: 'bold', marginBottom: 12 },
    seccionTituloM: { color: '#1E293B', fontSize: 15, fontWeight: 'bold' },
    btnSeccionAdd: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#10B981', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    btnSeccionAddText: { color: '#fff', fontSize: 12, fontWeight: '600' },
    sinDatos: { color: '#475569', fontSize: 13, fontStyle: 'italic' },

    // Etapa
    etapaRow: { flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 12 },
    etapaChip: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', gap: 6 },
    etapaIcono: { fontSize: 18 },
    etapaLabel: { fontSize: 15, fontWeight: 'bold' },
    edadInfo: { flex: 1 },
    edadTexto: { color: '#1E293B', fontSize: 16, fontWeight: '600' },
    fechaNac: { color: '#64748B', fontSize: 11, marginTop: 2 },
    etapaBarBg: { height: 6, backgroundColor: '#334155', borderRadius: 3, overflow: 'hidden' },
    etapaBarFill: { height: '100%', borderRadius: 3 },
    etapaBarLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
    etapaBarLabel: { color: '#64748B', fontSize: 10 },

    // Peso
    pesoHistorial: { marginTop: 10, gap: 8 },
    pesoItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
    pesoItemKg: { color: '#10B981', fontSize: 16, fontWeight: 'bold' },
    pesoItemFecha: { color: '#64748B', fontSize: 12, marginTop: 2 },
    pesoItemRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    gdpBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
    gdpText: { fontSize: 11, fontWeight: 'bold' },
    btnEliminarPeso: { padding: 6 },

    // Genealogía
    genealogiaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    genealogiaCard: { flex: 1, alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 12, gap: 4, borderWidth: 1, borderColor: '#E2E8F0' },
    genealogiaRol: { color: '#64748B', fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
    genealogiaNombre: { color: '#1E293B', fontSize: 13, fontWeight: '600', textAlign: 'center' },
    genealogiaArete: { color: '#F59E0B', fontSize: 11 },

    // Gestación
    gestacionCard: { backgroundColor: '#FFFBEB', borderRadius: 10, padding: 12, borderLeftWidth: 3 },
    gestacionEstado: { color: '#F59E0B', fontWeight: '600', fontSize: 13 },
    gestacionFecha: { color: '#94A3B8', fontSize: 12, marginTop: 4 },
    gestacionObs: { color: '#64748B', fontSize: 11, marginTop: 4 },

    // Historial
    eventoCard: { backgroundColor: '#F8FAFC', borderRadius: 10, padding: 12, marginBottom: 8, borderLeftWidth: 3, borderWidth: 1, borderColor: '#E2E8F0' },
    eventoTipo: { color: '#1E293B', fontWeight: '600', fontSize: 13 },
    eventoDesc: { color: '#94A3B8', fontSize: 12, marginTop: 3 },
    eventoFecha: { color: '#64748B', fontSize: 11, marginTop: 3 },
    eventoValor: { color: '#10B981', fontSize: 12, marginTop: 3 },

    // Modales
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalBox: { width: '90%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
    modalTituloRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 20 },
    modalTituloText: { color: '#1E293B', fontSize: 18, fontWeight: 'bold' },
    modalTitulo: { color: '#1E293B', fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
    modalLabel: { color: '#64748B', fontSize: 13, marginBottom: 6, marginTop: 12 },
    input: { backgroundColor: '#F8FAFC', borderRadius: 10, color: '#1E293B', paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, borderColor: '#E2E8F0' },
    dateBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F0FDF4', padding: 13, borderRadius: 10, borderWidth: 1, borderColor: '#10B981' },
    dateBtnText: { color: '#10B981', fontSize: 14, fontWeight: '600' },
    tiposEvento: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
    tipoChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
    tipoChipText: { color: '#64748B', fontSize: 12 },
    modalBotones: { flexDirection: 'row', gap: 12, marginTop: 20 },
    btnCancelar: { flex: 1, paddingVertical: 13, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    btnCancelarText: { color: '#475569', fontWeight: '600' },
    btnGuardar: { flex: 1, paddingVertical: 13, borderRadius: 10, backgroundColor: '#10B981', alignItems: 'center' },
    btnGuardarText: { color: '#fff', fontWeight: '600' },
    estadoBadgeT: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
    estadoBadgeTText: { fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
});
