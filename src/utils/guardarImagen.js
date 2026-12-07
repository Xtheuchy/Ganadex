// Importamos las clases nuevas
import { File, Paths } from "expo-file-system";

export const guardarImagenApp = async (uriTemp) => {
  if (!uriTemp) return null;

  try {
    // 1. Convertimos la URI temporal en un Objeto File
    const archivoOriginal = new File(uriTemp);

    // 2. Definimos el destino (OJO: No concatenamos texto directamente)
    // Creamos una referencia al archivo destino dentro de la carpeta Documentos
    const nombreUnico = Date.now() + "-" + archivoOriginal.name;

    // Usamos el método 'join' o creamos un File en esa ruta
    // Forma segura en nueva API: Crear referencia al nuevo archivo
    const archivoDestino = new File(Paths.document, nombreUnico);

    // 3. Copiar/Mover
    // Le decimos al archivo original: "Muévete a la ubicación del archivo destino"
    await archivoOriginal.move(archivoDestino);

    console.log("✅ Imagen guardada", archivoDestino.uri);
    return archivoDestino.uri; // Devolvemos la URI para la base de datos
  } catch (error) {
    console.error("Error nueva API:", error);
    return uriTemp;
  }
};

// Función para eliminar imagen del almacenamiento interno
export const eliminarImagenApp = async (uri) => {
  if (!uri || !uri.startsWith('file://')) return;

  try {
    const isInternal = uri.startsWith(Paths.cache.uri) || uri.startsWith(Paths.document.uri);
    if (!isInternal) return;

    const archivo = new File(uri);
    // En la nueva API, 'exists' es una propiedad, no un método
    if (archivo.exists) {
      await archivo.delete();
      console.log("🗑️ Imagen eliminada:", uri);
    }
  } catch (error) {
    console.error("Error al eliminar imagen:", error);
  }
};
