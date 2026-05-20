import React, { useEffect, useState } from 'react';
import { Modal, View, Text, StyleSheet, Pressable, ScrollView, Image, ActivityIndicator } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { finanzasServicio, RAZONES_FINANZA } from '../services/finanzasService';
import { configurarNavegacionSistema } from '../utils/uiUtils';

const FinanzaDetalleModal = ({ visible, item, onClose }) => {
    const [animales, setAnimales] = useState([]);
    const [cargandoAnimales, setCargandoAnimales] = useState(false);

    useEffect(() => {
        if (visible && item && item.razon === 'venta_animal') {
            cargarAnimales();
        } else {
            setAnimales([]);
        }
    }, [visible, item]);

    const cargarAnimales = async () => {
        setCargandoAnimales(true);
        try {
            const data = await finanzasServicio.obtenerAnimalesDeFinanza(item.id);
            setAnimales(data || []);
        } catch (error) {
            console.log('Error cargando animales de finanza', error);
        } finally {
            setCargandoAnimales(false);
        }
    };

    if (!item) return null;

    const esIngreso = item.tipo === 'ingreso';
    const razonLabel = RAZONES_FINANZA[Object.keys(RAZONES_FINANZA).find(key => RAZONES_FINANZA[key].key === item.razon)]?.label || item.razon;

    const formatearFecha = (fechaStr) => {
        if (!fechaStr) return '';
        const fecha = new Date(fechaStr.includes('T') ? fechaStr : fechaStr + 'T12:00:00');
        return fecha.toLocaleDateString('es-PE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    };

    return (
        <Modal 
            visible={visible} 
            transparent 
            animationType="fade" 
            onRequestClose={onClose} 
            onShow={configurarNavegacionSistema}
            statusBarTranslucent={true}
            navigationBarTranslucent={true}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={styles.modalContent} onPress={e => e.stopPropagation()}>
                    <View style={styles.header}>
                        <View style={[styles.iconContainer, esIngreso ? styles.iconIngreso : styles.iconEgreso]}>
                            <FontAwesome name={esIngreso ? "arrow-up" : "arrow-down"} size={24} color={esIngreso ? "#34D399" : "#EF4444"} />
                        </View>
                        <View style={styles.headerText}>
                            <Text style={styles.montoText}>S/. {item.monto?.toFixed(2)}</Text>
                            <Text style={styles.tipoText}>{esIngreso ? "Ingreso Registrado" : "Gasto Registrado"}</Text>
                        </View>
                        <Pressable onPress={onClose} style={styles.closeBtn}>
                            <FontAwesome name="times" size={20} color="#94A3B8" />
                        </Pressable>
                    </View>

                    <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
                        <View style={styles.row}>
                            <Text style={styles.label}>Motivo</Text>
                            <Text style={styles.value}>{razonLabel}</Text>
                        </View>

                        <View style={styles.divider} />

                        <View style={styles.row}>
                            <Text style={styles.label}>Fecha</Text>
                            <Text style={styles.value}>{formatearFecha(item.fecha)}</Text>
                        </View>

                        {item.descripcion ? (
                            <>
                                <View style={styles.divider} />
                                <View style={styles.column}>
                                    <Text style={styles.label}>Descripción</Text>
                                    <Text style={styles.descripcion}>{item.descripcion}</Text>
                                </View>
                            </>
                        ) : null}

                        {/* Sección de Animales Vendidos */}
                        {item.razon === 'venta_animal' && (
                            <View style={styles.animalesSection}>
                                <Text style={styles.sectionTitle}>Animales Vendidos ({animales.length})</Text>

                                {cargandoAnimales ? (
                                    <ActivityIndicator size="small" color="#3B82F6" style={{ marginTop: 10 }} />
                                ) : animales.length > 0 ? (
                                    <View style={styles.animalesList}>
                                        {animales.map((animal, index) => (
                                            <View key={index} style={styles.animalItem}>
                                                <View style={styles.animalIcon}>
                                                    <MaterialCommunityIcons name="cow" size={14} color="#fff" />
                                                </View>
                                                <View>
                                                    <Text style={styles.animalName}>{animal.nombre}</Text>
                                                    <Text style={styles.animalCode}>{animal.codigo_arete || 'Sin arete'}</Text>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                ) : (
                                    <Text style={styles.noDataText}>No hay animales vinculados.</Text>
                                )}
                            </View>
                        )}
                    </ScrollView>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20
    },
    modalContent: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 24,
        maxHeight: '80%',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    iconIngreso: { backgroundColor: 'rgba(52, 211, 153, 0.15)' },
    iconEgreso: { backgroundColor: 'rgba(239, 68, 68, 0.15)' },
    headerText: { flex: 1 },
    montoText: { fontSize: 28, fontWeight: 'bold', color: '#1E293B' },
    tipoText: { fontSize: 14, color: '#64748B', marginTop: 2 },
    closeBtn: { padding: 5 },
    body: { maxHeight: 400 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
    divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 16 },
    column: { gap: 8 },
    label: { fontSize: 14, color: '#64748B' },
    value: { fontSize: 16, color: '#1E293B', fontWeight: '500' },
    descripcion: { fontSize: 15, color: '#1E293B', lineHeight: 22 },

    // Animales
    animalesSection: { marginTop: 24, backgroundColor: '#F8FAFC', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
    sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#64748B', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
    animalesList: { gap: 10 },
    animalItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' },
    animalIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#10B981', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    animalName: { color: '#1E293B', fontWeight: 'bold', fontSize: 14 },
    animalCode: { color: '#64748B', fontSize: 12 },
    noDataText: { color: '#64748B', fontStyle: 'italic', fontSize: 13 }
});

export default FinanzaDetalleModal;
