import * as SQlite from "expo-sqlite";

//variable para guardar conexion y no abrirla a cada rato
let dbPromise;

//Función auxiliar para obtener la conexión
export const getDB = async () => {
  if (!dbPromise) {
    dbPromise = SQlite.openDatabaseAsync("ganadex.db");
  }
  return dbPromise;
};

//1. Inicializar tablas
export const initDB = async () => {
  const database = await getDB();

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS tipo_animales(
      id INTEGER PRIMARY KEY NOT NULL,
      nombre TEXT NOT NULL UNIQUE COLLATE NOCASE,
      imagen TEXT,
      dias_gestacion INTEGER DEFAULT 283
    );

    CREATE TABLE IF NOT EXISTS animales(
      id INTEGER PRIMARY KEY NOT NULL, 
      tipo_id INTEGER NOT NULL,
      nombre TEXT NOT NULL,
      arete TEXT,
      raza TEXT,
      fecha_nacimiento TEXT,
      edad INTEGER NOT NULL DEFAULT 0,
      genero TEXT DEFAULT 'macho',
      estado TEXT DEFAULT 'activo',
      imagen TEXT,
      padre_id INTEGER,
      madre_id INTEGER,
      fecha_registro TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tipo_id) REFERENCES tipo_animales(id) ON DELETE CASCADE,
      FOREIGN KEY (padre_id) REFERENCES animales(id) ON DELETE SET NULL,
      FOREIGN KEY (madre_id) REFERENCES animales(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS historial_animal(
      id INTEGER PRIMARY KEY NOT NULL,
      animal_id INTEGER NOT NULL,
      tipo_evento TEXT NOT NULL,
      fecha TEXT DEFAULT CURRENT_TIMESTAMP,
      descripcion TEXT,
      FOREIGN KEY (animal_id) REFERENCES animales(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS gestacion(
      id INTEGER PRIMARY KEY NOT NULL,
      animal_id INTEGER NOT NULL,
      fecha_inicio TEXT NOT NULL,
      fecha_estimada_parto TEXT,
      estado TEXT DEFAULT 'pendiente',
      tipo_servicio TEXT DEFAULT 'Monta Natural',
      semental TEXT,
      padre_id INTEGER,
      observaciones TEXT,
      FOREIGN KEY (animal_id) REFERENCES animales(id) ON DELETE CASCADE,
      FOREIGN KEY (padre_id) REFERENCES animales(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS eventos_reproductivos(
      id INTEGER PRIMARY KEY NOT NULL,
      animal_id INTEGER NOT NULL,
      tipo TEXT NOT NULL,
      fecha TEXT NOT NULL,
      descripcion TEXT,
      resultado TEXT,
      FOREIGN KEY (animal_id) REFERENCES animales(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS finanzas(
      id INTEGER PRIMARY KEY NOT NULL,
      tipo TEXT NOT NULL,
      razon TEXT NOT NULL,
      monto REAL NOT NULL,
      descripcion TEXT,
      fecha TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS finanzas_animales(
      id INTEGER PRIMARY KEY NOT NULL,
      finanza_id INTEGER NOT NULL,
      animal_id INTEGER NOT NULL,
      FOREIGN KEY (finanza_id) REFERENCES finanzas(id) ON DELETE CASCADE,
      FOREIGN KEY (animal_id) REFERENCES animales(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS configuracion(
      clave TEXT PRIMARY KEY NOT NULL,
      valor TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS historial_peso(
      id INTEGER PRIMARY KEY NOT NULL,
      animal_id INTEGER NOT NULL,
      fecha TEXT NOT NULL,
      peso_kg REAL NOT NULL,
      observaciones TEXT,
      FOREIGN KEY (animal_id) REFERENCES animales(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tratamientos (
      id INTEGER PRIMARY KEY NOT NULL,
      animal_id INTEGER NOT NULL,
      enfermedad TEXT,
      medicamento TEXT NOT NULL,
      dosis TEXT,
      fecha_inicio TEXT NOT NULL,
      fecha_final TEXT NOT NULL,
      intervalo INTEGER DEFAULT 1,
      estado TEXT DEFAULT 'activo',
      FOREIGN KEY (animal_id) REFERENCES animales(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tratamientos_dosis (
      id INTEGER PRIMARY KEY NOT NULL,
      tratamiento_id INTEGER NOT NULL,
      animal_id INTEGER NOT NULL,
      fecha_programada TEXT NOT NULL,
      estado TEXT DEFAULT 'pendiente',
      fecha_aplicacion TEXT,
      FOREIGN KEY (tratamiento_id) REFERENCES tratamientos(id) ON DELETE CASCADE,
      FOREIGN KEY (animal_id) REFERENCES animales(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_animales_tipo    ON animales(tipo_id);
    CREATE INDEX IF NOT EXISTS idx_animales_estado  ON animales(estado);
    CREATE INDEX IF NOT EXISTS idx_animales_nombre  ON animales(nombre COLLATE NOCASE);
    CREATE INDEX IF NOT EXISTS idx_historial_animal ON historial_animal(animal_id);
    CREATE INDEX IF NOT EXISTS idx_historial_fecha  ON historial_animal(fecha DESC);
    CREATE INDEX IF NOT EXISTS idx_gestacion_animal ON gestacion(animal_id);
    CREATE INDEX IF NOT EXISTS idx_reproduccion_animal ON eventos_reproductivos(animal_id);
    CREATE INDEX IF NOT EXISTS idx_peso_animal      ON historial_peso(animal_id);
    CREATE INDEX IF NOT EXISTS idx_tratamientos     ON tratamientos(animal_id);
    CREATE INDEX IF NOT EXISTS idx_dosis_pendientes ON tratamientos_dosis(estado);
  `);
};
