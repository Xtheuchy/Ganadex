import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, Modal, StyleSheet, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { obtenerFechaLocal, formatFecha, parseFecha } from '../../../utils/dateUtils';

export default function GestacionModal({ visible, onClose, onSave, machosDisponibles }) {
    const insets = useSafeAreaInsets();
    const [tipoServicio, setTipoServicio] = useState('Monta Natural');
    const [fechaInicio, setFechaInicio] = useState(obtenerFechaLocal());
    const [obs, setObs] = useState('');
    
    const [semental, setSemental] = useState('');
    const [padreId, setPadreId] = useState(null);

    // Inner search and pagination for internal males
    const [busquedaSemental, setBusquedaSemental] = useState('');
    const [paginaMacho, setPaginaMacho] = useState(0);

    const [showDatePicker, setShowDatePicker] = useState(false);
    const [fechaTemp, setFechaTemp] = useState(new Date());

    useEffect(() => {
        if (visible) {
            setTipoServicio('Monta Natural');
            setFechaInicio(obtenerFechaLocal());
            setObs('');
            setSemental('');
            setPadreId(null);
            setBusquedaSemental('');
            setPaginaMacho(0);
        }
    }, [visible]);

    const handleSave = () => {
        onSave({ tipoServicio, fechaInicio, obs, semental, padre_id: padreId });
    };

    const handleDateChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
            if (event.type === 'set' && selectedDate) {
                setFechaInicio(obtenerFechaLocal(selectedDate));
            }
        } else {
            if (selectedDate) setFechaTemp(selectedDate);
        }
    };

    // Filter and paginate internal males
    const machosFiltrados = busquedaSemental.trim()
        ? (machosDisponibles || []).filter(m =>
            m.nombre.toLowerCase().includes(busquedaSemental.toLowerCase()) ||
            (m.arete && m.arete.toLowerCase().includes(busquedaSemental.toLowerCase()))
        )
        : (machosDisponibles || []);

    const PAGE_SIZE = 3;
    const totalPaginas = Math.ceil(machosFiltrados.length / PAGE_SIZE);
    const machosPagina = machosFiltrados.slice(paginaMacho * PAGE_SIZE, paginaMacho * PAGE_SIZE + PAGE_SIZE);
    const hayPrev = paginaMacho > 0;
    const hayNext = (paginaMacho + 1) * PAGE_SIZE < machosFiltrados.length;

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalBg}>
                <View style={[styles.modalCont, { paddingBottom: 24 + insets.bottom }]}>
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitulo}>Registrar Servicio / Preñez</Text>
                            <Pressable onPress={onClose} style={styles.btnClose}>
                                <FontAwesome name="times" size={20} color="#64748B" />
                            </Pressable>
                        </View>
                        <View style={styles.modalBody}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Tipo de Servicio</Text>
                                <View style={styles.pickerBg}>
                                    <Picker
                                        selectedValue={tipoServicio}
                                        onValueChange={setTipoServicio}
                                        style={styles.pickerElement}
                                        dropdownIconColor="#64748B"
                                    >
                                        <Picker.Item label="Monta Natural" value="Monta Natural" />
                                        <Picker.Item label="Inseminación Artificial" value="Inseminación Artificial" />
                                    </Picker>
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Fecha de Servicio</Text>
                                <Pressable
                                    style={styles.inputBtn}
                                    onPress={() => {
                                        setFechaTemp(parseFecha(fechaInicio));
                                        setShowDatePicker(true);
                                    }}
                                >
                                    <Text style={styles.inputBtnText}>{formatFecha(fechaInicio)}</Text>
                                    <FontAwesome name="calendar" size={16} color="#64748B" />
                                </Pressable>
                            </View>

                            {/* Selector de Semental */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>
                                    {tipoServicio === 'Monta Natural' ? 'Semental (Macho)' : 'Código Pajilla / Toro'}
                                </Text>

                                {tipoServicio === 'Monta Natural' ? (
                                    <View style={styles.sementalInternoBox}>
                                        <View style={styles.searchBar}>
                                            <FontAwesome name="search" size={14} color="#64748B" />
                                            <TextInput
                                                style={styles.searchInput}
                                                placeholder="Buscar semental..."
                                                value={busquedaSemental}
                                                onChangeText={(t) => { setBusquedaSemental(t); setPaginaMacho(0); }}
                                            />
                                            {busquedaSemental.length > 0 && (
                                                <Pressable onPress={() => setBusquedaSemental('')}>
                                                    <FontAwesome name="times-circle" size={14} color="#94A3B8" style={styles.clearBtn} />
                                                </Pressable>
                                            )}
                                        </View>

                                        {machosFiltrados.length > 0 ? (
                                            <View style={styles.machosGrid}>
                                                {machosPagina.map((m) => (
                                                    <Pressable
                                                        key={m.id}
                                                        style={[
                                                            styles.machoCard,
                                                            padreId === m.id && styles.machoCardAct
                                                        ]}
                                                        onPress={() => {
                                                            setPadreId(m.id);
                                                            setSemental(m.nombre + (m.arete ? ` (#${m.arete})` : ''));
                                                        }}
                                                    >
                                                        <FontAwesome name="mars" size={16} color={padreId === m.id ? '#fff' : '#3B82F6'} />
                                                        <Text style={[styles.machoNombre, padreId === m.id && styles.machoTextAct]} numberOfLines={1}>{m.nombre}</Text>
                                                        {m.arete && <Text style={[styles.machoArete, padreId === m.id && styles.machoTextAct]}>#{m.arete}</Text>}
                                                    </Pressable>
                                                ))}
                                            </View>
                                        ) : (
                                            <Text style={styles.sinDatosSemental}>No hay machos registrados para esta especie</Text>
                                        )}

                                        {totalPaginas > 1 && (
                                            <View style={styles.paginacionRow}>
                                                <Pressable
                                                    style={[styles.btnPaginacion, !hayPrev && styles.btnPaginacionDisabled]}
                                                    disabled={!hayPrev}
                                                    onPress={() => setPaginaMacho(paginaMacho - 1)}
                                                >
                                                    <FontAwesome name="chevron-left" size={12} color={hayPrev ? '#3B82F6' : '#94A3B8'} />
                                                </Pressable>
                                                <Text style={styles.paginacionTexto}>Pág. {paginaMacho + 1} de {totalPaginas}</Text>
                                                <Pressable
                                                    style={[styles.btnPaginacion, !hayNext && styles.btnPaginacionDisabled]}
                                                    disabled={!hayNext}
                                                    onPress={() => setPaginaMacho(paginaMacho + 1)}
                                                >
                                                    <FontAwesome name="chevron-right" size={12} color={hayNext ? '#3B82F6' : '#94A3B8'} />
                                                </Pressable>
                                            </View>
                                        )}

                                        {semental ? (
                                            <Text style={styles.sementalSeleccionado}>
                                                Seleccionado: <Text style={{ fontWeight: '700' }}>{semental}</Text>
                                            </Text>
                                        ) : null}
                                    </View>
                                ) : (
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Ej. Pajilla XY-345"
                                        value={semental}
                                        onChangeText={(val) => { setSemental(val); setPadreId(null); }}
                                    />
                                )}
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Observaciones / Notas</Text>
                                <TextInput
                                    style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                                    placeholder="Ej. Inseminador Dr. Gomez, primer intento celo natural"
                                    multiline={true}
                                    value={obs}
                                    onChangeText={setObs}
                                />
                            </View>

                            <Pressable style={[styles.btnGuardar, { backgroundColor: '#3B82F6' }]} onPress={handleSave}>
                                <Text style={styles.btnGuardarText}>Registrar Preñez</Text>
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
                                            setFechaInicio(obtenerFechaLocal(fechaTemp));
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
                        value={new Date(fechaInicio + 'T12:00:00')}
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
    pickerBg: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        overflow: 'hidden',
    },
    pickerElement: {
        height: Platform.OS === 'ios' ? 120 : 54,
        color: '#1E293B',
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
    sementalInternoBox: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 12,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 8,
        paddingHorizontal: 8,
        fontSize: 14,
        color: '#1E293B',
    },
    clearBtn: {
        padding: 2,
    },
    machosGrid: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 10,
    },
    machoCard: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        padding: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        alignItems: 'center',
    },
    machoCardAct: {
        backgroundColor: '#3B82F6',
        borderColor: '#3B82F6',
    },
    machoNombre: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E293B',
        marginTop: 4,
    },
    machoArete: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '500',
        marginTop: 2,
    },
    machoTextAct: {
        color: '#FFFFFF',
    },
    sinDatosSemental: {
        fontSize: 13,
        color: '#94A3B8',
        fontStyle: 'italic',
        textAlign: 'center',
        paddingVertical: 10,
    },
    paginacionRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        marginTop: 6,
        marginBottom: 10,
    },
    btnPaginacion: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    btnPaginacionDisabled: {
        opacity: 0.5,
    },
    paginacionTexto: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
    },
    sementalSeleccionado: {
        fontSize: 13,
        color: '#10B981',
        fontWeight: '600',
        textAlign: 'center',
        marginTop: 8,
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
