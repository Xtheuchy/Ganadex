import { getDB } from "../database/bd";
import { DeviceEventEmitter } from "react-native";

// ─── CONSTANTES ──────────────────────────────────────────────────────────────

export const TIPOS_EVENTO_REPRO = [
    { key: 'celo', label: 'Celo Detectado', icon: 'heart-pulse', family: 'MaterialCommunityIcons', color: '#EC4899' },
    { key: 'monta', label: 'Monta Natural', icon: 'cow', family: 'MaterialCommunityIcons', color: '#8B5CF6' },
    { key: 'inseminacion', label: 'Inseminación', icon: 'needle', family: 'MaterialCommunityIcons', color: '#3B82F6' },
    { key: 'diagnostico', label: 'Diagnóstico Preñez', icon: 'stethoscope', family: 'FontAwesome', color: '#F59E0B' },
    { key: 'secado', label: 'Secado', icon: 'water-off', family: 'MaterialCommunityIcons', color: '#64748B' },
    { key: 'aborto', label: 'Aborto', icon: 'alert-circle', family: 'MaterialCommunityIcons', color: '#EF4444' },
];

export const RESULTADOS_DIAGNOSTICO = [
    { key: 'positivo', label: 'Positivo (Preñada)', color: '#10B981' },
    { key: 'negativo', label: 'Negativo (Vacía)', color: '#EF4444' },
    { key: 'dudoso', label: 'Dudoso', color: '#F59E0B' },
];

export const ESTADOS_GESTACION = [
    { key: 'confirmado', label: 'Confirmada', color: '#10B981' },
    { key: 'pendiente', label: 'Pendiente', color: '#F59E0B' },
    { key: 'finalizado', label: 'Finalizada (Parto)', color: '#3B82F6' },
    { key: 'perdida', label: 'Pérdida / Aborto', color: '#EF4444' },
];

// ─── SERVICIO ────────────────────────────────────────────────────────────────

