import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { formatFecha, obtenerFechaLocal } from '../../utils/dateUtils';

export default function HistorialTratamientos({
    tratamientos,
    limiteTratamientos,
    setLimiteTratamientos,
    esInactivo,
    onOpenModalTratamiento,
    onSelectTratamiento
}) {
    const totalTratamientos = tratamientos?.length || 0;
    const itemsToShow = tratamientos?.slice(0, limiteTratamientos) || [];

    return (
        <View style={styles.seccion}>
            <View style={styles.seccionHeader}>
                <View style={styles.seccionTitleRowMarginless}>
                    <FontAwesome name="stethoscope" size={16} color="#F59E0B" style={styles.titleIcon} />
                    <Text style={styles.seccionTituloM}>Tratamientos</Text>
                </View>
                {!esInactivo && (
                    <Pressable style={[styles.btnSeccionAdd, { backgroundColor: '#F59E0B' }]} onPress={onOpenModalTratamiento}>
                        <FontAwesome name="plus" size={12} color="#fff" />
                        <Text style={styles.btnSeccionAddText}>Agendar</Text>
                    </Pressable>
                )}
            </View>

            {totalTratamientos > 0 ? (
                <>
                    {itemsToShow.map((t) => {
                        const completadas = t.dosis_lista ? t.dosis_lista.filter(d => d.estado === 'completado').length : 0;
                        const total = t.dosis_lista ? t.dosis_lista.length : 0;
                        const progress = total > 0 ? completadas / total : 0;

                        let proximaDosisStr = 'Finalizado';
                        if (t.estado === 'activo') {
                            const hoy = obtenerFechaLocal();
                            const proxima = t.dosis_lista?.find(d => d.estado === 'pendiente');
                            if (proxima) {
                                if (proxima.fecha_programada === hoy) {
                                    proximaDosisStr = 'Hoy';
                                } else if (proxima.fecha_programada < hoy) {
                                    proximaDosisStr = `Atrasada (${formatFecha(proxima.fecha_programada)})`;
                                } else {
                                    proximaDosisStr = formatFecha(proxima.fecha_programada);
                                }
                            } else {
                                    proximaDosisStr = 'Ninguna';
                            }
                        } else if (t.estado === 'cancelado') {
                            proximaDosisStr = 'Suspendido';
                        }

                        return (
                            <Pressable
                                key={t.id}
                                style={[
                                    styles.eventoCard,
                                    { borderLeftColor: t.estado === 'activo' ? '#F59E0B' : t.estado === 'finalizado' ? '#10B981' : '#94A3B8' }
                                ]}
                                onPress={() => onSelectTratamiento(t)}
                            >
                                <View style={styles.cardHeader}>
                                    <Text style={[styles.eventoTipo, { color: t.estado === 'activo' ? '#1E293B' : '#94A3B8' }]} numberOfLines={1}>
                                        {t.medicamento}
                                    </Text>
                                    <View style={[
                                        styles.estadoBadgeT,
                                        t.estado === 'activo' ? { backgroundColor: '#F59E0B20' } : t.estado === 'finalizado' ? { backgroundColor: '#10B98120' } : { backgroundColor: '#E2E8F0' }
                                    ]}>
                                        <Text style={[
                                            styles.estadoBadgeTText,
                                            t.estado === 'activo' ? { color: '#F59E0B' } : t.estado === 'finalizado' ? { color: '#10B981' } : { color: '#64748B' }
                                        ]}>
                                            {t.estado.toUpperCase()}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.eventoDesc}>{t.enfermedad || 'Tratamiento rutinario'} • Dosis: {t.dosis || 'N/A'}</Text>
                                <Text style={styles.eventoFecha}>{formatFecha(t.fecha_inicio)} al {formatFecha(t.fecha_final)}</Text>

                                <View style={styles.progresoContainer}>
                                    <View style={styles.progresoTextoRow}>
                                        <Text style={styles.progresoTexto}>
                                            Progreso: {completadas} de {total} dosis
                                        </Text>
                                        <Text style={[
                                            styles.proximaDosisTexto,
                                            { color: proximaDosisStr === 'Hoy' || proximaDosisStr.startsWith('Atrasada') ? '#EF4444' : '#64748B' }
                                        ]}>
                                            Siguiente: {proximaDosisStr}
                                        </Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View style={[
                                            styles.progressBarFill,
                                            {
                                                width: `${progress * 100}%`,
                                                backgroundColor: t.estado === 'activo' ? '#F59E0B' : t.estado === 'finalizado' ? '#10B981' : '#94A3B8'
                                            }
                                        ]} />
                                    </View>
                                </View>
                            </Pressable>
                        );
                    })}

                    {/* Botones de ver más/menos */}
                    <View style={styles.verMasRow}>
                        {limiteTratamientos < totalTratamientos && (
                            <Pressable style={styles.btnVerMas} onPress={() => setLimiteTratamientos(prev => prev + 5)}>
                                <Text style={styles.btnVerMasText}>Ver más tratamientos</Text>
                            </Pressable>
                        )}
                        {limiteTratamientos > 3 && (
                            <Pressable style={styles.btnVerMas} onPress={() => setLimiteTratamientos(3)}>
                                <Text style={styles.btnVerMasText}>Ver menos</Text>
                            </Pressable>
                        )}
                    </View>
                </>
            ) : (
                <Text style={styles.sinDatos}>Sin tratamientos registrados</Text>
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
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 12,
        borderLeftWidth: 5,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 10,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    eventoTipo: {
        fontSize: 15,
        fontWeight: 'bold',
        flex: 1,
        marginRight: 8,
    },
    estadoBadgeT: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    estadoBadgeTText: {
        fontSize: 10,
        fontWeight: '800',
    },
    eventoDesc: {
        fontSize: 13,
        color: '#475569',
        marginBottom: 2,
    },
    eventoFecha: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500',
    },
    progresoContainer: {
        marginTop: 10,
    },
    progresoTextoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    progresoTexto: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
    },
    proximaDosisTexto: {
        fontSize: 11,
        fontWeight: '700',
    },
    progressBarBg: {
        height: 6,
        backgroundColor: '#E2E8F0',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 3,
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
