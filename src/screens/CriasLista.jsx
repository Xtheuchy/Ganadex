import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, Image, TextInput, ActivityIndicator, Platform, Animated } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fichaServicio } from '../services/fichaService';
import { configurarNavegacionSistema } from '../utils/uiUtils';
import CriaCard from '../components/FichaAnimal/CriaCard';

export default function CriasLista({ route, navigation }) {
    const { progenitorId, progenitorNombre, progenitorGenero } = route.params;
    const insets = useSafeAreaInsets();

    const [crias, setCrias] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [busquedaList, setBusquedaList] = useState('');
    const [pagina, setPagina] = useState(0);
    const [cargando, setCargando] = useState(true);
    const [cargandoMas, setCargandoMas] = useState(false);
    const [finalAlcanzado, setFinalAlcanzado] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    // Animación de entrada suave
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const listFadeAnim = useRef(new Animated.Value(1)).current;

    const LIMIT = 20;

    // Control de animación suave al cambiar de estado de carga (unmount de spinner y fade-in de lista)
    useEffect(() => {
        if (cargando) {
            fadeAnim.setValue(0);
        } else {
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
            }).start();
        }
    }, [cargando]);

    // Efecto de búsqueda con debounce manual para no saturar SQLite
    useEffect(() => {
        const timer = setTimeout(() => {
            setBusquedaList(busqueda);
        }, 150);
        return () => clearTimeout(timer);
    }, [busqueda]);

    // Fade-in suave en la lista al cambiar la búsqueda
    useEffect(() => {
        if (!cargando) {
            listFadeAnim.setValue(0);
            Animated.timing(listFadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    }, [busquedaList]);

    const filtrando = busqueda !== busquedaList;

    const cargarDatos = async (reset = false) => {
        if (!reset && (cargando || cargandoMas)) return;

        const pagActual = reset ? 0 : pagina;
        if (reset) {
            setCargando(true);
            setFinalAlcanzado(false);
        } else {
            setCargandoMas(true);
        }

        try {
            const offset = pagActual * LIMIT;
            const data = await fichaServicio.obtenerCriasPorProgenitor(
                progenitorId,
                progenitorGenero,
                busquedaList,
                LIMIT,
                offset
            );

            if (data.length < LIMIT) {
                setFinalAlcanzado(true);
            }

            if (reset) {
                setCrias(data);
                setPagina(1);
            } else {
                setCrias(prev => [...prev, ...data]);
                setPagina(prev => prev + 1);
            }
        } catch (error) {
            console.error("Error cargando crías de progenitor:", error);
        } finally {
            setCargando(false);
            setCargandoMas(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        cargarDatos(true);
    }, [busquedaList]);

    const handleRefresh = () => {
        setRefreshing(true);
        cargarDatos(true);
    };

    const handleLoadMore = () => {
        if (!finalAlcanzado && !cargando && !cargandoMas) {
            cargarDatos(false);
        }
    };

    const renderCriaCard = useCallback(({ item }) => (
        <CriaCard 
            item={item} 
            onPress={() => navigation.push('FichaAnimal', { animal: item })} 
        />
    ), [navigation]);

    const renderFooter = () => {
        if (!cargandoMas) return <View style={{ height: 40 }} />;
        return (
            <View style={styles.loaderFooter}>
                <ActivityIndicator size="small" color="#10B981" />
            </View>
        );
    };

    const renderEmpty = () => {
        if (cargando) return null;
        return (
            <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="cow-off" size={48} color="#CBD5E1" />
                <Text style={styles.emptyText}>
                    {busquedaList.trim() !== '' 
                        ? 'No se encontraron crías con ese filtro.' 
                        : 'Este animal no tiene crías registradas.'}
                </Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: Platform.OS === 'ios' ? insets.top : 15 }]}>
                <Pressable 
                    style={styles.btnVolver} 
                    onPress={() => navigation.goBack()}
                >
                    <FontAwesome name="arrow-left" size={18} color="#1E293B" />
                </Pressable>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitulo} numberOfLines={1}>Crías de {progenitorNombre}</Text>
                    <Text style={styles.headerSub}>
                        Progenitor: {progenitorGenero === 'hembra' ? 'Madre' : 'Padre'}
                    </Text>
                </View>
                <View style={{ width: 40 }} />
            </View>

            {/* Buscador */}
            <View style={styles.searchSection}>
                <View style={styles.searchContainer}>
                    <FontAwesome name="search" size={14} color="#94A3B8" style={styles.searchIcon} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Buscar por nombre, arete o raza..."
                        placeholderTextColor="#94A3B8"
                        value={busqueda}
                        onChangeText={setBusqueda}
                    />
                    {busqueda.length > 0 && (
                        <Pressable onPress={() => setBusqueda('')} style={styles.clearBtn}>
                            <FontAwesome name="times-circle" size={16} color="#94A3B8" />
                        </Pressable>
                    )}
                </View>
            </View>

            {/* Listado */}
            <View style={styles.content}>
                {cargando || filtrando ? (
                    <View style={styles.loadingCenter}>
                        <ActivityIndicator size="large" color="#10B981" />
                        <Text style={styles.loadingText}>Buscando crías...</Text>
                    </View>
                ) : (
                    <Animated.View style={{ flex: 1, opacity: Animated.multiply(fadeAnim, listFadeAnim) }}>
                        <FlatList
                            data={crias}
                            keyExtractor={item => item.id.toString()}
                            renderItem={renderCriaCard}
                            contentContainerStyle={styles.listContainer}
                            initialNumToRender={8}
                            maxToRenderPerBatch={8}
                            windowSize={5}
                            removeClippedSubviews={true}
                            onEndReached={handleLoadMore}
                            onEndReachedThreshold={0.3}
                            ListFooterComponent={renderFooter}
                            ListEmptyComponent={renderEmpty}
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                            showsVerticalScrollIndicator={false}
                        />
                    </Animated.View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        backgroundColor: '#FFFFFF',
    },
    btnVolver: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitleContainer: {
        flex: 1,
        alignItems: 'center',
        marginHorizontal: 10,
    },
    headerTitulo: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    headerSub: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
        textTransform: 'uppercase',
        marginTop: 2,
    },
    searchSection: {
        paddingHorizontal: 15,
        paddingTop: 12,
        paddingBottom: 4,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        height: 42,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '500',
        height: '100%',
    },
    clearBtn: {
        padding: 4,
    },
    content: {
        flex: 1,
    },
    loadingCenter: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
    },
    listContainer: {
        padding: 15,
        paddingBottom: 40,
        gap: 12,
    },
    loaderFooter: {
        paddingVertical: 15,
        alignItems: 'center',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 30,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 20,
        gap: 12,
    },
    emptyText: {
        color: '#64748B',
        fontSize: 13,
        fontWeight: '500',
        textAlign: 'center',
    },
});
