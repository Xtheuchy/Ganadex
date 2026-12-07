# 🐄 Ganadex - Aplicación de Gestión y Control Ganadero

**Ganadex** es una aplicación móvil híbrida diseñada y optimizada para la gestión integral de actividades ganaderas, control de inventario animal, seguimiento clínico, monitoreo reproductivo y contabilidad financiera de granjas o haciendas. 

Desarrollada en **React Native** con **Expo SDK**, la aplicación utiliza una arquitectura local offline basada en **SQLite** para asegurar el correcto funcionamiento en zonas rurales sin conectividad a internet.

---

## 🛠️ Ficha Técnica y Tecnologías Utilizadas

* **Framework Principal:** React Native (Expo SDK)
* **Lenguaje:** JavaScript (ES6+) con componentes funcionales y Hooks
* **Base de Datos Local:** SQLite (`expo-sqlite`) con soporte transaccional y llaves foráneas activadas
* **Navegación:** React Navigation (Tabs, Stack) con pre-carga optimizada en segundo plano para evitar transiciones lentas
* **Estilizado y UI:** Estilos nativos (`StyleSheet`) optimizados con gradientes lineales (`expo-linear-gradient`), componentes modales interactivos y alertas semánticas personalizadas
* **Iconografía:** Expo Vector Icons (FontAwesome, MaterialCommunityIcons, Ionicons)
* **Gestión de Medios:** Soporte nativo para captura de fotos con cámara y galería (`expo-image-picker`)
* **Control de Notificaciones:** Sistema para control y reprogramación de tratamientos clínicos programados

---

## 📖 Módulos y Funcionalidades Detalladas

La aplicación se compone de varios módulos interconectados que cubren el ciclo operativo y administrativo de una explotación ganadera:

### 1. 📊 Inicio / Panel de Control (Dashboard)
La pantalla principal ofrece una vista de pájaro inmediata de la salud y estado de la granja:
* **Métrica Principal:** Tarjeta dinámica que resalta el **Total de Animales Activos** registrados.
* **Especies en la Granja:** Carrusel horizontal interactivo que muestra las especies dadas de alta (Vacas, Ovejas, Cerdos, etc.) junto con una miniatura visual y el recuento total de animales activos por especie.
* **Resumen Financiero del Mes:** Widget que calcula automáticamente el total de **Ingresos**, **Egresos** y el **Balance Neto** del mes en curso, utilizando colores semánticos (verde/rojo) según el saldo.
* **Sección de Tratamientos Pendientes:** Alerta prioritaria que muestra las dosis médicas programadas para el día de hoy o atrasadas. Cuenta con un **botón de confirmación rápida (check)** que registra la aplicación de la dosis y actualiza el historial del animal.
* **Sección de Próximos Partos:** Cronología ordenada de las hembras gestantes con la fecha estimada de parición. Muestra los días restantes y resalta en rojo las emergencias/partos inminentes (faltan menos de 3 días).

---

### 2. 🐂 Gestión de Ganado e Inventario
Este módulo permite estructurar el inventario animal en niveles jerárquicos:
* **Especies / Categorías de Animales:**
  * Permite añadir, editar y eliminar especies personalizadas (ej: Bovinos, Ovinos, Porcinos).
  * Cada especie define el **período promedio de gestación en días** (ej. 283 días por defecto para vacas) para automatizar los cálculos reproductivos, y permite asignar una imagen representativa.
  * Valida que no se dupliquen nombres y alerta sobre borrados en cascada (eliminar una especie advierte la eliminación de sus animales asociados).
* **Filtros y Búsqueda Paginada de Animales:**
  * Al ingresar a una especie, se despliega una lista de animales con paginación optimizada de 30 en 30 registros.
  * Buscador rápido con debounce en tiempo real por **Nombre** o **Número de Arete**.
