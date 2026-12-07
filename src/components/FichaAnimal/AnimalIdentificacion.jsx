import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';

const PLACEHOLDER = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' };
const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

export default function AnimalIdentificacion({ animal, nombreBase }) {
    return (
        <View style={styles.idCard}>
            <Image
                source={{ uri: animal?.imagen || IMAGEN_DEFAULT }}
                style={styles.idFoto}
                contentFit="cover"
                cachePolicy="memory-disk"
                placeholder={PLACEHOLDER}
            />
            <View style={styles.idInfo}>
                <Text style={styles.idNombre}>{animal?.nombre || nombreBase}</Text>
                {animal?.arete ? (
                    <View style={styles.areteRow}>
                        <MaterialCommunityIcons name="tag" size={14} color="#F59E0B" />
                        <Text style={styles.areteText}>Arete: {animal.arete}</Text>
                    </View>
                ) : null}
                <Text style={styles.idRaza}>{animal?.raza || 'Sin raza registrada'}</Text>
                <Text style={styles.idTipo}>{animal?.tipo_nombre || ''}</Text>
            </View>
            <View style={[styles.generoBadge, { backgroundColor: animal?.genero === 'hembra' ? '#EC489920' : '#3B82F620' }]}>
                <FontAwesome
                    name={animal?.genero === 'hembra' ? 'venus' : 'mars'}
                    size={20}
                    color={animal?.genero === 'hembra' ? '#EC4899' : '#3B82F6'}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    idCard: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
        elevation: 0,
    },
    idFoto: {
        width: 80,
        height: 80,
        borderRadius: 16,
        backgroundColor: '#F1F5F9',
    },
    idInfo: {
        flex: 1,
        marginLeft: 16,
        justifyContent: 'center',
    },
    idNombre: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 4,
    },
    areteRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 4,
    },
    areteText: {
        fontSize: 14,
        color: '#F59E0B',
        fontWeight: '600',
    },
    idRaza: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 2,
    },
    idTipo: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    generoBadge: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
