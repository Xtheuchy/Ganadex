import { getDB } from "../database/bd";

const cache = {};

// Obtener valor de configuración
export const obtenerConfiguracion = async (clave) => {
    if (clave in cache) {
        return cache[clave];
    }
    try {
        const bd = await getDB();
        const result = await bd.getFirstAsync('SELECT valor FROM configuracion WHERE clave = ?', clave);
        const valor = result ? result.valor : null;
        cache[clave] = valor;
        return valor;
    } catch (error) {
        console.error(`Error obteniendo configuración ${clave}:`, error);
        return null;
    }
};

// Obtener valor de configuración de forma síncrona (desde el caché de memoria)
export const obtenerConfiguracionSincrona = (clave) => {
    return cache[clave] || null;
};

// Guardar valor de configuración
export const guardarConfiguracion = async (clave, valor) => {
    try {
        const bd = await getDB();
        const valorStr = valor !== null && valor !== undefined ? valor.toString() : '';
        await bd.runAsync(
            'INSERT OR REPLACE INTO configuracion (clave, valor) VALUES (?, ?)',
            clave, valorStr
        );
        cache[clave] = valorStr;
        return true;
    } catch (error) {
        console.error(`Error guardando configuración ${clave}:`, error);
        throw error;
    }
};

// Eliminar configuración
export const eliminarConfiguracion = async (clave) => {
    try {
        const bd = await getDB();
        await bd.runAsync('DELETE FROM configuracion WHERE clave = ?', clave);
        delete cache[clave];
        return true;
    } catch (error) {
        console.error(`Error eliminando configuración ${clave}:`, error);
        throw error;
    }
};

// Limpiar el caché de configuración
export const limpiarCacheConfiguracion = () => {
    for (const key in cache) {
        delete cache[key];
    }
};

export const configService = {
    obtenerConfiguracion,
    obtenerConfiguracionSincrona,
    guardarConfiguracion,
    eliminarConfiguracion,
    limpiarCacheConfiguracion
};
