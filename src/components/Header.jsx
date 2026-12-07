import { Pressable, StyleSheet, View, Text, Image, DeviceEventEmitter } from "react-native";
import { FontAwesome } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React, { useState, useEffect } from "react";
import { configService } from "../services/configService";

const Header = React.memo(() => {
    const navigation = useNavigation();
    const [nombreGranja, setNombreGranja] = useState(
        configService.obtenerConfiguracionSincrona('NOMBRE_GRANJA') || 'Resumen de la granja'
    );
    const [imagenGranja, setImagenGranja] = useState(
        configService.obtenerConfiguracionSincrona('IMAGEN_GRANJA') || null
    );

    useEffect(() => {
        let isMounted = true;
        const cargarConfiguracion = async () => {
            const [nombre, imagen] = await Promise.all([
                configService.obtenerConfiguracion('NOMBRE_GRANJA'),
                configService.obtenerConfiguracion('IMAGEN_GRANJA')
            ]);
            if (isMounted) {
                setNombreGranja(nombre || 'Resumen de la granja');
                setImagenGranja(imagen || null);
            }
        };

        cargarConfiguracion();

        const subscription = DeviceEventEmitter.addListener('CONFIG_CHANGED', () => {
            cargarConfiguracion();
        });

        return () => {
            isMounted = false;
            subscription.remove();
        };
    }, []);

    const obtenerSaludo = () => {
        const hora = new Date().getHours();
        if (hora < 6) return 'Buenas noches 🌙';
        if (hora < 12) return 'Buenos días ☀️';
        if (hora < 18) return 'Buenas tardes 🌤️';
        return 'Buenas noches 🌙';
    };

    return (
        <View style={styles.header}>
            <View style={styles.logoContainer}>
                {imagenGranja ? (
                    <Image
                        source={{ uri: imagenGranja }}
                        style={styles.logoGranja}
                        fadeDuration={0}
                    />
                ) : (
                    <View style={styles.logoPlaceholder}>
                        <FontAwesome name="image" color="#10B98160" size={20} />
                    </View>
                )}
            </View>
            <View style={styles.textContainer}>
                <Text style={styles.tituloGranja} numberOfLines={1}>
                    {nombreGranja}
                </Text>
                <Text style={styles.subtituloGranja}>{obtenerSaludo()}</Text>
            </View>
            <Pressable style={styles.btnConfig} onPress={() => navigation.navigate('Configuracion')}>
                <FontAwesome name="gear" color="#64748B" size={20} />
            </Pressable>
        </View>
    );
});

export default Header;

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        marginBottom: 10,
        gap: 12,
    },
    logoContainer: {
        shadowColor: "#0F172A",
        shadowOffset: {
            width: 0,
            height: 3,
        },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 3,
    },
    logoGranja: {
        width: 52,
        height: 52,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#10B981',
    },
    logoPlaceholder: {
        width: 52,
        height: 52,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
    },
    textContainer: {
        flex: 1,
    },
    tituloGranja: {
        fontSize: 18,
        color: "#1E293B",
        fontWeight: "800",
    },
    subtituloGranja: {
        fontSize: 12,
        color: "#64748B",
        fontWeight: "500",
        marginTop: 1,
    },
    btnConfig: {
        width: 40,
        height: 40,
        backgroundColor: '#F1F5F9',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
