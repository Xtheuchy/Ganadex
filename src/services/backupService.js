import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as SQLite from 'expo-sqlite';
import { closeDB, initDB } from '../database/bd';

const getDBFolder = () => new Directory(Paths.document, 'SQLite');
const getDBFile = () => new File(getDBFolder(), 'ganadex.db');
const getDBWalFile = () => new File(getDBFolder(), 'ganadex.db-wal');
const getDBShmFile = () => new File(getDBFolder(), 'ganadex.db-shm');

const getTempImportFile = () => new File(getDBFolder(), 'ganadex_temp_import.db');
const getTempImportWalFile = () => new File(getDBFolder(), 'ganadex_temp_import.db-wal');
const getTempImportShmFile = () => new File(getDBFolder(), 'ganadex_temp_import.db-shm');

const getBackupBeforeImportFile = () => new File(getDBFolder(), 'ganadex_backup_before_import.db');
const getBackupBeforeImportWalFile = () => new File(getDBFolder(), 'ganadex_backup_before_import.db-wal');
const getBackupBeforeImportShmFile = () => new File(getDBFolder(), 'ganadex_backup_before_import.db-shm');

export const backupService = {
  /**
   * Exporta la base de datos actual abriendo la pantalla de compartir nativa.
   */
  exportarBaseDatos: async () => {
    try {
      // 1. Cerrar conexión actual primero. Esto fuerza a SQLite a hacer checkpoint de
      // los datos del archivo WAL (ganadex.db-wal) hacia el archivo principal ganadex.db.
      await closeDB();

      const dbFile = getDBFile();
      if (!dbFile.exists) {
        // Si no existe, inicializamos y volvemos a cerrar para garantizar un archivo válido
        await initDB();
        await closeDB();
      }

      const isSharingAvailable = await Sharing.isAvailableAsync();
      if (!isSharingAvailable) {
        throw new Error('La opción de compartir no está disponible en este dispositivo.');
      }

      await Sharing.shareAsync(dbFile.uri, {
        dialogTitle: 'Exportar Base de Datos Ganadex',
        mimeType: 'application/octet-stream',
        UTI: 'public.database'
      });
      
      return true;
    } catch (error) {
      console.error('Error al exportar base de datos:', error);
      throw error;
    }
  },

  /**
   * Importa una base de datos reemplazando el archivo actual.
   * Retorna true si se importó con éxito, de lo contrario false.
   */
  importarBaseDatos: async () => {
    try {
      // Registrar e iniciar selector de archivos
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*', // Seleccionar cualquier archivo para mayor compatibilidad
        copyToCacheDirectory: true
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return false;
      }

      const selectedFile = result.assets[0];
      
      const dbFolder = getDBFolder();
      if (!dbFolder.exists) {
        await dbFolder.create();
      }

      // 1. Limpiar archivos temporales de importación previa si existen
      const tempImportFile = getTempImportFile();
      if (tempImportFile.exists) {
        await tempImportFile.delete();
      }
      const tempImportWal = getTempImportWalFile();
      if (tempImportWal.exists) {
        await tempImportWal.delete();
      }
      const tempImportShm = getTempImportShmFile();
      if (tempImportShm.exists) {
        await tempImportShm.delete();
      }

      // 2. Copiar archivo seleccionado a la ubicación temporal
      const backupFile = new File(selectedFile.uri);
      await backupFile.copy(tempImportFile);

      // 3. Validar si la base de datos temporal es un SQLite válido de la app
      let tempDb;
      let isValid = false;
      try {
        tempDb = await SQLite.openDatabaseAsync("ganadex_temp_import.db");
        // Intentar una consulta básica para validar integridad
        await tempDb.execAsync("PRAGMA journal_mode = WAL;");
        
        // Verificar firma de la base de datos (presencia de la tabla de animales)
        const tableCheck = await tempDb.getFirstAsync(
          "SELECT name FROM sqlite_master WHERE type='table' AND name='animales';"
        );
        if (tableCheck && tableCheck.name === 'animales') {
          isValid = true;
        }
      } catch (validationError) {
        console.error("Error al validar el archivo de base de datos importado:", validationError);
      } finally {
        if (tempDb) {
          try {
            await tempDb.closeAsync();
          } catch (closeErr) {
            console.error("Error al cerrar tempDb:", closeErr);
          }
        }
      }

      if (!isValid) {
        // Eliminar archivos temporales creados para la validación
        if (tempImportFile.exists) await tempImportFile.delete();
        if (tempImportWal.exists) await tempImportWal.delete();
        if (tempImportShm.exists) await tempImportShm.delete();
        
        throw new Error("El archivo seleccionado no es una copia de seguridad válida de Ganadex o está corrupto.");
      }

      // 4. Cerrar conexión actual de la base de datos principal para liberar los archivos
      await closeDB();

      // Limpiar copias de respaldo antiguas si existen
      const oldBackupFile = getBackupBeforeImportFile();
      const oldBackupWal = getBackupBeforeImportWalFile();
      const oldBackupShm = getBackupBeforeImportShmFile();

      if (oldBackupFile.exists) await oldBackupFile.delete();
      if (oldBackupWal.exists) await oldBackupWal.delete();
      if (oldBackupShm.exists) await oldBackupShm.delete();

      // 5. Mover los archivos actuales a la ubicación de respaldo
      const currentDbFile = getDBFile();
      const currentDbWalFile = getDBWalFile();
      const currentDbShmFile = getDBShmFile();

      if (currentDbFile.exists) await currentDbFile.move(getBackupBeforeImportFile());
      if (currentDbWalFile.exists) await currentDbWalFile.move(getBackupBeforeImportWalFile());
      if (currentDbShmFile.exists) await currentDbShmFile.move(getBackupBeforeImportShmFile());

      // 6. Mover la base de datos temporal validada a la ubicación principal
      try {
        await tempImportFile.move(getDBFile());
        if (tempImportWal.exists) await tempImportWal.move(getDBWalFile());
        if (tempImportShm.exists) await tempImportShm.move(getDBShmFile());
      } catch (moveError) {
        console.error("Error al mover base de datos importada, restaurando respaldo anterior:", moveError);
        
        // Revertir y borrar cualquier archivo corrupto parcial que se haya movido
        const rollbackDbFile = getDBFile();
        const rollbackDbWalFile = getDBWalFile();
        const rollbackDbShmFile = getDBShmFile();

        if (rollbackDbFile.exists) await rollbackDbFile.delete();
        if (rollbackDbWalFile.exists) await rollbackDbWalFile.delete();
        if (rollbackDbShmFile.exists) await rollbackDbShmFile.delete();

        // Restaurar los archivos originales del respaldo
        const rollbackBackupFile = getBackupBeforeImportFile();
        const rollbackBackupWal = getBackupBeforeImportWalFile();
        const rollbackBackupShm = getBackupBeforeImportShmFile();

        if (rollbackBackupFile.exists) await rollbackBackupFile.move(getDBFile());
        if (rollbackBackupWal.exists) await rollbackBackupWal.move(getDBWalFile());
        if (rollbackBackupShm.exists) await rollbackBackupShm.move(getDBShmFile());

        throw new Error("No se pudo aplicar la copia de seguridad. Se restauraron los datos anteriores.");
      }

      // 7. Eliminar archivos de respaldo porque la importación fue exitosa
      const finalBackupFile = getBackupBeforeImportFile();
      const finalBackupWal = getBackupBeforeImportWalFile();
      const finalBackupShm = getBackupBeforeImportShmFile();

      if (finalBackupFile.exists) await finalBackupFile.delete();
      if (finalBackupWal.exists) await finalBackupWal.delete();
      if (finalBackupShm.exists) await finalBackupShm.delete();

      return true;
    } catch (error) {
      console.error('Error al importar base de datos:', error);
      throw error;
    }
  }
};
