import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, Modal, ScrollView, StyleSheet, Platform, FlatList } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { finanzasServicio, RAZONES_FINANZA } from '../../services/finanzasService';
import { obtenerFechaLocal } from '../../utils/dateUtils';

export default function FinanzaFormModal({
    visible,
    editandoId,
    initialValues,
    onClose,
    onSave,
    animales,
    lotes
}) {
    const [tipo, setTipo] = useState('ingreso');
    const [razon, setRazon] = useState('venta_animal');
    const [monto, setMonto] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [fecha, setFecha] = useState(obtenerFechaLocal());
    const [animalesSeleccionados, setAnimalesSeleccionados] = useState([]);

    const [errores, setErrores] = useState({});

    // Selector de animales modal states
    const [modalAnimales, setModalAnimales] = useState(false);
    const [busquedaAnimal, setBusquedaAnimal] = useState('');
    const [especieFiltroSelector, setEspecieFiltroSelector] = useState(null);
    const [limiteAnimales, setLimiteAnimales] = useState(10);

    // DatePicker states
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [fechaTempDate, setFechaTempDate] = useState(new Date());

    useEffect(() => {
        if (visible) {
            if (initialValues) {
                setTipo(initialValues.tipo || 'ingreso');
                setRazon(initialValues.razon || 'venta_animal');
                setMonto(initialValues.monto ? initialValues.monto.toString() : '');
                setDescripcion(initialValues.descripcion || '');
                setFecha(initialValues.fecha || obtenerFechaLocal());
                setAnimalesSeleccionados(initialValues.animalesSeleccionados || []);
            } else {
                setTipo('ingreso');
                setRazon('venta_animal');
                setMonto('');
                setDescripcion('');
                setFecha(obtenerFechaLocal());
                setAnimalesSeleccionados([]);
            }
            setErrores({});
            setBusquedaAnimal('');
            setEspecieFiltroSelector(null);
            setLimiteAnimales(10);
        }
    }, [visible, initialValues]);

    useEffect(() => {
        setLimiteAnimales(10);
    }, [busquedaAnimal, especieFiltroSelector]);

    const toggleAnimal = (animalId) => {
        setAnimalesSeleccionados(prev =>
            prev.includes(animalId) ? prev.filter(a => a !== animalId) : [...prev, animalId]
        );
    };

    const handleDateChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
            if (event.type === 'set' && selectedDate) {
                setFecha(obtenerFechaLocal(selectedDate));
            }
        } else {
            if (selectedDate) setFechaTempDate(selectedDate);
        }
    };

    const confirmarFechaIOS = () => {
        setFecha(obtenerFechaLocal(fechaTempDate));
        setShowDatePicker(false);
    };

    const formatearFechaDisplay = (fechaStr) => {
        if (!fechaStr) return '—';
        const [year, month, day] = fechaStr.split('-').map(Number);
        const d = new Date(year, month - 1, day);
        return d.toLocaleDateString('es-PE', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    };

    const razonesActuales = finanzasServicio.obtenerRazonesPorTipo(tipo);
    const razonActual = Object.values(RAZONES_FINANZA).find(r => r.key === razon);
    const permiteAnimales = razonActual?.vinculaAnimal || false;

    const validarFormulario = () => {
        const nuevosErrores = {};
        if (!monto || parseFloat(monto) <= 0) {
            nuevosErrores.monto = 'El monto debe ser mayor a 0';
        }
        if (!fecha) {
            nuevosErrores.fecha = 'La fecha es obligatoria';
        }
        if (razon === 'venta_animal' && animalesSeleccionados.length === 0) {
            nuevosErrores.animales = 'Debe seleccionar al menos un animal';
        }
        setErrores(nuevosErrores);
        return Object.keys(nuevosErrores).length === 0;
    };

    const handleSave = () => {
        if (!validarFormulario()) return;
        onSave({
            tipo,
            razon,
            monto: parseFloat(monto),
            descripcion: descripcion.trim(),
            fecha,
            animalesSeleccionados: permiteAnimales ? animalesSeleccionados : []
        });
    };

    const animalesFiltrados = (animales || []).filter(a => {
        const matchesEspecie = !especieFiltroSelector || a.tipo_id === especieFiltroSelector;
        const query = busquedaAnimal.toLowerCase();
        const matchesBusqueda = (a.nombre || '').toLowerCase().includes(query) || (a.arete || '').toLowerCase().includes(query);
        return matchesEspecie && matchesBusqueda;
    });

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
                        <Text style={styles.modalTitulo}>{editandoId ? 'Editar movimiento' : 'Nuevo movimiento'}</Text>

                        {/* Tipo */}
                        <Text style={styles.label}>Tipo</Text>
                        <View style={styles.tipoContainer}>
                            <Pressable
                                style={[styles.tipoBtn, tipo === 'ingreso' && styles.tipoBtnIngreso]}
                                onPress={() => {
                                    setTipo('ingreso');
                                    setRazon('venta_animal');
                                    setAnimalesSeleccionados([]);
                                }}
                            >
                                <FontAwesome name="arrow-up" size={14} color={tipo === 'ingreso' ? '#fff' : '#34D399'} />
                                <Text style={[styles.tipoText, tipo === 'ingreso' && styles.tipoTextActivo]}>Ingreso</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.tipoBtn, tipo === 'egreso' && styles.tipoBtnEgreso]}
                                onPress={() => {
                                    setTipo('egreso');
                                    setRazon('alimentacion');
                                    setAnimalesSeleccionados([]);
                                }}
                            >
                                <FontAwesome name="arrow-down" size={14} color={tipo === 'egreso' ? '#fff' : '#EF4444'} />
                                <Text style={[styles.tipoText, tipo === 'egreso' && styles.tipoTextActivo]}>Egreso</Text>
                            </Pressable>
                        </View>

                        {/* Razón */}
                        <Text style={styles.label}>Razón</Text>
                        <View style={styles.razonesContainer}>
                            {razonesActuales.map((r) => (
                                <Pressable
                                    key={r.key}
                                    style={[styles.razonBtn, razon === r.key && styles.razonBtnActivo]}
                                    onPress={() => {
                                        setRazon(r.key);
                                        setAnimalesSeleccionados([]);
                                    }}
                                >
                                    <Text style={[styles.razonText, razon === r.key && styles.razonTextActivo]}>
                                        {r.label}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>

                        {/* Monto */}
                        <Text style={styles.label}>Monto (S/.)</Text>
                        <TextInput
                            style={[styles.input, errores.monto && styles.inputError]}
                            value={monto}
                            onChangeText={(text) => {
                                setMonto(text.replace(/[^0-9.]/g, ''));
                                if (errores.monto) setErrores({ ...errores, monto: null });
                            }}
                            placeholder="0.00"
                            placeholderTextColor="#64748B"
                            keyboardType="decimal-pad"
                        />
                        {errores.monto && <Text style={styles.errorText}>{errores.monto}</Text>}

                        {/* Fecha */}
                        <Text style={styles.label}>Fecha</Text>
                        <Pressable 
                            style={styles.datePickerBtn} 
                            onPress={() => {
                                setFechaTempDate(new Date(fecha + 'T12:00:00'));
                                setShowDatePicker(true);
                            }}
                        >
                            <FontAwesome name="calendar" size={16} color="#0284C7" />
                            <Text style={styles.datePickerText}>{formatearFechaDisplay(fecha)}</Text>
                        </Pressable>

                        {/* Descripción */}
                        <Text style={styles.label}>Descripción (opcional)</Text>
                        <TextInput
                            style={[styles.input, styles.inputMultiline]}
                            value={descripcion}
                            onChangeText={setDescripcion}
                            placeholder="Detalles adicionales..."
                            placeholderTextColor="#64748B"
                            multiline
                            numberOfLines={3}
                        />

                        {/* Animales */}
                        {permiteAnimales && (
                            <View>
                                <Text style={styles.label}>
                                    Animales {razon === 'venta_animal' ? '(obligatorio)' : '(opcional)'}
                                </Text>
                                <Pressable
                                    style={[styles.btnAnimales, errores.animales && styles.inputError]}
                                    onPress={() => setModalAnimales(true)}
                                >
                                    <MaterialCommunityIcons name="cow" size={16} color="#fff" />
                                    <Text style={{ color: '#fff', fontWeight: '600' }}>
                                        {animalesSeleccionados.length > 0
                                            ? `${animalesSeleccionados.length} animal(es)`
                                            : 'Seleccionar animales'
                                        }
                                    </Text>
                                </Pressable>
                                {errores.animales && <Text style={styles.errorText}>{errores.animales}</Text>}
                            </View>
                        )}

                        {/* Botones */}
                        <View style={styles.botonesFormulario}>
                            <Pressable style={styles.btnCancelar} onPress={onClose}>
                                <Text style={{ color: '#475569', fontWeight: '600' }}>Cancelar</Text>
                            </Pressable>
                            <Pressable style={styles.btnGuardar} onPress={handleSave}>
                                <FontAwesome name="save" size={16} color="#fff" />
                                <Text style={{ color: '#fff', fontWeight: '600' }}>Guardar</Text>
                            </Pressable>
                        </View>
                    </ScrollView>
                </View>
            </View>

            {/* Modal animales submodal */}
            <Modal
                visible={modalAnimales}
                transparent
                animationType="slide"
                onRequestClose={() => setModalAnimales(false)}
            >
                <View style={styles.subModalOverlay}>
                    <View style={styles.modalAnimales}>
                        <Text style={styles.modalTitulo}>Seleccionar animales</Text>

                        {/* Buscador de animales */}
                        <View style={styles.buscadorContainer}>
                            <FontAwesome name="search" size={16} color="#94A3B8" />
                            <TextInput
                                style={styles.buscadorInput}
                                placeholder="Buscar por nombre o arete..."
                                placeholderTextColor="#64748B"
                                value={busquedaAnimal}
                                onChangeText={setBusquedaAnimal}
                            />
                            {busquedaAnimal.length > 0 && (
                                <Pressable onPress={() => setBusquedaAnimal('')}>
                                    <FontAwesome name="times-circle" size={16} color="#94A3B8" />
                                </Pressable>
                            )}
                        </View>

                        <View style={styles.modalSelectorChipsWrapper}>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.modalSelectorChipsScroll}
                            >
                                <Pressable
                                    style={[
                                        styles.modalSelectorChip,
                                        especieFiltroSelector === null && styles.modalSelectorChipActivo
                                    ]}
                                    onPress={() => setEspecieFiltroSelector(null)}
                                >
                                    <Text style={[
                                        styles.modalSelectorChipText,
                                        especieFiltroSelector === null && styles.modalSelectorChipTextActivo
                                    ]}>
                                        Todas
                                    </Text>
                                </Pressable>
                                {lotes.map(lote => {
                                    const isActive = especieFiltroSelector === lote.id;
                                    return (
                                        <Pressable
                                            key={lote.id}
                                            style={[
                                                styles.modalSelectorChip,
                                                isActive && styles.modalSelectorChipActivo
                                            ]}
                                            onPress={() => setEspecieFiltroSelector(lote.id)}
                                        >
                                            <Text style={[
                                                styles.modalSelectorChipText,
                                                isActive && styles.modalSelectorChipTextActivo
                                            ]}>
                                                {lote.nombre}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </ScrollView>
                        </View>

                        <FlatList
                            data={animalesFiltrados.slice(0, limiteAnimales)}
                            keyExtractor={(item) => item.id.toString()}
                            renderItem={({ item }) => (
                                <Pressable
                                    style={[styles.animalItem, animalesSeleccionados.includes(item.id) && styles.animalSeleccionado]}
                                    onPress={() => toggleAnimal(item.id)}
                                >
                                    <Text style={{ color: '#1E293B', fontWeight: '500' }}>
                                        {item.nombre} {item.arete ? `(${item.arete})` : ''}
                                    </Text>
                                    {animalesSeleccionados.includes(item.id) && (
                                        <FontAwesome name="check" size={16} color="#10B981" />
                                    )}
                                </Pressable>
                            )}
                            onEndReached={() => {
                                if (limiteAnimales < animalesFiltrados.length) {
                                    setLimiteAnimales(prev => prev + 10);
                                }
                            }}
                            onEndReachedThreshold={0.3}
                            ListEmptyComponent={<Text style={styles.emptyText}>No se encontraron animales</Text>}
                        />
                        <Pressable style={styles.btnConfirmarAnimales} onPress={() => setModalAnimales(false)}>
                            <Text style={{ color: '#fff', fontWeight: '600' }}>Confirmar ({animalesSeleccionados.length})</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* DatePicker */}
            {showDatePicker && (
                Platform.OS === 'ios' ? (
                    <Modal visible={showDatePicker} transparent animationType="fade">
                        <View style={styles.pickerModalBg}>
                            <View style={styles.pickerModalCont}>
                                <DateTimePicker
                                    value={fechaTempDate}
                                    mode="date"
                                    display="spinner"
                                    onChange={handleDateChange}
                                    textColor="#000"
                                />
                                <View style={styles.botonesFormulario}>
                                    <Pressable style={styles.btnCancelar} onPress={() => setShowDatePicker(false)}>
                                        <Text style={{ color: '#475569', fontWeight: '600' }}>Cancelar</Text>
                                    </Pressable>
                                    <Pressable style={styles.btnConfirmarFechaIOS} onPress={confirmarFechaIOS}>
                                        <Text style={{ color: '#fff', fontWeight: '600' }}>Aplicar</Text>
                                    </Pressable>
                                </View>
                            </View>
                        </View>
                    </Modal>
                ) : (
                    <DateTimePicker
                        value={fechaTempDate}
                        mode="date"
                        display="calendar"
                        onChange={handleDateChange}
                    />
                )
            )}
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    subModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: '90%', maxHeight: '85%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
    scrollContainer: { paddingBottom: 20 },
    modalTitulo: { color: '#1E293B', fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
    label: { color: '#64748B', fontSize: 13, marginBottom: 8, marginTop: 15 },
    tipoContainer: { flexDirection: 'row', gap: 10 },
    tipoBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
    tipoBtnIngreso: { backgroundColor: '#10B981', borderColor: '#10B981' },
    tipoBtnEgreso: { backgroundColor: '#EF4444', borderColor: '#EF4444' },
    tipoText: { color: '#64748B', fontWeight: '600' },
    tipoTextActivo: { color: '#fff' },
    razonesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    razonBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
    razonBtnActivo: { backgroundColor: '#10B981', borderColor: '#10B981' },
    razonText: { color: '#64748B', fontSize: 12 },
    razonTextActivo: { color: '#fff' },
    input: { backgroundColor: '#F8FAFC', borderRadius: 10, color: '#1E293B', paddingHorizontal: 15, paddingVertical: 12, borderWidth: 1, borderColor: '#E2E8F0' },
    inputMultiline: { textAlignVertical: 'top', minHeight: 80 },
    inputError: { borderColor: '#EF4444' },
    errorText: { color: '#EF4444', fontSize: 12, marginTop: 5 },
    btnAnimales: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#10B981', paddingVertical: 12, borderRadius: 10 },
    botonesFormulario: { flexDirection: 'row', gap: 12, marginTop: 25 },
    btnCancelar: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    btnGuardar: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: '#10B981', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    datePickerBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 12,
        borderRadius: 12,
        gap: 8,
    },
    datePickerText: {
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '600',
    },
    // Submodal picker
    modalAnimales: { width: '90%', height: '70%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
    buscadorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        paddingHorizontal: 12,
        borderRadius: 10,
        marginBottom: 10,
    },
    buscadorInput: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 8,
        fontSize: 14,
        color: '#1E293B',
    },
    modalSelectorChipsWrapper: {
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        marginBottom: 10,
    },
    modalSelectorChipsScroll: {
        gap: 8,
    },
    modalSelectorChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        backgroundColor: '#F8FAFC',
    },
    modalSelectorChipActivo: {
        backgroundColor: '#10B981',
        borderColor: '#10B981',
    },
    modalSelectorChipText: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
    },
    modalSelectorChipTextActivo: {
        color: '#FFFFFF',
    },
    animalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 15, backgroundColor: '#F8FAFC', borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
    animalSeleccionado: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#10B981' },
    btnConfirmarAnimales: { backgroundColor: '#10B981', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 15 },
    emptyText: {
        textAlign: 'center',
        color: '#94A3B8',
        marginVertical: 20,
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
        alignItems: 'center',
    },
    btnConfirmarFechaIOS: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        backgroundColor: '#10B981',
        alignItems: 'center',
        marginHorizontal: 5,
    },
});
