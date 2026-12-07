const express = require('express');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.SECRET_KEY || 'clave_temporal_desarrollo';

// Middlewares base
app.use(express.json());

// Express 5: si no llega body, req.body es undefined; lo dejamos como objeto vacío
app.use((req, res, next) => {
    if (req.body === undefined) req.body = {};
    next();
});

// ==========================================
// BASE DE DATOS SIMULADA EN MEMORIA
// ==========================================
const personajes = [
    { id: 1, nombre: 'Tony Stark', alias: 'Iron Man', equipo: 'Avengers', nivelPoder: 90, vivo: true },
    { id: 2, nombre: 'Steve Rogers', alias: 'Capitan America', equipo: 'Avengers', nivelPoder: 85, vivo: true },
    { id: 3, nombre: 'Natasha Romanoff', alias: 'Black Widow', equipo: 'Avengers', nivelPoder: 75, vivo: false },
    { id: 4, nombre: 'Peter Parker', alias: 'Spiderman', equipo: 'Avengers', nivelPoder: 80, vivo: true },
    { id: 5, nombre: 'Reed Richards', alias: 'Mr Fantastico', equipo: 'Fantastic Four', nivelPoder: 85, vivo: true },
    { id: 6, nombre: 'Loki Laufeyson', alias: 'Loki', equipo: 'TVA', nivelPoder: 95, vivo: true },
];

const heroes = [
    { id: 1, nombre: 'Tony Stark', alias: 'Iron Man', poder: 'Armadura tecnológica', nivelPoder: 90, activo: true },
    { id: 2, nombre: 'Steve Rogers', alias: 'Capitan America', poder: 'Super soldado y escudo de vibranium', nivelPoder: 85, activo: true },
    { id: 3, nombre: 'Peter Parker', alias: 'Spiderman', poder: 'Sentido arácnido y fuerza proporcional', nivelPoder: 80, activo: true },
];

const misiones = [
    { id: 1, titulo: 'Contención en Tierra-616', riesgo: 'Alto', estado: 'Activa', asignados: ['Iron Man'] },
    { id: 2, titulo: 'Estabilización de línea temporal TVA', riesgo: 'Crítico', estado: 'Pendiente', asignados: ['Loki'] },
];

// ==========================================
// MIDDLEWARES DE AUTENTICACIÓN Y ROLES
// ==========================================
const verificarToken = (req, res, next) => {
    const bearerHeader = req.headers['authorization'];

    if (!bearerHeader) {
        return res.status(401).json({
            ok: false,
            error: 'Token requerido',
            mensaje: 'No se envió la cabecera Authorization: Bearer <token>.'
        });
    }

    const partes = bearerHeader.split(' ');
    if (partes.length !== 2 || partes[0] !== 'Bearer' || !partes[1]) {
        return res.status(401).json({
            ok: false,
            error: 'Formato de token inválido',
            mensaje: 'Use el formato: Authorization: Bearer <token>.'
        });
    }

    const token = partes[1];

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) {
            return res.status(401).json({
                ok: false,
                error: 'Token inválido o expirado',
                mensaje: err.name === 'TokenExpiredError'
                    ? 'El token ha caducado.'
                    : 'El token es inválido o fue alterado.'
            });
        }

        req.user = decoded;
        next();
    });
};

const verificarRol = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.user || !req.user.rol) {
            return res.status(403).json({
                ok: false,
                error: 'Acceso denegado',
                mensaje: 'El token no contiene un rol asignado.'
            });
        }

        if (!rolesPermitidos.includes(req.user.rol)) {
            return res.status(403).json({
                ok: false,
                error: 'Permisos insuficientes',
                mensaje: `El rol "${req.user.rol}" no tiene permiso para esta acción.`
            });
        }

        next();
    };
};

// ==========================================
// LOGIN LOCAL DE PRUEBA (BASE PARA OAUTH + JWT)
// ==========================================
app.post('/api/login', (req, res) => {
    const { usuario, password } = req.body;

    if (usuario === 'admin' && password === 'admin123') {
        const token = jwt.sign(
            { usuario: 'admin', rol: 'director' },
            SECRET_KEY,
            { expiresIn: '1h' }
        );
        return res.status(200).json({
            ok: true,
            mensaje: 'Bienvenido, Director',
            token
        });
    }

    if (usuario === 'agente' && password === 'agente123') {
        const token = jwt.sign(
            { usuario: 'agente', rol: 'agente' },
            SECRET_KEY,
            { expiresIn: '1h' }
        );
        return res.status(200).json({
            ok: true,
            mensaje: 'Bienvenido, Agente',
            token
        });
    }

    return res.status(401).json({
        ok: false,
        error: 'Acceso denegado',
        mensaje: 'Usuario o contraseña incorrectos'
    });
});

