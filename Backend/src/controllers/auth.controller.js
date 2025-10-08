import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import fetch from "node-fetch"; // si usas Node <18
import serviceAccount from "../serviceAccountKey.json" with { type: "json" }; // ruta correcta al JSON
import dotenv from "dotenv";

dotenv.config();

// Inicializa Firebase Admin usando el JSON directamente
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = getFirestore();
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY;

// 🔹 Registro
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Crear usuario en Firebase Auth
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: name,
    });

    // Guardar info adicional en Firestore
    await db.collection("users").doc(userRecord.uid).set({
      name,
      email,
      role: "Alumno",
    });

    res.status(201).json({ message: "Usuario registrado correctamente", uid: userRecord.uid });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Error al registrar usuario", error: error.message });
  }
};

// 🔹 Login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Llamada a Firebase Auth REST API
    const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });

    const data = await response.json();

    if (data.error) {
      return res.status(401).json({ message: "Correo o contraseña inválidos", error: data.error.message });
    }

    const { localId: uid, idToken } = data;

    // Verificar token con Firebase Admin
    await admin.auth().verifyIdToken(idToken);

    // Obtener datos de usuario desde Firestore
    const userSnap = await db.collection("users").doc(uid).get();
    if (!userSnap.exists) {
      return res.status(401).json({ message: "Usuario no encontrado en Firestore" });
    }

    const userData = userSnap.data();

    res.status(200).json({
      message: "Login exitoso",
      uid,
      name: userData.name,
      email: userData.email,
      role: userData.role,
      idToken,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al iniciar sesión", error: error.message });
  }
};