* **Ficha de Registro Animal Completa:**
  * **Nombre** del animal.
  * **Número de Arete** (identificador único con validación de al menos un número y longitud mínima).
  * **Raza** del ejemplar.
  * **Fecha de nacimiento** (o fecha aproximada en caso de animales comprados).
  * **Género** (Macho o Hembra, con botones adaptativos que cambian de color).
  * **Estado Operativo:** Activo, Vendido, Muerto o Perdido (cada uno altera la visualización y desactiva al animal de los conteos y listas activas).
  * **Foto del Animal:** Carga interactiva mediante cámara fotográfica o galería de imágenes del dispositivo.
  * **Vínculo Genealógico:** Selección del **Padre** (macho de la misma especie) y **Madre** (hembra de la misma especie) de una lista precargada.

---

### 3. 🔍 Ficha Médica e Identificación Individual
Es la radiografía completa de un solo animal, donde se registra toda su vida productiva y clínica:
* **Cálculo de Edad y Etapa de Desarrollo:** Procesa la fecha de nacimiento y muestra de forma interactiva la edad detallada (años/meses) y la etapa actual (**Cría**, **Joven**, **Adulto**) en una barra de progreso visual.
* **Control de Peso e Historial de Crecimiento:**
  * Registra pesajes con fecha y observaciones.
  * Cuenta con validaciones avanzadas: límite físico superior de `2000 kg` para evitar errores tipográficos y restricción a **un único registro de peso por animal por día**.
  * Calcula de manera automatizada la **GDP (Ganancia Diaria de Peso)** en `kg/día` comparando la diferencia de peso y días transcurridos con el registro anterior. Muestra un badge indicador verde (ganancia) o rojo (pérdida).
  * Permite borrar pesajes incorrectos en cualquier momento.
* **Árbol Genealógico Navegable:** Muestra tarjetas interactivas del Padre y la Madre. Al tocarlos, el usuario es redirigido directamente a la ficha individual del progenitor correspondiente, facilitando el rastreo de líneas de sangre.
* **Historial Reproductivo Exclusivo (Hembras):**
  * Despliega la lista cronológica de gestaciones indicando su estado (*Pendiente, Confirmado, Finalizado, Rechazado*).
  * Permite registrar inseminaciones o montas, confirmarlas tras la palpación, o registrar abortos/rechazos.
  * Control del parto y creación automatizada de la cría (el parto da de alta al nuevo animal en la base de datos heredando la raza de la madre, el padre asociado y el tipo de especie).
* **Historial Clínico e Interactivo de Tratamientos:**
  * Permite visualizar la lista de vacunas, desparasitaciones, enfermedades y tratamientos médicos.
  * **Tarjetas de Tratamiento Interactivas:** Cada tarjeta muestra en tiempo real el progreso de dosis (completadas / totales) y una barra de progreso visual con el estado de la próxima dosis (ej: "Hoy", "Atrasada" con su fecha, o "Finalizado").
  * **Modal Detalle del Tratamiento:** Al presionar un tratamiento, se abre un modal interactivo con una **Línea de Tiempo (Timeline)** detallada de todas las dosis programadas. Las aplicadas se marcan en verde, las pendientes en naranja/gris, y las omitidas en rojo.
  * **Control de Aplicación de Dosis y Suspensión:** Los ganaderos pueden marcar una dosis pendiente como aplicada el día que le corresponda directamente desde la línea de tiempo. Se implementa una **restricción estricta de fecha** que impide aplicar dosis programadas para fechas futuras. También permite suspender un tratamiento completo, lo que cancela automáticamente las dosis restantes.

---

### 4. 🏥 Módulo de Sanidad (Control Veterinario Colectivo)
Diseñado para facilitar la aplicación de campañas sanitarias en toda la granja:
* **Resumen Estadístico Mensual:** Conteo de cuántas vacunas, desparasitaciones, tratamientos y enfermedades se han detectado o aplicado en los últimos 30 días.
* **Registro de Eventos Colectivos o Individuales:**
  * Permite registrar un evento sanitario aplicando el mismo tratamiento a varios animales de forma individual (mediante un selector de selección múltiple con buscador integrado) o a **toda una Especie de forma masiva** (ej: vacunar a todas las cabras registradas con un solo clic).
