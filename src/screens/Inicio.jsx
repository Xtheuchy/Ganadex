import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Dimensions, Image } from 'react-native';
import { FontAwesome5, MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import Layout from '../Layout/Layout';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { animalIndividualServicio } from '../services/animalIndividualService';
import { finanzasServicio } from '../services/finanzasService';
import { configService } from '../services/configService';
import { obtenerDosisPendientes, marcarDosisCompletada } from '../services/tratamientoService';
import { notificationService } from '../services/notificationService';
import { formatFecha } from '../utils/dateUtils';

const { width } = Dimensions.get('window');

export default function Inicio({ navigation }) {
  const [totalAnimales, setTotalAnimales] = useState(0);
  const [especiesConteo, setEspeciesConteo] = useState([]);
  const [alertas, setAlertas] = useState([]);
  const [dosisPendientes, setDosisPendientes] = useState([]);
  const [resumen, setResumen] = useState({ ingresos: 0, egresos: 0, balance: 0 });
  const [nombreGranja, setNombreGranja] = useState('Ganadero');

  useFocusEffect(
    React.useCallback(() => {
      cargarDatos();
    }, [])
  );

  const cargarDatos = async () => {
    try {
      const ahora = new Date();
      const [total, proximosPartos, resumenMensual, nombre, dosis, especies] = await Promise.all([
        animalIndividualServicio.contarTotalAnimales(),
        animalIndividualServicio.obtenerProximosPartos(),
        finanzasServicio.obtenerResumenMensual(ahora.getFullYear(), ahora.getMonth() + 1),
        configService.obtenerConfiguracion('NOMBRE_GRANJA'),
        obtenerDosisPendientes(),
        animalIndividualServicio.contarAnimalesPorEspecie()
      ]);
      setTotalAnimales(total);
      setAlertas(proximosPartos);
      setResumen(resumenMensual);
      setDosisPendientes(dosis);
      setEspeciesConteo(especies);
      if (nombre) setNombreGranja(nombre);
    } catch (error) {
      console.log('Error cargando datos', error);
    }
  };

  const completarDosis = async (dosisId, tratamientoId, animalId, medicamento, fechaProgramada) => {
    try {
      await marcarDosisCompletada(dosisId, tratamientoId, animalId, medicamento, fechaProgramada);
      cargarDatos(); // recargar
      notificationService.reprogramarTodo();
    } catch (e) {
      console.log('Error al completar dosis', e);
    }
  };

  // Botones de Acción Rápida
  const QuickAction = ({ icon, label, color, onPress }) => (
    <TouchableOpacity style={styles.actionBtn} onPress={onPress}>
      <View style={[styles.actionIcon, { backgroundColor: color + '20' }]}>
        <MaterialCommunityIcons name={icon} size={28} color={color} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Layout>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* HEADER SIMPLE */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.greeting}>¡Hola, Gran Ganadero!</Text>
              <MaterialCommunityIcons name="crown" size={22} color="#F59E0B" />
            </View>
            <Text style={styles.subtitle}>Granja: {nombreGranja}</Text>
          </View>
        </View>

        {/* TARJETA PRINCIPAL (Total Animales) */}
        <LinearGradient
          colors={['#10B981', '#059669']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.mainCard}
        >
          <View>
            <Text style={styles.mainCardLabel}>Total Activos</Text>
            <Text style={styles.mainCardValue}>{totalAnimales}</Text>
            <Text style={styles.mainCardSub}>Animales en granja</Text>
          </View>
          <MaterialCommunityIcons name="cow" size={60} color="#ffffff50" style={styles.mainIcon} />
        </LinearGradient>

        {/* CONTEO POR ESPECIE */}
        {especiesConteo.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Especies en Granja</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.especiesRow}>
              {especiesConteo.map((esp) => (
                <View key={esp.id} style={styles.especieCard}>
                  {esp.imagen ? (
                    <Image source={{ uri: esp.imagen }} style={styles.especieImg} />
                  ) : (
                    <View style={styles.especieImgPlaceholder}>
                      <MaterialCommunityIcons name="cow" size={20} color="#64748B" />
                    </View>
                  )}
                  <Text style={styles.especieNombre} numberOfLines={1}>{esp.nombre}</Text>
                  <View style={styles.especieBadge}>
                    <Text style={styles.especieTotal}>{esp.total}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* RESUMEN FINANCIERO (Grid) */}
        <Text style={styles.sectionTitle}>Finanzas del Mes</Text>
        <View style={styles.statsGrid}>
          {/* Ingresos */}
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#10B98115' }]}>
              <Ionicons name="arrow-up" size={18} color="#10B981" />
            </View>
            <Text style={styles.statLabel}>Ingresos</Text>
            <Text style={[styles.statValue, { color: '#10B981' }]}>
              s/.{resumen.ingresos.toFixed(0)}
            </Text>
          </View>

          {/* Egresos */}
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#EF444415' }]}>
              <Ionicons name="arrow-down" size={18} color="#EF4444" />
            </View>
            <Text style={styles.statLabel}>Egresos</Text>
            <Text style={[styles.statValue, { color: '#EF4444' }]}>
              s/.{resumen.egresos.toFixed(0)}
            </Text>
          </View>

          {/* Balance */}
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#3B82F615' }]}>
              <Ionicons name="wallet-outline" size={18} color="#3B82F6" />
            </View>
            <Text style={styles.statLabel}>Balance</Text>
            <Text style={[styles.statValue, { color: resumen.balance >= 0 ? '#10B981' : '#EF4444' }]}>
              s/.{resumen.balance.toFixed(0)}
            </Text>
          </View>
        </View>

        {/* TRATAMIENTOS PENDIENTES */}
        {dosisPendientes.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Tratamientos Pendientes</Text>
            {dosisPendientes.map((dosis, index) => {
              // Calcular días atrasados si aplica
              const hoy = new Date();
              hoy.setHours(0, 0, 0, 0);
              const [y, m, d] = dosis.fecha_programada.split('-').map(Number);
              const fechaProg = new Date(y, m - 1, d);
              const diff = Math.floor((hoy - fechaProg) / (1000 * 60 * 60 * 24));
              const esAtrasado = diff > 0;

              return (
                <View key={index} style={[styles.alertCard, { borderLeftColor: '#EF4444' }]}>
                  <View style={[styles.alertIconBox, { backgroundColor: '#EF444415' }]}>
                    <MaterialCommunityIcons name="medical-bag" size={22} color="#EF4444" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.alertTitle}>{dosis.animal_nombre} {dosis.animal_arete ? `(#${dosis.animal_arete})` : ''}</Text>
                    <Text style={styles.alertDesc}>
                      <Text style={{ fontWeight: '700', color: '#1E293B' }}>{dosis.medicamento}</Text> • {dosis.dosis}
                    </Text>
                    {esAtrasado && <Text style={{ fontSize: 11, color: '#EF4444', fontWeight: '700', marginTop: 2 }}>Atrasado {diff} día(s)</Text>}
                  </View>
                  <TouchableOpacity
                    style={styles.checkBtn}
                    onPress={() => completarDosis(dosis.dosis_id, dosis.tratamiento_id, dosis.animal_id, dosis.medicamento, dosis.fecha_programada)}
                  >
                    <Ionicons name="checkmark" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>
              )
            })}
          </>
        )}

        {/* ALERTAS ESTILO NOTIFICACIÓN */}
        <Text style={styles.sectionTitle}>Próximos Partos</Text>
        {alertas.length > 0 ? (
          alertas.map((alerta, index) => {
            const fechaStr = alerta.fecha_estimada_parto.split('T')[0];
            const [anio, mes, dia] = fechaStr.split('-').map(Number);
            const targetDate = new Date(anio, mes - 1, dia);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const diffTime = targetDate - today;
            const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            // Color semántico según urgencia
            const isUrgent = diasRestantes <= 3;
            const alertColor = isUrgent ? '#EF4444' : '#F59E0B';

            return (
              <View key={index} style={[styles.alertCard, { borderLeftColor: alertColor }]}>
                <View style={[styles.alertIconBox, { backgroundColor: alertColor + '15' }]}>
                  <MaterialCommunityIcons name="baby-carriage" size={22} color={alertColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.alertTitle}>Parto Estimado</Text>
                  <Text style={styles.alertDesc}>
                    <Text style={{ fontWeight: '700', color: '#1E293B' }}>{alerta.animal_nombre}</Text> • faltan {diasRestantes} días
                  </Text>
                  <Text style={styles.alertDate}>{formatFecha(fechaStr)}</Text>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="check-circle-outline" size={32} color="#64748B" />
            <Text style={styles.emptyText}>No hay partos próximos</Text>
          </View>
        )}

      </ScrollView>
    </Layout>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 6,
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 14,
    color: '#94A3B8',
  },
  profileBtn: {
    padding: 10,
    backgroundColor: '#1E293B',
    borderRadius: 12,
  },
  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#1E293B',
  },

  // Main Card
  mainCard: {
    borderRadius: 20,
    padding: 22,
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  mainCardLabel: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  mainCardValue: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '800',
  },
  mainCardSub: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  mainIcon: {
    opacity: 0.25,
  },

  // Sections
  sectionTitle: {
    color: '#1E293B',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
    marginTop: 10,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 2,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statLabel: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },

  // Alerts
  alertCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    alignItems: 'center',
    gap: 12,
    borderLeftWidth: 5,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  alertIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertTitle: {
    color: '#1E293B',
    fontWeight: '700',
    fontSize: 14,
  },
  alertDesc: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  alertDate: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 4,
    fontWeight: '500',
  },
  checkBtn: {
    backgroundColor: '#10B981',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 20,
  },
  emptyText: {
    color: '#64748B',
    marginTop: 8,
    fontSize: 13,
    fontWeight: '500',
  },
  especiesRow: {
    gap: 12,
    paddingBottom: 8,
  },
  especieCard: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    width: 88,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 10,
  },
  especieImg: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
  },
  especieImgPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  especieNombre: {
    fontSize: 11,
    color: '#1E293B',
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  especieBadge: {
    backgroundColor: '#10B98115',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  especieTotal: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
  },
});