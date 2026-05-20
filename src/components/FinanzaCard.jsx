import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';

// Mapeo de razones a labels legibles
const RAZONES_LABELS = {
    venta_animal: 'Venta de animal',
    venta_leche: 'Venta de leche',
    venta_cria: 'Venta de cría',
    otro_ingreso: 'Otro ingreso',
    alimentacion: 'Alimentación',
    medicina: 'Medicina',
    veterinario: 'Veterinario',
    vacuna: 'Vacuna',
    mano_obra: 'Mano de obra',
    transporte: 'Transporte',
    otro_egreso: 'Otro egreso'
};

const FinanzaCard = ({ item, onEliminar, onPress }) => {
    const esIngreso = item.tipo === 'ingreso';

    // Formatear fecha
    const formatearFecha = (fechaStr) => {
        try {
            // Agregamos T12:00:00 para evitar problemas de zona horaria
            // cuando la fecha viene solo como "YYYY-MM-DD"
            const fechaConHora = fechaStr.includes('T') ? fechaStr : fechaStr + 'T12:00:00';
            const fecha = new Date(fechaConHora);
            return fecha.toLocaleDateString('es-PE', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return fechaStr;
        }
    };

    return (
        <Pressable
            style={[styles.card, esIngreso ? styles.cardIngreso : styles.cardEgreso]}
            onPress={() => onPress && onPress(item)}
        >
            {/* Icono */}
            <View style={[styles.iconContainer, esIngreso ? styles.iconIngreso : styles.iconEgreso]}>
                <FontAwesome
                    name={esIngreso ? 'arrow-up' : 'arrow-down'}
                    size={20}
                    color={esIngreso ? '#34D399' : '#EF4444'}
                />
            </View>

            {/* Contenido */}
            <View style={styles.contenido}>
                <Text style={styles.razon}>
                    {RAZONES_LABELS[item.razon] || item.razon}
                </Text>
                <Text style={[styles.monto, esIngreso ? styles.montoIngreso : styles.montoEgreso]}>
                    {esIngreso ? '+' : '-'} S/. {item.monto?.toFixed(2) || '0.00'}
                </Text>
                {item.descripcion ? (
                    <Text style={styles.descripcion} numberOfLines={2}>
                        {item.descripcion}
                    </Text>
                ) : null}
                <Text style={styles.fecha}>
                    <FontAwesome name="calendar" size={10} color="#64748B" /> {formatearFecha(item.fecha)}
                </Text>
            </View>

            {/* Botón eliminar */}
            <Pressable
                style={styles.btnEliminar}
                onPress={(e) => {
                    e.stopPropagation();
                    onEliminar && onEliminar(item);
                }}
            >
                <FontAwesome name="trash" size={18} color="#EF4444" />
            </Pressable>
        </Pressable>
    );
};

export default FinanzaCard;

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 14,
        marginVertical: 6,
        marginHorizontal: 2,
        borderLeftWidth: 4,
        // Sombra
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    cardIngreso: {
        borderLeftColor: '#34D399',
    },
    cardEgreso: {
        borderLeftColor: '#EF4444',
    },
    iconContainer: {
        width: 45,
        height: 45,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    iconIngreso: {
        backgroundColor: 'rgba(52, 211, 153, 0.15)',
    },
    iconEgreso: {
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
    },
    contenido: {
        flex: 1,
    },
    razon: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 4,
    },
    monto: {
        fontSize: 20,
        fontWeight: '800',
        marginBottom: 4,
    },
    montoIngreso: {
        color: '#34D399',
    },
    montoEgreso: {
        color: '#EF4444',
    },
    descripcion: {
        fontSize: 12,
        color: '#94A3B8',
        marginBottom: 4,
    },
    fecha: {
        fontSize: 11,
        color: '#64748B',
    },
    btnEliminar: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.3)',
        marginLeft: 10,
    },
});
