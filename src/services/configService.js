import { getDB } from "../database/bd";

// Obtener valor de configuración
export const obtenerConfiguracion = async (clave) => {
    try {
        const bd = await getDB();
        const result = await bd.getFirstAsync('SELECT valor FROM configuracion WHERE clave = ?', clave);
        return result ? result.valor : null;
    } catch (error) {
        console.error(`Error obteniendo configuración ${clave}:`, error);
        return null;
    }
};

// Guardar valor de configuración
export const guardarConfiguracion = async (clave, valor) => {
    try {
        const bd = await getDB();
        await bd.runAsync(
            'INSERT OR REPLACE INTO configuracion (clave, valor) VALUES (?, ?)',
            clave, valor.toString()
        );
        return true;
    } catch (error) {
        console.error(`Error guardando configuración ${clave}:`, error);
        throw error;
    }
};

export const configService = {
    obtenerConfiguracion,
    guardarConfiguracion
};
