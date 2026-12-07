import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { formatFecha } from '../../utils/dateUtils';

const TIPOS_EVENTO = [
    { key: 'vacuna', label: 'Vacuna', icon: 'needle', family: 'MaterialCommunityIcons', color: '#3B82F6' },
    { key: 'enfermedad', label: 'Enfermedad', icon: 'hospital-box-outline', family: 'MaterialCommunityIcons', color: '#EF4444' },
    { key: 'tratamiento', label: 'Tratamiento', icon: 'pill', family: 'MaterialCommunityIcons', color: '#F59E0B' },
    { key: 'parto', label: 'Parto', icon: 'heart-pulse', family: 'MaterialCommunityIcons', color: '#10B981' },
    { key: 'otro', label: 'Otro', icon: 'file-document-edit', family: 'MaterialCommunityIcons', color: '#64748B' },
];

const IconComponent = ({ family, name, size, color, style }) => {
    if (family === 'MaterialCommunityIcons') {
        return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
    }
    return <FontAwesome name={name} size={size} color={color} style={style} />;
};

export default function HistorialClinico({
    historial,
    limiteHistorial,
    setLimiteHistorial,
    esInactivo,
    onOpenModalEvento,
    onConfirmarEliminarEvento
}) {
    const totalEventos = historial?.length || 0;
    const itemsToShow = historial?.slice(0, limiteHistorial) || [];

    return (
        <View style={styles.seccion}>
            <View style={styles.seccionHeader}>
                <View style={styles.seccionTitleRowMarginless}>
                    <FontAwesome name="history" size={16} color="#10B981" style={styles.titleIcon} />
                    <Text style={styles.seccionTituloM}>Historial Clínico</Text>
                </View>
                {!esInactivo && (
                    <Pressable style={styles.btnSeccionAdd} onPress={onOpenModalEvento}>
                        <FontAwesome name="plus" size={12} color="#fff" />
                        <Text style={styles.btnSeccionAddText}>Evento</Text>
                    </Pressable>
                )}
            </View>

            {totalEventos > 0 ? (
                <>
                    {itemsToShow.map((h) => {
                        const conf = TIPOS_EVENTO.find(x => x.key === h.tipo_evento) || TIPOS_EVENTO[4];
                        return (
                            <View key={h.id} style={[styles.eventoCard, { borderLeftColor: conf.color }]}>
                                <View style={styles.cardIconBox}>
                                    <IconComponent family={conf.family} name={conf.icon} size={20} color={conf.color} />
                                </View>
                                <View style={styles.cardInfo}>
                                    <View style={styles.cardHeader}>
                                        <Text style={[styles.eventoTipo, { color: conf.color }]}>{conf.label}</Text>
                                        <Text style={styles.eventoFecha}>{formatFecha(h.fecha)}</Text>
                                    </View>
                                    <Text style={styles.eventoDesc}>{h.descripcion}</Text>
                                </View>
                                {!esInactivo && h.tipo_evento !== 'parto' && h.tipo_evento !== 'tratamiento' && (
                                    <Pressable onPress={() => onConfirmarEliminarEvento(h.id)} style={styles.btnEliminar}>
                                        <FontAwesome name="trash" size={16} color="#EF4444" />
                                    </Pressable>
                                )}
                            </View>
                        );
                    })}

                    {/* Botones ver más/menos */}
                    <View style={styles.verMasRow}>
                        {limiteHistorial < totalEventos && (
                            <Pressable style={styles.btnVerMas} onPress={() => setLimiteHistorial(prev => prev + 5)}>
                                <Text style={styles.btnVerMasText}>Ver más historial</Text>
                            </Pressable>
                        )}
                        {limiteHistorial > 5 && (
                            <Pressable style={styles.btnVerMas} onPress={() => setLimiteHistorial(5)}>
                                <Text style={styles.btnVerMasText}>Ver menos</Text>
                            </Pressable>
                        )}
                    </View>
                </>
            ) : (
                <Text style={styles.sinDatos}>Sin historial registrado</Text>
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
    eventoCard: {
        flexDirection: 'row',
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 12,
        marginBottom: 10,
        alignItems: 'center',
        borderLeftWidth: 5,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        gap: 12,
    },
    cardIconBox: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    cardInfo: {
        flex: 1,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    eventoTipo: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    eventoFecha: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '600',
    },
    eventoDesc: {
        fontSize: 13,
        color: '#475569',
        lineHeight: 18,
    },
    btnEliminar: {
        padding: 6,
    },
    verMasRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 16,
        marginTop: 6,
    },
    btnVerMas: {
        paddingVertical: 6,
        paddingHorizontal: 12,
    },
    btnVerMasText: {
        fontSize: 13,
        color: '#3B82F6',
        fontWeight: '700',
        textAlign: 'center',
    },
    sinDatos: {
        fontSize: 14,
        color: '#94A3B8',
        fontStyle: 'italic',
        textAlign: 'center',
        paddingVertical: 10,
    },
});
