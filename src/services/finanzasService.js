import { getDB } from "../database/bd";
import { DeviceEventEmitter } from "react-native";

// Constantes de tipos
export const TIPOS_FINANZA = {
    INGRESO: 'ingreso',
    EGRESO: 'egreso'
};

// Constantes de razones con metadata
export const RAZONES_FINANZA = {
    // Ingresos
    VENTA_ANIMAL: { key: 'venta_animal', tipo: 'ingreso', label: 'Venta de animal', vinculaAnimal: true },
    OTRO_INGRESO: { key: 'otro_ingreso', tipo: 'ingreso', label: 'Otro ingreso', vinculaAnimal: false },
    // Egresos
    ALIMENTACION: { key: 'alimentacion', tipo: 'egreso', label: 'Alimentación', vinculaAnimal: false },
    MEDICINA: { key: 'medicina', tipo: 'egreso', label: 'Medicina', vinculaAnimal: true },
    VETERINARIO: { key: 'veterinario', tipo: 'egreso', label: 'Veterinario', vinculaAnimal: true },
    VACUNA: { key: 'vacuna', tipo: 'egreso', label: 'Vacuna', vinculaAnimal: true },
    MANO_OBRA: { key: 'mano_obra', tipo: 'egreso', label: 'Mano de obra', vinculaAnimal: false },
    TRANSPORTE: { key: 'transporte', tipo: 'egreso', label: 'Transporte', vinculaAnimal: false },
    OTRO_EGRESO: { key: 'otro_egreso', tipo: 'egreso', label: 'Otro egreso', vinculaAnimal: false }
};

// Helper para obtener razones por tipo
export const obtenerRazonesPorTipo = (tipo) => {
    return Object.values(RAZONES_FINANZA).filter(r => r.tipo === tipo);
};

// 1.- Crear nueva finanza (con animales opcionales)
export const crearFinanza = async (tipo, razon, monto, descripcion, fecha, animalesIds = []) => {
    try {
        const bd = await getDB();
        let finanzaId;
        let seResolvioVenta = false;

        await bd.withTransactionAsync(async () => {
            // Insertar finanza
            const result = await bd.runAsync(
                'INSERT INTO finanzas (tipo, razon, monto, descripcion, fecha) VALUES (?, ?, ?, ?, ?)',
                tipo, razon, monto, descripcion, fecha || new Date().toISOString()
            );

            finanzaId = result.lastInsertRowId;

            // Insertar relaciones con animales si existen
            if (animalesIds && animalesIds.length > 0) {
                for (const animalId of animalesIds) {
                    await bd.runAsync(
                        'INSERT INTO finanzas_animales (finanza_id, animal_id) VALUES (?, ?)',
                        finanzaId, animalId
                    );

                    // Si es una venta de animal, cambiamos el estado del animal a "vendido"
                    if (razon === 'venta_animal') {
                        await bd.runAsync(
                            'UPDATE animales SET estado = "vendido" WHERE id = ?',
                            animalId
                        );
                        // Cancelar gestaciones activas para este animal vendido
                        await bd.runAsync(
                            `UPDATE gestacion SET estado = 'cancelado' WHERE animal_id = ? AND estado IN ('pendiente', 'confirmado')`,
                            animalId
                        );
                        seResolvioVenta = true;
                    }
                }
            }
        });

        if (seResolvioVenta) {
            DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');
        }

        return finanzaId;
    } catch (error) {
        throw error;
    }
};

// 2.- Obtener todas las finanzas
export const obtenerFinanzas = async () => {
    try {
        const bd = await getDB();
        const finanzas = await bd.getAllAsync('SELECT * FROM finanzas ORDER BY fecha DESC, id DESC');
        return finanzas;
    } catch (error) {
        throw error;
    }
};

// 3.- Obtener finanzas por tipo (ingreso/egreso)
export const obtenerFinanzasPorTipo = async (tipo) => {
    try {
        const bd = await getDB();
        const finanzas = await bd.getAllAsync(
            'SELECT * FROM finanzas WHERE tipo = ? ORDER BY fecha DESC',
            tipo
        );
        return finanzas;
    } catch (error) {
        throw error;
    }
};

// 4.- Obtener resumen mensual
export const obtenerResumenMensual = async (anio, mes) => {
    try {
        const bd = await getDB();
        const fechaInicio = `${anio}-${String(mes).padStart(2, '0')}-01`;

        const ingresos = await bd.getFirstAsync(
            `SELECT COALESCE(SUM(monto), 0) as total FROM finanzas 
             WHERE tipo = 'ingreso' AND date(fecha) BETWEEN date(?) AND date(?, '+1 month', '-1 day')`,
            fechaInicio, fechaInicio
        );

        const egresos = await bd.getFirstAsync(
            `SELECT COALESCE(SUM(monto), 0) as total FROM finanzas 
             WHERE tipo = 'egreso' AND date(fecha) BETWEEN date(?) AND date(?, '+1 month', '-1 day')`,
            fechaInicio, fechaInicio
        );

        return {
            ingresos: ingresos?.total || 0,
            egresos: egresos?.total || 0,
            balance: (ingresos?.total || 0) - (egresos?.total || 0)
        };
    } catch (error) {
        throw error;
    }
};



