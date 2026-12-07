import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { animalIndividualServicio } from './animalIndividualService';
import { obtenerDosisPendientes, obtenerDosisPendientesProximas } from './tratamientoService';
import { obtenerFechaLocal } from '../utils/dateUtils';

// Configuración global del manejador de notificaciones
try {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        }),
    });
} catch (error) {
    console.log("Advertencia: No se pudo configurar el manejador de notificaciones (Expo Go restricción).");
}

// Helper: calcula los segundos desde ahora hasta una fecha futura
const secondsUntil = (targetDate) => {
    const now = new Date();
    const diff = Math.floor((targetDate.getTime() - now.getTime()) / 1000);
    return diff > 0 ? diff : null;
};

export const notificationService = {
    // 1. Solicitar permisos
    registerForPushNotificationsAsync: async () => {
        try {
            if (Platform.OS === 'android') {
                await Notifications.setNotificationChannelAsync('default', {
                    name: 'default',
                    importance: Notifications.AndroidImportance.MAX,
                    vibrationPattern: [0, 250, 250, 250],
                    lightColor: '#FF231F7C',
                });
            }

            const { status: existingStatus } = await Notifications.getPermissionsAsync();
            let finalStatus = existingStatus;

            if (existingStatus !== 'granted') {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }

            if (finalStatus !== 'granted') {
                console.log('Permiso de notificaciones denegado');
                return false;
            }

            return true;
        } catch (error) {
            console.log('Error en registro de notificaciones (posible restricción de Expo Go):', error.message);
            return false;
        }
    },

    // 2. Reprogramar todas las notificaciones (Partos y Tratamientos)
    reprogramarTodo: async () => {
        try {
            await Notifications.cancelAllScheduledNotificationsAsync();
            await notificationService.scheduleBirthNotifications();
            await notificationService.scheduleTreatmentNotifications();
        } catch (error) {
            console.log('Error reprogramando notificaciones:', error);
        }
    },

    // 3. Programar notificaciones de parto
    scheduleBirthNotifications: async () => {
        try {
            const gestacionesActivas = await animalIndividualServicio.obtenerGestacionesActivas();
            console.log(`Encontradas ${gestacionesActivas.length} gestaciones activas para notificar.`);

            const hoy = new Date();
            hoy.setHours(0, 0, 0, 0);

            for (const gestacion of gestacionesActivas) {
                const fechaParto = new Date(gestacion.fecha_estimada_parto + 'T12:00:00');
                const nombreAnimal = gestacion.animal_nombre;

                // Programar alertas en hitos clave (1, 3, y 7 días antes del parto)
                const hitosDias = [1, 3, 7];

                for (const dias of hitosDias) {
                    const triggerDate = new Date(fechaParto);
                    triggerDate.setDate(triggerDate.getDate() - dias);
                    triggerDate.setHours(8, 0, 0, 0); // Notificar a las 8:00 AM

                    const segs = secondsUntil(triggerDate);
                    if (segs && segs > 0) {
                        await Notifications.scheduleNotificationAsync({
                            content: {
                                title: "🤰 Próximo nacimiento",
                                body: `Falta${dias !== 1 ? 'n' : ''} ${dias} día${dias !== 1 ? 's' : ''} para el parto de ${nombreAnimal}.`,
                                data: { animalId: gestacion.animal_id },
                            },
                            trigger: {
                                type: 'timeInterval',
                                seconds: segs,
                                channelId: 'default',
                            },
                        });
                    }
                }

                // Alerta inmediata si es extremadamente urgente (hoy/mañana)
                const diffTime = fechaParto - hoy;
                const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                if (diasRestantes <= 1 && diasRestantes >= 0) {
                    await Notifications.scheduleNotificationAsync({
                        content: {
                            title: "🚨 ¡Atención Partera!",
                            body: `La vaca ${nombreAnimal} está programada para parir HOY o MAÑANA. ¡Revísala!`,
                            data: { animalId: gestacion.animal_id },
                        },
                        trigger: null, // Inmediato
                    });
                }
            }

        } catch (error) {
            console.log('Error programando notificaciones de parto:', error);
        }
    },

    // 4. Programar notificaciones de tratamientos pendientes (dos veces al día)
    scheduleTreatmentNotifications: async () => {
        try {
            // Obtenemos las dosis pendientes de hoy y de los próximos 7 días
            const dosisPendientes = await obtenerDosisPendientesProximas(7);
            const fechaHoyStr = obtenerFechaLocal();

            console.log(`Programando notificaciones para ${dosisPendientes.length} dosis en los próximos 7 días.`);

            for (const dosis of dosisPendientes) {
                // Programar alertas a las 8:00 y a las 16:00
                const horasRemind = [8, 16];
                for (const hora of horasRemind) {
                    let triggerDate;
                    let bodyText;

                    if (dosis.fecha_programada <= fechaHoyStr) {
                        // Para dosis de hoy o atrasadas, recordar hoy a las horas indicadas
                        triggerDate = new Date();
                        triggerDate.setHours(hora, 0, 0, 0);
                        bodyText = `Recuerda aplicar ${dosis.medicamento} a ${dosis.animal_nombre} hoy.`;
                    } else {
                        // Para dosis futuras, programar para su respectiva fecha a las horas indicadas
                        const [y, m, d] = dosis.fecha_programada.split('-').map(Number);
                        triggerDate = new Date(y, m - 1, d, hora, 0, 0);
                        bodyText = `Recordatorio: Hoy corresponde aplicar ${dosis.medicamento} a ${dosis.animal_nombre}.`;
                    }

                    const segs = secondsUntil(triggerDate);
                    if (segs && segs > 0) {
                        await Notifications.scheduleNotificationAsync({
                            content: {
                                title: "💊 Tratamiento Programado",
                                body: bodyText,
                                data: { animalId: dosis.animal_id },
                            },
                            trigger: {
                                type: 'timeInterval',
                                seconds: segs,
                                channelId: 'default',
                            },
                        });
                    }
                }
            }
        } catch (error) {
            console.log('Error programando tratamientos:', error);
        }
    }
};
