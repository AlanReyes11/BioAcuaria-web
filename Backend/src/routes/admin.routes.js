
import { Router } from "express";
import {
  createUser,
  crearGrupo,
  asignarMaestro,
  agregarAlumno,
  listarUsuarios,
  listarGrupos
} from "../controllers/admin.controller.js";

const router = Router();


router.post("/create-user", createUser);       
router.post("/crear-grupo", crearGrupo);       
router.post("/asignar-maestro", asignarMaestro);
router.post("/agregar-alumno", agregarAlumno); 
router.get("/listar-usuarios", listarUsuarios);
router.get("/listar-grupos", listarGrupos);

export default router;
