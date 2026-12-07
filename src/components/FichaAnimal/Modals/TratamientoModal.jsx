import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, Modal, StyleSheet, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { obtenerFechaLocal, formatFecha, parseFecha } from '../../../utils/dateUtils';

export default function TratamientoModal({ visible, onClose, onSave }) {
    const insets = useSafeAreaInsets();
    const [enfermedad, setEnfermedad] = useState('');
    const [medicamento, setMedicamento] = useState('');
    const [dosis, setDosis] = useState('');
    const [intervalo, setIntervalo] = useState('1');
    const [fechaInicio, setFechaInicio] = useState(obtenerFechaLocal());
    const [fechaFinal, setFechaFinal] = useState(obtenerFechaLocal());

    // DatePicker controls
    const [showDatePicker, setShowDatePicker] = useState(''); // '', 'inicio', 'final'
    const [fechaTemp, setFechaTemp] = useState(new Date());

    useEffect(() => {
        if (visible) {
            setEnfermedad('');
            setMedicamento('');
            setDosis('');
            setIntervalo('1');
            setFechaInicio(obtenerFechaLocal());
            setFechaFinal(obtenerFechaLocal());
        }
    }, [visible]);

    const handleSave = () => {
        onSave({ enfermedad, medicamento, dosis, intervalo, fechaInicio, fechaFinal });
    };

    const handleDateChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            const current = showDatePicker;
            setShowDatePicker('');
            if (event.type === 'set' && selectedDate) {
                const dateStr = obtenerFechaLocal(selectedDate);
                if (current === 'inicio') setFechaInicio(dateStr);
                if (current === 'final') setFechaFinal(dateStr);
            }
        } else {
            if (selectedDate) setFechaTemp(selectedDate);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalBg}>
                <View style={[styles.modalCont, { paddingBottom: 24 + insets.bottom }]}>
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitulo}>Agendar Tratamiento</Text>
                            <Pressable onPress={onClose} style={styles.btnClose}>
                                <FontAwesome name="times" size={20} color="#64748B" />
                            </Pressable>
                        </View>
                        <View style={styles.modalBody}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Motivo o Enfermedad</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej. Mastitis, Fiebre, etc."
                                    value={enfermedad}
                                    onChangeText={setEnfermedad}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Medicamento</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej. Penicilina, antiparasitario"
                                    value={medicamento}
                                    onChangeText={setMedicamento}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Dosis por aplicación</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej. 10 ml, 2 tabletas"
                                    value={dosis}
                                    onChangeText={setDosis}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Frecuencia de aplicación *</Text>
                                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 10 }}>
                                    <Pressable
                                        style={[styles.freqBtn, intervalo === '1' && styles.freqBtnActivo]}
                                        onPress={() => setIntervalo('1')}
                                    >
                                        <Text style={[styles.freqBtnText, intervalo === '1' && { color: '#fff' }]}>Diario</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.freqBtn, intervalo === '2' && styles.freqBtnActivo]}
                                        onPress={() => setIntervalo('2')}
                                    >
                                        <Text style={[styles.freqBtnText, intervalo === '2' && { color: '#fff' }]}>Cada 2 días</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.freqBtn, (intervalo !== '1' && intervalo !== '2') && styles.freqBtnActivo]}
                                        onPress={() => setIntervalo('3')}
                                    >
                                        <Text style={[styles.freqBtnText, (intervalo !== '1' && intervalo !== '2') && { color: '#fff' }]}>Personalizado</Text>
                                    </Pressable>
                                </View>
                            </View>

                            {(intervalo !== '1' && intervalo !== '2') && (
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Repetir cada (días) *</Text>
                                    <TextInput
                                        style={styles.input}
                                        keyboardType="numeric"
                                        placeholder="Ej. 10"
                                        placeholderTextColor="#94A3B8"
                                        value={intervalo}
                                        onChangeText={val => setIntervalo(val.replace(/[^0-9]/g, ''))}
                                    />
                                </View>
                            )}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Fecha Inicio</Text>
                                <Pressable
                                    style={styles.inputBtn}
                                    onPress={() => {
                                        setFechaTemp(parseFecha(fechaInicio));
                                        setShowDatePicker('inicio');
                                    }}
                                >
                                    <Text style={styles.inputBtnText}>{formatFecha(fechaInicio)}</Text>
                                    <FontAwesome name="calendar" size={16} color="#64748B" />
                                </Pressable>
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Fecha Final</Text>
                                <Pressable
                                    style={styles.inputBtn}
                                    onPress={() => {
                                        setFechaTemp(parseFecha(fechaFinal));
                                        setShowDatePicker('final');
                                    }}
                                >
                                    <Text style={styles.inputBtnText}>{formatFecha(fechaFinal)}</Text>
                                    <FontAwesome name="calendar" size={16} color="#64748B" />
                                </Pressable>
                            </View>
                            <Pressable style={[styles.btnGuardar, { backgroundColor: '#F59E0B' }]} onPress={handleSave}>
                                <Text style={styles.btnGuardarText}>Agendar Tratamiento</Text>
                            </Pressable>
                        </View>
                    </ScrollView>
                </View>
            </View>

            {/* Date Picker para iOS / Android */}
            {showDatePicker !== '' && (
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
                                        onPress={() => setShowDatePicker('')}
                                    >
                                        <Text style={styles.btnPickerText}>Cancelar</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.btnPicker, { backgroundColor: '#10B981' }]}
                                        onPress={() => {
                                            const formatted = obtenerFechaLocal(fechaTemp);
                                            if (showDatePicker === 'inicio') setFechaInicio(formatted);
                                            if (showDatePicker === 'final') setFechaFinal(formatted);
                                            setShowDatePicker('');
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
                        value={new Date((showDatePicker === 'inicio' ? fechaInicio : fechaFinal) + 'T12:00:00')}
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
    scrollContainer: {
        paddingBottom: 24,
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
    freqBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        alignItems: 'center',
    },
    freqBtnActivo: {
        backgroundColor: '#F59E0B',
        borderColor: '#F59E0B',
    },
    freqBtnText: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '600',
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
