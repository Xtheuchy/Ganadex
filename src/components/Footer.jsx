import React from 'react';
import { Pressable, StyleSheet, Text, View } from "react-native";
import { FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Footer = ({ state, navigation }) => {
    const insets = useSafeAreaInsets();
    const currentRoute = state.routes[state.index].name;
    const [activeTab, setActiveTab] = React.useState(currentRoute);

    React.useEffect(() => {
        setActiveTab(currentRoute);
    }, [currentRoute]);

    const tabs = [
        { name: "Inicio", icon: "home", isMCI: false, route: "Inicio" },
        { name: "Ganados", icon: "cow", isMCI: true, route: "Ganados" },
        { name: "Sanidad", icon: "medical-bag", isMCI: true, route: "Sanidad" },
        { name: "Gestación", icon: "heart-pulse", isMCI: true, route: "Reproduccion" },
        { name: "Finanzas", icon: "money", isMCI: false, route: "Finanzas" },
    ];

    return (
        <View style={[styles.footerContainer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
            <View style={styles.footerContent}>
                {tabs.map((tab) => {
                    const isActive = activeTab === tab.route;
                    return (
                        <Pressable
                            key={tab.route}
                            style={styles.btn}
                            onPress={() => {
                                setActiveTab(tab.route);
                                setTimeout(() => {
                                    if (tab.route === 'Ganados') {
                                        navigation.navigate('Ganados', { screen: 'GanadosLista' });
                                    } else {
                                        navigation.navigate(tab.route);
                                    }
                                }, 0);
                            }}
                            android_ripple={{ borderless: true, radius: 30 }}
                        >
                            <View style={styles.iconContainer}>
                                {tab.isMCI ? (
                                    <MaterialCommunityIcons
                                        name={tab.icon}
                                        color={isActive ? "#10B981" : "#64748B"}
                                        size={22}
                                    />
                                ) : (
                                    <FontAwesome
                                        name={tab.icon}
                                        color={isActive ? "#10B981" : "#64748B"}
                                        size={20}
                                    />
                                )}
                            </View>
                            <Text style={[styles.text, isActive && styles.textActive]}>
                                {tab.name}
                            </Text>
                            {isActive && <View style={styles.activeLine} />}
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
};

export default Footer;

const styles = StyleSheet.create({
    footerContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: "#FFFFFF",
        // Sombras
        shadowColor: "#0F172A",
        shadowOffset: {
            width: 0,
            height: -4,
        },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 10,
        borderTopWidth: 1,
        borderColor: '#E2E8F0',
    },
    footerContent: {
        flexDirection: 'row',
        alignItems: "center",
        justifyContent: "space-between",
        height: 60,
    },
    btn: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        height: '100%',
        position: 'relative',
        paddingTop: 6,
        paddingBottom: 4,
    },
    iconContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        height: 24,
    },
    text: {
        color: "#64748B",
        fontSize: 10,
        marginTop: 2,
        fontWeight: '500',
    },
    textActive: {
        color: "#10B981",
        fontWeight: '700',
    },
    activeLine: {
        width: 20,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: '#10B981',
        position: 'absolute',
        bottom: 0,
    }
});