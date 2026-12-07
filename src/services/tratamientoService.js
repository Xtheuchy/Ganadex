import { getDB } from "../database/bd";
import { obtenerFechaLocal } from "../utils/dateUtils";
import { DeviceEventEmitter } from "react-native";

// Crear tratamiento y sus dosis (con intervalo personalizado)
export const crearTratamiento = async (animalId, enfermedad, medicamento, dosis, fechaInicio, fechaFinal, intervalo = 1) => {
    const bd = await getDB();
    const intValue = Math.max(1, parseInt(intervalo, 10) || 1);

    let tratamientoId;
    await bd.withTransactionAsync(async () => {
        // Insertar el tratamiento general con el intervalo
        const result = await bd.runAsync(
            'INSERT INTO tratamientos (animal_id, enfermedad, medicamento, dosis, fecha_inicio, fecha_final, intervalo) VALUES (?, ?, ?, ?, ?, ?, ?)',
            animalId, enfermedad, medicamento, dosis, fechaInicio, fechaFinal, intValue
        );
        tratamientoId = result.lastInsertRowId;

        // Registrar en el historial que se inició un tratamiento
        await bd.runAsync(
            "INSERT INTO historial_animal (animal_id, tipo_evento, fecha, descripcion) VALUES (?, 'tratamiento', ?, ?)",
            animalId, fechaInicio, `Tratamiento Agendado: ${medicamento} por ${enfermedad || 'rutina'}. Dosis: ${dosis}. Cada ${intValue} día(s).`
        );

        // Generar tareas en tratamientos_dosis con el intervalo correspondiente
        const inicio = new Date(fechaInicio + 'T12:00:00');
        const final = new Date(fechaFinal + 'T12:00:00');

        // Evitar bucles infinitos en caso de error de fecha
        const msPorDia = 1000 * 60 * 60 * 24;
        const diasDiferencia = Math.floor((final - inicio) / msPorDia) + 1;
        const totalDias = Math.min(Math.max(1, diasDiferencia), 365); // Máximo 1 año de tratamiento por si acaso

        for (let i = 0; i < totalDias; i += intValue) {
            const fechaActual = new Date(inicio.getTime() + (i * msPorDia));
            const fechaProgramada = obtenerFechaLocal(fechaActual);

            await bd.runAsync(
                'INSERT INTO tratamientos_dosis (tratamiento_id, animal_id, fecha_programada) VALUES (?, ?, ?)',
                tratamientoId, animalId, fechaProgramada
            );
        }
    });

    // Notificar reprogramación
    DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');

    return tratamientoId;
};

// Obtener recordatorios de hoy o atrasados
export const obtenerDosisPendientes = async () => {
    const bd = await getDB();
    const hoy = obtenerFechaLocal();

    return bd.getAllAsync(`
        SELECT td.id as dosis_id, td.fecha_programada, 
               t.id as tratamiento_id, t.enfermedad, t.medicamento, t.dosis,
               a.id as animal_id, a.nombre as animal_nombre, a.arete as animal_arete, a.imagen as animal_imagen
        FROM tratamientos_dosis td
        INNER JOIN tratamientos t ON td.tratamiento_id = t.id
        INNER JOIN animales a ON td.animal_id = a.id
        WHERE td.estado = 'pendiente' AND td.fecha_programada <= ? AND t.estado = 'activo'
        ORDER BY td.fecha_programada ASC
    `, hoy);
};

// Obtener dosis pendientes para los próximos N días (por defecto 7) para programar notificaciones futuras
export const obtenerDosisPendientesProximas = async (dias = 7) => {
    const bd = await getDB();

    // Calcular la fecha límite (hoy + dias)
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() + dias);
    const limiteStr = obtenerFechaLocal(fechaLimite);

    return bd.getAllAsync(`
        SELECT td.id as dosis_id, td.fecha_programada, 
               t.id as tratamiento_id, t.enfermedad, t.medicamento, t.dosis,
               a.id as animal_id, a.nombre as animal_nombre, a.arete as animal_arete, a.imagen as animal_imagen
        FROM tratamientos_dosis td
        INNER JOIN tratamientos t ON td.tratamiento_id = t.id
        INNER JOIN animales a ON td.animal_id = a.id
        WHERE td.estado = 'pendiente' AND td.fecha_programada <= ? AND t.estado = 'activo'
        ORDER BY td.fecha_programada ASC
    `, limiteStr);
};