* **Programador Avanzado de Tratamientos de Varios Días:**
  * Configura tratamientos médicos complejos indicando la enfermedad a tratar y el medicamento.
  * Define la **Dosis por aplicación** y la **Frecuencia/Intervalo** (Diario, Cada 2 días, o Personalizado en cantidad de días).
  * Establece la **Fecha de Inicio** y la **Fecha Final** del tratamiento.
  * Al guardar, la base de datos genera de forma automática un calendario de dosis individuales en la tabla `tratamientos_dosis`. Cada dosis programada se mostrará en el dashboard de la pantalla de inicio el día que le corresponda ser aplicada.
  * **Detalle Interactivo e Historial (Timeline):** Al igual que en la ficha individual, los tratamientos en el panel de Sanidad se gestionan a través de un modal con línea de tiempo cronológica que permite la aplicación diaria controlada de dosis y la suspensión total del tratamiento.
* **Paginación y Alto Rendimiento:**
  * El listado de tratamientos activos y pasados está optimizado con paginación diferida en memoria mediante `FlatList` (de 10 en 10), garantizando fluidez en la navegación incluso con cientos de tratamientos históricos.

---

### 5. 🍼 Módulo de Reproducción (Maternidad y Fertilidad)
Un panel dedicado a optimizar los nacimientos y controlar el estado de celo o preñez:
* **Pestaña de Gestaciones Activas:**
  * Muestra todas las hembras preñadas.
  * Calcula dinámicamente un **indicador de progreso gestacional en porcentaje** y los días aproximados que faltan para el parto en función del promedio de su especie.
  * Detalla el tipo de servicio (Monta Natural o Inseminación Artificial) y el semental utilizado.
  * Cambia el estado a "Parto Próximo" cuando faltan menos de 15 días.
  * Ofrece un acceso directo al formulario para registrar el parto.
* **Pestaña de Hembras Vacías:**
  * Muestra un catálogo inteligente con las hembras adultas que se encuentran "vacías" (es decir, que no están gestando y están activas).
  * **Filtro de Edad Avanzado:** Para optimizar la visualización y ajustarse al ciclo reproductivo, solo se muestran hembras de cada especie que tengan **más de 6 meses de edad**.
  * Facilita la detección de vientres improductivos y cuenta con un botón directo para registrar un servicio (preñez) para ese animal rápidamente.

---

### 6. 💰 Módulo de Finanzas (Contabilidad Ganadera)
Lleva un registro de los flujos de dinero asociados a las operaciones de la granja:
* **Visualización con Paginación de Alto Rendimiento:**
  * Listado de transacciones optimizado mediante un componente `FlatList` con paginación local en memoria (de 15 en 15) que se adapta al desplazamiento (scroll) del usuario, reduciendo el uso de recursos y mejorando el tiempo de carga.
* **Ingresos y Egresos:**
  * Permite registrar entradas y salidas de capital especificando fecha, monto en soles (S/.) y descripción.
* **Categorización Específica (Razones Financieras):**
  * **Ingresos:** Venta de Animales, Venta de Leche, Venta de Lana/Fibra, Venta de Carne, Otros.
  * **Egresos:** Alimentación, Veterinaria/Medicinas, Herramientas/Infraestructura, Compra de Animales, Transporte, Personal, Otros.
* **Vinculación con el Inventario Animal (Trazabilidad Financiera):**
  * Ciertas categorías permiten asociar la transacción a animales específicos. Por ejemplo, al registrar un egreso por "Veterinaria", puedes seleccionar a qué animales se les compró el medicamento.
  * En la categoría **Venta de Animales (Ingreso)** es obligatorio vincular el o los animales vendidos. Al guardar el ingreso, el sistema desactiva automáticamente a los animales vendidos del inventario activo y marca su estado como "Vendido".