// ==========================================
// RUTAS DE PERSONAJES
// ==========================================
app.get('/api/personajes', (req, res) => {
    let resultado = [...personajes];
    const { equipo, vivo, sort, order } = req.query;

    if (equipo) {
        resultado = resultado.filter(p => p.equipo.toLowerCase() === equipo.toLowerCase());
    }
    if (vivo !== undefined) {
        resultado = resultado.filter(p => p.vivo === (vivo === 'true'));
    }

    const camposOrdenables = ['nombre', 'alias', 'equipo', 'nivelPoder', 'vivo'];
    if (sort !== undefined || order !== undefined) {
        if (sort === undefined || !camposOrdenables.includes(sort)) {
            return res.status(400).json({ ok: false, error: 'Campo de ordenamiento inválido' });
        }
        const orden = order === undefined ? 'asc' : order;
        if (orden !== 'asc' && orden !== 'desc') {
            return res.status(400).json({ ok: false, error: 'El orden debe ser asc o desc' });
        }
        resultado.sort((a, b) => {
            let cmp;
            if (typeof a[sort] === 'string') cmp = a[sort].localeCompare(b[sort]);
            else cmp = Number(a[sort]) - Number(b[sort]);
            return orden === 'asc' ? cmp : -cmp;
        });
    }

    res.status(200).json({
        ok: true,
        total: resultado.length,
        data: resultado
    });
});

app.get('/api/personajes/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const personaje = personajes.find(p => p.id === id);

    if (!personaje) {
        return res.status(404).json({
            ok: false,
            error: `No existe un personaje con este id ${id}`
        });
    }

    res.status(200).json({ ok: true, data: personaje });
});

app.post('/api/personajes', verificarToken, verificarRol('director', 'comandante'), (req, res) => {
    const { nombre, alias, equipo, nivelPoder, vivo } = req.body;
    const errores = [];

    if (!nombre || typeof nombre !== 'string' || nombre.trim() === '') errores.push('El nombre es obligatorio');
    if (!alias || typeof alias !== 'string' || alias.trim() === '') errores.push('El alias es obligatorio');
    if (!equipo || typeof equipo !== 'string' || equipo.trim() === '') errores.push('El equipo es obligatorio');
    if (nivelPoder === undefined || typeof nivelPoder !== 'number') {
        errores.push('nivel de poder debe ser número');
    } else if (nivelPoder < 0 || nivelPoder > 100) {
        errores.push('El nivel de poder debe estar entre 0 y 100');
    }

    if (errores.length > 0) {
        return res.status(400).json({ ok: false, errores });
    }

    const existe = personajes.some(
        p => p.alias.toLowerCase() === alias.trim().toLowerCase()
    );
    if (existe) {
        return res.status(409).json({
            ok: false,
            error: `El alias "${alias}" ya esta registrado`
        });
    }

    const nuevoPersonaje = {
        id: personajes.length > 0 ? Math.max(...personajes.map(p => p.id)) + 1 : 1,
        nombre: nombre.trim(),
        alias: alias.trim(),
        equipo: equipo.trim(),
        nivelPoder,
        vivo: vivo !== undefined ? vivo : true
    };

    personajes.push(nuevoPersonaje);
    res.status(201).json({
        ok: true,
        mensaje: 'Nuevo personaje registrado',
        data: nuevoPersonaje
    });
});

app.put('/api/personajes/:id', verificarToken, verificarRol('director', 'comandante'), (req, res) => {
    const id = parseInt(req.params.id, 10);
    const indice = personajes.findIndex(p => p.id === id);
    if (indice === -1) {
        return res.status(404).json({ ok: false, error: 'Personaje no encontrado' });
    }

    const { nombre, alias, equipo, nivelPoder, vivo } = req.body;
    const errores = [];

    if (!nombre || typeof nombre !== 'string' || nombre.trim() === '') errores.push('El nombre es obligatorio');
    if (!alias || typeof alias !== 'string' || alias.trim() === '') errores.push('El alias es obligatorio');
    if (!equipo || typeof equipo !== 'string' || equipo.trim() === '') errores.push('El equipo es obligatorio');
    if (nivelPoder === undefined || typeof nivelPoder !== 'number') {
        errores.push('nivel de poder debe ser número');
    } else if (nivelPoder < 0 || nivelPoder > 100) {
        errores.push('El nivel de poder debe estar entre 0 y 100');
    }

    if (errores.length > 0) {
        return res.status(400).json({ ok: false, errores });
    }

    const duplicado = personajes.some(
        p => p.id !== id && p.alias.toLowerCase() === alias.trim().toLowerCase()
    );
    if (duplicado) {
        return res.status(409).json({ ok: false, error: `El alias "${alias}" ya lo tiene otro personaje` });
    }

    personajes[indice] = {
        id,
        nombre: nombre.trim(),
        alias: alias.trim(),
        equipo: equipo.trim(),
        nivelPoder,
        vivo: vivo !== undefined ? vivo : true
    };

    res.status(200).json({ ok: true, mensaje: 'Personaje reemplazado', data: personajes[indice] });
});

