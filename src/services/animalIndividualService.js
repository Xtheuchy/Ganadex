import { getDB } from "../database/bd";
import { guardarImagenApp, eliminarImagenApp } from "../utils/guardarImagen";
import { DeviceEventEmitter } from "react-native";

// Constantes de estado
export const ESTADOS_ANIMAL = {
    ACTIVO: 'activo',
    VENDIDO: 'vendido',
    MUERTO: 'muerto',
    PERDIDO: 'perdido'
};

export const GENEROS_ANIMAL = {
    MACHO: 'macho',
    HEMBRA: 'hembra'
};

export const TIPOS_EVENTO = {
    PARTO: 'parto',
    ENFERMEDAD: 'enfermedad',
    VACUNA: 'vacuna',
    VENTA: 'venta',
    TRATAMIENTO: 'tratamiento',
    OTRO: 'otro'
};

export const ESTADOS_GESTACION = {
    PENDIENTE: 'pendiente',
    CONFIRMADO: 'confirmado',
    FALSA_ALARMA: 'falsa_alarma',
    FINALIZADO: 'finalizado'
};

export const PAGE_SIZE = 20;

// ─── ANIMALES ────────────────────────────────────────────────────────────────


// 2.1. Validar si existe nombre en especie
export const existeNombreEnEspecie = async (nombre, tipoId, idExcluir = null) => {
    const bd = await getDB();
    if (idExcluir) {
        const row = await bd.getFirstAsync(
            `SELECT id FROM animales WHERE tipo_id = ? AND nombre = ? COLLATE NOCASE AND id != ?`,
            tipoId, nombre.trim(), idExcluir
        );
        return !!row;
    } else {
        const row = await bd.getFirstAsync(
            `SELECT id FROM animales WHERE tipo_id = ? AND nombre = ? COLLATE NOCASE`,
            tipoId, nombre.trim()
        );
        return !!row;
    }
};

// 2.2. Validar si existe arete a nivel de toda la granja (farm-wide)
export const existeAreteFarmWide = async (arete, idExcluir = null) => {
    if (!arete || !arete.trim()) return false;
    const bd = await getDB();
    if (idExcluir) {
        const row = await bd.getFirstAsync(
            `SELECT id FROM animales WHERE arete = ? COLLATE NOCASE AND id != ?`,
            arete.trim(), idExcluir
        );
        return !!row;
    } else {
        const row = await bd.getFirstAsync(
            `SELECT id FROM animales WHERE arete = ? COLLATE NOCASE`,
            arete.trim()
        );
        return !!row;
    }
};

// 2.3. Obtener animales filtrados y paginados con rango de edad y peso, sexo, raza y arete
export const obtenerAnimalesPorTipoFiltradoPaginado = async (tipoId, pagina = 0, filtros = {}) => {
    const bd = await getDB();
    const queryParams = [tipoId];
    let sql = `
        SELECT a.id, a.nombre, a.arete, a.raza, a.genero, a.estado, a.imagen, a.fecha_nacimiento, a.edad,
               (SELECT p.peso_kg FROM historial_peso p WHERE p.animal_id = a.id ORDER BY p.fecha DESC, p.id DESC LIMIT 1) AS ultimo_peso
        FROM animales a
        WHERE a.tipo_id = ? AND a.estado = 'activo'
    `;

    if (filtros.busqueda) {
        sql += ` AND (a.nombre LIKE ? OR a.arete LIKE ?)`;
        queryParams.push(`%${filtros.busqueda}%`, `%${filtros.busqueda}%`);
    }
    if (filtros.arete) {
        sql += ` AND a.arete LIKE ?`;
        queryParams.push(`%${filtros.arete}%`);
    }
    if (filtros.genero && filtros.genero !== 'todos') {
        sql += ` AND a.genero = ?`;
        queryParams.push(filtros.genero);
    }
    if (filtros.raza) {
        sql += ` AND a.raza LIKE ?`;
        queryParams.push(`%${filtros.raza}%`);
    }
    if (filtros.edadMin !== undefined && filtros.edadMin !== null && filtros.edadMin !== '') {
        sql += ` AND CAST(COALESCE((julianday('now') - julianday(a.fecha_nacimiento)) / 30.44, a.edad / 30.0) AS INTEGER) >= ?`;
        queryParams.push(parseInt(filtros.edadMin));
    }
    if (filtros.edadMax !== undefined && filtros.edadMax !== null && filtros.edadMax !== '') {
        sql += ` AND CAST(COALESCE((julianday('now') - julianday(a.fecha_nacimiento)) / 30.44, a.edad / 30.0) AS INTEGER) <= ?`;
        queryParams.push(parseInt(filtros.edadMax));
    }
    if (filtros.pesoMin !== undefined && filtros.pesoMin !== null && filtros.pesoMin !== '') {
        sql += ` AND (SELECT p.peso_kg FROM historial_peso p WHERE p.animal_id = a.id ORDER BY p.fecha DESC, p.id DESC LIMIT 1) >= ?`;
        queryParams.push(parseFloat(filtros.pesoMin));
    }
    if (filtros.pesoMax !== undefined && filtros.pesoMax !== null && filtros.pesoMax !== '') {
        sql += ` AND (SELECT p.peso_kg FROM historial_peso p WHERE p.animal_id = a.id ORDER BY p.fecha DESC, p.id DESC LIMIT 1) <= ?`;
        queryParams.push(parseFloat(filtros.pesoMax));
    }

    sql += ` ORDER BY a.id DESC LIMIT ? OFFSET ?`;
    queryParams.push(PAGE_SIZE, pagina * PAGE_SIZE);

    return bd.getAllAsync(sql, ...queryParams);
};

