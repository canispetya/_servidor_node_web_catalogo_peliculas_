const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static('public')); // Sirve el index.html desde una carpeta 'public'

const FILES = {
    pelicula: path.join(__dirname, 'peliculas.txt'),
    serie: path.join(__dirname, 'series.txt')
};

// Middleware para validar métodos: GET, POST y DELETE
app.use((req, res, next) => {
    const allowedMethods = ['GET', 'POST', 'DELETE'];
    if (!allowedMethods.includes(req.method)) {
        return res.status(405).json({ error: 'Método no permitido. Use GET, POST o DELETE.' });
    }
    next();
});

// GET: Obtener catálogo
app.get('/catalogo', async (req, res) => {
    const { tipo } = req.query; // 'pelicula' o 'serie'
    if (!FILES[tipo]) return res.status(400).json({ error: 'Tipo inválido (use pelicula o serie)' });

    try {
        const data = await fs.readFile(FILES[tipo], 'utf-8');
        const lines = data.split('\n').filter(line => line.trim() !== '');
        
        const result = lines.map(line => {
            const parts = line.split(',').map(p => p.trim());
            return tipo === 'pelicula' 
                ? { nombre: parts[0], director: parts[1], anio: parts[2] } //
                : { nombre: parts[0], anio: parts[1], temporadas: parts[2] }; //
        });
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: 'Error al leer el archivo local' });
    }
});

// POST: Insertar nueva película o serie
app.post('/catalogo', async (req, res) => {
    const { tipo, data } = req.body;
    if (!FILES[tipo]) return res.status(400).json({ error: 'Tipo inválido' });

    // Formateo según tipo
    const newLine = tipo === 'pelicula'
        ? `${data.nombre}, ${data.director}, ${data.anio}`
        : `${data.nombre}, ${data.anio}, ${data.temporadas}`;

    try {
        await fs.appendFile(FILES[tipo], `\n${newLine}`);
        res.status(201).json({ message: 'Agregado con éxito' });
    } catch (err) {
        res.status(500).json({ error: 'Error al escribir en el archivo' });
    }
});

// DELETE: Eliminar por nombre
app.delete('/catalogo/:nombre', async (req, res) => {
    const { nombre } = req.params;
    const { tipo } = req.query;

    try {
        const data = await fs.readFile(FILES[tipo], 'utf-8');
        const lines = data.split('\n');
        // Filtra la línea que comienza con el nombre proporcionado
        const filtered = lines.filter(line => !line.toLowerCase().startsWith(nombre.toLowerCase()));
        
        await fs.writeFile(FILES[tipo], filtered.join('\n'));
        res.json({ message: 'Registro eliminado correctamente' });
    } catch (err) {
        res.status(500).json({ error: 'Error al procesar la eliminación' });
    }
});

app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));