app.patch('/api/personajes/:id', verificarToken, verificarRol('director', 'comandante'), (req, res) => {
    const id = parseInt(req.params.id, 10);
    const personaje = personajes.find(p => p.id === id);
    if (!personaje) {
        return res.status(404).json({ ok: false, error: 'Personaje no encontrado' });
    }

    const campos = Object.keys(req.body);
    if (campos.length === 0) {
        return res.status(400).json({ ok: false, error: 'Debes enviar al menos un campo para actualizar' });
    }

    const permitidos = ['nombre', 'alias', 'equipo', 'universo', 'nivelPoder', 'vivo'];
    for (const c of campos) {
        if (!permitidos.includes(c)) {
            return res.status(400).json({ ok: false, error: `Campo no permitido: ${c}` });
        }
    }

    const { nombre, alias, equipo, nivelPoder, vivo } = req.body;
    const errores = [];

    if (nombre !== undefined && (typeof nombre !== 'string' || nombre.trim() === '')) errores.push('El nombre no puede estar vacío');
    if (alias !== undefined && (typeof alias !== 'string' || alias.trim() === '')) errores.push('El alias no puede estar vacío');
    if (equipo !== undefined && (typeof equipo !== 'string' || equipo.trim() === '')) errores.push('El equipo no puede estar vacío');
    if (nivelPoder !== undefined) {
        if (typeof nivelPoder !== 'number') errores.push('nivel de poder debe ser número');
        else if (nivelPoder < 0 || nivelPoder > 100) errores.push('El nivel de poder debe estar entre 0 y 100');
    }
    if (vivo !== undefined && typeof vivo !== 'boolean') errores.push('vivo debe ser true o false');

    if (errores.length > 0) {
        return res.status(400).json({ ok: false, errores });
    }

    if (alias !== undefined) {
        const duplicado = personajes.some(
            p => p.id !== id && p.alias.toLowerCase() === alias.trim().toLowerCase()
        );
        if (duplicado) {
            return res.status(409).json({ ok: false, error: `El alias "${alias}" ya lo tiene otro personaje` });
        }
    }

    campos.forEach(c => {
        personaje[c] = typeof req.body[c] === 'string' ? req.body[c].trim() : req.body[c];
    });

    res.status(200).json({ ok: true, mensaje: 'Personaje actualizado', data: personaje });
});

app.delete('/api/personajes/:id', verificarToken, verificarRol('director'), (req, res) => {
    if (!/^\d+$/.test(req.params.id) || parseInt(req.params.id, 10) <= 0) {
        return res.status(400).json({ ok: false, error: 'El id debe ser numérico' });
    }

    const id = parseInt(req.params.id, 10);
    const indice = personajes.findIndex(p => p.id === id);
    if (indice === -1) {
        return res.status(404).json({ ok: false, error: 'Personaje no encontrado' });
    }

    const [eliminado] = personajes.splice(indice, 1);
    res.status(200).json({
        ok: true,
        mensaje: `El personaje "${eliminado.alias}" fue eliminado del archivo de S.H.I.E.L.D.`,
        data: eliminado
    });
});

// ==========================================
// RUTAS DE HÉROES
// ==========================================
app.get('/api/heroes', (req, res) => {
    res.status(200).json({
        ok: true,
        mensaje: 'Lista pública de héroes - Despliegue Docker v1.0',
        total: heroes.length,
        data: heroes
    });
});

app.get('/api/heroes/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const heroe = heroes.find(h => h.id === id);
    if (!heroe) {
        return res.status(404).json({ ok: false, error: 'Héroe no encontrado' });
    }
    res.status(200).json({ ok: true, data: heroe });
});

