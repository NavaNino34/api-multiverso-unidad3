//login
app.post('/api/login', (req, res)=>{
    const {usuario, password}=req.body;
    if(usuario==="admin" && password==="admin123"){
        const token=jwt.sign(
            {usuario:"admin", rol:"Administrador"},
            SECRET_KEY,
            {expireIn:'1h'}
            
        );
        return res.json({
            mensaje:"Bienvenido",
            token:token
        });
    }
    res.status(401).json({
        error:"Acceso denegado",
        mensaje:"Credenciales incorrectas"
    });
});
//seguridad, verificar token
const verificarToken = (req, res, next) => {
    const bearerHeader = req.headers['authorization'];

    if (!bearerHeader) {
        return res.status(403).json({
            error: "Token requerido",
            mensaje: "Acceso prohibido. No se encontró el token en los Headers."
        });
    }

    const token = bearerHeader.split(' ')[1];

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) {
            return res.status(401).json({
                error: "Token inválido",
                mensaje: "El token ha expirado o no es válido."
            });
        }

        req.user = decoded;
        next();
    });
};

// rutas públicas y protegidas

app.get('/api/heroes', (req, res) => {
    res.json({ mensaje: "Lista (pública)de héroes ", data: heroes });
});

app.get('/api/heroes/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const heroe = heroes.find(h => h.id === id);
    if (!heroe) return res.status(404).json({ error: "Héroe no encontrado" });
    res.json({ data: heroe });
});

// ruta protegida con el middleware de verificación de JWT
app.post('/api/heroes', verificarToken, (req, res) => {
    const { nombre, alias, poder } = req.body;

    if (!nombre || !alias || !poder) {
        return res.status(400).json({ error: "Datos incompletos para el registro." });
    }

    const nuevoHeroe = {
        id: heroes.length > 0 ? heroes[heroes.length - 1].id + 1 : 1,
        nombre,
        alias,
        poder,
        activo: true
    };

    heroes.push(nuevoHeroe);

    res.status(201).json({
        mensaje: `¡Héroe registrado exitosamente por (${req.user.usuario})!`,
        data: nuevoHeroe
    });
});