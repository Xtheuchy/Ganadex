import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, Modal, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { obtenerFechaLocal, formatFecha, parseFecha } from '../../../utils/dateUtils';

export default function PesoModal({ visible, onClose, onSave }) {
    const insets = useSafeAreaInsets();
    const [peso, setPeso] = useState('');
    const [fecha, setFecha] = useState(obtenerFechaLocal());
    const [obs, setObs] = useState('');

    const [showDatePicker, setShowDatePicker] = useState(false);
    const [fechaTemp, setFechaTemp] = useState(new Date());

    useEffect(() => {
        if (visible) {
            setPeso('');
            setFecha(obtenerFechaLocal());
            setObs('');
        }
    }, [visible]);

    const handleSave = () => {
        onSave({ peso, fecha, obs });
    };

    const handleDateChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
            if (event.type === 'set' && selectedDate) {
                setFecha(obtenerFechaLocal(selectedDate));
            }
        } else {
            if (selectedDate) setFechaTemp(selectedDate);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalBg}>
                <View style={[styles.modalCont, { paddingBottom: 24 + insets.bottom }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitulo}>Registrar Peso</Text>
                        <Pressable onPress={onClose} style={styles.btnClose}>
                            <FontAwesome name="times" size={20} color="#64748B" />
                        </Pressable>
                    </View>
                    <View style={styles.modalBody}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Peso en Kg</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Ej. 350"
                                keyboardType="numeric"
                                value={peso}
                                onChangeText={setPeso}
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Fecha de Pesaje</Text>
                            <Pressable
                                style={styles.inputBtn}
                                onPress={() => {
                                    setFechaTemp(parseFecha(fecha));
                                    setShowDatePicker(true);
                                }}
                            >
                                <Text style={styles.inputBtnText}>{formatFecha(fecha)}</Text>
                                <FontAwesome name="calendar" size={16} color="#64748B" />
                            </Pressable>
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Observaciones</Text>
                            <TextInput
                                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                                placeholder="Ej. Buena condición corporal"
                                multiline={true}
                                value={obs}
                                onChangeText={setObs}
                            />
                        </View>
                        <Pressable style={styles.btnGuardar} onPress={handleSave}>
                            <Text style={styles.btnGuardarText}>Guardar Registro</Text>
                        </Pressable>
                    </View>
                </View>
            </View>

            {/* Date Picker para iOS / Android */}
            {showDatePicker && (
                Platform.OS === 'ios' ? (
                    <Modal visible={true} transparent={true} animationType="fade">
                        <View style={styles.pickerModalBg}>
                            <View style={styles.pickerModalCont}>
                                <DateTimePicker
                                    value={fechaTemp}
                                    mode="date"
                                    display="spinner"
                                    onChange={handleDateChange}
                                />
                                <View style={styles.pickerAcciones}>
                                    <Pressable
                                        style={[styles.btnPicker, { backgroundColor: '#EF4444' }]}
                                        onPress={() => setShowDatePicker(false)}
                                    >
                                        <Text style={styles.btnPickerText}>Cancelar</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.btnPicker, { backgroundColor: '#10B981' }]}
                                        onPress={() => {
                                            setFecha(obtenerFechaLocal(fechaTemp));
                                            setShowDatePicker(false);
                                        }}
                                    >
                                        <Text style={styles.btnPickerText}>Confirmar</Text>
                                    </Pressable>
                                </View>
                            </View>
                        </View>
                    </Modal>
                ) : (
                    <DateTimePicker
                        value={new Date(fecha + 'T12:00:00')}
                        mode="date"
                        display="default"
                        onChange={handleDateChange}
                    />
                )
            )}
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalBg: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalCont: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 24,
        maxHeight: '85%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitulo: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    btnClose: {
        padding: 4,
    },
    modalBody: {
        gap: 16,
    },
    inputGroup: {
        marginBottom: 2,
    },
    label: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 6,
    },
    input: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: '#1E293B',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    inputBtn: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    inputBtnText: {
        fontSize: 15,
        color: '#1E293B',
    },
    btnGuardar: {
        backgroundColor: '#10B981',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 10,
        shadowColor: '#10B981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 0,
    },
    btnGuardarText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    // Picker iOS
    pickerModalBg: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pickerModalCont: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 20,
        width: 320,
    },
    pickerAcciones: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    btnPicker: {
        flex: 1,
        padding: 12,
        borderRadius: 10,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    btnPickerText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
});