// Completar una dosis
export const marcarDosisCompletada = async (dosisId, tratamientoId, animalId, medicamento, fechaProgramada) => {
    const bd = await getDB();
    const fechaHoy = obtenerFechaLocal();

    await bd.withTransactionAsync(async () => {
        // 1. Marcar dosis como completada
        await bd.runAsync(
            "UPDATE tratamientos_dosis SET estado = 'completado', fecha_aplicacion = ? WHERE id = ?",
            fechaHoy, dosisId
        );

        // 2. Agregar al historial clínico del animal automáticamente
        await bd.runAsync(
            "INSERT INTO historial_animal (animal_id, tipo_evento, fecha, descripcion) VALUES (?, 'tratamiento', ?, ?)",
            animalId, fechaHoy, `Dosis aplicada: ${medicamento} (Prog. ${fechaProgramada})`
        );

        // 3. Revisar si ya no hay más dosis pendientes para finalizar el tratamiento entero
        const pendientes = await bd.getFirstAsync(
            "SELECT count(*) as count FROM tratamientos_dosis WHERE tratamiento_id = ? AND estado = 'pendiente'",
            tratamientoId
        );

        if (pendientes.count === 0) {
            await bd.runAsync("UPDATE tratamientos SET estado = 'finalizado' WHERE id = ?", tratamientoId);
        }
    });

    // Notificar reprogramación
    DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');
};

// Obtener tratamientos de un animal específico para su Ficha
export const obtenerTratamientosPorAnimal = async (animalId) => {
    const bd = await getDB();
    const tratamientos = await bd.getAllAsync(
        "SELECT * FROM tratamientos WHERE animal_id = ? ORDER BY id DESC",
        animalId
    );

    for (let t of tratamientos) {
        t.dosis_lista = await bd.getAllAsync(
            "SELECT * FROM tratamientos_dosis WHERE tratamiento_id = ? ORDER BY fecha_programada ASC",
            t.id
        );
    }

    return tratamientos;
};

// Cancelar tratamiento (por si se suspende)
export const cancelarTratamiento = async (tratamientoId) => {
    const bd = await getDB();
    await bd.withTransactionAsync(async () => {
        await bd.runAsync("UPDATE tratamientos SET estado = 'cancelado' WHERE id = ?", tratamientoId);
        await bd.runAsync("UPDATE tratamientos_dosis SET estado = 'omitido' WHERE tratamiento_id = ? AND estado = 'pendiente'", tratamientoId);
    });

    // Notificar reprogramación
    DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');
};

// Eliminar tratamiento por completo
export const eliminarTratamiento = async (tratamientoId) => {
    const bd = await getDB();
    await bd.runAsync("DELETE FROM tratamientos WHERE id = ?", [tratamientoId]);

    // Notificar reprogramación
    DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');
};

export const obtenerTodosLosTratamientos = async () => {
    const bd = await getDB();
    const tratamientos = await bd.getAllAsync(`
        SELECT t.*, a.nombre as animal_nombre, a.arete as animal_arete, a.imagen as animal_imagen, a.tipo_id
        FROM tratamientos t
        INNER JOIN animales a ON t.animal_id = a.id
        WHERE a.estado = 'activo'
        ORDER BY CASE WHEN t.estado = 'activo' THEN 0 ELSE 1 END, t.id DESC
    `);

    if (tratamientos.length === 0) {
        return [];
    }

    const ids = tratamientos.map(t => t.id);
    const placeholders = ids.map(() => '?').join(',');
    const todasLasDosis = await bd.getAllAsync(
        `SELECT * FROM tratamientos_dosis WHERE tratamiento_id IN (${placeholders}) ORDER BY fecha_programada ASC`,
        ...ids
    );

    const dosisPorTratamiento = {};
    for (const d of todasLasDosis) {
        if (!dosisPorTratamiento[d.tratamiento_id]) {
            dosisPorTratamiento[d.tratamiento_id] = [];
        }
        dosisPorTratamiento[d.tratamiento_id].push(d);
    }

    for (let t of tratamientos) {
        t.dosis_lista = dosisPorTratamiento[t.id] || [];
    }

    return tratamientos;
};
