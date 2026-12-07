import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, Modal, ScrollView, StyleSheet, Platform, FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { TIPOS_SANIDAD } from '../../services/sanidadService';
import { obtenerFechaLocal, formatFecha, parseFecha } from '../../utils/dateUtils';

const TIPOS_EVENTO_UI = [
    { key: TIPOS_SANIDAD.VACUNA, label: 'Vacuna', icon: 'needle', family: 'MaterialCommunityIcons', color: '#3B82F6' },
    { key: TIPOS_SANIDAD.DESPARASITACION, label: 'Desparasitación', icon: 'bug', family: 'FontAwesome', color: '#8B5CF6' },
    { key: TIPOS_SANIDAD.TRATAMIENTO, label: 'Tratamiento', icon: 'pill', family: 'MaterialCommunityIcons', color: '#F59E0B' },
    { key: TIPOS_SANIDAD.ENFERMEDAD, label: 'Enfermedad', icon: 'hospital-box-outline', family: 'MaterialCommunityIcons', color: '#EF4444' },
];

const IconComponent = ({ family, name, size, color, style }) => {
    if (family === 'MaterialCommunityIcons') return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
    return <FontAwesome name={name} size={size} color={color} style={style} />;
};

export default function RegistrarEventoModal({
    visible,
    onClose,
    onSave,
    animales,
    lotes
}) {
    const insets = useSafeAreaInsets();
    const [tipo, setTipo] = useState(TIPOS_SANIDAD.VACUNA);
    const [alcance, setAlcance] = useState('individual');
    const [animalesSeleccionados, setAnimalesSeleccionados] = useState([]);
    const [objetivoId, setObjetivoId] = useState(null);
    const [descripcion, setDescripcion] = useState('');
    const [esTratamiento, setEsTratamiento] = useState(false);
    const [dosis, setDosis] = useState('');
    const [enfermedad, setEnfermedad] = useState('');
    const [intervalo, setIntervalo] = useState('1');
    const [fecha, setFecha] = useState(obtenerFechaLocal());
    const [fechaFinal, setFechaFinal] = useState(obtenerFechaLocal());

    // Modal select animals picker
    const [modalFiltroVisible, setModalFiltroVisible] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const [especieFiltroSelector, setEspecieFiltroSelector] = useState(null);
    const [limiteAnimales, setLimiteAnimales] = useState(10);

    // DatePicker states
    const [showDatePicker, setShowDatePicker] = useState(''); // '', 'fecha', 'fechaFinal'
    const [fechaTemp, setFechaTemp] = useState(new Date());

    useEffect(() => {
        if (visible) {
            setTipo(TIPOS_SANIDAD.VACUNA);
            setAlcance('individual');
            setAnimalesSeleccionados([]);
            setObjetivoId(null);
            setDescripcion('');
            setEsTratamiento(false);
            setDosis('');
            setEnfermedad('');
            setIntervalo('1');
            setFecha(obtenerFechaLocal());
            setFechaFinal(obtenerFechaLocal());
            setBusqueda('');
            setEspecieFiltroSelector(null);
            setLimiteAnimales(10);
        }
    }, [visible]);

    useEffect(() => {
        setLimiteAnimales(10);
    }, [busqueda, especieFiltroSelector]);

    const toggleAnimal = (id) => {
        setAnimalesSeleccionados(prev =>
            prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
        );
    };

    const handleSave = () => {
        onSave({
            tipo,
            alcance,
            animalesSeleccionados,
            objetivoId,
            descripcion,
            esTratamiento,
            dosis,
            enfermedad,
            intervalo,
            fecha,
            fechaFinal
        });
    };

    const handleDateChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            const current = showDatePicker;
            setShowDatePicker('');
            if (event.type === 'set' && selectedDate) {
                const dateStr = obtenerFechaLocal(selectedDate);
                if (current === 'fecha') setFecha(dateStr);
                if (current === 'fechaFinal') setFechaFinal(dateStr);
            }
        } else {
            if (selectedDate) setFechaTemp(selectedDate);
        }
    };

    // Filter animals list inside submodal
    const animalesFiltrados = (animales || []).filter(a => {
        const matchesEspecie = !especieFiltroSelector || a.tipo_id === especieFiltroSelector;
        const matchesBusqueda = a.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                                (a.arete && a.arete.toLowerCase().includes(busqueda.toLowerCase()));
        return matchesEspecie && matchesBusqueda;
    });

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { paddingBottom: 24 + insets.bottom }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Nuevo Registro Sanitario</Text>
                        <Pressable onPress={onClose} style={styles.btnClose}>
                            <FontAwesome name="times" size={20} color="#64748B" />
                        </Pressable>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
                        {/* Tipo Evento */}
                        <Text style={styles.label}>Tipo de Evento</Text>
                        <View style={styles.tiposRow}>
                            {TIPOS_EVENTO_UI.map(t => (
                                <Pressable
                                    key={t.key}
                                    style={[styles.tipoBtn, tipo === t.key && { backgroundColor: t.color, borderColor: t.color }]}
                                    onPress={() => {
                                        setTipo(t.key);
                                        if (t.key !== TIPOS_SANIDAD.TRATAMIENTO) {
                                            setEsTratamiento(false);
                                        } else {
                                            setEsTratamiento(true);
                                        }
                                    }}
                                >
                                    <IconComponent family={t.family} name={t.icon} size={16} color={tipo === t.key ? '#fff' : t.color} />
                                    <Text style={[styles.tipoBtnText, tipo === t.key && { color: '#fff' }]}>{t.label}</Text>
                                </Pressable>
                            ))}
                        </View>

                        {/* Alcance */}
                        <Text style={styles.label}>Aplicar a:</Text>
                        <View style={styles.alcanceRow}>
                            <Pressable
                                style={[styles.alcanceBtn, alcance === 'individual' && styles.alcanceBtnActivo]}
                                onPress={() => { setAlcance('individual'); setAnimalesSeleccionados([]); setObjetivoId(null); }}
                            >
                                <MaterialCommunityIcons name="cow" size={20} color={alcance === 'individual' ? '#fff' : '#64748B'} />
                                <Text style={[styles.alcanceText, alcance === 'individual' && { color: '#fff' }]}>Animales</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.alcanceBtn, alcance === 'lote' && styles.alcanceBtnActivo]}
                                onPress={() => { setAlcance('lote'); setAnimalesSeleccionados([]); setObjetivoId(null); setEsTratamiento(false); }}
                            >
                                <MaterialCommunityIcons name="barn" size={20} color={alcance === 'lote' ? '#fff' : '#64748B'} />
                                <Text style={[styles.alcanceText, alcance === 'lote' && { color: '#fff' }]}>Toda una Especie</Text>
                            </Pressable>
                        </View>

                        {/* Selector Objetivo */}
                        {alcance === 'individual' ? (
                            <View style={styles.selectorContainer}>
                                <Text style={styles.label}>Seleccionar Animales ({animalesSeleccionados.length})</Text>
                                <Pressable style={styles.selectorBtn} onPress={() => {
                                    setBusqueda('');
                                    setEspecieFiltroSelector(null);
                                    setLimiteAnimales(10);
                                    setModalFiltroVisible(true);
                                }}>
                                    <Text style={styles.selectorBtnText} numberOfLines={2}>
                                        {animalesSeleccionados.length > 0
                                            ? animalesSeleccionados.map(id => animales.find(a => a.id === id)?.nombre).join(', ')
                                            : 'Toca para seleccionar...'}
                                    </Text>
                                    <FontAwesome name="search" size={16} color="#94A3B8" />
                                </Pressable>
                            </View>
                        ) : (
                            <View style={styles.selectorContainer}>
                                <Text style={styles.label}>Seleccionar Especie</Text>
                                <View style={styles.lotesRow}>
                                    {(lotes || []).map(l => (
                                        <Pressable
                                            key={l.id}
                                            style={[styles.loteBtn, objetivoId === l.id && styles.loteBtnActivo]}
                                            onPress={() => setObjetivoId(l.id)}
                                        >
                                            <Text style={[styles.loteBtnText, objetivoId === l.id && { color: '#fff' }]}>{l.nombre}</Text>
                                        </Pressable>
                                    ))}
                                </View>
                            </View>
                        )}

                        <Text style={styles.label}>{esTratamiento ? 'Medicamento *' : 'Medicamento o Descripción *'}</Text>
                        <TextInput
                            style={styles.input}
                            placeholder={esTratamiento ? "Ej. Penicilina, Ivermectina..." : "Ej. Vacuna Aftosa, Desparasitante..."}
                            placeholderTextColor="#94A3B8"
                            value={descripcion}
                            onChangeText={setDescripcion}
                        />

                        {alcance === 'individual' && tipo !== TIPOS_SANIDAD.TRATAMIENTO && (
                            <Pressable 
                                style={[styles.switchTratamiento, esTratamiento && styles.switchTratamientoActivo]} 
                                onPress={() => setEsTratamiento(!esTratamiento)}
                            >
                                <MaterialCommunityIcons name={esTratamiento ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={esTratamiento ? '#F59E0B' : '#94A3B8'} />
                                <Text style={{ color: esTratamiento ? '#F59E0B' : '#64748B', fontWeight: '600', fontSize: 14 }}>Es tratamiento con varios días</Text>
                            </Pressable>
                        )}

                        {esTratamiento && alcance === 'individual' ? (
                            <>
                                 <Text style={styles.label}>Dosis por aplicación *</Text>
                                 <TextInput style={styles.input} placeholder="Ej. 20ml" placeholderTextColor="#94A3B8" value={dosis} onChangeText={setDosis} />
                                 
                                 <Text style={styles.label}>Motivo o Enfermedad *</Text>
                                 <TextInput style={styles.input} placeholder="Ej. Mastitis, Fiebre, Infección..." placeholderTextColor="#94A3B8" value={enfermedad} onChangeText={setEnfermedad} />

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

                                 {(intervalo !== '1' && intervalo !== '2') && (
                                     <View style={{ marginBottom: 10 }}>
                                         <Text style={styles.label}>Repetir cada (días) *</Text>
                                         <TextInput
                                             style={styles.input}
                                             keyboardType="numeric"
                                             placeholder="Ej. 10"
                                             placeholderTextColor="#94A3B8"
                                             value={intervalo}
                                             onChangeText={t => setIntervalo(t.replace(/[^0-9]/g, ''))}
                                         />
                                     </View>
                                 )}

                                 <View style={{ flexDirection: 'row', gap: 10 }}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.label}>Fecha Inicio *</Text>
                                        <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(fecha + 'T12:00:00')); setShowDatePicker('fecha'); }}>
                                            <FontAwesome name="calendar" size={14} color="#0284C7" />
                                            <Text style={styles.dateText}>{formatFecha(fecha)}</Text>
                                        </Pressable>
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.label}>Fecha Final *</Text>
                                        <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(fechaFinal + 'T12:00:00')); setShowDatePicker('fechaFinal'); }}>
                                            <FontAwesome name="calendar" size={14} color="#0284C7" />
                                            <Text style={styles.dateText}>{formatFecha(fechaFinal)}</Text>
                                        </Pressable>
                                    </View>
                                </View>
                            </>
                        ) : (
                            <>
                                <Text style={styles.label}>Fecha</Text>
                                <Pressable style={styles.dateBtn} onPress={() => { setFechaTemp(new Date(fecha + 'T12:00:00')); setShowDatePicker('fecha'); }}>
                                    <FontAwesome name="calendar" size={16} color="#0284C7" />
                                    <Text style={styles.dateText}>{formatFecha(fecha)}</Text>
                                </Pressable>
                            </>
                        )}

                        <Pressable style={[styles.btnGuardar, esTratamiento && { backgroundColor: '#F59E0B' }]} onPress={handleSave}>
                            <Text style={styles.btnGuardarText}>{esTratamiento ? 'Agendar Tratamiento' : 'Guardar Registro'}</Text>
                        </Pressable>
                    </ScrollView>
                </View>
            </View>

            {/* Selector de Animales Submodal */}
            <Modal 
                visible={modalFiltroVisible} 
                animationType="slide" 
                onRequestClose={() => setModalFiltroVisible(false)}
            >
                <View style={styles.modalFiltroContainer}>
                    <View style={styles.modalFiltroHeader}>
                        <Pressable onPress={() => setModalFiltroVisible(false)} style={styles.btnBack}>
                            <FontAwesome name="arrow-left" size={20} color="#1E293B" />
                        </Pressable>
                        <TextInput style={styles.searchInput} placeholder="Buscar por nombre o arete..." value={busqueda} onChangeText={setBusqueda} autoFocus />
                        <Pressable onPress={() => setModalFiltroVisible(false)} style={{ paddingLeft: 12 }}>
                            <Text style={{ color: '#10B981', fontWeight: 'bold' }}>Listo ({animalesSeleccionados.length})</Text>
                        </Pressable>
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
                        keyExtractor={item => item.id.toString()}
                        onEndReached={() => {
                            if (limiteAnimales < animalesFiltrados.length) {
                                setLimiteAnimales(prev => prev + 10);
                            }
                        }}
                        onEndReachedThreshold={0.5}
                        renderItem={({ item }) => {
                            const sel = animalesSeleccionados.includes(item.id);
                            return (
                                <Pressable style={[styles.animalItem, sel && { backgroundColor: '#10B98110' }]} onPress={() => toggleAnimal(item.id)}>
                                    <MaterialCommunityIcons name={sel ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} size={24} color={sel ? '#10B981' : '#CBD5E1'} />
                                    <View style={{ marginLeft: 12, flex: 1 }}>
                                        <Text style={styles.animalItemNombre}>{item.nombre}</Text>
                                        {item.arete && <Text style={styles.animalItemArete}>Arete: {item.arete}</Text>}
                                    </View>
                                    {sel && <FontAwesome name="check" size={16} color="#10B981" />}
                                </Pressable>
                            );
                        }}
                    />
                </View>
            </Modal>

            {/* DatePicker */}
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
                                            if (showDatePicker === 'fecha') setFecha(formatted);
                                            if (showDatePicker === 'fechaFinal') setFechaFinal(formatted);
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
                        value={new Date((showDatePicker === 'fecha' ? fecha : fechaFinal) + 'T12:00:00')}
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
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    btnClose: {
        padding: 4,
    },
    scrollContainer: {
        paddingBottom: 40,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#475569',
        marginBottom: 8,
        marginTop: 16,
    },
    tiposRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tipoBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        gap: 6,
    },
    tipoBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748B',
    },
    alcanceRow: {
        flexDirection: 'row',
        gap: 12,
    },
    alcanceBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#F1F5F9',
        gap: 8,
    },
    alcanceBtnActivo: {
        backgroundColor: '#10B981',
    },
    alcanceText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
    },
    selectorContainer: {
        marginTop: 8,
    },
    selectorBtn: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 16,
        borderRadius: 12,
    },
    selectorBtnText: {
        fontSize: 15,
        color: '#1E293B',
        flex: 1,
        marginRight: 8,
    },
    lotesRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    loteBtn: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        backgroundColor: '#F8FAFC',
    },
    loteBtnActivo: {
        backgroundColor: '#10B981',
        borderColor: '#10B981',
    },
    loteBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748B',
    },
    input: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: '#1E293B',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 4,
    },
    switchTratamiento: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 16,
    },
    switchTratamientoActivo: {
        backgroundColor: '#F59E0B20',
        borderColor: '#F59E0B',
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
    dateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 12,
        borderRadius: 12,
        gap: 8,
        marginTop: 4,
    },
    dateText: {
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '600',
    },
    btnGuardar: {
        backgroundColor: '#10B981',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 20,
    },
    btnGuardarText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    // Submodal animal selector
    modalFiltroContainer: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        paddingTop: Platform.OS === 'ios' ? 44 : 20,
    },
    modalFiltroHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        backgroundColor: '#FFFFFF',
        gap: 10,
    },
    btnBack: {
        padding: 8,
    },
    searchInput: {
        flex: 1,
        backgroundColor: '#F1F5F9',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 8,
        fontSize: 15,
        color: '#1E293B',
    },
    modalSelectorChipsWrapper: {
        paddingVertical: 10,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    modalSelectorChipsScroll: {
        paddingHorizontal: 15,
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
    animalItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        backgroundColor: '#FFFFFF',
    },
    animalItemNombre: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    animalItemArete: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 2,
    },
    // Picker iOS styles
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
