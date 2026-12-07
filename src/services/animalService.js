import { getDB } from "../database/bd";
import { guardarImagenApp, eliminarImagenApp } from "../utils/guardarImagen";
import { DeviceEventEmitter } from "react-native";

//Servicio para crud de animales

//1.- Obtener todos los tipos de animales
const obtenerTipos = async() =>{
    try {
        const bd = await getDB();
        //Obtenemos los datos de la BD
        const tipos = await bd.getAllAsync('SELECT * FROM tipo_animales')

        return tipos
    } catch (error) {
        throw error
    }
}

//2.- Crear nuevo tipo
const crearTipo = async(nombre, imagen, diasGestacion = 283)=>{
    try {
        const bd = await getDB();
        let rutaFinal = null;

        // VERIFICACIÓN: Solo intentamos mover si hay imagen
        if(imagen){
            rutaFinal = await guardarImagenApp(imagen)
        }
        // Guardamos la RUTA FINAL en la base de datos
        const result = await bd.runAsync('INSERT INTO tipo_animales (nombre, imagen, dias_gestacion) VALUES (?,?,?)',
            nombre.toLowerCase(),
            rutaFinal,
            diasGestacion
        )
        return result.lastInsertRowId //Devuelve id nuevo
    } catch (error) {
        // Si es error de UNIQUE constraint, mostrar mensaje amigable
        if (error.message?.includes('UNIQUE constraint failed')) {
            throw new Error(`Ya existe un tipo de animal llamado "${nombre}"`);
        }
        throw error;
    }
}

//3.- Eliminar tipo (con eliminación de imagen)
const eliminarTipo = async (id) =>{
    try {
        const bd = await getDB();
        
        // 1. Obtener todas las imágenes de los animales asociados a este tipo y borrarlas del disco
        const animalesAsociados = await bd.getAllAsync('SELECT imagen FROM animales WHERE tipo_id = ?', id);
        if (animalesAsociados && animalesAsociados.length > 0) {
            for (const animal of animalesAsociados) {
                if (animal.imagen) {
                    await eliminarImagenApp(animal.imagen);
                }
            }
        }

        // 2. Primero obtenemos la imagen para eliminarla del almacenamiento
        const tipo = await bd.getFirstAsync('SELECT imagen FROM tipo_animales WHERE id = ?', id);
        
        // Si tiene imagen, la eliminamos del almacenamiento
        if (tipo && tipo.imagen) {
            await eliminarImagenApp(tipo.imagen);
        }
        
        // Luego eliminamos el registro de la base de datos
        const result = await bd.runAsync('DELETE FROM tipo_animales WHERE id = ?', id)

        // Reprogramar notificaciones de los animales borrados en cascada
        DeviceEventEmitter.emit('REPROGRAM_NOTIFICATIONS');

        return result;
    } catch (error) {
        throw error;
    }
}

//4.- Modificar tipo (con reemplazo de imagen)
const modificarTipo = async (id, nuevoNombre, nuevaImagen, diasGestacion = 283) =>{
    try {
        const bd = await getDB();
        
        // Obtener la imagen actual para compararla
        const tipoActual = await bd.getFirstAsync('SELECT imagen FROM tipo_animales WHERE id = ?', id);
        const imagenActual = tipoActual?.imagen;
        
        let rutaFinal = nuevaImagen;
        
        // Si se remueve la imagen (es nula o vacía)
        if (!nuevaImagen && imagenActual) {
            await eliminarImagenApp(imagenActual);
            rutaFinal = null;
        } else if (nuevaImagen && nuevaImagen !== imagenActual) {
            // Si la nueva imagen es una URI temporal (de galería), la guardamos
            if (nuevaImagen.startsWith('file://') || nuevaImagen.includes('/cache/')) {
                // Guardar la nueva imagen en almacenamiento permanente
                rutaFinal = await guardarImagenApp(nuevaImagen);
                
                // Eliminar la imagen anterior si existía
                if (imagenActual) {
                    await eliminarImagenApp(imagenActual);
                    console.log("🔄 Imagen reemplazada");
                }
            }
        }
        
        const result = await bd.runAsync('UPDATE tipo_animales set nombre = ?, imagen = ?, dias_gestacion = ? WHERE id = ?', 
            nuevoNombre.toLowerCase(),
            rutaFinal,
            diasGestacion,
            id
        )
        return result;
    } catch (error) {
        // Si es error de UNIQUE constraint, mostrar mensaje amigable
        if (error.message?.includes('UNIQUE constraint failed')) {
            throw new Error(`Ya existe un tipo de animal llamado "${nuevoNombre}"`);
        }
        throw error
    }
}

//5.- Contar animales de un tipo específico
const contarAnimalesPorTipo = async (id) => {
    try {
        const bd = await getDB();
        const result = await bd.getFirstAsync('SELECT COUNT(*) as total FROM animales WHERE tipo_id = ?', id);
        return result ? result.total : 0;
    } catch (error) {
        console.error("Error contando animales por tipo:", error);
        return 0;
    }
}

export const animalServicio = {
    obtenerTipos,
    crearTipo,
    eliminarTipo,
    modificarTipo,
    contarAnimalesPorTipo
}