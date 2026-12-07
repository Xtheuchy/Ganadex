import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { fichaServicio } from '../../services/fichaService';

const PLACEHOLDER = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' };
const IMAGEN_DEFAULT = 'https://via.placeholder.com/150/334155/FFFFFF?text=Foto';

export default function CriaCard({ item, onPress }) {
    const meses = fichaServicio.calcularMeses(item);
    const { etapa, color: etapaColor } = fichaServicio.calcularEtapa(meses);
    const edadTexto = fichaServicio.calcularEdadTexto(item);

    return (
        <Pressable 
            style={({ pressed }) => [
                styles.card,
                pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 }
            ]}
            onPress={onPress}
        >
            <Image 
                source={{ uri: item.imagen || IMAGEN_DEFAULT }} 
                style={styles.cardFoto}
                contentFit="cover"
                cachePolicy="memory-disk"
                placeholder={PLACEHOLDER}
            />
            
            <View style={styles.cardInfo}>
                <View style={styles.cardNameRow}>
                    <Text style={styles.cardNombre} numberOfLines={1}>{item.nombre}</Text>
                    <View style={[styles.generoBadge, { backgroundColor: item.genero === 'hembra' ? '#EC489915' : '#3B82F615' }]}>
                        <FontAwesome 
                            name={item.genero === 'hembra' ? 'venus' : 'mars'} 
                            size={12} 
                            color={item.genero === 'hembra' ? '#EC4899' : '#3B82F6'} 
                        />
                    </View>
                </View>

                {item.arete && (
                    <View style={styles.areteRow}>
                        <MaterialCommunityIcons name="tag" size={13} color="#F59E0B" />
                        <Text style={styles.areteText}>Arete: {item.arete}</Text>
                    </View>
                )}

                <Text style={styles.cardRaza}>{item.raza || 'Sin raza registrada'} • {item.tipo_nombre || ''}</Text>
                
                <View style={styles.etapaRow}>
                    <Text style={styles.edadText}>{edadTexto}</Text>
                    <View style={[styles.etapaBadge, { backgroundColor: etapaColor + '15' }]}>
                        <Text style={[styles.etapaBadgeText, { color: etapaColor }]}>{etapa}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.cardArrow}>
                <FontAwesome name="chevron-right" size={14} color="#94A3B8" />
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.02,
        shadowRadius: 6,
        elevation: 0,
    },
    cardFoto: {
        width: 65,
        height: 65,
        borderRadius: 12,
        backgroundColor: '#F1F5F9',
    },
    cardInfo: {
        flex: 1,
        marginLeft: 12,
        justifyContent: 'center',
    },
    cardNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 3,
    },
    cardNombre: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#1E293B',
        maxWidth: '85%',
    },
    generoBadge: {
        padding: 3,
        borderRadius: 6,
    },
    areteRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 3,
    },
    areteText: {
        fontSize: 12,
        color: '#D97706',
        fontWeight: '700',
    },
    cardRaza: {
        fontSize: 12,
        color: '#64748B',
        marginBottom: 4,
    },
    etapaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    edadText: {
        fontSize: 12,
        color: '#1E293B',
        fontWeight: '600',
    },
    etapaBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    etapaBadgeText: {
        fontSize: 10,
        fontWeight: '800',
    },
    cardArrow: {
        paddingHorizontal: 4,
    },
});