* **Detalle del Movimiento:** Permite inspeccionar cualquier transacción financiera guardada para ver sus notas y la lista completa de animales que formaron parte de ese movimiento contable.

---

### 7. ⚙️ Configuración y Personalización
* Permite modificar el nombre de la granja/hacienda y cargar un logo personalizado mediante la cámara o galería.
* Muestra información acerca del creador de la aplicación (**XTheUchyX**) con enlaces de redirección externa nativa a sus perfiles en TikTok, Facebook y YouTube.

---

### 8. 🔔 Sistema de Notificaciones Locales (Push Notifications)
La aplicación cuenta con un módulo de notificaciones push offline (`expo-notifications`) para alertar al ganadero sobre eventos críticos sin necesidad de abrir la aplicación:
* **Permisos Automáticos:** Al iniciar la app, se solicitan permisos de notificaciones al usuario y se configura un canal prioritario en dispositivos Android (con patrones de vibración y luces).
* **Recordatorios de Partos Anticipados (Ilimitados en el Futuro):**
  * Programa automáticamente alarmas a las **8:00 AM** en hitos específicos: **7 días**, **3 días** y **1 día** antes de la fecha estimada de parto para **todas las gestaciones activas**, sin importar lo lejanas que estén en el futuro.
  * Esto asegura que las alarmas suenen a tiempo en el teléfono incluso si el ganadero no abre la aplicación durante semanas.
* **Recordatorios de Tratamientos Planificados (7 días):**
  * Calcula y agenda en el sistema operativo del teléfono con antelación las alertas acústicas y visuales para los próximos **7 días** de tomas a las **8:00 AM** y **4:00 PM** de todas las dosis pendientes.
  * Garantiza la emisión de alertas puntuales aunque la aplicación permanezca cerrada durante la semana.
* **Reprogramación Dinámica:** Cada vez que el usuario agenda un tratamiento nuevo, registra un parto, o marca una dosis como completada, el sistema de forma inteligente cancela todas las alarmas previas programadas en el dispositivo y regenera la agenda de alarmas actualizadas para optimizar la batería y memoria del teléfono.

---

## 💾 Estructura de la Base de Datos SQLite (`ganadex.db`)

El esquema de base de datos relacional se compone de las siguientes tablas principales:

1. **`tipo_animales`:** Almacena las especies, imágenes asociadas y sus días de gestación estándar.
2. **`animales`:** Tabla maestra de animales con campos para arete, raza, fecha de nacimiento, género, estado (activo, vendido, muerto, perdido), e IDs autorelacionados de `padre_id` y `madre_id`.
3. **`historial_animal`:** Registros clínicos básicos e individuales del animal (vacunas, enfermedades, partos).
4. **`gestacion`:** Control de ciclos reproductivos, fecha de inicio, fecha estimada de parto, tipo de servicio, semental y estado del embarazo.
5. **`eventos_reproductivos`:** Historial de eventos de monta, inseminación o palpaciones.
6. **`finanzas`:** Transacciones económicas con tipo (ingreso/egreso), categoría (razón), monto y fecha.
7. **`finanzas_animales`:** Tabla intermedia que vincula transacciones financieras con uno o múltiples animales.
8. **`historial_peso`:** Registro cronológico de pesajes individuales asociados al animal.
9. **`tratamientos`:** Datos de cabecera de tratamientos clínicos programados.
10. **`tratamientos_dosis`:** Calendario de tomas individuales autogeneradas para cada tratamiento activo, controlando el estado de aplicación (*pendiente* o *completado*).
11. **`configuracion`:** Almacenamiento clave-valor de las preferencias del sistema (nombre y logo de la granja).

---

*Desarrollado para el sector ganadero por **XTheUchyX**.*
