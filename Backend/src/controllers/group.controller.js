import admin from "firebase-admin";
const db = admin.firestore();

/**
 * Crear un grupo nuevo (solo lo hace un admin o maestro)
 */
export const createGroup = async (req, res) => {
  try {
    const { name, teacherId } = req.body;

    if (!name || !teacherId) {
      return res.status(400).json({ message: "Faltan datos" });
    }

    const newGroup = {
      name,
      teacherId,
      students: [],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    const docRef = await db.collection("groups").add(newGroup);

    return res.status(201).json({
      message: "Grupo creado correctamente",
      id: docRef.id,
      ...newGroup,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error al crear el grupo" });
  }
};

/**
 * Agregar alumno a un grupo
 */
export const addStudentToGroup = async (req, res) => {
  try {
    const { groupId, studentId } = req.body;

    if (!groupId || !studentId) {
      return res.status(400).json({ message: "Faltan datos" });
    }

    const groupRef = db.collection("groups").doc(groupId);
    const groupSnap = await groupRef.get();

    if (!groupSnap.exists) {
      return res.status(404).json({ message: "Grupo no encontrado" });
    }

    await groupRef.update({
      students: admin.firestore.FieldValue.arrayUnion(studentId),
    });

    await db.collection("users").doc(studentId).update({
      groupId,
    });

    return res.json({ message: "Alumno agregado al grupo correctamente" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error al agregar alumno" });
  }
};