export const reproduccionService = {

    // ── DASHBOARD / RESUMEN ──────────────────────────────────────────────────

    obtenerResumen: async () => {
        const bd = await getDB();
        const fechaLimite = new Date();
        fechaLimite.setMonth(fechaLimite.getMonth() - 6);
        const limiteStr = fechaLimite.toISOString().split('T')[0];

        const [gestActivas, proximosPartos, eventosRecientes, hembrasVacias] = await Promise.all([
            bd.getFirstAsync(`
                SELECT COUNT(*) as total FROM gestacion
                WHERE estado IN ('confirmado', 'pendiente')
            `),
            bd.getAllAsync(`
                SELECT g.*, a.nombre as animal_nombre, a.arete as animal_arete, a.imagen as animal_imagen
                FROM gestacion g
                JOIN animales a ON g.animal_id = a.id
                WHERE g.estado = 'confirmado'
                AND date(g.fecha_estimada_parto) >= date('now')
                AND date(g.fecha_estimada_parto) <= date('now', '+30 days')
                ORDER BY g.fecha_estimada_parto ASC
            `),
            bd.getAllAsync(`
                SELECT er.*, a.nombre as animal_nombre, a.arete as animal_arete
                FROM eventos_reproductivos er
                JOIN animales a ON er.animal_id = a.id
                ORDER BY er.fecha DESC
                LIMIT 30
            `),
            bd.getFirstAsync(`
                SELECT COUNT(*) as total FROM animales a
                WHERE a.genero = 'hembra' AND a.estado = 'activo'
                AND (
                    (a.fecha_nacimiento IS NOT NULL AND a.fecha_nacimiento <= ?)
                    OR
                    (a.fecha_nacimiento IS NULL AND a.edad >= 183)
                )
                AND a.id NOT IN (
                    SELECT animal_id FROM gestacion WHERE estado IN ('confirmado', 'pendiente')
                )
            `, [limiteStr])
        ]);

        return {
            gestacionesActivas: gestActivas?.total || 0,
            proximosPartos,
            eventosRecientes,
            hembrasVacias: hembrasVacias?.total || 0,
        };
    },

    // ── GESTACIONES ──────────────────────────────────────────────────────────

    obtenerGestaciones: async (estado = null) => {
        const bd = await getDB();
        if (estado) {
            return bd.getAllAsync(`
                SELECT g.*, a.nombre as animal_nombre, a.arete as animal_arete, a.imagen as animal_imagen
                FROM gestacion g
                JOIN animales a ON g.animal_id = a.id
                WHERE g.estado = ?
                ORDER BY g.fecha_estimada_parto ASC
            `, [estado]);
        }
        return bd.getAllAsync(`
            SELECT g.*, a.nombre as animal_nombre, a.arete as animal_arete, a.imagen as animal_imagen
            FROM gestacion g
            JOIN animales a ON g.animal_id = a.id
            ORDER BY g.fecha_inicio DESC
        `);
    },

    obtenerGestacionesActivas: async () => {
        const bd = await getDB();
        return bd.getAllAsync(`
            SELECT g.*, a.nombre as animal_nombre, a.arete as animal_arete, a.imagen as animal_imagen, a.tipo_id, ta.dias_gestacion
            FROM gestacion g
            JOIN animales a ON g.animal_id = a.id
            LEFT JOIN tipo_animales ta ON a.tipo_id = ta.id
            WHERE g.estado IN ('confirmado', 'pendiente')
            ORDER BY g.fecha_estimada_parto ASC
        `);
    },

    registrarGestacion: async (animalId, fechaInicio, fechaEstimada, observaciones, tipoServicio = 'Monta Natural', semental = null, padre_id = null) => {
        const bd = await getDB();
        // Verificar que no tenga gestación activa
        const activa = await bd.getFirstAsync(
            `SELECT id FROM gestacion WHERE animal_id = ? AND estado IN ('confirmado', 'pendiente')`,
            [animalId]
        );
        if (activa) throw new Error('Este animal ya tiene una gestación/servicio activo');

        const result = await bd.runAsync(
            'INSERT INTO gestacion (animal_id, fecha_inicio, fecha_estimada_parto, estado, observaciones, tipo_servicio, semental, padre_id) VALUES (?, ?, ?, "pendiente", ?, ?, ?, ?)',
            [animalId, fechaInicio, fechaEstimada, observaciones || null, tipoServicio, semental || null, padre_id || null]
        );

        // Notificar reprogramación
        DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');

        return result.lastInsertRowId;
    },

    actualizarGestacion: async (id, estado, observaciones = null) => {
        const bd = await getDB();
        let result;
        if (observaciones !== null) {
            result = await bd.runAsync('UPDATE gestacion SET estado = ?, observaciones = ? WHERE id = ?', [estado, observaciones, id]);
        } else {
            result = await bd.runAsync('UPDATE gestacion SET estado = ? WHERE id = ?', [estado, id]);
        }

        // Notificar reprogramación
        DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');

        return result;
    },

    eliminarGestacion: async (id) => {
        const bd = await getDB();
        const result = await bd.runAsync('DELETE FROM gestacion WHERE id = ?', [id]);

        // Notificar reprogramación
        DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');

        return result;
    },

    // ── EVENTOS REPRODUCTIVOS ────────────────────────────────────────────────

    registrarEvento: async (animalId, tipo, fecha, descripcion, resultado = null) => {
        const bd = await getDB();
        return bd.runAsync(
            'INSERT INTO eventos_reproductivos (animal_id, tipo, fecha, descripcion, resultado) VALUES (?, ?, ?, ?, ?)',
            [animalId, tipo, fecha, descripcion || null, resultado || null]
        );
    },

    obtenerEventosAnimal: async (animalId) => {
        const bd = await getDB();
        return bd.getAllAsync(
            'SELECT * FROM eventos_reproductivos WHERE animal_id = ? ORDER BY fecha DESC',
            [animalId]
        );
    },

    eliminarEvento: async (id) => {
        const bd = await getDB();
        return bd.runAsync('DELETE FROM eventos_reproductivos WHERE id = ?', [id]);
    },

    // ── REGISTRO DE PARTO ────────────────────────────────────────────────────

    registrarParto: async (gestacionId, fechaParto, datosCria) => {
        const bd = await getDB();
        let criaId = null;

        await bd.withTransactionAsync(async () => {
            // 1. Obtener datos de la gestación
            const gestacion = await bd.getFirstAsync(
                'SELECT * FROM gestacion WHERE id = ?', [gestacionId]
            );
            if (!gestacion) throw new Error('Gestación no encontrada');

            // 2. Obtener tipo_id de la madre
            const madre = await bd.getFirstAsync(
                'SELECT tipo_id FROM animales WHERE id = ?', [gestacion.animal_id]
            );

            // 3. Crear la cría como nuevo animal
            if (datosCria && datosCria.nombre && datosCria.nombre.trim()) {
                const result = await bd.runAsync(
                    `INSERT INTO animales (tipo_id, nombre, arete, raza, genero, fecha_nacimiento, estado, madre_id, padre_id)
                     VALUES (?, ?, ?, ?, ?, ?, 'activo', ?, ?)`,
                    [
                        madre.tipo_id,
                        datosCria.nombre.trim(),
                        datosCria.arete ? datosCria.arete.trim() : null,
                        datosCria.raza ? datosCria.raza.trim() : null,
                        datosCria.genero || 'macho',
                        fechaParto,
                        gestacion.animal_id,
                        gestacion.padre_id || null
                    ]
                );
                criaId = result.lastInsertRowId;
            }

            // 4. Finalizar la gestación
            await bd.runAsync(
                'UPDATE gestacion SET estado = "finalizado" WHERE id = ?',
                [gestacionId]
            );
        });

        // Notificar reprogramación
        DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');

        return { criaId, gestacionId };
    },

    // ── HEMBRAS DISPONIBLES ──────────────────────────────────────────────────

    obtenerHembrasActivas: async () => {
        const bd = await getDB();
        return bd.getAllAsync(`
            SELECT a.id, a.nombre, a.arete, a.tipo_id,
                   CASE WHEN g.id IS NOT NULL THEN 1 ELSE 0 END as tiene_gestacion
            FROM animales a
            LEFT JOIN gestacion g ON a.id = g.animal_id AND g.estado IN ('confirmado', 'pendiente')
            WHERE a.genero = 'hembra' AND a.estado = 'activo'
            ORDER BY a.nombre COLLATE NOCASE
        `);
    },

    // ── HEMBRAS SIN GESTACIÓN ────────────────────────────────────────────────

    obtenerHembrasVacias: async () => {
        const bd = await getDB();
        const fechaLimite = new Date();
        fechaLimite.setMonth(fechaLimite.getMonth() - 6);
        const limiteStr = fechaLimite.toISOString().split('T')[0];

        return bd.getAllAsync(`
            SELECT a.id, a.nombre, a.arete, a.raza, a.edad, a.fecha_nacimiento, a.imagen, a.tipo_id
            FROM animales a
            WHERE a.genero = 'hembra' AND a.estado = 'activo'
            AND (
                (a.fecha_nacimiento IS NOT NULL AND a.fecha_nacimiento <= ?)
                OR
                (a.fecha_nacimiento IS NULL AND a.edad >= 183)
            )
            AND a.id NOT IN (
                SELECT animal_id FROM gestacion WHERE estado IN ('confirmado', 'pendiente')
            )
            ORDER BY a.nombre COLLATE NOCASE
        `, [limiteStr]);
    },
};