// 5.- Obtener animales vinculados a una finanza
export const obtenerAnimalesDeFinanza = async (finanzaId) => {
    try {
        const bd = await getDB();
        const animales = await bd.getAllAsync(
            `SELECT a.* FROM animales a
             JOIN finanzas_animales fa ON a.id = fa.animal_id
             WHERE fa.finanza_id = ?`,
            finanzaId
        );
        return animales;
    } catch (error) {
        throw error;
    }
};

// 6.- Eliminar finanza
export const eliminarFinanza = async (id) => {
    try {
        const bd = await getDB();
        let seResolvioVenta = false;

        await bd.withTransactionAsync(async () => {
            // Obtener la finanza y sus animales asociados para restaurar estado si era venta
            const finanza = await bd.getFirstAsync('SELECT * FROM finanzas WHERE id = ?', id);
            const animalesAsociados = await bd.getAllAsync('SELECT animal_id FROM finanzas_animales WHERE finanza_id = ?', id);

            if (finanza && finanza.razon === 'venta_animal') {
                for (const ant of animalesAsociados) {
                    await bd.runAsync('UPDATE animales SET estado = "activo" WHERE id = ?', ant.animal_id);
                }
                seResolvioVenta = true;
            }

            // Eliminar la finanza (la relación se elimina en cascada)
            await bd.runAsync('DELETE FROM finanzas WHERE id = ?', id);
        });

        if (seResolvioVenta) {
            DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');
        }

        return true;
    } catch (error) {
        throw error;
    }
};

// 7.- Actualizar finanza
export const actualizarFinanza = async (id, tipo, razon, monto, descripcion, fecha, animalesIds = []) => {
    try {
        const bd = await getDB();
        let seResolvioVenta = false;

        await bd.withTransactionAsync(async () => {
            // 1. Obtener la finanza y sus animales anteriores para revertir cambios de estado si era venta_animal
            const finanzaAnterior = await bd.getFirstAsync('SELECT * FROM finanzas WHERE id = ?', id);
            const animalesAnteriores = await bd.getAllAsync('SELECT animal_id FROM finanzas_animales WHERE finanza_id = ?', id);

            // Si la razón anterior era venta_animal, restaurar los animales anteriores a 'activo'
            if (finanzaAnterior && finanzaAnterior.razon === 'venta_animal') {
                for (const ant of animalesAnteriores) {
                    await bd.runAsync('UPDATE animales SET estado = "activo" WHERE id = ?', ant.animal_id);
                }
                seResolvioVenta = true;
            }

            // 2. Actualizar la finanza
            await bd.runAsync(
                'UPDATE finanzas SET tipo = ?, razon = ?, monto = ?, descripcion = ?, fecha = ? WHERE id = ?',
                tipo, razon, monto, descripcion, fecha, id
            );

            // 3. Eliminar relaciones antiguas de animales
            await bd.runAsync('DELETE FROM finanzas_animales WHERE finanza_id = ?', id);

            // 4. Insertar las nuevas relaciones e implementar lógica de venta
            if (animalesIds && animalesIds.length > 0) {
                for (const animalId of animalesIds) {
                    await bd.runAsync(
                        'INSERT INTO finanzas_animales (finanza_id, animal_id) VALUES (?, ?)',
                        id, animalId
                    );

                    if (razon === 'venta_animal') {
                        await bd.runAsync(
                            'UPDATE animales SET estado = "vendido" WHERE id = ?',
                            animalId
                        );
                        await bd.runAsync(
                            `UPDATE gestacion SET estado = 'cancelado' WHERE animal_id = ? AND estado IN ('pendiente', 'confirmado')`,
                            animalId
                        );
                        seResolvioVenta = true;
                    }
                }
            }
        });

        // Si se resolvió venta o si antes era venta, reprogramar notificaciones
        if (seResolvioVenta) {
            DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');
        }

        return true;
    } catch (error) {
        throw error;
    }
};

export const finanzasServicio = {
    crearFinanza,
    obtenerFinanzas,
    obtenerFinanzasPorTipo,
    obtenerResumenMensual,
    obtenerAnimalesDeFinanza,
    eliminarFinanza,
    actualizarFinanza,
    obtenerRazonesPorTipo,
    TIPOS_FINANZA,
    RAZONES_FINANZA
};

