import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { formatFecha } from '../../utils/dateUtils';

export default function HistorialGestacion({
    animal,
    gestaciones,
    esInactivo,
    onOpenModalGestacion,
    onConfirmarEliminarGestacion,
    onActualizarEstadoGestacion,
    onOpenModalParto
}) {
    // Only females should render gestations, but the screen check is already done in FichaAnimal.jsx.
    // Let's implement the internal rendering logic.
    const activeGestation = gestaciones?.find(g => ['pendiente', 'confirmado'].includes(g.estado));
    const showNewGestationButton = !esInactivo && !activeGestation;

    return (
        <View style={styles.seccion}>
            <View style={styles.seccionHeader}>
                <View style={styles.seccionTitleRowMarginless}>
                    <MaterialCommunityIcons name="heart-plus" size={16} color="#10B981" style={styles.titleIcon} />
                    <Text style={styles.seccionTituloM}>Historial de Gestaciones</Text>
                </View>
                {showNewGestationButton && (
                    <Pressable style={[styles.btnSeccionAdd, { backgroundColor: '#3B82F6' }]} onPress={onOpenModalGestacion}>
                        <FontAwesome name="plus" size={12} color="#fff" />
                        <Text style={styles.btnSeccionAddText}>Registrar</Text>
                    </Pressable>
                )}
            </View>

            {gestaciones?.length > 0 ? (
                gestaciones.map((g) => {
                    let borderColor = '#94A3B8';
                    if (g.estado === 'pendiente') borderColor = '#FCD34D';
                    if (g.estado === 'confirmado') borderColor = '#F59E0B';
                    if (g.estado === 'finalizado') borderColor = '#10B981';
                    if (g.estado === 'rechazado') borderColor = '#EF4444';

                    return (
                        <View key={g.id} style={[styles.gestacionCard, { borderLeftColor: borderColor }]}>
                            <View style={styles.gestacionHeader}>
                                <Text style={styles.gestacionEstado}>
                                    Estado: <Text style={styles.estadoText}>{g.estado === 'pendiente' ? 'Por Confirmar' : g.estado}</Text>
                                </Text>
                                {!esInactivo && (
                                    <Pressable onPress={() => onConfirmarEliminarGestacion(g.id)} style={styles.btnEliminar}>
                                        <FontAwesome name="trash" size={16} color="#EF4444" />
                                    </Pressable>
                                )}
                            </View>
                            <Text style={styles.gestacionFecha}>
                                Inicio: {formatFecha(g.fecha_inicio)}
                            </Text>
                            <Text style={styles.gestacionFecha}>
                                Parto estimado: {formatFecha(g.fecha_estimada_parto)}
                            </Text>
                            <Text style={styles.gestacionFecha}>
                                Servicio: {g.tipo_servicio || 'Monta Natural'} {g.semental ? `(${g.semental})` : ''}
                            </Text>
                            {g.observaciones ? (
                                <Text style={styles.gestacionObs}>{g.observaciones}</Text>
                            ) : null}

                            {g.estado === 'pendiente' && !esInactivo && (
                                <View style={styles.accionesRow}>
                                    <Pressable
                                        style={[styles.btnAccion, { backgroundColor: '#EF4444' }]}
                                        onPress={() => onActualizarEstadoGestacion(g.id, 'rechazado')}
                                    >
                                        <FontAwesome name="times" size={14} color="#fff" />
                                        <Text style={styles.btnSeccionAddText}>Rechazar</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.btnAccion, { backgroundColor: '#10B981' }]}
                                        onPress={() => onActualizarEstadoGestacion(g.id, 'confirmado')}
                                    >
                                        <FontAwesome name="check" size={14} color="#fff" />
                                        <Text style={styles.btnSeccionAddText}>Confirmar</Text>
                                    </Pressable>
                                </View>
                            )}

                            {g.estado === 'confirmado' && (() => {
                                const hoy = new Date();
                                hoy.setHours(0, 0, 0, 0);
                                const fPartoEst = new Date(g.fecha_estimada_parto + 'T12:00:00');
                                fPartoEst.setHours(0, 0, 0, 0);
                                const diffDias = Math.ceil((fPartoEst - hoy) / (1000 * 60 * 60 * 24));
                                const puedeRegistrarParto = diffDias <= 7;

                                return (
                                    <View style={styles.partoAccionContainer}>
                                        {!puedeRegistrarParto && (
                                            <Text style={styles.esperaText}>
                                                Disponible en {Math.ceil(diffDias - 7)} días
                                            </Text>
                                        )}
                                        {!esInactivo && (
                                            <Pressable
                                                style={[
                                                    styles.btnSeccionAdd,
                                                    { backgroundColor: puedeRegistrarParto ? '#10B981' : '#94A3B8' }
                                                ]}
                                                disabled={!puedeRegistrarParto}
                                                onPress={() => onOpenModalParto(g.id)}
                                            >
                                                <MaterialCommunityIcons name="baby-carriage" size={16} color="#fff" />
                                                <Text style={styles.btnSeccionAddText}>Registrar Parto</Text>
                                            </Pressable>
                                        )}
                                    </View>
                                );
                            })()}
                        </View>
                    );
                })
            ) : (
                <Text style={styles.sinDatos}>Sin historial de gestaciones</Text>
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
    gestacionCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 12,
        borderLeftWidth: 5,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 10,
    },
    gestacionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    gestacionEstado: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#334155',
    },
    estadoText: {
        textTransform: 'capitalize',
    },
    btnEliminar: {
        padding: 4,
    },
    gestacionFecha: {
        fontSize: 13,
        color: '#475569',
        marginBottom: 2,
    },
    gestacionObs: {
        fontSize: 12,
        color: '#64748B',
        fontStyle: 'italic',
        marginTop: 6,
    },
    accionesRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 10,
        justifyContent: 'flex-end',
    },
    btnAccion: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 6,
        borderRadius: 10,
        gap: 6,
    },
    partoAccionContainer: {
        marginTop: 10,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 10,
    },
    esperaText: {
        fontSize: 11,
        color: '#64748B',
    },
    sinDatos: {
        fontSize: 14,
        color: '#94A3B8',
        fontStyle: 'italic',
        textAlign: 'center',
        paddingVertical: 10,
    },
});
