import React from 'react';
import { View, Text, Pressable, Modal, StyleSheet, ScrollView, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { formatFecha, obtenerFechaLocal } from '../../utils/dateUtils';

const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

export default function TratamientoDetalleModal({
    visible,
    onClose,
    selectedTratamiento,
    esInactivo,
    animalInfo,
    onMarcarDosisCompletada,
    onCancelarTratamiento,
    onEliminarTratamiento,
    onNavigateToAnimal
}) {
    const insets = useSafeAreaInsets();
    if (!selectedTratamiento) return null;

    const handleAnimalPress = () => {
        if (onNavigateToAnimal && animalInfo) {
            onNavigateToAnimal(animalInfo);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlayT}>
                <View style={[styles.modalContentT, { paddingBottom: 20 + insets.bottom }]}>
                    <View style={styles.modalHeaderT}>
                        <Text style={styles.modalTitleT}>Detalle del Tratamiento</Text>
                        <Pressable onPress={onClose} style={styles.btnCloseT}>
                            <FontAwesome name="times" size={20} color="#64748B" />
                        </Pressable>
                    </View>
                    
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
                        <Pressable 
                            style={({ pressed }) => [
                                styles.detailAnimalRowT,
                                onNavigateToAnimal && pressed && { backgroundColor: '#F1F5F9' }
                            ]}
                            disabled={!onNavigateToAnimal}
                            onPress={handleAnimalPress}
                        >
                            <Image 
                                source={{ uri: animalInfo?.imagen || IMAGEN_DEFAULT }} 
                                style={styles.detailAnimalFotoT} 
                            />
                            <View style={{ flex: 1 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <Text style={styles.detailAnimalNombreT}>{animalInfo?.nombre || 'Animal'}</Text>
                                    {onNavigateToAnimal && (
                                        <FontAwesome name="external-link" size={12} color="#10B981" />
                                    )}
                                </View>
                                {animalInfo?.arete && (
                                    <Text style={styles.detailAnimalAreteT}>Arete: #{animalInfo.arete}</Text>
                                )}
                            </View>
                            <View style={[
                                styles.estadoBadgeTModal,
                                selectedTratamiento.estado === 'activo' ? { backgroundColor: '#F59E0B20' } : selectedTratamiento.estado === 'finalizado' ? { backgroundColor: '#10B98120' } : { backgroundColor: '#E2E8F0' }
                            ]}>
                                <Text style={[
                                    styles.estadoBadgeTModalText,
                                    selectedTratamiento.estado === 'activo' ? { color: '#F59E0B' } : selectedTratamiento.estado === 'finalizado' ? { color: '#10B981' } : { color: '#64748B' }
                                ]}>
                                    {selectedTratamiento.estado.toUpperCase()}
                                </Text>
                            </View>
                        </Pressable>

                        <View style={styles.detailMedInfoT}>
                            <Text style={styles.detailMedTitleT}>{selectedTratamiento.medicamento}</Text>
                            <Text style={styles.detailEnfermedadT}>Motivo: {selectedTratamiento.enfermedad}</Text>
                            <Text style={styles.detailDosisT}>Dosis: {selectedTratamiento.dosis}</Text>
                            <Text style={styles.detailFrecuenciaT}>Frecuencia: Cada {selectedTratamiento.intervalo} día(s)</Text>
                            <Text style={styles.detailFechasT}>Período: {formatFecha(selectedTratamiento.fecha_inicio)} al {formatFecha(selectedTratamiento.fecha_final)}</Text>
                        </View>

                        <Text style={styles.timelineTitleT}>Cronología de Aplicaciones</Text>
                        <View style={styles.timelineContainerT}>
                            {selectedTratamiento.dosis_lista?.map((dose, idx) => {
                                const isCompleted = dose.estado === 'completado';
                                const isOmitted = dose.estado === 'omitido';
                                const isPending = dose.estado === 'pendiente';

                                let statusColor = '#CBD5E1';
                                let statusIcon = 'circle-outline';
                                if (isCompleted) {
                                    statusColor = '#10B981';
                                    statusIcon = 'check-circle';
                                } else if (isOmitted) {
                                    statusColor = '#EF4444';
                                    statusIcon = 'close-circle';
                                } else if (isPending) {
                                    statusColor = '#F59E0B';
                                    statusIcon = 'clock-outline';
                                }

                                return (
                                    <View key={dose.id} style={styles.timelineItemT}>
                                        <View style={styles.timelineLeftT}>
                                            <MaterialCommunityIcons name={statusIcon} size={22} color={statusColor} />
                                            {idx < selectedTratamiento.dosis_lista.length - 1 && (
                                                <View style={[styles.timelineLineT, { backgroundColor: isCompleted ? '#10B981' : '#E2E8F0' }]} />
                                            )}
                                        </View>
                                        <View style={styles.timelineContentT}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.timelineDoseNumT}>Dosis #{idx + 1}</Text>
                                                <Text style={styles.timelineDoseDateT}>Programada: {formatFecha(dose.fecha_programada)}</Text>
                                                {isCompleted && (
                                                    <Text style={styles.timelineDoseAppliedT}>Aplicada: {formatFecha(dose.fecha_aplicacion)}</Text>
                                                )}
                                            </View>

                                            {isPending && selectedTratamiento.estado === 'activo' && !esInactivo && dose.fecha_programada <= obtenerFechaLocal() && (
                                                <Pressable
                                                    style={styles.timelineBtnAplicarT}
                                                    onPress={() => onMarcarDosisCompletada(dose.id, dose.fecha_programada)}
                                                >
                                                    <Text style={styles.timelineBtnAplicarTextT}>Aplicar</Text>
                                                </Pressable>
                                            )}
                                        </View>
                                    </View>
                                );
                            })}
                        </View>

                        {selectedTratamiento.estado === 'activo' && !esInactivo && (
                            <Pressable 
                                style={styles.btnCancelarTratamiento} 
                                onPress={() => onCancelarTratamiento(selectedTratamiento.id)}
                            >
                                <FontAwesome name="ban" size={16} color="#fff" />
                                <Text style={styles.btnCancelarTratamientoText}>Suspender Tratamiento</Text>
                            </Pressable>
                        )}

                        {selectedTratamiento.estado === 'cancelado' && !esInactivo && onEliminarTratamiento && (
                            <Pressable 
                                style={styles.btnEliminarTratamiento} 
                                onPress={() => onEliminarTratamiento(selectedTratamiento.id)}
                            >
                                <FontAwesome name="trash" size={16} color="#fff" />
                                <Text style={styles.btnEliminarTratamientoText}>Eliminar Tratamiento</Text>
                            </Pressable>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlayT: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContentT: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 20,
        maxHeight: '85%',
    },
    modalHeaderT: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    modalTitleT: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    btnCloseT: {
        padding: 4,
    },
    scrollContainer: {
        paddingVertical: 15,
        paddingBottom: 40,
    },
    detailAnimalRowT: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        marginBottom: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    detailAnimalFotoT: {
        width: 50,
        height: 50,
        borderRadius: 10,
        backgroundColor: '#E2E8F0',
    },
    detailAnimalNombreT: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    detailAnimalAreteT: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 2,
    },
    estadoBadgeTModal: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    estadoBadgeTModalText: {
        fontSize: 11,
        fontWeight: '800',
    },
    detailMedInfoT: {
        backgroundColor: '#FFFBEB',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#FDE68A',
        marginBottom: 20,
    },
    detailMedTitleT: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#92400E',
        marginBottom: 6,
    },
    detailEnfermedadT: {
        fontSize: 14,
        color: '#B45309',
        marginBottom: 2,
    },
    detailDosisT: {
        fontSize: 14,
        color: '#B45309',
        marginBottom: 2,
    },
    detailFrecuenciaT: {
        fontSize: 14,
        color: '#B45309',
        marginBottom: 2,
    },
    detailFechasT: {
        fontSize: 13,
        color: '#B45309',
        fontWeight: '500',
        marginTop: 4,
    },
    timelineTitleT: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 12,
    },
    timelineContainerT: {
        paddingLeft: 4,
        marginBottom: 20,
    },
    timelineItemT: {
        flexDirection: 'row',
        gap: 12,
        minHeight: 60,
    },
    timelineLeftT: {
        alignItems: 'center',
    },
    timelineLineT: {
        width: 2,
        flex: 1,
        marginVertical: 4,
    },
    timelineContentT: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        paddingBottom: 12,
        marginBottom: 4,
    },
    timelineDoseNumT: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    timelineDoseDateT: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    timelineDoseAppliedT: {
        fontSize: 12,
        color: '#10B981',
        fontWeight: '600',
        marginTop: 2,
    },
    timelineBtnAplicarT: {
        backgroundColor: '#10B981',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
    },
    timelineBtnAplicarTextT: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 12,
    },
    btnCancelarTratamiento: {
        backgroundColor: '#EF4444',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 14,
        borderRadius: 12,
        gap: 8,
        marginTop: 10,
    },
    btnCancelarTratamientoText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 15,
    },
    btnEliminarTratamiento: {
        backgroundColor: '#DC2626',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 14,
        borderRadius: 12,
        gap: 8,
        marginTop: 10,
    },
    btnEliminarTratamientoText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 15,
    },
});
