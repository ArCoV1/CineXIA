require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const WebSocket = require('ws');
global.WebSocket = WebSocket;
const { createClient } = require('@supabase/supabase-js');
const admin = require('firebase-admin');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 1. Conexión a Supabase (PostgreSQL - Relacional)
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_KEY;
const supabase = createClient(process.env.SUPABASE_URL, supabaseKey, {
  realtime: { transport: WebSocket }
});

// 2. Conexión a Firebase Firestore (NoSQL)
const serviceAccount = require('./firebase-key.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
const db = admin.firestore();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// CATÁLOGO DE METADATOS Y RESEÑAS INICIALES PARA FIRESTORE (NoSQL)
const METADATOS_PREDEFINIDOS = {
  'Dune: Parte Dos': { etiquetas: ['Ciencia Ficción', 'Épica', '4K HDR'], clasificacion: 'B15', audio: ['Español Latino', 'Inglés'] },
  'Oppenheimer': { etiquetas: ['Drama Histórico', 'Biografía'], clasificacion: 'B15', audio: ['Inglés', 'Español'] },
  'Spider-Man: A través del Spider-Verso': { etiquetas: ['Animación', 'Superhéroes'], clasificacion: 'A', audio: ['Español Latino', 'Inglés'] },
  'Interestelar': { etiquetas: ['Ciencia Ficción', 'Espacio'], clasificacion: 'B', audio: ['Español Latino', 'Inglés'] },
  'Batman: El Caballero de la Noche': { etiquetas: ['Acción', 'Superhéroes', 'Crimen'], clasificacion: 'B15', audio: ['Español Latino', 'Inglés'] },
  'Avengers: Endgame': { etiquetas: ['Acción', 'Superhéroes', '4K HDR'], clasificacion: 'B', audio: ['Español Latino', 'Inglés'] },
  'El Origen (Inception)': { etiquetas: ['Ciencia Ficción', 'Suspenso'], clasificacion: 'B', audio: ['Español Latino', 'Inglés'] },
  'John Wick 4': { etiquetas: ['Acción', 'Suspenso', '4K HDR'], clasificacion: 'C', audio: ['Español Latino', 'Inglés'] },
  'Blade Runner 2049': { etiquetas: ['Ciencia Ficción', 'Cyberpunk'], clasificacion: 'B15', audio: ['Español Latino', 'Inglés'] },
  'Parásitos': { etiquetas: ['Suspenso', 'Drama', 'Ganadora Oscar'], clasificacion: 'B15', audio: ['Coreano', 'Español'] },
  'Mad Max: Furia en el Camino': { etiquetas: ['Acción', 'Ciencia Ficción'], clasificacion: 'B15', audio: ['Español Latino', 'Inglés'] },
  'Deadpool & Wolverine': { etiquetas: ['Acción', 'Comedia', 'Superhéroes'], clasificacion: 'C', audio: ['Español Latino', 'Inglés'] },
  // 15 películas nuevas
  'El Padrino': { etiquetas: ['Crimen', 'Drama', 'Clásico'], clasificacion: 'C', audio: ['Español Latino', 'Inglés'] },
  'Pulp Fiction: Tiempos Violentos': { etiquetas: ['Crimen', 'Culto', 'Clásico'], clasificacion: 'C', audio: ['Inglés', 'Español'] },
  'Matrix': { etiquetas: ['Ciencia Ficción', 'Acción', 'Cyberpunk'], clasificacion: 'B15', audio: ['Español Latino', 'Inglés'] },
  'El Señor de los Anillos: El Retorno del Rey': { etiquetas: ['Fantasía', 'Épica', 'Ganadora Oscar'], clasificacion: 'B', audio: ['Español Latino', 'Inglés'] },
  'Gladiador': { etiquetas: ['Acción', 'Drama Histórico', 'Épica'], clasificacion: 'B15', audio: ['Español Latino', 'Inglés'] },
  'El Lobo de Wall Street': { etiquetas: ['Biografía', 'Comedia', 'Drama'], clasificacion: 'C', audio: ['Español Latino', 'Inglés'] },
  'Whiplash: Música y Obsesión': { etiquetas: ['Drama', 'Música', 'Suspenso'], clasificacion: 'B15', audio: ['Inglés', 'Español'] },
  'Joker (Guasón)': { etiquetas: ['Drama', 'Suspenso', 'Crimen'], clasificacion: 'C', audio: ['Español Latino', 'Inglés'] },
  'Top Gun: Maverick': { etiquetas: ['Acción', '4K HDR'], clasificacion: 'B', audio: ['Español Latino', 'Inglés'] },
  'Coco': { etiquetas: ['Animación', 'Familiar', 'Música'], clasificacion: 'AA', audio: ['Español Latino', 'Inglés'] },
  'El Viaje de Chihiro': { etiquetas: ['Animación', 'Fantasía', 'Culto'], clasificacion: 'A', audio: ['Japonés', 'Español Latino'] },
  'Toy Story': { etiquetas: ['Animación', 'Familiar', 'Clásico'], clasificacion: 'AA', audio: ['Español Latino', 'Inglés'] },
  'Volver al Futuro': { etiquetas: ['Ciencia Ficción', 'Comedia', 'Clásico'], clasificacion: 'A', audio: ['Español Latino', 'Inglés'] },
  'Forrest Gump': { etiquetas: ['Drama', 'Comedia', 'Clásico'], clasificacion: 'B', audio: ['Español Latino', 'Inglés'] },
  'Intensamente 2': { etiquetas: ['Animación', 'Familiar', 'Comedia'], clasificacion: 'AA', audio: ['Español Latino', 'Inglés'] }
};

const RESENAS_INICIALES = {
  'Dune: Parte Dos': [
    { usuario_id: 2, usuario_nombre: 'Lucero Cliente', puntuacion: 5, comentario: 'El sonido y la fotografía están increíbles, vale totalmente la renta.', fecha: '2026-11-20T18:30:00Z' },
    { usuario_id: 3, usuario_nombre: 'Carlos Mendoza', puntuacion: 5, comentario: 'De las mejores películas de ciencia ficción moderna.', fecha: '2026-11-21T20:15:00Z' }
  ],
  'Oppenheimer': [
    { usuario_id: 4, usuario_nombre: 'Sofía Ramírez', puntuacion: 5, comentario: 'Actuaciones impecables, te mantiene tenso las 3 horas.', fecha: '2026-11-21T14:10:00Z' }
  ],
  'Interestelar': [
    { usuario_id: 5, usuario_nombre: 'Diego Torres', puntuacion: 5, comentario: 'La banda sonora de Hans Zimmer es una obra maestra.', fecha: '2026-11-22T09:00:00Z' },
    { usuario_id: 2, usuario_nombre: 'Lucero Cliente', puntuacion: 5, comentario: 'La he visto tres veces y sigue emocionando igual.', fecha: '2026-11-22T11:20:00Z' }
  ],
  'Batman: El Caballero de la Noche': [
    { usuario_id: 3, usuario_nombre: 'Carlos Mendoza', puntuacion: 5, comentario: 'Heath Ledger hizo el mejor villano del cine.', fecha: '2026-11-19T22:00:00Z' }
  ],
  'El Padrino': [
    { usuario_id: 3, usuario_nombre: 'Carlos Mendoza', puntuacion: 5, comentario: 'Un clásico obligatorio, cada escena es perfecta.', fecha: '2026-11-18T19:45:00Z' },
    { usuario_id: 5, usuario_nombre: 'Diego Torres', puntuacion: 4, comentario: 'Larga pero atrapante de principio a fin.', fecha: '2026-11-20T16:10:00Z' }
  ],
  'Matrix': [
    { usuario_id: 5, usuario_nombre: 'Diego Torres', puntuacion: 5, comentario: 'Revolucionó el cine de acción y ciencia ficción.', fecha: '2026-11-21T12:00:00Z' }
  ],
  'Whiplash: Música y Obsesión': [
    { usuario_id: 4, usuario_nombre: 'Sofía Ramírez', puntuacion: 5, comentario: 'El final te deja sin aliento, increíble ritmo.', fecha: '2026-11-22T10:30:00Z' }
  ],
  'Coco': [
    { usuario_id: 2, usuario_nombre: 'Lucero Cliente', puntuacion: 5, comentario: 'Hermosa historia y animación impecable.', fecha: '2026-11-21T17:40:00Z' },
    { usuario_id: 4, usuario_nombre: 'Sofía Ramírez', puntuacion: 5, comentario: 'Imposible no llorar con la canción final.', fecha: '2026-11-22T08:15:00Z' }
  ],
  'El Viaje de Chihiro': [
    { usuario_id: 4, usuario_nombre: 'Sofía Ramírez', puntuacion: 5, comentario: 'La mejor película de Studio Ghibli, pura magia.', fecha: '2026-11-20T21:00:00Z' }
  ],
  'Top Gun: Maverick': [
    { usuario_id: 3, usuario_nombre: 'Carlos Mendoza', puntuacion: 5, comentario: 'Las escenas en los aviones se ven brutales en 4K.', fecha: '2026-11-22T13:05:00Z' }
  ],
  'Intensamente 2': [
    { usuario_id: 2, usuario_nombre: 'Lucero Cliente', puntuacion: 4, comentario: 'Muy entretenida, Ansiedad se roba la película.', fecha: '2026-11-22T15:20:00Z' }
  ]
};

async function sincronizarFirestoreConSQL() {
  try {
    // 1. Sincronizar películas y sus reseñas
    const { data: peliculasSQL, error } = await supabase.from('peliculas').select('id, titulo');
    if (error || !peliculasSQL) return;

    for (const peli of peliculasSQL) {
      const docRef = db.collection('catalogo_social').doc(`pelicula_${peli.id}`);
      const docSnap = await docRef.get();
      const meta = METADATOS_PREDEFINIDOS[peli.titulo] || {
        etiquetas: ['Catálogo', 'HD'],
        clasificacion: 'B',
        audio: ['Español Latino', 'Inglés']
      };
      const resenasSeed = RESENAS_INICIALES[peli.titulo] || [];

      if (!docSnap.exists) {
        await docRef.set({
          pelicula_id: peli.id,
          etiquetas: meta.etiquetas,
          detalles_extra: {
            clasificacion: meta.clasificacion,
            audio: meta.audio
          },
          resenas: resenasSeed
        });
      } else {
        // Si ya existía pero no tenía reseñas, le agregamos las reseñas iniciales
        const dataActual = docSnap.data();
        if ((!dataActual.resenas || dataActual.resenas.length === 0) && resenasSeed.length > 0) {
          await docRef.update({ resenas: resenasSeed });
        }
      }
    }

    // 2. Sincronizar perfiles iniciales de usuarios en Firestore
    const { data: usuariosSQL } = await supabase.from('usuarios').select('id, nombre, rol');
    if (usuariosSQL) {
      for (const u of usuariosSQL) {
        const userRef = db.collection('actividad_usuarios').doc(`usuario_${u.id}`);
        const userSnap = await userRef.get();
        if (!userSnap.exists) {
          await userRef.set({
            usuario_id: u.id,
            preferencias: { calidad: '1080p', idioma: 'Español Latino' },
            historial_visto: [],
            notificaciones: [
              {
                id_notif: `init_${u.id}`,
                mensaje: `Hola ${u.nombre}, tu perfil NoSQL está sincronizado con Supabase.`,
                leida: false,
                fecha: new Date().toISOString()
              }
            ]
          });
        }
      }
    }

    console.log('Catálogo, usuarios y reseñas sincronizados entre Supabase y Firestore.');
  } catch (err) {
    console.error('Error sincronizando Firestore:', err.message);
  }
}

// AUTENTICACIÓN HÍBRIDA (Supabase SQL + Firestore NoSQL)


app.post('/api/registro', async (req, res) => {
  const { nombre, email, password, rol } = req.body;
  if (!nombre || !email || !password) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios' });
  }

  const rolValido = rol === 'admin' ? 'admin' : 'cliente';

  try {
    const { data: nuevoUsuario, error } = await supabase
      .from('usuarios')
      .insert([{
        nombre: nombre.trim(),
        email: email.trim().toLowerCase(),
        password_hash: hashPassword(password),
        rol: rolValido
      }])
      .select('id, nombre, email, rol')
      .single();

    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'Ese correo ya está registrado' });
      throw error;
    }

    await db.collection('actividad_usuarios').doc(`usuario_${nuevoUsuario.id}`).set({
      usuario_id: nuevoUsuario.id,
      preferencias: { calidad: '1080p', idioma: 'Español Latino' },
      historial_visto: [],
      notificaciones: [
        {
          id_notif: `welcome_${Date.now()}`,
          mensaje: `¡Bienvenido a CineXIA, ${nuevoUsuario.nombre}! Cuenta (${rolValido}) creada en SQL y vinculada a Firestore.`,
          leida: false,
          fecha: new Date().toISOString()
        }
      ]
    });

    res.status(201).json(nuevoUsuario);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Ingresa correo y contraseña' });
  }

  try {
    const { data: usuario, error } = await supabase
      .from('usuarios')
      .select('id, nombre, email, rol, password_hash')
      .eq('email', email.trim().toLowerCase())
      .single();

    if (error || !usuario) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }

    const esValida =
      usuario.password_hash === hashPassword(password) ||
      usuario.password_hash === password;

    if (!esValida) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }

    delete usuario.password_hash;
    res.json(usuario);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ENDPOINTS CRUD HÍBRIDOS

