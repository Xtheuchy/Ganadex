import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput, ActivityIndicator, Animated } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AnimalCard from '../components/AnimalCard';
import { animalIndividualServicio } from '../services/animalIndividualService';

const HistorialInactivos = ({ route, navigation }) => {
    const { tipoAnimal } = route.params;
    const [animales, setAnimales] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [cargandoMas, setCargandoMas] = useState(false);
    const [hayMas, setHayMas] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const paginaRef = useRef(0);
    const busquedaActual = useRef('');
    const debounceRef = useRef(null);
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

    const cargarPagina = async (pagina = 0, textoBusqueda = '') => {
        if (pagina === 0) setCargando(true);
        try {
            const lote = await animalIndividualServicio.obtenerAnimalesInactivosPorTipoPaginado(
                tipoAnimal.id,
                pagina,
                textoBusqueda
            );

            if (pagina === 0) {
                setAnimales(lote);
            } else {
                setAnimales(prev => [...prev, ...lote]);
            }
            setHayMas(lote.length === animalIndividualServicio.PAGE_SIZE);
        } catch (error) {
            console.error('Error al cargar animales inactivos:', error);
        } finally {
            if (pagina === 0) setCargando(false);
        }
    };

    const cargarMasPagina = async () => {
        if (cargandoMas || !hayMas || animales.length === 0) return;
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
            cargarPagina(0, '');
        }, [tipoAnimal.id])
    );

    const onCambioBusqueda = (texto) => {
        setBusqueda(texto);
        busquedaActual.current = texto;
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            paginaRef.current = 0;
            cargarPagina(0, texto);
        }, 300);
    };

    const renderItem = useCallback(({ item }) => (
        <AnimalCard
            item={item}
            onPress={(animal) => navigation.navigate('FichaAnimal', { animal, soloLectura: true, origen: null })}
        />
    ), [navigation]);

    return (
        <View style={styles.safeArea}>
            <View style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <Pressable style={styles.btnVolver} onPress={() => navigation.goBack()}>
                        <FontAwesome name="arrow-left" size={18} color="#1E293B" />
                    </Pressable>
                    <View style={styles.headerInfo}>
                        <Text style={styles.headerTitulo} numberOfLines={1}>Historial Inactivos</Text>
                        <Text style={styles.headerSubtitulo}>{tipoAnimal.nombre}</Text>
                    </View>
                </View>

                {/* Buscador */}
                <View style={styles.buscadorContainer}>
                    <FontAwesome name="search" size={16} color="#64748B" />
                    <TextInput
                        style={styles.buscadorInput}
                        placeholder="Buscar por N° arete o nombre..."
                        placeholderTextColor="#64748B"
                        value={busqueda}
                        onChangeText={onCambioBusqueda}
                    />
                    {busqueda.length > 0 && (
                        <Pressable onPress={() => onCambioBusqueda('')} style={styles.btnClear}>
                            <FontAwesome name="times-circle" size={16} color="#94A3B8" />
                        </Pressable>
                    )}
                </View>

                {/* Lista */}
                {cargando ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <ActivityIndicator size="large" color="#10B981" />
                        <Text style={{ color: '#64748B', marginTop: 10 }}>Cargando historial...</Text>
                    </View>
                ) : (
                    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
                        <FlatList
                            data={animales}
                            keyExtractor={(item) => item.id.toString()}
                            renderItem={renderItem}
                            initialNumToRender={15}
                            maxToRenderPerBatch={10}
                            windowSize={5}
                            onEndReached={cargarMasPagina}
                            onEndReachedThreshold={0.4}
                            contentContainerStyle={styles.listaContent}
                            ListFooterComponent={cargandoMas ? (
                                <View style={styles.loaderContainer}>
                                    <ActivityIndicator size="small" color="#64748B" />
                                </View>
                            ) : null}
                            ListEmptyComponent={
                                <View style={styles.listaVacia}>
                                    <MaterialCommunityIcons name="archive-outline" size={50} color="#94A3B8" />
                                    <Text style={styles.textoVacio}>
                                        {busqueda.length > 0
                                            ? `Sin resultados para "${busqueda}"`
                                            : `No hay animales inactivos en la especie "${tipoAnimal.nombre}"`
                                        }
                                    </Text>
                                </View>
                            }
                        />
                    </Animated.View>
                )}
            </View>
        </View>
    );
};

export default HistorialInactivos;

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
    container: { flex: 1, paddingHorizontal: 15 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, marginTop: 10, gap: 12 },
    btnVolver: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
    headerInfo: { flex: 1, justifyContent: 'center' },
    headerTitulo: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
    headerSubtitulo: { fontSize: 13, color: '#64748B', fontWeight: '500' },
    buscadorContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 15, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 15 },
    buscadorInput: { flex: 1, color: '#1E293B', paddingVertical: 12, paddingHorizontal: 10, fontSize: 15 },
    btnClear: { marginRight: 8 },
    listaContent: { paddingBottom: 100, flexGrow: 1 },
    loaderContainer: { padding: 20, alignItems: 'center' },
    listaVacia: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
    textoVacio: { fontSize: 14, color: '#64748B', textAlign: 'center', paddingHorizontal: 20 }
});
