import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, ScrollView, Pressable, Text, BackHandler, Animated } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { FontAwesome } from '@expo/vector-icons';
import { fichaServicio, calcularMeses, calcularEtapa, calcularEdadTexto } from '../services/fichaService';
import { obtenerTratamientosPorAnimal, crearTratamiento, cancelarTratamiento, marcarDosisCompletada, eliminarTratamiento } from '../services/tratamientoService';
import { reproduccionService } from '../services/reproduccionService';

import { animalIndividualServicio } from '../services/animalIndividualService';
import AlertaModal from '../components/AlertaModal';

// Subcomponents
import AnimalIdentificacion from '../components/FichaAnimal/AnimalIdentificacion';
import EdadEtapa from '../components/FichaAnimal/EdadEtapa';
import Genealogia from '../components/FichaAnimal/Genealogia';
import HistorialPeso from '../components/FichaAnimal/HistorialPeso';
import HistorialGestacion from '../components/FichaAnimal/HistorialGestacion';
import HistorialTratamientos from '../components/FichaAnimal/HistorialTratamientos';
import HistorialClinico from '../components/FichaAnimal/HistorialClinico';

// Modals
import PesoModal from '../components/FichaAnimal/Modals/PesoModal';
import EventoModal from '../components/FichaAnimal/Modals/EventoModal';
import TratamientoModal from '../components/FichaAnimal/Modals/TratamientoModal';
import GestacionModal from '../components/FichaAnimal/Modals/GestacionModal';
import PartoModal from '../components/FichaAnimal/Modals/PartoModal';
import TratamientoDetalleModal from '../components/Sanidad/TratamientoDetalleModal';

import { obtenerFechaLocal, parseFecha, formatFecha } from '../utils/dateUtils';

