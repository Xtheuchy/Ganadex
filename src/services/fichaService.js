import { getDB } from "../database/bd";

// ─── ETAPA DE VIDA ────────────────────────────────────────────────────────────

/**
 * Calcula los meses de vida desde fecha_nacimiento.
 * Si no hay fecha_nacimiento, usa el campo legado `edad` (en días).
 */
export const calcularMeses = (animal) => {
    if (animal.fecha_nacimiento) {
        const nacimiento = new Date(animal.fecha_nacimiento + 'T12:00:00');
        const hoy = new Date();
        const diffMs = hoy - nacimiento;
        return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 30.44));
    }
    return Math.floor((animal.edad || 0) / 30);
};

export const calcularEdadTexto = (animal) => {
    const meses = calcularMeses(animal);
    if (meses < 1) return 'Recién nacido';
    if (meses < 12) return `${meses} mes${meses !== 1 ? 'es' : ''}`;
    const años = Math.floor(meses / 12);
    const mesesResto = meses % 12;
    if (mesesResto === 0) return `${años} año${años !== 1 ? 's' : ''}`;
    return `${años} año${años !== 1 ? 's' : ''} y ${mesesResto} mes${mesesResto !== 1 ? 'es' : ''}`;
};

export const calcularEtapa = (meses) => {
    if (meses <= 6)  return { etapa: 'Cría',   color: '#EF4444', icono: 'baby-bottle', familia: 'MaterialCommunityIcons' };
    if (meses <= 18) return { etapa: 'Joven',  color: '#F59E0B', icono: 'leaf', familia: 'FontAwesome' };
    return               { etapa: 'Adulto', color: '#10B981', icono: 'cow', familia: 'MaterialCommunityIcons' };
};

// ─── PERFIL COMPLETO ──────────────────────────────────────────────────────────

export const obtenerFichaCompleta = async (animalId) => {
    const bd = await getDB();

    const [animal, historial, pesos, gestaciones, totalCriasResult] = await Promise.all([
        bd.getFirstAsync(
            `SELECT a.*,
                    p.nombre AS padre_nombre, p.arete AS padre_arete, p.imagen AS padre_imagen,
                    m.nombre AS madre_nombre, m.arete AS madre_arete, m.imagen AS madre_imagen,
                    ta.nombre AS tipo_nombre, ta.dias_gestacion
             FROM animales a
             LEFT JOIN animales p ON a.padre_id = p.id
             LEFT JOIN animales m ON a.madre_id = m.id
             LEFT JOIN tipo_animales ta ON a.tipo_id = ta.id
             WHERE a.id = ?`,
            animalId
        ),
        bd.getAllAsync(
            'SELECT * FROM historial_animal WHERE animal_id = ? ORDER BY id DESC LIMIT 50',
            animalId
        ),
        bd.getAllAsync(
            'SELECT * FROM historial_peso WHERE animal_id = ? ORDER BY fecha DESC LIMIT 10',
            animalId
        ),
        bd.getAllAsync(
            `SELECT * FROM gestacion WHERE animal_id = ? ORDER BY fecha_inicio DESC, id DESC LIMIT 5`,
            animalId
        ),
        bd.getFirstAsync(
            `SELECT 
                (SELECT COUNT(*) FROM animales WHERE madre_id = ?) as total_crias_madre,
                (SELECT COUNT(*) FROM animales WHERE padre_id = ?) as total_crias_padre`,
            animalId, animalId
        )
    ]);

    if (animal) {
        animal.total_crias = animal.genero === 'hembra' 
            ? (totalCriasResult?.total_crias_madre || 0) 
            : (totalCriasResult?.total_crias_padre || 0);
    }

    return { animal, historial, pesos, gestaciones };
};

// ─── HISTORIAL DE PESO ────────────────────────────────────────────────────────

export const registrarPeso = async (animalId, pesoKg, fecha, observaciones = null) => {
    const bd = await getDB();
    
    // Validar si ya existe un registro de peso para este animal en la misma fecha
    const existe = await bd.getFirstAsync(
        'SELECT id FROM historial_peso WHERE animal_id = ? AND fecha = ?',
        animalId,
        fecha
    );
    if (existe) {
        throw new Error('Ya se registró un peso para este animal en la fecha seleccionada');
    }

    const result = await bd.runAsync(
        'INSERT INTO historial_peso (animal_id, fecha, peso_kg, observaciones) VALUES (?, ?, ?, ?)',
        animalId, fecha, pesoKg, observaciones
    );
    return result.lastInsertRowId;
};

export const obtenerHistorialPesos = async (animalId) => {
    const bd = await getDB();
    return bd.getAllAsync(
        'SELECT * FROM historial_peso WHERE animal_id = ? ORDER BY fecha DESC',
        animalId
    );
};

export const eliminarPeso = async (id) => {
    const bd = await getDB();
    return bd.runAsync('DELETE FROM historial_peso WHERE id = ?', id);
};

// ─── GENEALOGÍA — búsqueda de candidatos padre/madre ─────────────────────────

/**
 * Busca animales que pueden ser padre o madre de un animal.
 * Excluye al propio animal y filtra por género.
 */
export const buscarCandidatosGenealogía = async (tipoId, genero, excluirId = null) => {
    const bd = await getDB();
    const params = [tipoId, genero];
    let whereExtra = '';
    if (excluirId) {
        whereExtra = 'AND id != ?';
        params.push(excluirId);
    }
    return bd.getAllAsync(
        `SELECT id, nombre, arete FROM animales
         WHERE tipo_id = ? AND genero = ? ${whereExtra} AND estado = 'activo'
         ORDER BY nombre COLLATE NOCASE LIMIT 100`,
        ...params
    );
};

// ─── HISTORIAL: agregar evento ────────────────────────────────────────────────

export const agregarEventoHistorial = async (animalId, tipoEvento, descripcion, fechaEvento) => {
    const bd = await getDB();
    return bd.runAsync(
        'INSERT INTO historial_animal (animal_id, tipo_evento, fecha, descripcion) VALUES (?, ?, ?, ?)',
        [animalId, tipoEvento, fechaEvento, descripcion]
    );
};

export const eliminarEventoHistorial = async (id) => {
    const bd = await getDB();
    return bd.runAsync('DELETE FROM historial_animal WHERE id = ?', [id]);
};

export const obtenerCriasPorProgenitor = async (progenitorId, genero, query = '', limit = 20, offset = 0) => {
    const bd = await getDB();
    const campo = genero === 'hembra' ? 'madre_id' : 'padre_id';
    
    let sql = `
        SELECT a.*, ta.nombre as tipo_nombre
        FROM animales a
        LEFT JOIN tipo_animales ta ON a.tipo_id = ta.id
        WHERE a.${campo} = ?
    `;
    const params = [progenitorId];
    
    if (query.trim() !== '') {
        sql += ` AND (a.nombre LIKE ? OR a.arete LIKE ? OR a.raza LIKE ?)`;
        const q = `%${query.trim()}%`;
        params.push(q, q, q);
    }
    
    sql += ` ORDER BY a.nombre COLLATE NOCASE LIMIT ? OFFSET ?`;
    params.push(limit, offset);
    
    return bd.getAllAsync(sql, params);
};

export const fichaServicio = {
    obtenerFichaCompleta,
    registrarPeso,
    obtenerHistorialPesos,
    eliminarPeso,
    buscarCandidatosGenealogía,
    agregarEventoHistorial,
    eliminarEventoHistorial,
    calcularMeses,
    calcularEdadTexto,
    calcularEtapa,
    obtenerCriasPorProgenitor,
};
