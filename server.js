// server.js (CRUD de Libros con rutas GET para pruebas en navegador)
const express = require('express');
const { Pool } = require('pg'); 

const app = express();
const port = 3000;

// Middleware para que Express pueda leer JSON (útil si usas Postman)
app.use(express.json());

// -------------------------------------------------------------------
// 🛠️ CONFIGURACIÓN DE POSTGRES (¡CORREGIR ESTAS LÍNEAS!)
// -------------------------------------------------------------------

const pool = new Pool({
    user: 'postgres',        // <<< ¡REEMPLAZAR con tu usuario REAL!
    host: 'localhost',
    database: 'crud_guia_3',   
    password: '1234',        // <<< ¡REEMPLAZAR con tu contraseña REAL!
    port: 5432,                
});

// Verificación de conexión
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('❌ [CONEXIÓN] Fallo al conectar con PostgreSQL. Revisa tus credenciales.');
        console.error(`Detalle: ${err.stack.split('\n')[0]}`);
    } else {
        console.log('✅ [CONEXIÓN] Conexión exitosa a PostgreSQL.');
    }
});


// -------------------------------------------------------------------
// 🔗 RUTAS DEL CRUD (Modificadas a GET para prueba en navegador)
// -------------------------------------------------------------------

// 1. CREATE (Crear) con GET: GET /crear_libro?titulo=...&autor=...
app.get('/crear_libro', async (req, res) => {
    // Los datos se leen de los parámetros de la URL (query, ej: ?titulo=X)
    const { titulo, autor, anio_publicacion, isbn } = req.query;

    console.log(`[GET /crear_libro] Recibida solicitud para crear libro: ${titulo}`);

    if (!titulo || !autor) {
        return res.status(400).send('Faltan título y autor. Uso: /crear_libro?titulo=X&autor=Y');
    }

    try {
        const query = 'INSERT INTO libros (titulo, autor, anio_publicacion, isbn) VALUES ($1, $2, $3, $4) RETURNING *';
        const values = [titulo, autor, anio_publicacion, isbn];
        const result = await pool.query(query, values);

        console.log(`🟢 [GET /crear_libro] Éxito: Libro creado con ID: ${result.rows[0].id}`);
        // Redirige automáticamente al usuario a la lista actualizada
        res.redirect('/leer'); 
    } catch (error) {
        console.error(`🔴 [GET /crear_libro] Error al crear libro: ${error.message}`);
        res.status(500).send(`Error al crear libro: ${error.message}`);
    }
});

// 2. READ (Leer todos) -> GET /leer (Estándar)
app.get('/leer', async (req, res) => {
    console.log('[GET /leer] Recibida solicitud para leer todos los libros.');
    
    try {
        const result = await pool.query('SELECT * FROM libros ORDER BY id ASC');
        
        console.log(`🟢 [GET /leer] Éxito: ${result.rows.length} libros encontrados.`);
        // Envía el JSON como respuesta
        res.send(result.rows); 
    } catch (error) {
        console.error(`🔴 [GET /leer] Error al ejecutar SELECT: ${error.message}`);
        res.status(500).send({ error: 'Error interno del servidor.' });
    }
});

// 3. UPDATE (Editar) con GET: GET /editar_libro/:id?titulo=...
app.get('/editar_libro/:id', async (req, res) => {
    const id = parseInt(req.params.id);
    const { titulo, autor, anio_publicacion, isbn } = req.query; // Lee de la URL

    console.log(`[GET /editar_libro/${id}] Solicitud para actualizar ID: ${id}`);
    
    const setClauses = [];
    const values = [];
    let paramCount = 1;

    if (titulo !== undefined) { setClauses.push(`titulo = $${paramCount++}`); values.push(titulo); }
    if (autor !== undefined) { setClauses.push(`autor = $${paramCount++}`); values.push(autor); }
    if (anio_publicacion !== undefined) { setClauses.push(`anio_publicacion = $${paramCount++}`); values.push(anio_publicacion); }
    if (isbn !== undefined) { setClauses.push(`isbn = $${paramCount++}`); values.push(isbn); }

    if (setClauses.length === 0) {
        console.warn(`[GET /editar_libro/${id}] Solicitud rechazada: No se enviaron campos para actualizar.`);
        return res.status(400).send('No se enviaron campos para actualizar. Use: ?titulo=Nuevo');
    }
    
    values.push(id); 
    
    try {
        const query = `UPDATE libros SET ${setClauses.join(', ')} WHERE id = $${paramCount} RETURNING *`;
        const result = await pool.query(query, values);

        if (result.rows.length > 0) {
            console.log(`🟢 [GET /editar_libro/${id}] Éxito: Libro actualizado.`);
            // Redirige a la lista actualizada
            res.redirect('/leer'); 
        } else {
            console.warn(`[GET /editar_libro/${id}] Fallo: El ID ${id} no existe.`);
            res.status(404).send('Libro no encontrado para actualizar.');
        }
    } catch (error) {
        console.error(`🔴 [GET /editar_libro/${id}] Error al ejecutar UPDATE: ${error.message}`);
        res.status(500).send('Error interno del servidor.');
    }
});

// 4. DELETE (Borrar) con GET: GET /borrar_libro/:id
app.get('/borrar_libro/:id', async (req, res) => {
    const id = parseInt(req.params.id);

    console.log(`[GET /borrar_libro/${id}] Recibida solicitud para eliminar ID: ${id}`);
    
    try {
        const query = 'DELETE FROM libros WHERE id = $1';
        const result = await pool.query(query, [id]);

        if (result.rowCount > 0) { 
            console.log(`🟢 [GET /borrar_libro/${id}] Éxito: Libro eliminado.`);
            // Redirige al usuario a la lista de libros después de borrar
            res.redirect('/leer'); 
        } else {
            console.warn(`[GET /borrar_libro/${id}] Fallo: El ID ${id} no existe.`);
            res.status(404).send('Libro no encontrado para eliminar.');
        }
    } catch (error) {
        console.error(`🔴 [GET /borrar_libro/${id}] Error al ejecutar DELETE: ${error.message}`);
        res.status(500).send('Error interno del servidor.');
    }
});


// --- 🚀 Iniciar el servidor ---
app.listen(port, () => {
    console.log(`\nServidor Express (CRUD Libros) escuchando en http://localhost:${port}`);
    console.log('Instrucciones para probar en el NAVEGADOR:');
    console.log('1. LEER: http://localhost:3000/leer');
    console.log('2. CREAR: http://localhost:3000/crear_libro?titulo=El_Nombre_del_Viento&autor=Patrick_Rothfuss');
    console.log('3. EDITAR: http://localhost:3000/editar_libro/1?titulo=Cien_años_de_soledad_FINAL');
    console.log('4. BORRAR: http://localhost:3000/borrar_libro/2');
});