export default function FichaAnimal({ route, navigation }) {
    const { animal: animalBase, soloLectura } = route.params;

    const [ficha, setFicha] = useState(null);
    const [tratamientos, setTratamientos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const fadeAnim = useRef(new Animated.Value(0)).current;

    // Fade-in suave cuando termina la carga
    useEffect(() => {
        if (cargando) {
            fadeAnim.setValue(0);
        } else {
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
            }).start();
        }
    }, [cargando]);

    // Modal Visibility States
    const [modalPeso, setModalPeso] = useState(false);
    const [modalEvento, setModalEvento] = useState(false);
    const [modalTratamiento, setModalTratamiento] = useState(false);
    const [modalGestacion, setModalGestacion] = useState(false);
    const [formParto, setFormParto] = useState({ gestacionId: null });

    const [limiteTratamientos, setLimiteTratamientos] = useState(3);
    const [machosDisponibles, setMachosDisponibles] = useState([]);
    const [limiteHistorial, setLimiteHistorial] = useState(5);

    const [selectedTratamiento, setSelectedTratamiento] = useState(null);
    const [alerta, setAlerta] = useState({ visible: false, tipo: 'info', titulo: '', mensaje: '' });

    const cargar = async () => {
        try {
            if (!ficha) {
                setCargando(true);
            }
            const [datos, trats] = await Promise.all([
                fichaServicio.obtenerFichaCompleta(animalBase.id),
                obtenerTratamientosPorAnimal(animalBase.id)
            ]);

            if (!datos || !datos.animal) {
                Alert.alert('Especimen no disponible', 'El animal no existe o fue eliminado recientemente.', [
                    { text: 'Aceptar', onPress: () => navigation.goBack() }
                ]);
                return;
            }

            setFicha(datos);
            setTratamientos(trats);
        } catch (e) {
            console.log('Error cargando ficha', e);
            Alert.alert('Error', 'No se pudo cargar la información del animal.', [
                { text: 'Aceptar', onPress: () => navigation.goBack() }
            ]);
        } finally {
            setCargando(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            cargar();

            const backAction = () => {
                if (!navigation.isFocused()) {
                    return false; // Solo maneja el evento si esta pantalla es la que está en primer plano
                }
                if (route.params?.origen) {
                    // Restablecemos el stack de Ganados a la pantalla principal de especies
                    navigation.navigate('Ganados', { screen: 'GanadosLista' });
                    // Navegamos a la pestaña de origen
                    navigation.navigate(route.params.origen);
                    return true; // Previene el comportamiento por defecto de goBack
                }
                return false; // Permite el comportamiento por defecto
            };

            const backHandler = BackHandler.addEventListener(
                'hardwareBackPress',
                backAction
            );

            return () => {
                if (backHandler && typeof backHandler.remove === 'function') {
                    backHandler.remove();
                }
            };
        }, [animalBase.id, route.params?.origen])
    );

    const mostrarAlerta = (tipo, titulo, mensaje) => setAlerta({ visible: true, tipo, titulo, mensaje });

    // ── Peso ──────────────────────────────────────────────────────────────────
    const guardarPeso = async (datos) => {
        const p = parseFloat(datos.peso);
        if (!p || p <= 0 || p > 2000) { mostrarAlerta('error', 'Error', 'Ingresa un peso válido (mayor a 0 y menor a 2000 kg)'); return; }
        try {
            await fichaServicio.registrarPeso(animalBase.id, p, datos.fecha, datos.obs || null);
            setModalPeso(false);
            cargar();
            mostrarAlerta('success', '¡Guardado!', 'Peso registrado correctamente');
        } catch (e) {
            mostrarAlerta('error', 'Error', e.message || 'No se pudo guardar el peso');
        }
    };

    const confirmarEliminarPeso = (idPeso) => {
        Alert.alert('Eliminar Peso', '¿Estás seguro de eliminar este registro?', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Eliminar', style: 'destructive', onPress: async () => {
                    try {
                        await fichaServicio.eliminarPeso(idPeso);
                        cargar();
                        mostrarAlerta('success', 'Eliminado', 'Registro de peso eliminado');
                    } catch (e) {
                        mostrarAlerta('error', 'Error', 'No se pudo eliminar');
                    }
                }
            }
        ]);
    };

    const confirmarEliminarEvento = (idEvento) => {
        Alert.alert('Eliminar Evento', '¿Estás seguro de eliminar este registro clínico?', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Eliminar', style: 'destructive', onPress: async () => {
                    try {
                        await fichaServicio.eliminarEventoHistorial(idEvento);
                        cargar();
                        mostrarAlerta('success', 'Eliminado', 'Registro clínico eliminado');
                    } catch (e) {
                        mostrarAlerta('error', 'Error', 'No se pudo eliminar el evento');
                    }
                }
            }
        ]);
    };

    // ── Reproducción ──────────────────────────────────────────────────────────
    const abrirModalGestacion = async () => {
        if (ficha?.animal) {
            const mesesCalculados = calcularMeses(ficha.animal);
            if (mesesCalculados < 6) {
                mostrarAlerta('error', 'Edad Insuficiente', 'La hembra debe tener al menos 6 meses de edad para registrar una gestación.');
                return;
            }
            try {
                const machos = await fichaServicio.buscarCandidatosGenealogía(ficha.animal.tipo_id, 'macho', animalBase.id);
                setMachosDisponibles(machos || []);
            } catch (e) {
                console.log('Error al cargar candidatos de genealogía:', e);
            }
        }
        setModalGestacion(true);
    };

    const guardarGestacion = async (datos) => {
        const sementalStr = datos.semental ? datos.semental.trim() : '';
        if (datos.tipoServicio === 'Monta Natural') {
            if (!sementalStr) {
                mostrarAlerta('error', 'Error', 'El semental es obligatorio para monta natural');
                return;
            }
        } else {
            if (!sementalStr) {
                mostrarAlerta('error', 'Error', 'El código de la pajilla es obligatorio para inseminación');
                return;
            }
        }

        try {
            const diasGestacion = ficha?.animal?.dias_gestacion || 283;
            const fechaEstimada = parseFecha(datos.fechaInicio);
            fechaEstimada.setDate(fechaEstimada.getDate() + diasGestacion);
            const fechaEstISO = obtenerFechaLocal(fechaEstimada);

            await reproduccionService.registrarGestacion(
                animalBase.id,
                datos.fechaInicio,
                fechaEstISO,
                datos.obs,
                datos.tipoServicio,
                sementalStr,
                datos.padre_id
            );
            setModalGestacion(false);
            cargar();
            mostrarAlerta('success', '¡Gestación Registrada!', `Fecha de parto estimada: ${formatFecha(fechaEstISO)}`);
        } catch (e) {
            mostrarAlerta('error', 'Error', e.message || 'No se pudo registrar la gestación');
        }
    };

    const confirmarEliminarGestacion = (id) => {
        Alert.alert('Eliminar Gestación', '¿Estás seguro de eliminar este registro?', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Eliminar', style: 'destructive', onPress: async () => {
                    try {
                        await reproduccionService.eliminarGestacion(id);
                        cargar();
                        mostrarAlerta('success', 'Eliminado', 'Registro de gestación eliminado');
                    } catch (e) {
                        mostrarAlerta('error', 'Error', 'No se pudo eliminar la gestación');
                    }
                }
            }
        ]);
    };

    const actualizarEstadoGestacion = (id, estado) => {
        Alert.alert(
            '¿Estás seguro?',
            `¿Deseas ${estado === 'confirmado' ? 'confirmar' : 'rechazar'} este estado de gestación?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Sí, seguro',
                    onPress: async () => {
                        try {
                            await reproduccionService.actualizarGestacion(id, estado);
                            cargar();
                            mostrarAlerta('success', 'Actualizado', `Gestación marcada como ${estado}`);
                        } catch (e) {
                            mostrarAlerta('error', 'Error', 'No se pudo actualizar el estado');
                        }
                    }
                }
            ]
        );
    };

    const guardarParto = async (gestacionId, datosParto) => {
        const nombreStr = datosParto.nombre.trim();
        if (nombreStr.length < 3) {
            mostrarAlerta('error', 'Error', 'El nombre debe tener al menos 3 caracteres'); return;
        }

        const areteStr = datosParto.arete.trim();
        if (!areteStr) {
            mostrarAlerta('error', 'Error', 'El número de arete es obligatorio'); return;
        }

        if (datosParto.raza.trim().length < 3) {
            mostrarAlerta('error', 'Error', 'La raza debe tener al menos 3 caracteres'); return;
        }

        if (!datosParto.fechaParto) {
            mostrarAlerta('error', 'Error', 'La fecha de parto es obligatoria'); return;
        }

        try {
            const tipoIdMadre = ficha?.animal?.tipo_id;
            if (tipoIdMadre) {
                const existeNombre = await animalIndividualServicio.existeNombreEnEspecie(nombreStr, tipoIdMadre);
                if (existeNombre) {
                    mostrarAlerta('error', 'Error', 'Ya existe un animal con ese nombre en esta especie');
                    return;
                }
            }

            const existeArete = await animalIndividualServicio.existeAreteFarmWide(areteStr);
            if (existeArete) {
                mostrarAlerta('error', 'Error', 'El número de arete ya está registrado por otro animal en la granja');
                return;
            }

            const datosCria = {
                nombre: nombreStr,
                arete: areteStr,
                raza: datosParto.raza.trim(),
                genero: datosParto.genero
            };

            await reproduccionService.registrarParto(
                gestacionId,
                datosParto.fechaParto,
                datosCria
            );
            setFormParto({ gestacionId: null });
            cargar();
            mostrarAlerta('success', '¡Parto Registrado!', 'El parto y la cría se guardaron correctamente');
        } catch (e) {
            mostrarAlerta('error', 'Error', e.message || 'No se pudo registrar el parto');
        }
    };

    // ── Evento Clínico ────────────────────────────────────────────────────────
    const guardarEvento = async (datos) => {
        if (!datos.descripcion.trim()) {
            mostrarAlerta('error', 'Error', 'Ingresa una descripción');
            return;
        }
        try {
            await fichaServicio.agregarEventoHistorial(
                animalBase.id,
                datos.tipo,
                datos.descripcion.trim(),
                datos.fecha
            );
            setModalEvento(false);
            cargar();
            mostrarAlerta('success', '¡Guardado!', 'Evento registrado');
        } catch (e) {
            mostrarAlerta('error', 'Error', 'No se pudo guardar el evento');
        }
    };

    // ── Tratamiento ───────────────────────────────────────────────────────────
    const guardarTratamiento = async (datos) => {
        if (!datos.medicamento || !datos.medicamento.trim()) {
            mostrarAlerta('error', 'Error', 'El medicamento es obligatorio'); return;
        }
        if (!datos.dosis || !datos.dosis.trim()) {
            mostrarAlerta('error', 'Error', 'La dosis por aplicación es obligatoria'); return;
        }
        if (!datos.enfermedad || !datos.enfermedad.trim()) {
            mostrarAlerta('error', 'Error', 'El motivo o enfermedad es obligatorio'); return;
        }
        if (!datos.intervalo || !datos.intervalo.trim()) {
            mostrarAlerta('error', 'Error', 'La frecuencia de aplicación es obligatoria'); return;
        }
        if (!datos.fechaInicio) {
            mostrarAlerta('error', 'Error', 'La fecha de inicio es obligatoria'); return;
        }
        if (!datos.fechaFinal) {
            mostrarAlerta('error', 'Error', 'La fecha final es obligatoria'); return;
        }

        const fInicio = new Date(datos.fechaInicio + 'T12:00:00');
        const fFinal = new Date(datos.fechaFinal + 'T12:00:00');
        if (fFinal < fInicio) {
            mostrarAlerta('error', 'Error', 'La fecha final no puede ser anterior a la fecha de inicio');
            return;
        }

        const intVal = Math.max(1, parseInt(datos.intervalo, 10) || 1);

        if (datos.fechaInicio === datos.fechaFinal && intVal > 1) {
            mostrarAlerta('error', 'Incongruencia de Fechas', 'El tratamiento no se podrá aplicar según la frecuencia establecida ya que inicia y termina el mismo día.');
            return;
        }

        const msPorDia = 1000 * 60 * 60 * 24;
        const diasDuracion = Math.floor((fFinal - fInicio) / msPorDia);
        if (diasDuracion > 0 && intVal > diasDuracion) {
            mostrarAlerta('error', 'Error', `El intervalo (${intVal} días) no puede ser mayor que la duración del tratamiento (${diasDuracion} días)`);
            return;
        }

        try {
            await crearTratamiento(animalBase.id, datos.enfermedad.trim(), datos.medicamento.trim(), datos.dosis.trim(), datos.fechaInicio, datos.fechaFinal, intVal);
            setModalTratamiento(false);
            cargar();
            mostrarAlerta('success', '¡Agendado!', 'Tratamiento programado correctamente');
        } catch (e) {
            mostrarAlerta('error', 'Error', 'No se pudo agendar el tratamiento');
        }
    };

    const handleMarcarDosisCompletada = async (doseId, fechaProgramada) => {
        if (!selectedTratamiento) return;
        try {
            await marcarDosisCompletada(
                doseId,
                selectedTratamiento.id,
                animalBase.id,
                selectedTratamiento.medicamento,
                fechaProgramada
            );
            const trats = await obtenerTratamientosPorAnimal(animalBase.id);
            setTratamientos(trats);
            const updated = trats.find(t => t.id === selectedTratamiento.id);
            setSelectedTratamiento(updated || null);
        } catch (e) {
            Alert.alert('Error', 'No se pudo aplicar la dosis');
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
                        const trats = await obtenerTratamientosPorAnimal(animalBase.id);
                        setTratamientos(trats);
                        const updated = trats.find(t => t.id === tratamientoId);
                        setSelectedTratamiento(updated || null);
                        mostrarAlerta('success', 'Tratamiento Suspendido', 'El tratamiento se ha suspendido correctamente.');
                    } catch (e) {
                        console.log("Error al suspender el tratamiento:", e);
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
                        const trats = await obtenerTratamientosPorAnimal(animalBase.id);
                        setTratamientos(trats);
                        setSelectedTratamiento(null);
                        mostrarAlerta('success', 'Tratamiento Eliminado', 'El tratamiento se ha eliminado correctamente.');
                    } catch (e) {
                        console.log("Error al eliminar el tratamiento:", e);
                        mostrarAlerta('error', 'Error', 'No se pudo eliminar el tratamiento.');
                    }
                }
            }
        ]);
    };

    if (cargando) {
        return (
            <View style={styles.safeArea}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#10B981" />
                    <Text style={styles.loadingText}>Cargando ficha...</Text>
                </View>
            </View>
        );
    }

    const { animal, historial, pesos, gestaciones } = ficha || {};
    const esInactivo = (animal?.estado && animal.estado !== 'activo') || soloLectura;
    const meses = calcularMeses(animal || animalBase);
    const { etapa, color: etapaColor, icono: etapaIcono, familia: etapaFamilia } = calcularEtapa(meses);
    const edadTexto = calcularEdadTexto(animal || animalBase);

    return (
        <Animated.View style={[styles.safeArea, { opacity: fadeAnim }]}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable 
                    style={styles.btnVolver} 
                    onPress={() => {
                        if (route.params?.origen) {
                            // Restablecemos el stack de Ganados a la pantalla principal de especies
                            navigation.navigate('Ganados', { screen: 'GanadosLista' });
                            // Navegamos a la pestaña de origen (ej: Reproduccion)
                            navigation.navigate(route.params.origen);
                        } else {
                            navigation.goBack();
                        }
                    }}
                >
                    <FontAwesome name="arrow-left" size={18} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitulo}>Ficha del Animal</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={{ paddingHorizontal: 15, paddingTop: 15, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

                {/* ── IDENTIFICACIÓN ── */}
                <AnimalIdentificacion animal={animal} nombreBase={animalBase.nombre} />

                {/* ── EDAD Y ETAPA ── */}
                <EdadEtapa 
                    animal={animal} 
                    meses={meses} 
                    etapa={etapa} 
                    etapaColor={etapaColor} 
                    etapaIcono={etapaIcono} 
                    etapaFamilia={etapaFamilia} 
                    edadTexto={edadTexto} 
                />

                {/* ── PESO ── */}
                <HistorialPeso 
                    pesos={pesos} 
                    esInactivo={esInactivo} 
                    onOpenModal={() => setModalPeso(true)} 
                    onConfirmarEliminar={confirmarEliminarPeso} 
                />

                {/* ── GENEALOGÍA ── */}
                <Genealogia 
                    animal={animal} 
                    onNavigateToProgenitor={(parentId) => navigation.push('FichaAnimal', { animal: { id: parentId } })} 
                    onNavigateToCrias={() => {
                        navigation.navigate('CriasLista', {
                            progenitorId: animal.id,
                            progenitorNombre: animal.nombre,
                            progenitorGenero: animal.genero
                        });
                    }}
                />

                {/* ── GESTACIÓN (solo si es hembra) ── */}
                {animal?.genero === 'hembra' && (
                    <HistorialGestacion 
                        animal={animal} 
                        gestaciones={gestaciones} 
                        esInactivo={esInactivo} 
                        onOpenModalGestacion={abrirModalGestacion} 
                        onConfirmarEliminarGestacion={confirmarEliminarGestacion} 
                        onActualizarEstadoGestacion={actualizarEstadoGestacion} 
                        onOpenModalParto={(gestId) => setFormParto({ gestacionId: gestId })} 
                    />
                )}

                {/* ── TRATAMIENTOS MÉDICOS ── */}
                <HistorialTratamientos 
                    tratamientos={tratamientos} 
                    limiteTratamientos={limiteTratamientos} 
                    setLimiteTratamientos={setLimiteTratamientos} 
                    esInactivo={esInactivo} 
                    onOpenModalTratamiento={() => setModalTratamiento(true)} 
                    onSelectTratamiento={setSelectedTratamiento} 
                />

                {/* ── HISTORIAL CLÍNICO ── */}
                <HistorialClinico 
                    historial={historial} 
                    limiteHistorial={limiteHistorial} 
                    setLimiteHistorial={setLimiteHistorial} 
                    esInactivo={esInactivo} 
                    onOpenModalEvento={() => setModalEvento(true)} 
                    onConfirmarEliminarEvento={confirmarEliminarEvento} 
                />

            </ScrollView>

            {/* Modals */}
            <PesoModal 
                visible={modalPeso} 
                onClose={() => setModalPeso(false)} 
                onSave={guardarPeso} 
            />

            <EventoModal 
                visible={modalEvento} 
                onClose={() => setModalEvento(false)} 
                onSave={guardarEvento} 
            />

            <TratamientoModal 
                visible={modalTratamiento} 
                onClose={() => setModalTratamiento(false)} 
                onSave={guardarTratamiento} 
            />

            <GestacionModal 
                visible={modalGestacion} 
                onClose={() => setModalGestacion(false)} 
                onSave={guardarGestacion} 
                machosDisponibles={machosDisponibles} 
            />

            <PartoModal 
                visible={formParto.gestacionId !== null} 
                gestacionId={formParto.gestacionId} 
                onClose={() => setFormParto({ gestacionId: null })} 
                onSave={guardarParto} 
                madreRaza={animal?.raza} 
            />

            <TratamientoDetalleModal 
                visible={selectedTratamiento !== null} 
                selectedTratamiento={selectedTratamiento} 
                onClose={() => setSelectedTratamiento(null)} 
                esInactivo={esInactivo} 
                animalInfo={animal} 
                onMarcarDosisCompletada={handleMarcarDosisCompletada} 
                onCancelarTratamiento={handleCancelarTratamiento} 
                onEliminarTratamiento={handleEliminarTratamiento}
            />

            <AlertaModal
                visible={alerta.visible}
                tipo={alerta.tipo}
                titulo={alerta.titulo}
                mensaje={alerta.mensaje}
                onClose={() => setAlerta({ ...alerta, visible: false })}
            />
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 15,
        color: '#64748B',
        fontWeight: '600',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        backgroundColor: '#FFFFFF',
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
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1E293B',
    },
});