app.post('/api/heroes', verificarToken, verificarRol('director', 'comandante'), (req, res) => {
    const { nombre, alias, poder, nivelPoder } = req.body;

    if (!nombre || !alias || !poder) {
        return res.status(400).json({
            ok: false,
            error: 'Datos incompletos para el registro (nombre, alias y poder son obligatorios).'
        });
    }

    const nuevoHeroe = {
        id: heroes.length > 0 ? Math.max(...heroes.map(h => h.id)) + 1 : 1,
        nombre: String(nombre).trim(),
        alias: String(alias).trim(),
        poder: String(poder).trim(),
        nivelPoder: typeof nivelPoder === 'number' ? nivelPoder : 75,
        activo: true
    };

    heroes.push(nuevoHeroe);

    res.status(201).json({
        ok: true,
        mensaje: `¡Héroe registrado exitosamente por (${req.user.usuario})!`,
        data: nuevoHeroe
    });
});

// ==========================================
// RUTAS DE MISIONES (RECURSO ADICIONAL)
// ==========================================
app.get('/api/misiones', (req, res) => {
    res.status(200).json({
        ok: true,
        total: misiones.length,
        data: misiones
    });
});

app.get('/api/misiones/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const mision = misiones.find(m => m.id === id);
    if (!mision) {
        return res.status(404).json({ ok: false, error: 'Misión no encontrada' });
    }
    res.status(200).json({ ok: true, data: mision });
});

app.post('/api/misiones', verificarToken, verificarRol('director', 'comandante'), (req, res) => {
    const { titulo, riesgo, estado, asignados } = req.body;
    if (!titulo || typeof titulo !== 'string' || titulo.trim() === '') {
        return res.status(400).json({ ok: false, error: 'El título de la misión es obligatorio' });
    }

    const nuevaMision = {
        id: misiones.length > 0 ? Math.max(...misiones.map(m => m.id)) + 1 : 1,
        titulo: titulo.trim(),
        riesgo: riesgo || 'Medio',
        estado: estado || 'Pendiente',
        asignados: Array.isArray(asignados) ? asignados : []
    };

    misiones.push(nuevaMision);
    res.status(201).json({
        ok: true,
        mensaje: 'Misión creada correctamente',
        data: nuevaMision
    });
});

// ==========================================
// AUTENTICACIÓN CON TERCERO (GITHUB OAUTH + JWT)
// ==========================================
app.get('/auth/github', (req, res) => {
    const params = new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID,
        redirect_uri: process.env.CALLBACK_URL,
        scope: 'read:user user:email'
    });

    res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
});

app.get('/auth/github/callback', async (req, res) => {
    const { code } = req.query;

    if (!code) {
        return res.status(400).json({
            ok: false,
            error: 'Falta el código de autorización de GitHub'
        });
    }

    try {
        // 1. Intercambiar el "code" por un access_token de GitHub
        const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                client_id: process.env.GITHUB_CLIENT_ID,
                client_secret: process.env.GITHUB_CLIENT_SECRET,
                code,
                redirect_uri: process.env.CALLBACK_URL
            })
        });

        const tokenData = await tokenResponse.json();
        if (!tokenData.access_token) {
            return res.status(401).json({
                ok: false,
                error: 'No se pudo obtener el access_token de GitHub'
            });
        }

        // 2. Consultar datos del usuario en GitHub
        const userResponse = await fetch('https://api.github.com/user', {
            headers: {
                'Authorization': `Bearer ${tokenData.access_token}`,
                'Accept': 'application/vnd.github+json'
            }
        });

        const githubUser = await userResponse.json();
        const usuarioGitHub = githubUser.login || 'usuario_github';

        // 3. Asignar rol según el usuario (puedes cambiar 'NavaNino34' o dejar 'director'/'agente')
        const rolAsignado = usuarioGitHub === 'NavaNino34' ? 'director' : 'agente';

        // 4. Firmar el JWT de tu API con SECRET_KEY y expiración
        const token = jwt.sign(
            {
                usuario: usuarioGitHub,
                proveedor: 'github',
                rol: rolAsignado
            },
            SECRET_KEY,
            { expiresIn: '1h' }
        );

        return res.status(200).json({
            ok: true,
            mensaje: `Sesión iniciada con GitHub como ${usuarioGitHub}`,
            proveedor: 'github',
            rol: rolAsignado,
            token
        });
    } catch (error) {
        return res.status(500).json({
            ok: false,
            error: 'Error al completar la autenticación con GitHub'
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});