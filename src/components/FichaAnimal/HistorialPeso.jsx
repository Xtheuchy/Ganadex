import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { formatFecha } from '../../utils/dateUtils';

export default function HistorialPeso({ pesos, esInactivo, onOpenModal, onConfirmarEliminar }) {
    return (
        <View style={styles.seccion}>
            <View style={styles.seccionHeader}>
                <View style={styles.seccionTitleRowMarginless}>
                    <FontAwesome name="balance-scale" size={16} color="#10B981" style={styles.titleIcon} />
                    <Text style={styles.seccionTituloM}>Peso</Text>
                </View>
                {!esInactivo && (
                    <Pressable style={styles.btnSeccionAdd} onPress={onOpenModal}>
                        <FontAwesome name="plus" size={12} color="#fff" />
                        <Text style={styles.btnSeccionAddText}>Registrar</Text>
                    </Pressable>
                )}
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
                                    {!esInactivo && (
                                        <Pressable onPress={() => onConfirmarEliminar(p.id)} style={styles.btnEliminarPeso}>
                                            <FontAwesome name="trash" size={16} color="#EF4444" />
                                        </Pressable>
                                    )}
                                </View>
                            </View>
                        );
                    })}
                </View>
            ) : (
                <Text style={styles.sinDatos}>Sin peso registrado</Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    seccion: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
        elevation: 0,
    },
    seccionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    seccionTitleRowMarginless: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    titleIcon: {
        marginRight: 8,
    },
    seccionTituloM: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    btnSeccionAdd: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#10B981',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        gap: 6,
    },
    btnSeccionAddText: {
        fontSize: 12,
        color: '#fff',
        fontWeight: '700',
    },
    pesoHistorial: {
        gap: 8,
    },
    pesoItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    pesoItemKg: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    pesoItemFecha: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    pesoItemRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    gdpBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 4,
    },
    gdpText: {
        fontSize: 11,
        fontWeight: '700',
    },
    btnEliminarPeso: {
        padding: 6,
    },
    sinDatos: {
        fontSize: 14,
        color: '#94A3B8',
        fontStyle: 'italic',
        textAlign: 'center',
        paddingVertical: 10,
    },
});
