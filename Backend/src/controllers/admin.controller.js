// controllers/admin.controller.js
import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import dotenv from "dotenv";

dotenv.config();
const db = getFirestore();

/* ==========================================================
   🔹 Crear usuario (Admin o Maestro)
   - Recomendado: esta ruta debe estar protegida (verifyToken + adminOnly)
   ========================================================== */
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "name, email, password y role son requeridos" });
    }

    // Validar rol permitido
    if (!["Admin", "Maestro"].includes(role)) {
      return res.status(400).json({ message: "Rol inválido: solo se permite 'Admin' o 'Maestro'." });
    }

    // Verificar si ya existe un documento en Firestore con ese email
    const existingSnap = await db.collection("users").where("email", "==", email).limit(1).get();
    if (!existingSnap.empty) {
      return res.status(409).json({ message: "Ya existe un usuario con ese correo en Firestore." });
    }

    // Crear usuario en Firebase Auth
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: name,
    });

    // Preparar datos para Firestore
    const userData = {
      name,
      email,
      role,
      createdAt: new Date(),
    };

    try {
      // Guardar datos adicionales en Firestore
      await db.collection("users").doc(userRecord.uid).set(userData);
    } catch (fireErr) {
      // Si falla la escritura en Firestore, eliminar el usuario creado en Auth para evitar inconsistencia
      try {
        await admin.auth().deleteUser(userRecord.uid);
      } catch (delErr) {
        console.error("Error rollback (deleteUser) después de fallo en Firestore:", delErr);
      }
      console.error("Error al escribir en Firestore:", fireErr);
      return res.status(500).json({ message: "Error al guardar usuario en Firestore", error: fireErr.message });
    }

    return res.status(201).json({
      message: `${role} creado correctamente`,
      uid: userRecord.uid,
      user: userData,
    });
  } catch (error) {
    console.error("Error al crear usuario:", error);
    // Si el error viene de Firebase Auth (email en uso), devolverlo claro
    return res.status(500).json({ message: "Error al crear usuario", error: error.message });
  }
};

/* ==========================================================
   🔹 Crear grupo
   ========================================================== */
export const crearGrupo = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;

    if (!nombre || !descripcion) {
      return res.status(400).json({ message: "Nombre y descripción son requeridos" });
    }

    const nuevoGrupo = {
      nombre,
      descripcion,
      idMaestro: null,
      correoMaestro: null,
      nombreMaestro: null,
      alumnos: [],
      creadoEn: new Date(),
    };

    const grupoRef = await db.collection("groups").add(nuevoGrupo);

    res.status(201).json({
      message: "Grupo creado correctamente",
      idGrupo: grupoRef.id,
      grupo: nuevoGrupo,
    });
  } catch (error) {
    console.error("Error al crear grupo:", error);
    res.status(500).json({ message: "Error al crear grupo", error: error.message });
  }
};

/* ==========================================================
   🔹 Asignar maestro al grupo (por correo)
   ========================================================== */
export const asignarMaestro = async (req, res) => {
  try {
    const { idGrupo, correoMaestro } = req.body;

    if (!idGrupo || !correoMaestro) {
      return res.status(400).json({ message: "idGrupo y correoMaestro son requeridos" });
    }

    // Buscar maestro en colección users (por email)
    const maestrosSnap = await db.collection("users").where("email", "==", correoMaestro).limit(1).get();

    if (maestrosSnap.empty) {
      return res.status(404).json({ message: "No se encontró un usuario con ese correo" });
    }

    const maestroDoc = maestrosSnap.docs[0];
    const maestroData = maestroDoc.data();

    if (maestroData.role !== "Maestro") {
      return res.status(400).json({ message: "El usuario encontrado no tiene rol de Maestro" });
    }

    // Verificar que el grupo exista
    const grupoRef = db.collection("groups").doc(idGrupo);
    const grupoSnap = await grupoRef.get();
    if (!grupoSnap.exists) {
      return res.status(404).json({ message: "Grupo no encontrado" });
    }

    // Actualizar grupo con info del maestro (id, correo y nombre)
    await grupoRef.update({
      idMaestro: maestroDoc.id,
      correoMaestro: maestroData.email,
      nombreMaestro: maestroData.name,
    });

    res.status(200).json({
      message: "Maestro asignado correctamente",
      maestro: {
        uid: maestroDoc.id,
        nombre: maestroData.name,
        correo: maestroData.email,
      },
    });
  } catch (error) {
    console.error("Error al asignar maestro:", error);
    res.status(500).json({ message: "Error al asignar maestro", error: error.message });
  }
};

/* ==========================================================
   🔹 Agregar alumno al grupo (por correo)
   ========================================================== */
export const agregarAlumno = async (req, res) => {
  try {
    const { idGrupo, correoAlumno } = req.body;

    if (!idGrupo || !correoAlumno) {
      return res.status(400).json({ message: "idGrupo y correoAlumno son requeridos" });
    }

    // Buscar alumno en colección users (por email)
    const alumnosSnap = await db.collection("users").where("email", "==", correoAlumno).limit(1).get();

    if (alumnosSnap.empty) {
      return res.status(404).json({ message: "No se encontró un usuario con ese correo" });
    }

    const alumnoDoc = alumnosSnap.docs[0];
    const alumnoData = alumnoDoc.data();

    if (alumnoData.role !== "Alumno") {
      return res.status(400).json({ message: "El usuario encontrado no tiene rol de Alumno" });
    }

    // Obtener el grupo actual
    const grupoRef = db.collection("groups").doc(idGrupo);
    const grupoSnap = await grupoRef.get();

    if (!grupoSnap.exists) {
      return res.status(404).json({ message: "Grupo no encontrado" });
    }

    const grupoData = grupoSnap.data();

    // Verificar si ya está en el grupo (buscando por UID)
    const yaExiste = Array.isArray(grupoData.alumnos) && grupoData.alumnos.some((a) => a.uid === alumnoDoc.id);
    if (yaExiste) {
      return res.status(400).json({ message: "El alumno ya pertenece a este grupo" });
    }

    // Agregar alumno (objeto con uid, nombre y correo)
    const nuevoAlumno = {
      uid: alumnoDoc.id,
      nombre: alumnoData.name,
      correo: alumnoData.email,
    };

    await grupoRef.update({
      alumnos: admin.firestore.FieldValue.arrayUnion(nuevoAlumno),
    });

    res.status(200).json({
      message: "Alumno agregado correctamente",
      alumno: nuevoAlumno,
    });
  } catch (error) {
    console.error("Error al agregar alumno:", error);
    res.status(500).json({ message: "Error al agregar alumno", error: error.message });
  }
};


/* ==========================================================
   🔹 Obtener todos los usuarios
   ========================================================== */
export const listarUsuarios = async (req, res) => {
  try {
    const usersSnap = await db.collection("users").get();
    const users = usersSnap.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
    res.status(200).json(users);
  } catch (error) {
    console.error("Error al listar usuarios:", error);
    res.status(500).json({ message: "Error al listar usuarios", error: error.message });
  }
};

/* ==========================================================
   🔹 Obtener todos los grupos
   ========================================================== */
export const listarGrupos = async (req, res) => {
  try {
    const groupsSnap = await db.collection("groups").get();
    const groups = groupsSnap.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
    res.status(200).json(groups);
  } catch (error) {
    console.error("Error al listar grupos:", error);
    res.status(500).json({ message: "Error al listar grupos", error: error.message });
  }
};