// 2.4. Obtener animales inactivos por tipo paginados con búsqueda de arete o nombre
export const obtenerAnimalesInactivosPorTipoPaginado = async (tipoId, pagina = 0, busqueda = '') => {
    const bd = await getDB();
    const queryParams = [tipoId];
    let sql = `
        SELECT a.id, a.nombre, a.arete, a.raza, a.genero, a.estado, a.imagen, a.fecha_nacimiento, a.edad
        FROM animales a
        WHERE a.tipo_id = ? AND a.estado != 'activo'
    `;

    if (busqueda && busqueda.trim()) {
        sql += ` AND (a.arete LIKE ? OR a.nombre LIKE ?)`;
        queryParams.push(`%${busqueda.trim()}%`, `%${busqueda.trim()}%`);
    }

    sql += ` ORDER BY a.id DESC LIMIT ? OFFSET ?`;
    queryParams.push(PAGE_SIZE, pagina * PAGE_SIZE);

    return bd.getAllAsync(sql, ...queryParams);
};

// 3. Obtener un animal completo por ID
export const obtenerAnimalPorId = async (id) => {
    const bd = await getDB();
    return bd.getFirstAsync(
        `SELECT a.*,
                p.nombre AS padre_nombre, p.arete AS padre_arete,
                m.nombre AS madre_nombre, m.arete AS madre_arete
         FROM animales a
         LEFT JOIN animales p ON a.padre_id = p.id
         LEFT JOIN animales m ON a.madre_id = m.id
         WHERE a.id = ?`,
        id
    );
};

