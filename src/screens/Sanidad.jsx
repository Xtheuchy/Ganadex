import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, StyleSheet, Pressable, FlatList, Modal,
    TextInput, ScrollView, Platform, Alert
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Layout from '../Layout/Layout';
import AlertaModal from '../components/AlertaModal';
import { sanidadService, TIPOS_SANIDAD } from '../services/sanidadService';
import { crearTratamiento } from '../services/tratamientoService';
import { notificationService } from '../services/notificationService';
import { obtenerFechaLocal, formatFecha } from '../utils/dateUtils';
import { configurarNavegacionSistema } from '../utils/uiUtils';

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

const Sanidad = () => {
    const [eventos, setEventos] = useState([]);
    const [limiteEventos, setLimiteEventos] = useState(5);
    const [resumen, setResumen] = useState({ vacunas: 0, desparasitaciones: 0, tratamientos: 0, enfermedades: 0 });
    const [modalVisible, setModalVisible] = useState(false);
    const [modalFiltroVisible, setModalFiltroVisible] = useState(false);

    // Listas para el modal
    const [animales, setAnimales] = useState([]);
    const [lotes, setLotes] = useState([]);

    // Formulario
    const [form, setForm] = useState({
        tipo: TIPOS_SANIDAD.VACUNA,
        alcance: 'individual', // 'individual' | 'lote'
        animalesSeleccionados: [], // multi-select
        objetivoId: null,      // tipo_id para lote
        descripcion: '',
        dosis: '',
        fecha: obtenerFechaLocal(),
        fechaFinal: obtenerFechaLocal(),
        esTratamiento: false,
        intervalo: '1',
    });

    // DatePicker
    const [showDatePicker, setShowDatePicker] = useState(''); // '', 'fecha', 'fechaFinal'
    const [fechaTemp, setFechaTemp] = useState(new Date());

    // Buscador animal
    const [busqueda, setBusqueda] = useState('');

    // Alerta
    const [alerta, setAlerta] = useState({ visible: false, tipo: 'info', titulo: '', mensaje: '' });
    const mostrarAlerta = (tipo, titulo, mensaje) => setAlerta({ visible: true, tipo, titulo, mensaje });

    // Cargar inicialmente en segundo plano cuando se monta el componente
    useEffect(() => {
        cargarDatos();
        cargarCatalogos();
    }, []);

    useFocusEffect(
        useCallback(() => {
            cargarDatos();
            cargarCatalogos();
        }, [])
    );

    const cargarDatos = async () => {
        try {
            const [evs, res] = await Promise.all([
                sanidadService.obtenerEventosSanitarios(50),
                sanidadService.obtenerResumenSanidad()
            ]);
            setEventos(evs);
            setResumen(res);
        } catch (error) {
            console.log(error);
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

    const toggleAnimal = (id) => {
        setForm(prev => ({
            ...prev,
            animalesSeleccionados: prev.animalesSeleccionados.includes(id)
                ? prev.animalesSeleccionados.filter(a => a !== id)
                : [...prev.animalesSeleccionados, id]
        }));
    };

    const abrirModal = () => {
        setForm({
            tipo: TIPOS_SANIDAD.VACUNA,
            alcance: 'individual',
            animalesSeleccionados: [],
            objetivoId: null,
            descripcion: '',
            dosis: '',
            fecha: obtenerFechaLocal(),
            fechaFinal: obtenerFechaLocal(),
            esTratamiento: false,
            intervalo: '1',
        });
        setBusqueda('');
        setModalVisible(true);
    };

    const guardarEvento = async () => {
        if (form.alcance === 'individual' && form.animalesSeleccionados.length === 0) {
            mostrarAlerta('error', 'Faltan datos', 'Debes seleccionar al menos un animal');
            return;
        }
        if (form.alcance === 'lote' && !form.objetivoId) {
            mostrarAlerta('error', 'Faltan datos', 'Debes seleccionar un lote');
            return;
        }
        if (!form.descripcion.trim()) {
            mostrarAlerta('error', 'Faltan datos', 'Debes ingresar una descripción o medicamento');
            return;
        }

        try {
            if (form.alcance === 'lote') {
                const cantidad = await sanidadService.registrarSanidadLote(form.objetivoId, form.tipo, form.descripcion.trim(), form.fecha);
                mostrarAlerta('success', 'Lote Registrado', `Se registró para ${cantidad} animales.`);
            } else if (form.esTratamiento) {
                const fInicio = new Date(form.fecha + 'T12:00:00');
                const fFinal = new Date(form.fechaFinal + 'T12:00:00');
                if (fFinal < fInicio) {
                    mostrarAlerta('error', 'Error', 'La fecha final no puede ser anterior a la fecha de inicio');
                    return;
                }
                const intVal = Math.max(1, parseInt(form.intervalo, 10) || 1);
                const msPorDia = 1000 * 60 * 60 * 24;
                const diasDuracion = Math.floor((fFinal - fInicio) / msPorDia);
                if (diasDuracion > 0 && intVal > diasDuracion) {
                    mostrarAlerta('error', 'Error', `El intervalo (${intVal} días) no puede ser mayor que la duración del tratamiento (${diasDuracion} días)`);
                    return;
                }

                // Crear tratamiento para cada animal seleccionado
                for (const animalId of form.animalesSeleccionados) {
                    await crearTratamiento(animalId, '', form.descripcion.trim(), form.dosis, form.fecha, form.fechaFinal, intVal);
                }
                notificationService.reprogramarTodo();
                mostrarAlerta('success', '¡Tratamiento Agendado!', `Se programó para ${form.animalesSeleccionados.length} animal(es).`);
            } else {
                // Evento simple (vacuna, desparasitación, etc.) para cada animal
                for (const animalId of form.animalesSeleccionados) {
                    await sanidadService.registrarSanidadAnimal(animalId, form.tipo, form.descripcion.trim(), form.fecha);
                }
                mostrarAlerta('success', '¡Éxito!', `Registrado para ${form.animalesSeleccionados.length} animal(es).`);
            }
            setModalVisible(false);
            cargarDatos();
        } catch (error) {
            mostrarAlerta('error', 'Error', 'No se pudo guardar el registro');
        }
    };

    const onChangeFecha = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            const campo = showDatePicker;
            setShowDatePicker('');
            if (event.type === 'set' && selectedDate) {
                const dateStr = obtenerFechaLocal(selectedDate);
                if (campo === 'fecha') setForm(f => ({ ...f, fecha: dateStr }));
                if (campo === 'fechaFinal') setForm(f => ({ ...f, fechaFinal: dateStr }));
            }
        } else {
            if (selectedDate) setFechaTemp(selectedDate);
        }
    };

    // Render resumen
    const renderResumen = () => {
        if (!resumen) return null;
        return (
            <View style={styles.resumenContainer}>
                <View style={styles.resumenCol}>
                    <View style={styles.resumenCard}>
                        <MaterialCommunityIcons name="needle" size={24} color="#3B82F6" />
                        <Text style={styles.resumenValor}>{resumen.vacunas}</Text>
                        <Text style={styles.resumenLabel}>Vacunas</Text>
                    </View>
                    <View style={styles.resumenCard}>
                        <FontAwesome name="bug" size={24} color="#8B5CF6" />
                        <Text style={styles.resumenValor}>{resumen.desparasitaciones}</Text>
                        <Text style={styles.resumenLabel}>Desparasit.</Text>
                    </View>
                </View>
                <View style={styles.resumenCol}>
                    <View style={styles.resumenCard}>
                        <MaterialCommunityIcons name="pill" size={24} color="#F59E0B" />
                        <Text style={styles.resumenValor}>{resumen.tratamientos}</Text>
                        <Text style={styles.resumenLabel}>Tratamientos</Text>
                    </View>
                    <View style={styles.resumenCard}>
                        <MaterialCommunityIcons name="hospital-box-outline" size={24} color="#EF4444" />
                        <Text style={styles.resumenValor}>{resumen.enfermedades}</Text>
                        <Text style={styles.resumenLabel}>Enfermedades</Text>
                    </View>
                </View>
            </View>
        );
    };

    // Render event item
    const renderItem = ({ item }) => {
        const ui = TIPOS_EVENTO_UI.find(t => t.key === item.tipo_evento) || TIPOS_EVENTO_UI[0];
        return (
            <View style={styles.eventoCard}>
                <View style={[styles.eventoIconBg, { backgroundColor: ui.color + '20' }]}>
                    <IconComponent family={ui.family} name={ui.icon} size={20} color={ui.color} />
                </View>
                <View style={styles.eventoInfo}>
                    <Text style={styles.eventoTitulo}>{ui.label}: {item.descripcion}</Text>
                    <Text style={styles.eventoAnimal}>{item.animal_nombre} {item.animal_arete ? `(#${item.animal_arete})` : ''}</Text>
                </View>
                <Text style={styles.eventoFecha}>{formatFecha(item.fecha)}</Text>
            </View>
        );
    };

    const animalesFiltrados = animales.filter(a =>
        a.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        (a.arete && a.arete.toLowerCase().includes(busqueda.toLowerCase()))
    );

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

    return (
        <Layout>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerSubtitle}>Últimos 30 días</Text>
                </View>
                <Pressable style={styles.btnNuevo} onPress={abrirModal}>
                    <FontAwesome name="plus" size={14} color="#fff" />
                    <Text style={styles.btnNuevoText}>Registro</Text>
                </Pressable>
            </View>

            <FlatList
                data={eventos.slice(0, limiteEventos)}
                keyExtractor={item => item.id.toString()}
                ListHeaderComponent={renderResumen}
                ListFooterComponent={renderFooter}
                renderItem={renderItem}
                contentContainerStyle={styles.listContainer}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={<Text style={styles.emptyText}>No hay registros sanitarios recientes.</Text>}
            />

            {/* MODAL REGISTRO SANITARIO */}
            <Modal 
                visible={modalVisible} 
                transparent 
                animationType="slide" 
                onRequestClose={() => setModalVisible(false)} 
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Nuevo Registro Sanitario</Text>
                            <Pressable onPress={() => setModalVisible(false)} style={styles.btnClose}>
                                <FontAwesome name="times" size={20} color="#64748B" />
                            </Pressable>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            {/* Tipo Evento */}
                            <Text style={styles.label}>Tipo de Evento</Text>
                            <View style={styles.tiposRow}>
                                {TIPOS_EVENTO_UI.map(t => (
                                    <Pressable
                                        key={t.key}
                                        style={[styles.tipoBtn, form.tipo === t.key && { backgroundColor: t.color, borderColor: t.color }]}
                                        onPress={() => setForm({ ...form, tipo: t.key })}
                                    >
                                        <IconComponent family={t.family} name={t.icon} size={16} color={form.tipo === t.key ? '#fff' : t.color} />
                                        <Text style={[styles.tipoBtnText, form.tipo === t.key && { color: '#fff' }]}>{t.label}</Text>
                                    </Pressable>
                                ))}
                            </View>

                            {/* Alcance */}
                            <Text style={styles.label}>Aplicar a:</Text>
                            <View style={styles.alcanceRow}>
                                <Pressable
                                    style={[styles.alcanceBtn, form.alcance === 'individual' && styles.alcanceBtnActivo]}
                                    onPress={() => setForm({ ...form, alcance: 'individual', animalesSeleccionados: [], objetivoId: null })}
                                >
                                    <MaterialCommunityIcons name="cow" size={20} color={form.alcance === 'individual' ? '#fff' : '#64748B'} />
                                    <Text style={[styles.alcanceText, form.alcance === 'individual' && { color: '#fff' }]}>Animales</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.alcanceBtn, form.alcance === 'lote' && styles.alcanceBtnActivo]}
                                    onPress={() => setForm({ ...form, alcance: 'lote', animalesSeleccionados: [], objetivoId: null })}
                                >
                                    <MaterialCommunityIcons name="barn" size={20} color={form.alcance === 'lote' ? '#fff' : '#64748B'} />
                                    <Text style={[styles.alcanceText, form.alcance === 'lote' && { color: '#fff' }]}>Todo una Especie</Text>
                                </Pressable>
                            </View>

                            {/* Selector Objetivo */}
                            {form.alcance === 'individual' ? (
                                <View style={styles.selectorContainer}>
                                    <Text style={styles.label}>Seleccionar Animales ({form.animalesSeleccionados.length})</Text>
                                    <Pressable style={styles.selectorBtn} onPress={() => setModalFiltroVisible(true)}>
                                        <Text style={styles.selectorBtnText} numberOfLines={2}>
                                            {form.animalesSeleccionados.length > 0
                                                ? form.animalesSeleccionados.map(id => animales.find(a => a.id === id)?.nombre).join(', ')
                                                : 'Toca para seleccionar...'}
                                        </Text>
                                        <FontAwesome name="search" size={16} color="#94A3B8" />
                                    </Pressable>
                                </View>
                            ) : (
                                <View style={styles.selectorContainer}>
                                    <Text style={styles.label}>Seleccionar Especie</Text>
                                    <View style={styles.lotesRow}>
                                        {lotes.map(l => (
                                            <Pressable
                                                key={l.id}
                                                style={[styles.loteBtn, form.objetivoId === l.id && styles.loteBtnActivo]}
                                                onPress={() => setForm({ ...form, objetivoId: l.id })}
                                            >
                                                <Text style={[styles.loteBtnText, form.objetivoId === l.id && { color: '#fff' }]}>{l.nombre}</Text>
                                            </Pressable>
                                        ))}
                                    </View>
                                </View>
                            )}

                            <Text style={styles.label}>Medicamento o Descripción</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Ej. Ivermectina 1%, Vacuna Aftosa..."
                                placeholderTextColor="#94A3B8"
                                value={form.descripcion}
                                onChangeText={t => setForm({ ...form, descripcion: t })}
                            />

                            {form.alcance === 'individual' && (
                                <Pressable style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', marginTop: 16 }, form.esTratamiento && { backgroundColor: '#F59E0B20', borderColor: '#F59E0B' }]} onPress={() => setForm({ ...form, esTratamiento: !form.esTratamiento })}>
                                    <MaterialCommunityIcons name={form.esTratamiento ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={form.esTratamiento ? '#F59E0B' : '#94A3B8'} />
                                    <Text style={{ color: form.esTratamiento ? '#F59E0B' : '#64748B', fontWeight: '600', fontSize: 14 }}>Es tratamiento con varios días</Text>
                                </Pressable>
                            )}

                            {form.esTratamiento && form.alcance === 'individual' ? (
                                <>
                                     <Text style={styles.label}>Dosis por aplicación</Text>
                                     <TextInput style={styles.input} placeholder="Ej. 20ml" placeholderTextColor="#94A3B8" value={form.dosis} onChangeText={t => setForm({ ...form, dosis: t })} />
                                     
                                     <Text style={styles.label}>Frecuencia de aplicación</Text>
                                     <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 10 }}>
                                         <Pressable
                                             style={[{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' }, 
                                                      form.intervalo === '1' && { backgroundColor: '#F59E0B', borderColor: '#F59E0B' }]}
                                             onPress={() => setForm({ ...form, intervalo: '1' })}
                                         >
                                             <Text style={[{ fontSize: 13, color: '#64748B', fontWeight: '600' }, form.intervalo === '1' && { color: '#fff' }]}>Diario</Text>
                                         </Pressable>
                                         <Pressable
                                             style={[{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' }, 
                                                      form.intervalo === '2' && { backgroundColor: '#F59E0B', borderColor: '#F59E0B' }]}
                                             onPress={() => setForm({ ...form, intervalo: '2' })}
                                         >
                                             <Text style={[{ fontSize: 13, color: '#64748B', fontWeight: '600' }, form.intervalo === '2' && { color: '#fff' }]}>Cada 2 días</Text>
                                         </Pressable>
                                         <Pressable
                                             style={[{ flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' }, 
                                                      (form.intervalo !== '1' && form.intervalo !== '2') && { backgroundColor: '#F59E0B', borderColor: '#F59E0B' }]}
                                             onPress={() => setForm({ ...form, intervalo: '3' })}
                                         >
                                             <Text style={[{ fontSize: 13, color: '#64748B', fontWeight: '600' }, (form.intervalo !== '1' && form.intervalo !== '2') && { color: '#fff' }]}>Personalizado</Text>
                                         </Pressable>
                                     </View>

                                     {(form.intervalo !== '1' && form.intervalo !== '2') && (
                                         <View style={{ marginBottom: 10 }}>
                                             <Text style={styles.label}>Repetir cada (días)</Text>
                                             <TextInput
                                                 style={styles.input}
                                                 keyboardType="numeric"
                                                 placeholder="Ej. 10"
                                                 placeholderTextColor="#94A3B8"
                                                 value={form.intervalo}
                                                 onChangeText={t => setForm({ ...form, intervalo: t.replace(/[^0-9]/g, '') })}
                                             />
                                         </View>
                                     )}

                                     <View style={{ flexDirection: 'row', gap: 10 }}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.label}>Fecha Inicio</Text>
                                            <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(form.fecha + 'T12:00:00')); setShowDatePicker('fecha'); }}>
                                                <FontAwesome name="calendar" size={14} color="#10B981" />
                                                <Text style={styles.dateText}>{formatFecha(form.fecha)}</Text>
                                            </Pressable>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.label}>Fecha Final</Text>
                                            <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(form.fechaFinal + 'T12:00:00')); setShowDatePicker('fechaFinal'); }}>
                                                <FontAwesome name="calendar" size={14} color="#EF4444" />
                                                <Text style={styles.dateText}>{formatFecha(form.fechaFinal)}</Text>
                                            </Pressable>
                                        </View>
                                    </View>
                                </>
                            ) : (
                                <>
                                    <Text style={styles.label}>Fecha</Text>
                                    <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(form.fecha + 'T12:00:00')); setShowDatePicker('fecha'); }}>
                                        <FontAwesome name="calendar" size={16} color="#10B981" />
                                        <Text style={styles.dateText}>{formatFecha(form.fecha)}</Text>
                                    </Pressable>
                                </>
                            )}

                            <Pressable style={[styles.btnGuardar, form.esTratamiento && { backgroundColor: '#F59E0B' }]} onPress={guardarEvento}>
                                <Text style={styles.btnGuardarText}>{form.esTratamiento ? 'Agendar Tratamiento' : 'Guardar Registro'}</Text>
                            </Pressable>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            <Modal 
                visible={modalFiltroVisible} 
                animationType="slide" 
                onRequestClose={() => setModalFiltroVisible(false)} 
                onShow={configurarNavegacionSistema}
                statusBarTranslucent={true}
                navigationBarTranslucent={true}
            >
                <View style={styles.modalFiltroContainer}>
                    <View style={styles.modalFiltroHeader}>
                        <Pressable onPress={() => setModalFiltroVisible(false)} style={styles.btnBack}>
                            <FontAwesome name="arrow-left" size={20} color="#1E293B" />
                        </Pressable>
                        <TextInput style={styles.searchInput} placeholder="Buscar por nombre o arete..." value={busqueda} onChangeText={setBusqueda} autoFocus />
                        <Pressable onPress={() => setModalFiltroVisible(false)} style={{ paddingLeft: 12 }}>
                            <Text style={{ color: '#10B981', fontWeight: 'bold' }}>Listo ({form.animalesSeleccionados.length})</Text>
                        </Pressable>
                    </View>
                    <FlatList
                        data={animalesFiltrados}
                        keyExtractor={item => item.id.toString()}
                        renderItem={({ item }) => {
                            const sel = form.animalesSeleccionados.includes(item.id);
                            return (
                                <Pressable style={[styles.animalItem, sel && { backgroundColor: '#10B98110' }]} onPress={() => toggleAnimal(item.id)}>
                                    <MaterialCommunityIcons name={sel ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} size={24} color={sel ? '#10B981' : '#CBD5E1'} />
                                    <View style={{ marginLeft: 12, flex: 1 }}>
                                        <Text style={styles.animalItemNombre}>{item.nombre}</Text>
                                        {item.arete && <Text style={styles.animalItemArete}>Arete: {item.arete}</Text>}
                                    </View>
                                    {sel && <FontAwesome name="check" size={16} color="#10B981" />}
                                </Pressable>
                            );
                        }}
                    />
                </View>
            </Modal>

            {Platform.OS === 'android' && showDatePicker !== '' && (
                <DateTimePicker value={fechaTemp} mode="date" display="calendar" onChange={onChangeFecha} />
            )}

            <AlertaModal visible={alerta.visible} tipo={alerta.tipo} titulo={alerta.titulo} mensaje={alerta.mensaje} onClose={() => setAlerta({ ...alerta, visible: false })} />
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
        padding: 20,
        paddingBottom: 100,
    },
    resumenContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    resumenCol: {
        flex: 1,
        gap: 12,
    },
    resumenCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 5,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    resumenValor: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B',
        marginTop: 8,
    },
    resumenLabel: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 4,
    },
    eventoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    eventoIconBg: {
        width: 36,
        height: 36,
        borderRadius: 18,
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
    },
    emptyText: {
        textAlign: 'center',
        color: '#94A3B8',
        marginTop: 40,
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
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#475569',
        marginBottom: 8,
        marginTop: 16,
    },
    tiposRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tipoBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        gap: 6,
    },
    tipoBtnText: {
        fontSize: 13,
        fontWeight: '600',
    },
    alcanceRow: {
        flexDirection: 'row',
        gap: 12,
    },
    alcanceBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#F1F5F9',
        gap: 8,
    },
    alcanceBtnActivo: {
        backgroundColor: '#10B981',
    },
    alcanceText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
    },
    selectorContainer: {
        marginTop: 8,
    },
    selectorBtn: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 16,
        borderRadius: 12,
    },
    selectorBtnText: {
        fontSize: 15,
        color: '#1E293B',
    },
    lotesRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    loteBtn: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        backgroundColor: '#F1F5F9',
    },
    loteBtnActivo: {
        backgroundColor: '#3B82F6',
    },
    loteBtnText: {
        color: '#64748B',
        fontWeight: '600',
    },
    input: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        padding: 16,
        fontSize: 15,
        color: '#1E293B',
    },
    dateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        padding: 16,
        gap: 12,
        marginBottom: 24,
    },
    dateText: {
        fontSize: 15,
        color: '#1E293B',
    },
    btnGuardar: {
        backgroundColor: '#10B981',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 20,
    },
    btnGuardarText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    modalFiltroContainer: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    modalFiltroHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        paddingTop: 50,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    btnBack: {
        paddingRight: 16,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: '#1E293B',
    },
    animalItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    animalItemNombre: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1E293B',
    },
    animalItemArete: {
        fontSize: 14,
        color: '#64748B',
    }
});
