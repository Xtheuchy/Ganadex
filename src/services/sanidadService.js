import { getDB } from "../database/bd";

// Constantes de tipos sanitarios
export const TIPOS_SANIDAD = {
    VACUNA: 'vacuna',
    ENFERMEDAD: 'enfermedad',
    TRATAMIENTO: 'tratamiento',
    DESPARASITACION: 'desparasitacion'
};

export const sanidadService = {
    // 1. Obtener eventos sanitarios recientes
    obtenerEventosSanitarios: async (limit = 50, filtros = {}) => {
        const bd = await getDB();
        let query = `
            SELECT h.*, a.nombre as animal_nombre, a.arete as animal_arete, a.imagen as animal_imagen
            FROM historial_animal h
            JOIN animales a ON h.animal_id = a.id
            WHERE h.tipo_evento IN ('vacuna', 'enfermedad', 'tratamiento', 'desparasitacion')
        `;
        const params = [];
        if (filtros.tipo_evento) {
            query += ` AND h.tipo_evento = ?`;
            params.push(filtros.tipo_evento);
        }
        if (filtros.fechaDesde) {
            query += ` AND date(h.fecha) >= date(?)`;
            params.push(filtros.fechaDesde);
        }
        if (filtros.fechaHasta) {
            query += ` AND date(h.fecha) <= date(?)`;
            params.push(filtros.fechaHasta);
        }
        query += ` ORDER BY h.id DESC LIMIT ?`;
        params.push(limit);
        return bd.getAllAsync(query, params);
    },

    // 2. Obtener resumen de sanidad (estadísticas simples)
    obtenerResumenSanidad: async () => {
        const bd = await getDB();
        // Eventos del último mes
        const result = await bd.getAllAsync(`
            SELECT tipo_evento, COUNT(*) as total
            FROM historial_animal
            WHERE tipo_evento IN ('vacuna', 'enfermedad', 'tratamiento', 'desparasitacion')
            AND date(fecha) >= date('now', '-30 days')
            GROUP BY tipo_evento
        `);
        
        const resumen = {
            vacunas: 0,
            enfermedades: 0,
            tratamientos: 0,
            desparasitaciones: 0,
            total30Dias: 0
        };

        result.forEach(row => {
            if (row.tipo_evento === 'vacuna') resumen.vacunas = row.total;
            if (row.tipo_evento === 'enfermedad') resumen.enfermedades = row.total;
            if (row.tipo_evento === 'tratamiento') resumen.tratamientos = row.total;
            if (row.tipo_evento === 'desparasitacion') resumen.desparasitaciones = row.total;
            resumen.total30Dias += row.total;
        });

        return resumen;
    },

    // 3. Registrar evento sanitario a un animal
    registrarSanidadAnimal: async (animalId, tipo, descripcion, fecha) => {
        const bd = await getDB();
        return bd.runAsync(
            'INSERT INTO historial_animal (animal_id, tipo_evento, fecha, descripcion) VALUES (?, ?, ?, ?)',
            [animalId, tipo, fecha, descripcion]
        );
    },

    // 4. Registrar evento sanitario a un LOTE (tipo_animal)
    registrarSanidadLote: async (tipoAnimalId, tipo, descripcion, fecha) => {
        const bd = await getDB();
        // Obtener todos los animales activos de este tipo
        const animales = await bd.getAllAsync('SELECT id FROM animales WHERE tipo_id = ? AND estado = "activo"', [tipoAnimalId]);
        
        let insertados = 0;
        // Insertar para cada animal dentro de una transacción para evitar múltiples commits físicos a disco
        await bd.withTransactionAsync(async () => {
            for (const animal of animales) {
                await bd.runAsync(
                    'INSERT INTO historial_animal (animal_id, tipo_evento, fecha, descripcion) VALUES (?, ?, ?, ?)',
                    [animal.id, tipo, fecha, descripcion]
                );
                insertados++;
            }
        });
        return insertados;
    },
    
    // 5. Eliminar evento sanitario
    eliminarEvento: async (id) => {
        const bd = await getDB();
        return bd.runAsync('DELETE FROM historial_animal WHERE id = ?', [id]);
    },

    // 6. Obtener lista de tipos de animales (lotes)
    obtenerTiposLotes: async () => {
        const bd = await getDB();
        return bd.getAllAsync('SELECT id, nombre FROM tipo_animales ORDER BY nombre');
    },

    // 7. Obtener todos los animales activos
    obtenerAnimalesActivos: async () => {
        const bd = await getDB();
        return bd.getAllAsync('SELECT id, nombre, arete, tipo_id FROM animales WHERE estado = "activo" ORDER BY nombre');
    }
};
