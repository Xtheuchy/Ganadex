/**
 * Calcula los días desde la fecha de nacimiento.
 */
export const calcularDiasDesdeNacimiento = (fechaNacimiento, edadEstatica) => {
    if (fechaNacimiento) {
        const nacimiento = new Date(fechaNacimiento + 'T12:00:00');
        const hoy = new Date();
        const diffMs = hoy - nacimiento;
        const dias = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        return dias > 0 ? dias : 0;
    }
    return parseInt(edadEstatica) || 0;
};

/**
 * Formatea la edad en días a un texto legible
 * - Menos de 30 días: muestra en días
 * - 30+ días: muestra en meses
 * - 365+ días: muestra en años y meses
 * 
 * Esta función no consume RAM extra, se calcula al renderizar
 */
export const formatearEdad = (dias) => {
    if (!dias || dias < 0) return '0 días';
    
    dias = parseInt(dias);
    
    // Menos de 30 días
    if (dias < 30) {
        return `${dias} ${dias === 1 ? 'día' : 'días'}`;
    }
    
    // Menos de 365 días (mostrar en meses)
    if (dias < 365) {
        const meses = Math.floor(dias / 30);
        const diasRestantes = dias % 30;
        
        if (diasRestantes === 0) {
            return `${meses} ${meses === 1 ? 'mes' : 'meses'}`;
        }
        return `${meses} ${meses === 1 ? 'mes' : 'meses'}`;
    }
    
    // 365+ días (mostrar en años y meses)
    const anios = Math.floor(dias / 365);
    const diasRestantes = dias % 365;
    const meses = Math.floor(diasRestantes / 30);
    
    if (meses === 0) {
        return `${anios} ${anios === 1 ? 'año' : 'años'}`;
    }
    
    return `${anios} ${anios === 1 ? 'año' : 'años'} y ${meses} ${meses === 1 ? 'mes' : 'meses'}`;
};

/**
 * Obtiene el icono apropiado según la edad
 */
export const obtenerIconoEdad = (dias) => {
    if (dias < 30) return 'clock-o';
    if (dias < 365) return 'calendar';
    return 'birthday-cake';
};
