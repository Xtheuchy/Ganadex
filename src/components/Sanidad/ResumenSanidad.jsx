import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { TIPOS_SANIDAD } from '../../services/sanidadService';

const IconComponent = ({ family, name, size, color, style }) => {
    if (family === 'MaterialCommunityIcons') {
        return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
    }
    return <FontAwesome name={name} size={size} color={color} style={style} />;
};

export default function ResumenSanidad({ resumen, filtroTipo, onSelectFiltro }) {
    if (!resumen) return null;

    const CHIPS_FILTRO = [
        { 
            key: null, 
            label: 'Todos', 
            icon: 'medical-bag', 
            family: 'MaterialCommunityIcons', 
            color: '#0F766E', 
            bgActive: '#CCFBF1', 
            borderActive: '#0F766E', 
            textActive: '#115E59', 
            count: (resumen.vacunas + resumen.desparasitaciones + resumen.tratamientos + resumen.enfermedades) 
        },
        { 
            key: TIPOS_SANIDAD.VACUNA, 
            label: 'Vacunas', 
            icon: 'needle', 
            family: 'MaterialCommunityIcons', 
            color: '#3B82F6', 
            bgActive: '#DBEAFE', 
            borderActive: '#3B82F6', 
            textActive: '#1E3A8A', 
            count: resumen.vacunas 
        },
        { 
            key: TIPOS_SANIDAD.DESPARASITACION, 
            label: 'Desparasit.', 
            icon: 'bug', 
            family: 'FontAwesome', 
            color: '#8B5CF6', 
            bgActive: '#EDE9FE', 
            borderActive: '#8B5CF6', 
            textActive: '#4C1D95', 
            count: resumen.desparasitaciones 
        },
        { 
            key: TIPOS_SANIDAD.TRATAMIENTO, 
            label: 'Tratamientos', 
            icon: 'pill', 
            family: 'MaterialCommunityIcons', 
            color: '#F59E0B', 
            bgActive: '#FEF3C7', 
            borderActive: '#F59E0B', 
            textActive: '#78350F', 
            count: resumen.tratamientos 
        },
        { 
            key: TIPOS_SANIDAD.ENFERMEDAD, 
            label: 'Enfermedades', 
            icon: 'hospital-box-outline', 
            family: 'MaterialCommunityIcons', 
            color: '#EF4444', 
            bgActive: '#FEE2E2', 
            borderActive: '#EF4444', 
            textActive: '#7F1D1D', 
            count: resumen.enfermedades 
        }
    ];

    return (
        <View style={styles.resumenWrapper}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollResumen}
            >
                {CHIPS_FILTRO.map(chip => {
                    const isActive = filtroTipo === chip.key;
                    return (
                        <Pressable
                            key={chip.key ?? 'todos'}
                            style={[
                                styles.chipCard,
                                isActive ? {
                                    backgroundColor: chip.bgActive,
                                    borderColor: chip.borderActive,
                                    borderWidth: 1.5,
                                } : {
                                    backgroundColor: '#fff',
                                    borderColor: '#E2E8F0',
                                    borderWidth: 1,
                                }
                            ]}
                            onPress={() => onSelectFiltro(chip.key)}
                        >
                            <IconComponent
                                family={chip.family}
                                name={chip.icon}
                                size={16}
                                color={isActive ? chip.borderActive : '#64748B'}
                                style={styles.chipIcon}
                            />
                            <Text style={[
                                styles.chipLabel,
                                isActive ? { color: chip.textActive, fontWeight: '700' } : { color: '#475569' }
                            ]}>
                                {chip.label}
                            </Text>
                            <View style={[
                                styles.chipCountBg,
                                isActive ? { backgroundColor: chip.borderActive } : { backgroundColor: '#F1F5F9' }
                            ]}>
                                <Text style={[
                                    styles.chipCountText,
                                    isActive ? { color: '#fff', fontWeight: 'bold' } : { color: '#64748B' }
                                ]}>
                                    {chip.count}
                                </Text>
                            </View>
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    resumenWrapper: {
        marginBottom: 16,
        marginTop: 4,
    },
    scrollResumen: {
        paddingHorizontal: 20,
        gap: 8,
        paddingBottom: 4,
    },
    chipCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 0,
    },
    chipIcon: {
        marginRight: 6,
    },
    chipLabel: {
        fontSize: 13,
        fontWeight: '500',
        color: '#475569',
        marginRight: 6,
    },
    chipCountBg: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
        backgroundColor: '#F1F5F9',
        minWidth: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipCountText: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
    },
});
