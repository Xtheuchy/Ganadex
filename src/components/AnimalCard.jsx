import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { FontAwesome } from '@expo/vector-icons';
import { formatearEdad, obtenerIconoEdad, calcularDiasDesdeNacimiento } from '../utils/formatearEdad';

// Placeholder ligero mientras la imagen decodifica
const PLACEHOLDER = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' };

const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

const AnimalCard = React.memo(({ item, onEditar, onEliminar, onPress }) => {
    const sexoIcon = item.genero === 'hembra' ? 'venus' : 'mars';
    const sexoColor = item.genero === 'hembra' ? '#EC4899' : '#3B82F6';
    const diasEdad = calcularDiasDesdeNacimiento(item.fecha_nacimiento, item.edad);

    return (
        <Pressable
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            onPress={() => onPress && onPress(item)}
        >
            <Image
                source={{ uri: item.imagen || IMAGEN_DEFAULT }}
                style={styles.imagen}
                contentFit="cover"
                cachePolicy="memory-disk"
                placeholder={PLACEHOLDER}
            />
            <View style={styles.contenido}>
                <View style={styles.nombreRow}>
                    <Text style={styles.nombre} numberOfLines={1}>
                        {item.nombre} {item.arete ? <Text style={styles.arete}>#{item.arete}</Text> : null}
                    </Text>
                    <FontAwesome name={sexoIcon} size={13} color={sexoColor} style={styles.sexoIcon} />
                    {item.estado && item.estado !== 'activo' && (
                        <View style={[styles.estadoBadge,
                        item.estado === 'vendido' && styles.estadoVendido,
                        item.estado === 'muerto' && styles.estadoMuerto
                        ]}>
                            <Text style={[styles.estadoTexto,
                            item.estado === 'vendido' && styles.estadoTextoVendido,
                            item.estado === 'muerto' && styles.estadoTextoMuerto
                            ]}>{item.estado}</Text>
                        </View>
                    )}
                </View>
                <Text style={styles.edad}>
                    <FontAwesome name={obtenerIconoEdad(diasEdad)} size={10} color="#F59E0B" /> {formatearEdad(diasEdad)}
                    {item.raza ? ` • ${item.raza}` : ''}
                </Text>
            </View>
            {(onEditar || onEliminar) && (
                <View style={styles.acciones}>
                    {onEditar && (
                        <Pressable
                            style={styles.btnEditar}
                            onPress={(e) => {
                                e.stopPropagation();
                                onEditar(item);
                            }}
                        >
                            <FontAwesome name="pencil" size={13} color="#10B981" />
                        </Pressable>
                    )}
                    {onEliminar && (
                        <Pressable
                            style={styles.btnEliminar}
                            onPress={(e) => {
                                e.stopPropagation();
                                onEliminar(item);
                            }}
                        >
                            <FontAwesome name="trash" size={13} color="#EF4444" />
                        </Pressable>
                    )}
                </View>
            )}
        </Pressable>
    );
});

export default AnimalCard;

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 12,
        marginVertical: 6,
        marginHorizontal: 2,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        elevation: 0,
    },
    cardPressed: {
        opacity: 0.9,
        transform: [{ scale: 0.99 }],
    },
    imagen: {
        width: 52,
        height: 52,
        borderRadius: 12,
        backgroundColor: '#F8FAFC',
    },
    contenido: {
        flex: 1,
        marginLeft: 12,
        paddingRight: 8,
    },
    nombreRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6,
    },
    nombre: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1E293B',
    },
    arete: {
        fontSize: 13,
        color: '#94A3B8',
        fontWeight: '500',
    },
    sexoIcon: {
        marginLeft: 2,
    },
    edad: {
        fontSize: 11,
        color: '#64748B',
        marginTop: 4,
        fontWeight: '500',
    },
    acciones: {
        flexDirection: 'row',
        gap: 8,
    },
    btnEditar: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#F1F5F9',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    btnEliminar: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#F1F5F9',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    estadoBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
        backgroundColor: '#F1F5F9',
    },
    estadoVendido: {
        backgroundColor: '#10B98115',
    },
    estadoMuerto: {
        backgroundColor: '#EF444415',
    },
    estadoTexto: {
        fontSize: 9,
        color: '#64748B',
        fontWeight: '800',
        textTransform: 'uppercase',
    },
    estadoTextoVendido: {
        color: '#10B981',
    },
    estadoTextoMuerto: {
        color: '#EF4444',
    },
});
