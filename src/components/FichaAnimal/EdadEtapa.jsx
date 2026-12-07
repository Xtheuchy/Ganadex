import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { formatFecha } from '../../utils/dateUtils';

const IconComponent = ({ family, name, size, color, style }) => {
    if (family === 'MaterialCommunityIcons') {
        return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
    }
    return <FontAwesome name={name} size={size} color={color} style={style} />;
};

export default function EdadEtapa({ animal, meses, etapa, etapaColor, etapaIcono, etapaFamilia, edadTexto }) {
    return (
        <View style={styles.seccion}>
            <View style={styles.seccionTitleRow}>
                <FontAwesome name="calendar" size={16} color="#10B981" style={styles.titleIcon} />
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
    seccionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
    },
    titleIcon: {
        marginRight: 8,
    },
    seccionTituloText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    etapaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    etapaChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        marginRight: 16,
        gap: 6,
    },
    etapaLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        textTransform: 'capitalize',
    },
    edadInfo: {
        flex: 1,
    },
    edadTexto: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 2,
    },
    fechaNac: {
        fontSize: 13,
        color: '#64748B',
    },
    etapaBarBg: {
        height: 8,
        backgroundColor: '#F1F5F9',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 6,
    },
    etapaBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    etapaBarLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 2,
    },
    etapaBarLabel: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '600',
    },
});
