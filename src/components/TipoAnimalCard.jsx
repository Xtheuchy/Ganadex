import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { FontAwesome } from '@expo/vector-icons';

// Placeholder ligero mientras la imagen decodifica
const PLACEHOLDER = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' };

// Imagen por defecto cuando no hay foto
const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

const TipoAnimalCard = ({ item, onEliminar, onEditar, onPress }) => {
    return (
        <Pressable
            style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed
            ]}
            onPress={() => onPress && onPress(item)}
        >
            {/* Imagen del animal */}
            <Image
                source={{ uri: item.imagen || IMAGEN_DEFAULT }}
                style={styles.imagen}
                contentFit="cover"
                cachePolicy="memory-disk"
                placeholder={PLACEHOLDER}
            />

            {/* Contenido de la card */}
            <View style={styles.contenido}>
                <Text style={styles.nombre}>{item.nombre}</Text>
                <Text style={styles.id}>ID: #{item.id}</Text>
                <Text style={styles.verMas}>
                    <FontAwesome name="eye" size={10} color="#10B981" /> Ver detalles
                </Text>
            </View>

            {/* Botones de acción */}
            <View style={styles.acciones}>
                <Pressable
                    style={styles.btnEditar}
                    onPress={() => onEditar(item)}
                >
                    <FontAwesome name="pencil" size={13} color="#10B981" />
                </Pressable>

                <Pressable
                    style={styles.btnEliminar}
                    onPress={() => onEliminar(item)}
                >
                    <FontAwesome name="trash" size={13} color="#EF4444" />
                </Pressable>
            </View>
        </Pressable>
    );
};

export default React.memo(TipoAnimalCard);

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
        width: 60,
        height: 60,
        borderRadius: 12,
        backgroundColor: '#F8FAFC',
    },
    contenido: {
        flex: 1,
        marginLeft: 12,
    },
    nombre: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 2,
    },
    id: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '500',
    },
    verMas: {
        fontSize: 11,
        color: '#10B981',
        fontWeight: '600',
        marginTop: 4,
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
});
