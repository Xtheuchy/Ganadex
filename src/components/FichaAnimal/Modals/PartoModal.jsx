import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, Modal, StyleSheet, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { obtenerFechaLocal, formatFecha, parseFecha } from '../../../utils/dateUtils';

export default function PartoModal({ visible, gestacionId, onClose, onSave, madreRaza }) {
    const insets = useSafeAreaInsets();
    const [fechaParto, setFechaParto] = useState(obtenerFechaLocal());
    const [genero, setGenero] = useState('macho');
    const [nombre, setNombre] = useState('');
    const [arete, setArete] = useState('');
    const [raza, setRaza] = useState('');

    const [showDatePicker, setShowDatePicker] = useState(false);
    const [fechaTemp, setFechaTemp] = useState(new Date());

    useEffect(() => {
        if (visible) {
            setFechaParto(obtenerFechaLocal());
            setGenero('macho');
            setNombre('');
            setArete('');
            setRaza(madreRaza || '');
        }
    }, [visible, madreRaza]);

    const handleSave = () => {
        onSave(gestacionId, { fechaParto, genero, nombre, arete, raza });
    };

    const handleDateChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
            if (event.type === 'set' && selectedDate) {
                setFechaParto(obtenerFechaLocal(selectedDate));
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
                            <Text style={styles.modalTitulo}>Registrar Parto y Nueva Cría</Text>
                            <Pressable onPress={onClose} style={styles.btnClose}>
                                <FontAwesome name="times" size={20} color="#64748B" />
                            </Pressable>
                        </View>
                        <View style={styles.modalBody}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Fecha de Parto</Text>
                                <Pressable
                                    style={styles.inputBtn}
                                    onPress={() => {
                                        setFechaTemp(parseFecha(fechaParto));
                                        setShowDatePicker(true);
                                    }}
                                >
                                    <Text style={styles.inputBtnText}>{formatFecha(fechaParto)}</Text>
                                    <FontAwesome name="calendar" size={16} color="#64748B" />
                                </Pressable>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Género de la Cría</Text>
                                <View style={styles.tabSelector}>
                                    <Pressable
                                        style={[styles.tabSelectorBtn, genero === 'macho' && styles.tabSelectorBtnAct]}
                                        onPress={() => setGenero('macho')}
                                    >
                                        <Text style={[styles.tabSelectorBtnText, genero === 'macho' && styles.tabSelectorBtnTextAct]}>
                                            Macho (Toro)
                                        </Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.tabSelectorBtn, genero === 'hembra' && styles.tabSelectorBtnAct]}
                                        onPress={() => setGenero('hembra')}
                                    >
                                        <Text style={[styles.tabSelectorBtnText, genero === 'hembra' && styles.tabSelectorBtnTextAct]}>
                                            Hembra (Ternera)
                                        </Text>
                                    </Pressable>
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre de la Cría</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej. Lucero, Trueno"
                                    value={nombre}
                                    onChangeText={setNombre}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Número de Arete de la Cría</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej. AR-908"
                                    value={arete}
                                    onChangeText={setArete}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Raza de la Cría</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej. Holstein, Brown Swiss"
                                    value={raza}
                                    onChangeText={setRaza}
                                />
                            </View>

                            <Pressable style={[styles.btnGuardar, { backgroundColor: '#10B981' }]} onPress={handleSave}>
                                <Text style={styles.btnGuardarText}>Registrar Nacimiento</Text>
                            </Pressable>
                        </View>
                    </ScrollView>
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
                                            setFechaParto(obtenerFechaLocal(fechaTemp));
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
                        value={new Date(fechaParto + 'T12:00:00')}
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
    tabSelector: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        borderRadius: 12,
        padding: 4,
        marginBottom: 10,
    },
    tabSelectorBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    tabSelectorBtnAct: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 0,
    },
    tabSelectorBtnText: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '600',
    },
    tabSelectorBtnTextAct: {
        color: '#1E293B',
        fontWeight: '700',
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
