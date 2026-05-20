import { getDB } from "../database/bd";

// Constantes de tipos
export const TIPOS_FINANZA = {
    INGRESO: 'ingreso',
    EGRESO: 'egreso'
};

// Constantes de razones con metadata
export const RAZONES_FINANZA = {
    // Ingresos
    VENTA_ANIMAL: { key: 'venta_animal', tipo: 'ingreso', label: 'Venta de animal', vinculaAnimal: true },
    VENTA_LECHE: { key: 'venta_leche', tipo: 'ingreso', label: 'Venta de leche', vinculaAnimal: false },
    VENTA_QUESO: { key: 'venta_queso', tipo: 'ingreso', label: 'Venta de queso', vinculaAnimal: false },
    VENTA_CRIA: { key: 'venta_cria', tipo: 'ingreso', label: 'Venta de cría', vinculaAnimal: true },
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

        // Insertar finanza
        const result = await bd.runAsync(
            'INSERT INTO finanzas (tipo, razon, monto, descripcion, fecha) VALUES (?, ?, ?, ?, ?)',
            tipo, razon, monto, descripcion, fecha || new Date().toISOString()
        );

        const finanzaId = result.lastInsertRowId;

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
                }
            }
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
        await bd.runAsync('DELETE FROM finanzas WHERE id = ?', id);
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
    obtenerRazonesPorTipo,
    TIPOS_FINANZA,
    RAZONES_FINANZA
};
