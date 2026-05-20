/**
 * Utilidades para manejo de fechas sin desfases de zona horaria (Timezone Offset).
 * En SQLite guardamos la fecha local en formato texto 'YYYY-MM-DD'.
 */

/**
 * Obtiene la fecha local actual (o de un objeto Date dado) como texto 'YYYY-MM-DD'.
 * Esto evita el desfase de toISOString() que en zonas horarias negativas (como UTC-5)
 * puede devolver el día de mañana si se ejecuta por la tarde/noche.
 * 
 * @param {Date} [date] - Fecha a convertir. Por defecto es la fecha actual.
 * @returns {string} Fecha en formato 'YYYY-MM-DD'
 */
export const obtenerFechaLocal = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Convierte un string de fecha local 'YYYY-MM-DD' a un objeto Date de JS local.
 * Esto evita que Date lo interprete como UTC y le reste horas/días al mostrarlo.
 * 
 * @param {string} fechaStr - Fecha en formato 'YYYY-MM-DD'
 * @returns {Date} Objeto Date configurado en el día local
 */
export const parseFecha = (fechaStr) => {
    if (!fechaStr) return new Date();
    const [year, month, day] = fechaStr.split('-').map(Number);
    return new Date(year, month - 1, day);
};

/**
 * Formatea un string 'YYYY-MM-DD' a un formato amigable para el usuario (ej: 19 may. 2026).
 * 
 * @param {string} fechaStr - Fecha en formato 'YYYY-MM-DD'
 * @returns {string} Fecha formateada amigable
 */
export const formatFecha = (fechaStr) => {
    if (!fechaStr) return '—';
    const [year, month, day] = fechaStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
};
