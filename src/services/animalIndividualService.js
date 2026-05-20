import { getDB } from "../database/bd";
import { guardarImagenApp, eliminarImagenApp } from "../utils/guardarImagen";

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

const PAGE_SIZE = 30;

// ─── ANIMALES ────────────────────────────────────────────────────────────────

// 1. Obtener animales paginados (solo columnas necesarias para la tarjeta)
export const obtenerAnimalesPorTipoPaginado = async (tipoId, pagina = 0, incluirTodos = false) => {
    const bd = await getDB();
    const estadoFiltro = incluirTodos ? '' : 'AND estado = "activo"';
    return bd.getAllAsync(
        `SELECT id, nombre, arete, raza, genero, estado, imagen, fecha_nacimiento, edad
         FROM animales
         WHERE tipo_id = ? ${estadoFiltro}
         ORDER BY nombre COLLATE NOCASE
         LIMIT ? OFFSET ?`,
        tipoId, PAGE_SIZE, pagina * PAGE_SIZE
    );
};

// 2. Buscar animales en BD con LIKE (paginado)
export const buscarAnimales = async (tipoId, texto, pagina = 0) => {
    const bd = await getDB();
    return bd.getAllAsync(
        `SELECT id, nombre, arete, raza, genero, estado, imagen, fecha_nacimiento, edad
         FROM animales
         WHERE tipo_id = ? AND (nombre LIKE ? OR arete LIKE ?)
         ORDER BY nombre COLLATE NOCASE
         LIMIT ? OFFSET ?`,
        tipoId, `%${texto}%`, `%${texto}%`, PAGE_SIZE, pagina * PAGE_SIZE
    );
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
    const animalActual = await bd.getFirstAsync('SELECT imagen FROM animales WHERE id = ?', id);
    const imagenActual = animalActual?.imagen;
    let rutaFinal = datos.imagen;

    if (datos.imagen && datos.imagen !== imagenActual) {
        if (datos.imagen.startsWith('file://') || datos.imagen.includes('/cache/')) {
            rutaFinal = await guardarImagenApp(datos.imagen);
            if (imagenActual) await eliminarImagenApp(imagenActual);
        }
    }

    return bd.runAsync(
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
};

// 6. Eliminar animal
export const eliminarAnimal = async (id) => {
    const bd = await getDB();
    const animal = await bd.getFirstAsync('SELECT imagen FROM animales WHERE id = ?', id);
    if (animal?.imagen) await eliminarImagenApp(animal.imagen);
    return bd.runAsync('DELETE FROM animales WHERE id = ?', id);
};

// 7. Contar total de animales activos
export const contarTotalAnimales = async () => {
    const bd = await getDB();
    const result = await bd.getFirstAsync('SELECT COUNT(*) as total FROM animales WHERE estado = "activo"');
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

// ─── EXPORT ──────────────────────────────────────────────────────────────────

export const animalIndividualServicio = {
    obtenerAnimalesPorTipoPaginado,
    buscarAnimales,
    obtenerAnimalPorId,
    crearAnimal,
    modificarAnimal,
    eliminarAnimal,
    contarTotalAnimales,
    contarAnimalesPorEspecie,
    obtenerProximosPartos,
    ESTADOS_ANIMAL,
    GENEROS_ANIMAL,
    TIPOS_EVENTO,
    ESTADOS_GESTACION
};