app.get('/api/peliculas', async (req, res) => {
  try {
    const { data: peliculasSQL, error } = await supabase
      .from('peliculas')
      .select('*')
      .order('id', { ascending: true });
    if (error) throw error;

    const snapNoSQL = await db.collection('catalogo_social').get();
    const mapaNoSQL = {};
    snapNoSQL.forEach(doc => {
      const d = doc.data();
      mapaNoSQL[d.pelicula_id] = d;
    });

    const catalogoHibrido = peliculasSQL.map(p => ({
      ...p,
      nosql: mapaNoSQL[p.id] || { etiquetas: [], resenas: [], detalles_extra: { clasificacion: 'B', audio: ['Español'] } }
    }));

    res.json(catalogoHibrido);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/peliculas', async (req, res) => {
  const { titulo, director, anio, duracion_min, precio_renta, url_portada, etiquetas, clasificacion, audio } = req.body;
  try {
    const { data: nuevaPeli, error } = await supabase
      .from('peliculas')
      .insert([{ titulo, director, anio, duracion_min, precio_renta, url_portada }])
      .select()
      .single();
    if (error) throw error;

    await db.collection('catalogo_social').doc(`pelicula_${nuevaPeli.id}`).set({
      pelicula_id: nuevaPeli.id,
      etiquetas: etiquetas?.length ? etiquetas : ['Estreno'],
      detalles_extra: {
        clasificacion: clasificacion || 'B',
        audio: audio?.length ? audio : ['Español Latino', 'Inglés']
      },
      resenas: []
    });

    res.json({ mensaje: 'Película creada en SQL y NoSQL', pelicula: nuevaPeli });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/peliculas/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { titulo, director, anio, duracion_min, precio_renta, url_portada, etiquetas, clasificacion, audio } = req.body;

  try {
    const { data: peliActualizada, error } = await supabase
      .from('peliculas')
      .update({
        titulo,
        director,
        anio: Number(anio),
        duracion_min: Number(duracion_min),
        precio_renta: Number(precio_renta),
        url_portada
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    const docRef = db.collection('catalogo_social').doc(`pelicula_${id}`);
    await docRef.set(
      {
        pelicula_id: id,
        etiquetas: etiquetas || [],
        detalles_extra: {
          clasificacion: clasificacion || 'B',
          audio: audio || ['Español Latino']
        }
      },
      { merge: true }
    );

    res.json({ mensaje: 'Película actualizada en ambos motores', pelicula: peliActualizada });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/peliculas/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const { error } = await supabase.from('peliculas').delete().eq('id', id);
    if (error) throw error;

    await db.collection('catalogo_social').doc(`pelicula_${id}`).delete();

    res.json({ mensaje: 'Película eliminada de Supabase y Firestore' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/rentar', async (req, res) => {
  const { usuario_id, pelicula_id, titulo, precio, metodo_pago } = req.body;
  try {
    const expiracion = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

    const { data: renta, error: errRenta } = await supabase
      .from('rentas')
      .insert([{ usuario_id, pelicula_id, fecha_expiracion: expiracion, estado: 'activa' }])
      .select()
      .single();
    if (errRenta) throw errRenta;

    const { error: errPago } = await supabase
      .from('pagos')
      .insert([{ renta_id: renta.id, monto: precio, metodo_pago, estado_pago: 'completado' }]);
    if (errPago) throw errPago;

    const userRef = db.collection('actividad_usuarios').doc(`usuario_${usuario_id}`);
    const userDoc = await userRef.get();

    const nuevaNotif = {
      id_notif: `notif_${Date.now()}`,
      mensaje: `Rentaste "${titulo}" por $${precio} MXN (${metodo_pago}). Disponible 48h.`,
      leida: false,
      fecha: new Date().toISOString()
    };

    const nuevoHistorial = { pelicula_id, titulo, fecha: new Date().toISOString() };

    if (!userDoc.exists) {
      await userRef.set({
        usuario_id: Number(usuario_id),
        preferencias: { calidad: '1080p' },
        historial_visto: [nuevoHistorial],
        notificaciones: [nuevaNotif]
      });
    } else {
      await userRef.update({
        historial_visto: admin.firestore.FieldValue.arrayUnion(nuevoHistorial),
        notificaciones: admin.firestore.FieldValue.arrayUnion(nuevaNotif)
      });
    }

    res.json({ mensaje: 'Renta y notificación registradas en ambos motores', renta });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/resenas', async (req, res) => {
  const { pelicula_id, usuario_id, usuario_nombre, puntuacion, comentario } = req.body;
  try {
    const docRef = db.collection('catalogo_social').doc(`pelicula_${pelicula_id}`);
    const nuevaResena = {
      usuario_id: Number(usuario_id),
      usuario_nombre,
      puntuacion: Number(puntuacion),
      comentario,
      fecha: new Date().toISOString()
    };

    await docRef.set(
      {
        pelicula_id: Number(pelicula_id),
        resenas: admin.firestore.FieldValue.arrayUnion(nuevaResena)
      },
      { merge: true }
    );

    res.json({ mensaje: 'Reseña guardada en Firestore', resena: nuevaResena });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/usuario/:id/perfil', async (req, res) => {
  const usuario_id = Number(req.params.id);
  try {
    const { data: rentasSQL, error } = await supabase
      .from('rentas')
      .select('*, peliculas(titulo, url_portada), pagos(monto, metodo_pago)')
      .eq('usuario_id', usuario_id)
      .order('id', { ascending: false });
    if (error) throw error;

    const docNoSQL = await db.collection('actividad_usuarios').doc(`usuario_${usuario_id}`).get();
    const actividadNoSQL = docNoSQL.exists
      ? docNoSQL.data()
      : { notificaciones: [], historial_visto: [], preferencias: {} };

    res.json({ rentas: rentasSQL, actividad: actividadNoSQL });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/rentas/:id/expirar', async (req, res) => {
  const renta_id = Number(req.params.id);
  const { usuario_id, titulo } = req.body;
  try {
    const { error } = await supabase
      .from('rentas')
      .update({ estado: 'expirada' })
      .eq('id', renta_id);
    if (error) throw error;

    const userRef = db.collection('actividad_usuarios').doc(`usuario_${usuario_id}`);
    await userRef.set(
      {
        usuario_id: Number(usuario_id),
        notificaciones: admin.firestore.FieldValue.arrayUnion({
          id_notif: `notif_${Date.now()}`,
          mensaje: `Tu renta #${renta_id} de "${titulo}" ha finalizado.`,
          leida: false,
          fecha: new Date().toISOString()
        })
      },
      { merge: true }
    );

    res.json({ mensaje: 'Estado actualizado en SQL y notificación enviada a NoSQL' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  await sincronizarFirestoreConSQL();
  console.log(`Servidor CineXIA corriendo en http://localhost:${PORT}`);
});