// 4. Crear nuevo animal
export const crearAnimal = async (tipoId, datos) => {
    const bd = await getDB();
    let rutaFinal = null;
    if (datos.imagen) {
        rutaFinal = await guardarImagenApp(datos.imagen);
    }
    const result = await bd.runAsync(
        `INSERT INTO animales
         (tipo_id, nombre, arete, raza, fecha_nacimiento, edad, genero, estado, imagen, padre_id, madre_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        tipoId,
        datos.nombre,
        datos.arete || null,
        datos.raza || null,
        datos.fecha_nacimiento || null,
        datos.edad || 0,
        datos.genero || 'macho',
        'activo',
        rutaFinal,
        datos.padre_id || null,
        datos.madre_id || null
    );
    return result.lastInsertRowId;
};

// 5. Modificar animal
export const modificarAnimal = async (id, datos) => {
    const bd = await getDB();
    const animalActual = await bd.getFirstAsync('SELECT imagen, estado FROM animales WHERE id = ?', id);
    const imagenActual = animalActual?.imagen;
    const estadoActual = animalActual?.estado;
    let rutaFinal = datos.imagen;

    // Si se remueve la imagen (es nula o vacía)
    if (!datos.imagen && imagenActual) {
        await eliminarImagenApp(imagenActual);
        rutaFinal = null;
    } else if (datos.imagen && datos.imagen !== imagenActual) {
        if (datos.imagen.startsWith('file://') || datos.imagen.includes('/cache/')) {
            rutaFinal = await guardarImagenApp(datos.imagen);
            if (imagenActual) await eliminarImagenApp(imagenActual);
        }
    }

    let result;
    let seCanceloGestacion = false;

    await bd.withTransactionAsync(async () => {
        result = await bd.runAsync(
            `UPDATE animales SET
             nombre = ?, arete = ?, raza = ?, fecha_nacimiento = ?,
             genero = ?, estado = ?, imagen = ?, padre_id = ?, madre_id = ?
             WHERE id = ?`,
            datos.nombre,
            datos.arete || null,
            datos.raza || null,
            datos.fecha_nacimiento || null,
            datos.genero,
            datos.estado || 'activo',
            rutaFinal,
            datos.padre_id || null,
            datos.madre_id || null,
            id
        );

        const nuevoEstado = datos.estado || 'activo';
        if (nuevoEstado !== 'activo' && estadoActual === 'activo') {
            // Cancelar gestaciones activas (pendiente o confirmado)
            await bd.runAsync(
                `UPDATE gestacion SET estado = 'cancelado' WHERE animal_id = ? AND estado IN ('pendiente', 'confirmado')`,
                id
            );
            seCanceloGestacion = true;
        }
    });

    if (seCanceloGestacion) {
        DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');
    }

    return result;
};

// 6. Eliminar animal
export const eliminarAnimal = async (id) => {
    const bd = await getDB();
    const animal = await bd.getFirstAsync('SELECT imagen FROM animales WHERE id = ?', id);
    if (animal?.imagen) await eliminarImagenApp(animal.imagen);
    const result = await bd.runAsync('DELETE FROM animales WHERE id = ?', id);

    // Notificar reprogramación
    DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');

    return result;
};

// 7. Contar total de animales activos
export const contarTotalAnimales = async () => {
    const bd = await getDB();
    const result = await bd.getFirstAsync('SELECT COUNT(*) as total FROM animales WHERE estado = "activo"');
    return result?.total || 0;
};

// 7.1. Contar animales activos por tipo/especie
export const contarAnimalesPorTipo = async (tipoId) => {
    const bd = await getDB();
    const result = await bd.getFirstAsync(
        'SELECT COUNT(*) as total FROM animales WHERE tipo_id = ? AND estado = "activo"',
        tipoId
    );
    return result?.total || 0;
};

// 8. Contar animales activos agrupados por especie/tipo
export const contarAnimalesPorEspecie = async () => {
    const bd = await getDB();
    return bd.getAllAsync(`
        SELECT ta.id, ta.nombre, ta.imagen, COUNT(a.id) as total
        FROM tipo_animales ta
        LEFT JOIN animales a ON a.tipo_id = ta.id AND a.estado = 'activo'
        GROUP BY ta.id, ta.nombre, ta.imagen
        ORDER BY total DESC
    `);
};

// 9. Obtener lista de razas únicas registradas en base de datos para una especie
export const obtenerRazasPorEspecie = async (tipoId) => {
    const bd = await getDB();
    const rows = await bd.getAllAsync(
        `SELECT DISTINCT raza FROM animales WHERE tipo_id = ? AND raza IS NOT NULL AND raza != "" ORDER BY raza COLLATE NOCASE`,
        tipoId
    );
    return rows.map(r => r.raza);
};

// ─── GESTACIÓN ───────────────────────────────────────────────────────────────

export const obtenerProximosPartos = async () => {
    const bd = await getDB();
    const gestaciones = await bd.getAllAsync(`
        SELECT g.*, a.nombre as animal_nombre, a.imagen as animal_imagen 
        FROM gestacion g
        JOIN animales a ON g.animal_id = a.id
        WHERE g.estado = 'confirmado'
        ORDER BY g.fecha_estimada_parto ASC
    `);
    const ahora = new Date();
    const fechaLimite = new Date();
    fechaLimite.setDate(ahora.getDate() + 10);
    return gestaciones.filter(g => {
        const fechaParto = new Date(g.fecha_estimada_parto);
        return fechaParto >= ahora && fechaParto <= fechaLimite;
    });
};

export const obtenerGestacionesActivas = async () => {
    const bd = await getDB();
    return bd.getAllAsync(`
        SELECT g.*, a.nombre as animal_nombre, a.imagen as animal_imagen 
        FROM gestacion g
        JOIN animales a ON g.animal_id = a.id
        WHERE g.estado = 'confirmado'
        ORDER BY g.fecha_estimada_parto ASC
    `);
};

// ─── EXPORT ──────────────────────────────────────────────────────────────────

export const animalIndividualServicio = {
    PAGE_SIZE,
    obtenerGestacionesActivas,
    obtenerAnimalPorId,
    crearAnimal,
    modificarAnimal,
    eliminarAnimal,
    contarTotalAnimales,
    contarAnimalesPorTipo,
    contarAnimalesPorEspecie,
    obtenerRazasPorEspecie,
    obtenerProximosPartos,
    existeNombreEnEspecie,
    existeAreteFarmWide,
    obtenerAnimalesPorTipoFiltradoPaginado,
    obtenerAnimalesInactivosPorTipoPaginado,
    ESTADOS_ANIMAL,
    GENEROS_ANIMAL,
    TIPOS_EVENTO,
    ESTADOS_GESTACION
};
