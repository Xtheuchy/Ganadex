import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';

export default function Genealogia({ animal, onNavigateToProgenitor, onNavigateToCrias }) {
    return (
        <View style={styles.seccion}>
            <View style={styles.seccionTitleRow}>
                <FontAwesome name="sitemap" size={16} color="#10B981" style={styles.titleIcon} />
                <Text style={styles.seccionTituloText}>Genealogía</Text>
            </View>
            <View style={styles.genealogiaRow}>
                {/* Padre */}
                <Pressable
                    style={[styles.genealogiaCard, animal?.padre_id && styles.parentActivePadre]}
                    onPress={() => animal?.padre_id && onNavigateToProgenitor(animal.padre_id)}
                >
                    <FontAwesome name="mars" size={16} color="#3B82F6" />
                    <Text style={styles.genealogiaRol}>Padre</Text>
                    {animal?.padre_nombre ? (
                        <>
                            <Text style={styles.genealogiaNombre} numberOfLines={1}>{animal.padre_nombre}</Text>
                            {animal.padre_arete ? (
                                <Text style={styles.genealogiaArete}>#{animal.padre_arete}</Text>
                            ) : null}
                        </>
                    ) : (
                        <Text style={styles.sinDatos}>No registrado</Text>
                    )}
                </Pressable>

                {/* Animal */}
                <MaterialCommunityIcons name="cow" size={32} color="#334155" />

                {/* Madre */}
                <Pressable
                    style={[styles.genealogiaCard, animal?.madre_id && styles.parentActiveMadre]}
                    onPress={() => animal?.madre_id && onNavigateToProgenitor(animal.madre_id)}
                >
                    <FontAwesome name="venus" size={16} color="#EC4899" />
                    <Text style={styles.genealogiaRol}>Madre</Text>
                    {animal?.madre_nombre ? (
                        <>
                            <Text style={styles.genealogiaNombre} numberOfLines={1}>{animal.madre_nombre}</Text>
                            {animal.madre_arete ? (
                                <Text style={styles.genealogiaArete}>#{animal.madre_arete}</Text>
                            ) : null}
                        </>
                    ) : (
                        <Text style={styles.sinDatos}>No registrada</Text>
                    )}
                </Pressable>
            </View>

            {/* Botón para ver las crías (descendencia) */}
            <Pressable 
                style={[
                    styles.btnCrias,
                    (!animal?.total_crias || animal.total_crias === 0) && styles.btnCriasDisabled
                ]}
                disabled={!animal?.total_crias || animal.total_crias === 0}
                onPress={onNavigateToCrias}
            >
                <View style={styles.btnCriasContent}>
                    <MaterialCommunityIcons name="family-tree" size={16} color={(!animal?.total_crias || animal.total_crias === 0) ? '#94A3B8' : '#10B981'} />
                    <Text style={[
                        styles.btnCriasText,
                        (!animal?.total_crias || animal.total_crias === 0) && styles.btnCriasTextDisabled
                    ]}>
                        Ver Crías ({animal?.total_crias || 0})
                    </Text>
                </View>
                {animal?.total_crias > 0 && (
                    <FontAwesome name="chevron-right" size={12} color="#64748B" />
                )}
            </Pressable>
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
    genealogiaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
    genealogiaCard: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    parentActivePadre: {
        borderColor: '#3B82F6',
        borderWidth: 1,
    },
    parentActiveMadre: {
        borderColor: '#EC4899',
        borderWidth: 1,
    },
    genealogiaRol: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '700',
        textTransform: 'uppercase',
        marginTop: 4,
        marginBottom: 6,
    },
    genealogiaNombre: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#1E293B',
        textAlign: 'center',
    },
    genealogiaArete: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
        marginTop: 2,
    },
    sinDatos: {
        fontSize: 12,
        color: '#94A3B8',
        fontStyle: 'italic',
    },
    btnCrias: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F0FDF4',
        borderWidth: 1,
        borderColor: '#DCFCE7',
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 16,
        marginTop: 14,
    },
    btnCriasDisabled: {
        backgroundColor: '#F8FAFC',
        borderColor: '#E2E8F0',
    },
    btnCriasContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    btnCriasText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#166534',
    },
    btnCriasTextDisabled: {
        color: '#94A3B8',
        fontWeight: '600',
    },
});
