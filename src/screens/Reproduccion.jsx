import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, Image, ActivityIndicator, TextInput, ScrollView, Animated, InteractionManager } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Layout from '../Layout/Layout';
import { reproduccionService } from '../services/reproduccionService';
import { calcularEdadTexto } from '../services/fichaService';
import { animalServicio } from '../services/animalService';
import AlertaModal from '../components/AlertaModal';

const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Sin+Foto';

const Reproduccion = ({ navigation }) => {

    const [tabActiva, setTabActiva] = useState('gestaciones'); // 'gestaciones' | 'vacias'
    const [tabActivaList, setTabActivaList] = useState('gestaciones');
    const [gestaciones, setGestaciones] = useState([]);
    const [hembrasVacias, setHembrasVacias] = useState([]);
    const [limiteGestaciones, setLimiteGestaciones] = useState(20);
    const [limiteVacias, setLimiteVacias] = useState(20);

    // Filtros
    const [especies, setEspecies] = useState([]);
    const [especieFiltro, setEspecieFiltro] = useState(null); // null = todas
    const [especieFiltroList, setEspecieFiltroList] = useState(null);
    const [busqueda, setBusqueda] = useState('');
    const [busquedaList, setBusquedaList] = useState('');

    const [cargando, setCargando] = useState(true);
    const isFirstLoad = useRef(true);
    const [alerta, setAlerta] = useState({ visible: false, tipo: 'info', titulo: '', mensaje: '' });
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
    }, [tabActivaList, especieFiltroList, busquedaList]);

    const mostrarAlerta = (tipo, titulo, mensaje) => {
        setAlerta({ visible: true, tipo, titulo, mensaje });
    };

    const cargarDatos = async () => {
        if (isFirstLoad.current) {
            setCargando(true);
        }
        try {
            const [dataGestaciones, dataVacias, dataEspecies] = await Promise.all([
                reproduccionService.obtenerGestacionesActivas(),
                reproduccionService.obtenerHembrasVacias(),
                animalServicio.obtenerTipos()
            ]);
            setGestaciones(dataGestaciones);
            setHembrasVacias(dataVacias);
            setEspecies(dataEspecies);
            isFirstLoad.current = false;
        } catch (error) {
            mostrarAlerta('error', 'Error', 'No se pudieron cargar los datos de reproducción');
            console.error(error);
        } finally {
            setCargando(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            setCargando(true);
            const task = InteractionManager.runAfterInteractions(() => {
                cargarDatos();
            });

            return () => {
                task.cancel();
            };
        }, [])
    );

    // Stagger/Debounce updates to decouple UI active states from list rendering
    useEffect(() => {
        const timer = setTimeout(() => {
            setTabActivaList(tabActiva);
        }, 50);
        return () => clearTimeout(timer);
    }, [tabActiva]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setEspecieFiltroList(especieFiltro);
        }, 50);
        return () => clearTimeout(timer);
    }, [especieFiltro]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setBusquedaList(busqueda);
        }, 150);
        return () => clearTimeout(timer);
    }, [busqueda]);

    useEffect(() => {
        setLimiteGestaciones(20);
        setLimiteVacias(20);
    }, [tabActiva, especieFiltro, busqueda]);

    // Filtrado en memoria ultra rápido
    const listaFiltrada = useMemo(() => {
        const baseData = tabActivaList === 'gestaciones' ? gestaciones : hembrasVacias;

        return baseData.filter(item => {
            // Filtrar por especie si hay una seleccionada
            if (especieFiltroList && item.tipo_id !== especieFiltroList) return false;

            // Filtrar por texto (nombre o arete)
            if (busquedaList.trim() !== '') {
                const query = busquedaList.toLowerCase();
                const nombre = (tabActivaList === 'gestaciones' ? item.animal_nombre : item.nombre) || '';
                const arete = (tabActivaList === 'gestaciones' ? item.animal_arete : item.arete) || '';

                if (!nombre.toLowerCase().includes(query) && !arete.toLowerCase().includes(query)) {
                    return false;
                }
            }
            return true;
        });
    }, [gestaciones, hembrasVacias, tabActivaList, especieFiltroList, busquedaList]);

    const datosPaginados = useMemo(() => {
        if (tabActivaList === 'gestaciones') {
            return listaFiltrada.slice(0, limiteGestaciones);
        } else {
            return listaFiltrada.slice(0, limiteVacias);
        }
    }, [listaFiltrada, tabActivaList, limiteGestaciones, limiteVacias]);

    const cargarMas = () => {
        if (tabActivaList === 'gestaciones') {
            if (limiteGestaciones < listaFiltrada.length) {
                setLimiteGestaciones(prev => prev + 20);
            }
        } else {
            if (limiteVacias < listaFiltrada.length) {
                setLimiteVacias(prev => prev + 20);
            }
        }
    };

    const filtrando = especieFiltro !== especieFiltroList || tabActiva !== tabActivaList || busqueda !== busquedaList;

    const irAFicha = useCallback((animal) => {
        // Asumiendo que la navegación al detalle del animal funciona así (como en Ganados)
        navigation.navigate('Ganados', { screen: 'FichaAnimal', params: { animal, origen: 'Reproduccion' } });
    }, [navigation]);

    const renderGestacion = useCallback(({ item }) => {
        // Cálculo de días restantes (alineando a medianoche local para evitar desfases)
        const fPartoEst = new Date(item.fecha_estimada_parto + 'T12:00:00');
        fPartoEst.setHours(0, 0, 0, 0);
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const diasRestantes = Math.ceil((fPartoEst - hoy) / (1000 * 60 * 60 * 24));

        const esProximo = diasRestantes <= 15;
        
        let colorEstado = '#10B981';
        let textoEstado = 'En Gestación';
        
        if (item.estado === 'pendiente') {
            colorEstado = '#F59E0B'; // Amber
            textoEstado = 'Por Confirmar';
        } else if (esProximo) {
            colorEstado = '#EF4444'; // Red
            textoEstado = 'Parto Próximo';
        }

        const animalObj = {
            id: item.animal_id,
            nombre: item.animal_nombre,
            arete: item.animal_arete,
            imagen: item.animal_imagen
        };

        const puedeRegistrarParto = diasRestantes <= 7;

        return (
            <Pressable style={styles.card} onPress={() => irAFicha(animalObj)}>
                <View style={styles.cardHeader}>
                    <Image source={{ uri: item.animal_imagen || IMAGEN_DEFAULT }} style={styles.animalImagen} />
                    <View style={styles.cardTitleContainer}>
                        <Text style={styles.animalNombre}>{item.animal_nombre}</Text>
                        <Text style={styles.animalArete}>Arete: {item.animal_arete || 'N/A'}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: colorEstado + '20' }]}>
                        <MaterialCommunityIcons name="heart-pulse" size={14} color={colorEstado} />
                        <Text style={[styles.badgeText, { color: colorEstado }]}>
                            {textoEstado}
                        </Text>
                    </View>
                </View>

                <View style={styles.cardBody}>
                    <View style={styles.infoRow}>
                        <FontAwesome name="calendar" size={14} color="#64748B" />
                        <Text style={styles.infoText}>Inicio: <Text style={styles.infoValor}>{item.fecha_inicio}</Text></Text>
                    </View>
                    <View style={styles.infoRow}>
                        <FontAwesome name="calendar-check-o" size={14} color="#64748B" />
                        <Text style={styles.infoText}>Estimado Parto: <Text style={styles.infoValor}>{item.fecha_estimada_parto}</Text></Text>
                    </View>
                    <View style={styles.infoRow}>
                        <MaterialCommunityIcons name={item.tipo_servicio === 'Inseminación Artificial' ? 'needle' : 'cow'} size={14} color="#64748B" />
                        <Text style={styles.infoText}>Servicio: <Text style={styles.infoValor}>{item.tipo_servicio || 'Monta Natural'} {item.semental ? `(${item.semental})` : ''}</Text></Text>
                    </View>
                    <View style={styles.progressContainer}>
                        <View style={styles.progressHeader}>
                            <Text style={styles.progressText}>Faltan aprox. {diasRestantes > 0 ? diasRestantes : 0} días</Text>
                        </View>
                        <View style={styles.progressBarBg}>
                            <View style={[styles.progressBarFill, { width: `${Math.min(100, Math.max(5, 100 - (diasRestantes / ((item.dias_gestacion || 283) / 100))))}%`, backgroundColor: colorEstado }]} />
                        </View>
                    </View>
                </View>

                <View style={styles.cardFooter}>
                    {!puedeRegistrarParto && (
                        <Text style={{ fontSize: 11, color: '#64748B', alignSelf: 'center', marginRight: 10 }}>
                            Disponible en {Math.ceil(diasRestantes - 7)} días
                        </Text>
                    )}
                    <Pressable
                        style={[styles.actionBtn, styles.btnParto, !puedeRegistrarParto && { backgroundColor: '#94A3B8' }]}
                        disabled={!puedeRegistrarParto}
                        onPress={() => irAFicha(animalObj)}
                    >
                        <MaterialCommunityIcons name="baby-carriage" size={18} color="#fff" />
                        <Text style={styles.actionBtnText}>Registrar Parto</Text>
                    </Pressable>
                </View>
            </Pressable>
        );
    }, [irAFicha]);

    const renderHembraVacia = useCallback(({ item }) => (
        <Pressable style={styles.cardCompact} onPress={() => irAFicha(item)}>
            <Image source={{ uri: item.imagen || IMAGEN_DEFAULT }} style={styles.animalImagenCompact} />

            <View style={styles.cardCompactBody}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={styles.animalNombreCompact} numberOfLines={1}>{item.nombre}</Text>
                    <View style={styles.badgeCompact}>
                        <Text style={styles.badgeTextCompact}>Vacía</Text>
                    </View>
                </View>
                <Text style={styles.infoTextCompact}>Arete: {item.arete || 'N/A'} • {item.raza || 'Mestiza'}</Text>
                <Text style={styles.infoTextCompact}>Edad: {calcularEdadTexto(item)}</Text>
            </View>

            <Pressable style={styles.btnGestacionCompact} onPress={() => irAFicha(item)}>
                <MaterialCommunityIcons name="heart-plus" size={20} color="#fff" />
            </Pressable>
        </Pressable>
    ), [irAFicha]);

    return (
        <Layout>

            {/* Selector de Tabs */}
            <View style={styles.tabContainer}>
                <Pressable
                    style={[styles.tabBtn, tabActiva === 'gestaciones' && styles.tabBtnActive]}
                    onPress={() => setTabActiva('gestaciones')}
                >
                    <MaterialCommunityIcons
                        name="heart-pulse"
                        size={18}
                        color={tabActiva === 'gestaciones' ? '#10B981' : '#64748B'}
                    />
                    <Text style={[styles.tabText, tabActiva === 'gestaciones' && styles.tabTextActive]}>
                        Gestaciones
                    </Text>
                </Pressable>

                <Pressable
                    style={[styles.tabBtn, tabActiva === 'vacias' && styles.tabBtnActive]}
                    onPress={() => setTabActiva('vacias')}
                >
                    <MaterialCommunityIcons
                        name="cow"
                        size={18}
                        color={tabActiva === 'vacias' ? '#10B981' : '#64748B'}
                    />
                    <Text style={[styles.tabText, tabActiva === 'vacias' && styles.tabTextActive]}>
                        Hembras Vacías
                    </Text>
                </Pressable>
            </View>

            {/* Buscador */}
            <View style={styles.searchContainer}>
                <FontAwesome name="search" size={14} color="#94A3B8" style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar por nombre o arete..."
                    placeholderTextColor="#94A3B8"
                    value={busqueda}
                    onChangeText={setBusqueda}
                />
                {busqueda !== '' && (
                    <Pressable onPress={() => setBusqueda('')} style={styles.clearSearchBtn}>
                        <FontAwesome name="times-circle" size={16} color="#94A3B8" />
                    </Pressable>
                )}
            </View>

            {/* Filtro de Especies (Chips) */}
            <View style={styles.chipsContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
                    <Pressable
                        style={[styles.chipBtn, especieFiltro === null && styles.chipBtnActive]}
                        onPress={() => setEspecieFiltro(null)}
                    >
                        <Text style={[styles.chipText, especieFiltro === null && styles.chipTextActive]}>Todas</Text>
                    </Pressable>
                    {especies.map((esp) => (
                        <Pressable
                            key={esp.id}
                            style={[styles.chipBtn, especieFiltro === esp.id && styles.chipBtnActive]}
                            onPress={() => setEspecieFiltro(esp.id)}
                        >
                            <Text style={[styles.chipText, especieFiltro === esp.id && styles.chipTextActive]}>{esp.nombre}</Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>

            {/* Contenido */}
            <View style={styles.content}>
                {((cargando && gestaciones.length === 0 && hembrasVacias.length === 0) || filtrando) ? (
                    <ActivityIndicator size="large" color="#10B981" style={{ marginTop: 50 }} />
                ) : (
                    <Animated.View style={{ flex: 1, opacity: Animated.multiply(fadeAnim, listFadeAnim) }}>
                        <FlatList
                            data={datosPaginados}
                            keyExtractor={(item) => item.id.toString()}
                            renderItem={tabActivaList === 'gestaciones' ? renderGestacion : renderHembraVacia}
                            contentContainerStyle={styles.listContainer}
                            showsVerticalScrollIndicator={false}
                            initialNumToRender={8}
                            maxToRenderPerBatch={8}
                            windowSize={5}
                            removeClippedSubviews={true}
                            onEndReached={cargarMas}
                            onEndReachedThreshold={0.2}
                            ListEmptyComponent={
                                <View style={styles.emptyContainer}>
                                    <MaterialCommunityIcons
                                        name={tabActivaList === 'gestaciones' ? "heart-broken" : "cow-off"}
                                        size={48}
                                        color="#CBD5E1"
                                    />
                                    <Text style={styles.emptyText}>
                                        {tabActivaList === 'gestaciones'
                                            ? "No hay gestaciones activas."
                                            : "No hay hembras adultas disponibles."}
                                    </Text>
                                </View>
                            }
                        />
                    </Animated.View>
                )}
            </View>

            <AlertaModal
                visible={alerta.visible}
                tipo={alerta.tipo}
                titulo={alerta.titulo}
                mensaje={alerta.mensaje}
                onClose={() => setAlerta({ ...alerta, visible: false })}
            />
        </Layout>
    );
};

export default Reproduccion;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    headerTitle: {
        paddingHorizontal: 20,
        paddingTop: 6,
        paddingBottom: 12,
    },
    title: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1E293B',
    },
    subtitle: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
        fontWeight: '500',
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        padding: 4,
        borderRadius: 14,
        marginHorizontal: 0,
        marginBottom: 16,
    },
    tabBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        gap: 6,
    },
    tabBtnActive: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 0,
    },
    tabText: {
        color: '#64748B',
        fontWeight: '600',
        fontSize: 13,
    },
    tabTextActive: {
        color: '#10B981',
        fontWeight: '700',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        marginHorizontal: 0,
        marginBottom: 12,
        paddingHorizontal: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        height: 44,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.01,
        shadowRadius: 4,
        elevation: 0,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '500',
    },
    clearSearchBtn: {
        padding: 4,
    },
    chipsContainer: {
        marginBottom: 14,
    },
    chipsScroll: {
        paddingHorizontal: 0,
        gap: 8,
    },
    chipBtn: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.01,
        shadowRadius: 3,
        elevation: 0,
    },
    chipBtnActive: {
        backgroundColor: '#10B981',
        borderColor: '#10B981',
    },
    chipText: {
        color: '#64748B',
        fontSize: 12,
        fontWeight: '600',
    },
    chipTextActive: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
    content: {
        flex: 1,
    },
    listContainer: {
        paddingHorizontal: 0,
        paddingBottom: 110, // Espacio para el footer flotante
        gap: 12,
    },
    // Estilos para tarjeta normal (Gestación)
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 14,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
        elevation: 0,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    animalImagen: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#F8FAFC',
    },
    cardTitleContainer: {
        flex: 1,
        marginLeft: 12,
    },
    animalNombre: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1E293B',
    },
    animalArete: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500',
        marginTop: 2,
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
        gap: 4,
    },
    badgeText: {
        fontSize: 11,
        fontWeight: '700',
    },
    cardBody: {
        backgroundColor: '#F8FAFC',
        borderRadius: 14,
        padding: 12,
        gap: 8,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    infoText: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '500',
    },
    infoValor: {
        fontWeight: '700',
        color: '#1E293B',
    },
    progressContainer: {
        marginTop: 4,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    progressText: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
    },
    progressBarBg: {
        height: 8,
        backgroundColor: '#E2E8F0',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    cardFooter: {
        marginTop: 12,
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 10,
        gap: 6,
    },
    btnParto: {
        backgroundColor: '#10B981',
    },
    actionBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 13,
    },
    // Estilos para tarjeta compacta (Hembras Vacías)
    cardCompact: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 12,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.02,
        shadowRadius: 6,
        elevation: 0,
    },
    animalImagenCompact: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#F8FAFC',
    },
    cardCompactBody: {
        flex: 1,
        marginLeft: 12,
        justifyContent: 'center',
    },
    animalNombreCompact: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1E293B',
        maxWidth: '70%',
    },
    badgeCompact: {
        backgroundColor: '#10B98115',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    badgeTextCompact: {
        color: '#10B981',
        fontSize: 10,
        fontWeight: '800',
    },
    infoTextCompact: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '500',
        marginTop: 2,
    },
    btnGestacionCompact: {
        backgroundColor: '#10B981',
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#10B981',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 0,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 24,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        marginTop: 10,
    },
    emptyText: {
        color: '#64748B',
        fontSize: 13,
        fontWeight: '500',
        marginTop: 10,
        textAlign: 'center',
    }
});
