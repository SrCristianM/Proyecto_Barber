
import { executeQuery } from "../src/config/db.js";

async function executeCleanUp() {
  try {
    await executeQuery(
      "DELETE cd FROM cita_detalle cd INNER JOIN cita c ON cd.id_cita = c.id_cita WHERE c.fecha = '2026-09-14' AND c.hora LIKE '09:00%'"
    );
    await executeQuery("DELETE FROM cita WHERE fecha = '2026-09-14' AND hora LIKE '09:00%'");
  } catch (_) {}
}
import request from "supertest";
import app from "../src/app.js";
import { mockStore } from "../src/config/mockStore.js";

describe("Módulo de Citas y Reglas de Negocio (Appointments API)", () => {
  let adminToken = "";

  beforeAll(async () => {
    await executeCleanUp();
    mockStore.citas = mockStore.citas.filter((c) => !(c.fecha === "2026-09-14" && c.hora.startsWith("09:00")));
    mockStore.saveToFile();

    const res = await request(app)
      .post("/api/auth/login")
      .send({
        correo: "cristianmazo957@gmail.com",
        contrasena: "Admin123*"
      });
    adminToken = res.body.data.token;

    await request(app)
      .post("/api/clients")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        nombre: "Test",
        apellido: "Client",
        correo: "testclient.appts@example.com",
        telefono: "+57 300 111 2233"
      });

    await request(app)
      .post("/api/schedules")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        id_barbero: 1,
        dias_semana: ["Lunes"],
        hora_inicio: "08:00:00",
        hora_fin: "18:00:00"
      });

    await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        nombre: "Corte Clásico",
        id_categoria_servicio: 1,
        precio: 15000,
        duracion_minutos: 30
      });
  });

  it("Debería calcular la disponibilidad horaria del barbero para una fecha específica", async () => {
    const res = await request(app)
      .get("/api/schedules/availability?id_barbero=1&fecha=2026-09-14") // 2026-09-14 es Lunes
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("slots");
    expect(Array.isArray(res.body.data.slots)).toBe(true);
  });

  it("Debería agendar una cita correctamente", async () => {
    const res = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        id_cliente: 1,
        id_barbero: 1,
        fecha: "2026-09-14",
        hora: "09:00",
        servicios: [{ id_servicio: 1 }]
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id_barbero).toBe(1);
    expect(res.body.data.estado).toBe("Programada");
  });

  it("Debería impedir agendar una cita duplicada en el mismo horario y barbero (Conflicto 409)", async () => {
    const res = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        id_cliente: 1,
        id_barbero: 1,
        fecha: "2026-09-14",
        hora: "09:00",
        servicios: [{ id_servicio: 1 }]
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  afterAll(async () => {
    await executeCleanUp();
    mockStore.citas = mockStore.citas.filter((c) => !(c.fecha === "2026-09-14" && c.hora.startsWith("09:00")));
    mockStore.saveToFile();
  });
});
