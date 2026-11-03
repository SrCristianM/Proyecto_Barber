import { executeQuery, isDatabaseConnected, getDatabaseConnection } from "../config/db.js";
import { mockStore } from "../config/mockStore.js";

export class UsersRepository {
  static async findAll({ search = "", status = "all", role = "all", sortField = "nombre", sortDir = "asc" } = {}) {
    if (isDatabaseConnected()) {
      let sql = `
        SELECT u.id_usuario, u.nombre, u.apellido, u.documento, u.correo, u.telefono, u.id_rol, u.estado, u.fecha_registro, u.token_invitacion, u.fecha_expiracion_invitacion, u.cuenta_activada, u.eliminado, u.fecha_eliminacion, r.nombre_rol as rol
        FROM usuario u
        JOIN rol r ON u.id_rol = r.id_rol
        WHERE 1=1
      `;
      const params = [];

      if (search) {
        sql += ` AND (LOWER(CONCAT(u.nombre, ' ', u.apellido)) LIKE ? OR LOWER(u.correo) LIKE ? OR u.telefono LIKE ? OR (u.documento IS NOT NULL AND u.documento LIKE ?))`;
        const s = `%${search.toLowerCase()}%`;
        params.push(s, s, s, s);
      }

      if (status === "archived" || status === "2") {
        sql += ` AND u.eliminado = 1`;
      } else {
        sql += ` AND (u.eliminado = 0 OR u.eliminado IS NULL)`;
        if (status !== "all") {
          sql += ` AND u.estado = ?`;
          params.push(Number(status));
        }
      }

      if (role !== "all") {
        sql += ` AND u.id_rol = ?`;
        params.push(Number(role));
      }

      const validSort = ["nombre", "apellido", "documento", "correo", "fecha_registro", "id_usuario", "estado"].includes(sortField) ? sortField : "nombre";
      const validDir = sortDir.toLowerCase() === "desc" ? "DESC" : "ASC";
      sql += ` ORDER BY u.${validSort} ${validDir}`;

      return await executeQuery(sql, params);
    }

    // Fallback store
    return mockStore.usuarios
      .filter((user) => {
        const fullName = `${user.nombre} ${user.apellido}`.toLowerCase();
        const s = (search || "").toLowerCase().trim();
        const matchesSearch =
          s === "" ||
          fullName.includes(s) ||
          user.correo.toLowerCase().includes(s) ||
          (user.telefono || "").includes(s) ||
          (user.documento && user.documento.includes(s));

        const matchesStatus =
          status === "all" ||
          (status === "1" && user.estado === 1) ||
          (status === "0" && user.estado === 0);

        const matchesRole = role === "all" || String(user.id_rol) === String(role);

        return matchesSearch && matchesStatus && matchesRole;
      })
      .map((user) => {
        const roleObj = mockStore.roles.find((r) => r.id_rol === user.id_rol);
        const { contrasena, ...safe } = user;
        return { ...safe, rol: roleObj ? roleObj.nombre_rol : "Sin Rol" };
      })
      .sort((a, b) => {
        const valA = (a[sortField] ?? "").toString().toLowerCase();
        const valB = (b[sortField] ?? "").toString().toLowerCase();
        if (valA < valB) return sortDir === "asc" ? -1 : 1;
        if (valA > valB) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
  }

  static async findById(id) {
    const userId = Number(id);

    if (isDatabaseConnected()) {
      const sql = `
        SELECT u.id_usuario, u.nombre, u.apellido, u.documento, u.correo, u.telefono, u.id_rol, u.estado, u.fecha_registro, u.token_invitacion, u.fecha_expiracion_invitacion, u.cuenta_activada, u.eliminado, u.fecha_eliminacion, r.nombre_rol as rol
        FROM usuario u
        JOIN rol r ON u.id_rol = r.id_rol
        WHERE u.id_usuario = ?
        LIMIT 1
      `;
      const rows = await executeQuery(sql, [userId]);
      return rows && rows.length > 0 ? rows[0] : null;
    }

    const user = mockStore.usuarios.find((u) => u.id_usuario === userId);
    if (!user) return null;
    const roleObj = mockStore.roles.find((r) => r.id_rol === user.id_rol);
    const { contrasena, ...safe } = user;
    return { ...safe, rol: roleObj ? roleObj.nombre_rol : "Sin Rol" };
  }

  static async findByEmail(email) {
    const clean = email.trim().toLowerCase();

    if (isDatabaseConnected()) {
      const sql = `SELECT * FROM usuario WHERE LOWER(correo) = ? LIMIT 1`;
      const rows = await executeQuery(sql, [clean]);
      return rows && rows.length > 0 ? rows[0] : null;
    }

    return mockStore.usuarios.find((u) => u.correo.toLowerCase() === clean) || null;
  }

  static async findByDocumento(documento) {
    if (!documento) return null;
    const cleanDoc = String(documento).trim();

    if (isDatabaseConnected()) {
      const sql = `SELECT * FROM usuario WHERE documento = ? LIMIT 1`;
      const rows = await executeQuery(sql, [cleanDoc]);
      return rows && rows.length > 0 ? rows[0] : null;
    }

    return mockStore.usuarios.find((u) => u.documento && String(u.documento).trim() === cleanDoc) || null;
  }

  static async create(userData) {
    if (isDatabaseConnected()) {
      const sql = `
        INSERT INTO usuario (nombre, apellido, documento, correo, contrasena, telefono, id_rol, estado, token_invitacion, fecha_expiracion_invitacion, cuenta_activada)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const result = await executeQuery(sql, [
        userData.nombre,
        userData.apellido,
        userData.documento || null,
        userData.correo,
        userData.contrasena,
        userData.telefono || null,
        Number(userData.id_rol),
        userData.estado !== undefined ? Number(userData.estado) : 1,
        userData.token_invitacion || null,
        userData.fecha_expiracion_invitacion || null,
        userData.cuenta_activada !== undefined ? Number(userData.cuenta_activada) : 1
      ]);
      const newUserId = result.insertId;

      // Auto-sincronizar con entidad correspondiente según rol
      if (Number(userData.id_rol) === 4) {
        await executeQuery(
          "INSERT INTO cliente (id_usuario, nivel_fidelidad, direccion, estado) VALUES (?, 'Nuevo', ?, 1)",
          [newUserId, userData.direccion || null]
        );
      } else if (Number(userData.id_rol) === 3) {
        await executeQuery(
          "INSERT INTO barbero (id_usuario, especialidad, imagen_url, estado) VALUES (?, 'Corte Clásico', NULL, 1)",
          [newUserId]
        );
      }
      return newUserId;
    }

    const nextId = Math.max(...mockStore.usuarios.map((u) => u.id_usuario || 0), 0) + 1;
    const newUser = {
      id_usuario: nextId,
      nombre: userData.nombre,
      apellido: userData.apellido,
      documento: userData.documento || null,
      correo: userData.correo,
      contrasena: userData.contrasena,
      telefono: userData.telefono || null,
      id_rol: Number(userData.id_rol),
      estado: userData.estado !== undefined ? Number(userData.estado) : 1,
      token_invitacion: userData.token_invitacion || null,
      fecha_expiracion_invitacion: userData.fecha_expiracion_invitacion || null,
      cuenta_activada: userData.cuenta_activada !== undefined ? Number(userData.cuenta_activada) : 1,
      fecha_registro: new Date().toISOString().replace("T", " ").substring(0, 19)
    };
    mockStore.usuarios.push(newUser);

    // Auto-sincronizar en almacén local
    if (Number(userData.id_rol) === 4) {
      const nextClientId = Math.max(...mockStore.clientes.map((c) => c.id_cliente || 0), 0) + 1;
      mockStore.clientes.push({
        id_cliente: nextClientId,
        id_usuario: nextId,
        nivel_fidelidad: "Nuevo",
        direccion: userData.direccion || "",
        estado: 1
      });
    } else if (Number(userData.id_rol) === 3) {
      const nextBarberId = Math.max(...mockStore.barberos.map((b) => b.id_barbero || 0), 0) + 1;
      mockStore.barberos.push({
        id_barbero: nextBarberId,
        id_usuario: nextId,
        especialidad: "Corte Clásico",
        imagen_url: "",
        estado: 1
      });
    }

    mockStore.saveToFile();
    return nextId;
  }

  static async update(id, userData) {
    const userId = Number(id);

    if (isDatabaseConnected()) {
      const fields = [];
      const values = [];

      if (userData.nombre !== undefined) { fields.push("nombre = ?"); values.push(userData.nombre); }
      if (userData.apellido !== undefined) { fields.push("apellido = ?"); values.push(userData.apellido); }
      if (userData.documento !== undefined) { fields.push("documento = ?"); values.push(userData.documento || null); }
      if (userData.correo !== undefined) { fields.push("correo = ?"); values.push(userData.correo); }
      if (userData.telefono !== undefined) { fields.push("telefono = ?"); values.push(userData.telefono); }
      if (userData.id_rol !== undefined) { fields.push("id_rol = ?"); values.push(Number(userData.id_rol)); }
      if (userData.estado !== undefined) { fields.push("estado = ?"); values.push(Number(userData.estado)); }
      if (userData.contrasena) { fields.push("contrasena = ?"); values.push(userData.contrasena); }

      if (fields.length > 0) {
        values.push(userId);
        const sql = `UPDATE usuario SET ${fields.join(", ")} WHERE id_usuario = ?`;
        await executeQuery(sql, values);
      }

      // Sincronizar roles asociados
      if (userData.id_rol !== undefined) {
        const roleId = Number(userData.id_rol);
        if (roleId === 4) {
          const clientRows = await executeQuery("SELECT id_cliente FROM cliente WHERE id_usuario = ?", [userId]);
          if (!clientRows || clientRows.length === 0) {
            await executeQuery("INSERT INTO cliente (id_usuario, nivel_fidelidad, direccion, estado) VALUES (?, 'Nuevo', NULL, 1)", [userId]);
          }
        } else if (roleId === 3) {
          const barberRows = await executeQuery("SELECT id_barbero FROM barbero WHERE id_usuario = ?", [userId]);
          if (!barberRows || barberRows.length === 0) {
            await executeQuery("INSERT INTO barbero (id_usuario, especialidad, imagen_url, estado) VALUES (?, 'Corte Clásico', NULL, 1)", [userId]);
          }
        }
      }

      if (userData.estado !== undefined) {
        const st = Number(userData.estado);
        await executeQuery("UPDATE cliente SET estado = ? WHERE id_usuario = ?", [st, userId]);
        await executeQuery("UPDATE barbero SET estado = ? WHERE id_usuario = ?", [st, userId]);
      }

      return true;
    }

    const user = mockStore.usuarios.find((u) => u.id_usuario === userId);
    if (!user) return false;

    if (userData.nombre !== undefined) user.nombre = userData.nombre;
    if (userData.apellido !== undefined) user.apellido = userData.apellido;
    if (userData.documento !== undefined) user.documento = userData.documento;
    if (userData.correo !== undefined) user.correo = userData.correo;
    if (userData.telefono !== undefined) user.telefono = userData.telefono;
    if (userData.id_rol !== undefined) {
      user.id_rol = Number(userData.id_rol);
      if (user.id_rol === 4 && !mockStore.clientes.some((c) => c.id_usuario === userId)) {
        const nextCId = Math.max(...mockStore.clientes.map((c) => c.id_cliente || 0), 0) + 1;
        mockStore.clientes.push({ id_cliente: nextCId, id_usuario: userId, nivel_fidelidad: "Nuevo", direccion: "", estado: user.estado || 1 });
      } else if (user.id_rol === 3 && !mockStore.barberos.some((b) => b.id_usuario === userId)) {
        const nextBId = Math.max(...mockStore.barberos.map((b) => b.id_barbero || 0), 0) + 1;
        mockStore.barberos.push({ id_barbero: nextBId, id_usuario: userId, especialidad: "Corte Clásico", imagen_url: "", estado: user.estado || 1 });
      }
    }
    if (userData.estado !== undefined) {
      user.estado = Number(userData.estado);
      const c = mockStore.clientes.find((cl) => cl.id_usuario === userId);
      if (c) c.estado = user.estado;
      const b = mockStore.barberos.find((ba) => ba.id_usuario === userId);
      if (b) b.estado = user.estado;
    }
    if (userData.contrasena) user.contrasena = userData.contrasena;

    mockStore.saveToFile();
    return true;
  }

  static async toggleStatus(id, explicitStatus = null) {
    const userId = Number(id);
    const currentUser = await this.findById(userId);
    if (!currentUser) return null;

    const newStatus = explicitStatus !== null ? Number(explicitStatus) : currentUser.estado === 1 ? 0 : 1;

    if (isDatabaseConnected()) {
      const sql = `UPDATE usuario SET estado = ? WHERE id_usuario = ?`;
      await executeQuery(sql, [newStatus, userId]);
      await executeQuery(`UPDATE cliente SET estado = ? WHERE id_usuario = ?`, [newStatus, userId]);
      await executeQuery(`UPDATE barbero SET estado = ? WHERE id_usuario = ?`, [newStatus, userId]);
      return newStatus;
    }

    const user = mockStore.usuarios.find((u) => u.id_usuario === userId);
    if (user) {
      user.estado = newStatus;
      const c = mockStore.clientes.find((cl) => cl.id_usuario === userId);
      if (c) c.estado = newStatus;
      const b = mockStore.barberos.find((ba) => ba.id_usuario === userId);
      if (b) b.estado = newStatus;
      mockStore.saveToFile();
    }
    return newStatus;
  }

    static async getUserReferences(id) {
    const userId = Number(id);
    const refs = [];

    if (isDatabaseConnected()) {
      try {
        const clientRows = await executeQuery("SELECT id_cliente FROM cliente WHERE id_usuario = ?", [userId]);
        if (clientRows && clientRows.length > 0) {
          const cId = clientRows[0].id_cliente;
          const [v] = await executeQuery("SELECT count(*) as count FROM venta WHERE id_cliente = ?", [cId]);
          if (v && v.count > 0) refs.push(`${v.count} venta(s) como cliente`);
          const [c] = await executeQuery("SELECT count(*) as count FROM cita WHERE id_cliente = ?", [cId]);
          if (c && c.count > 0) refs.push(`${c.count} cita(s) como cliente`);
        }

        const barberRows = await executeQuery("SELECT id_barbero FROM barbero WHERE id_usuario = ?", [userId]);
        if (barberRows && barberRows.length > 0) {
          const bId = barberRows[0].id_barbero;
          const [c] = await executeQuery("SELECT count(*) as count FROM cita WHERE id_barbero = ?", [bId]);
          if (c && c.count > 0) refs.push(`${c.count} cita(s) de barbero`);
          const [a] = await executeQuery("SELECT count(*) as count FROM abastecimiento WHERE id_barbero = ?", [bId]);
          if (a && a.count > 0) refs.push(`${a.count} despacho(s) de insumos`);
        }

        const [uv] = await executeQuery("SELECT count(*) as count FROM venta WHERE id_usuario = ?", [userId]);
        if (uv && uv.count > 0) refs.push(`${uv.count} venta(s) registrada(s) como cajero/operador`);
        const [uc] = await executeQuery("SELECT count(*) as count FROM compra WHERE id_usuario = ?", [userId]);
        if (uc && uc.count > 0) refs.push(`${uc.count} compra(s) registrada(s)`);
        const [ua] = await executeQuery("SELECT count(*) as count FROM abastecimiento WHERE id_usuario = ?", [userId]);
        if (ua && ua.count > 0) refs.push(`${ua.count} abastecimiento(s) registrado(s)`);
      } catch (err) {
        // En caso de error en conteo, continuar
      }
    }

    return refs;
  }

  static async delete(id) {
    const userId = Number(id);

    if (isDatabaseConnected()) {
      try {
        await executeQuery(`DELETE FROM barbero WHERE id_usuario = ?`, [userId]);
        await executeQuery(`DELETE FROM cliente WHERE id_usuario = ?`, [userId]);
        await executeQuery(`DELETE FROM usuario WHERE id_usuario = ?`, [userId]);
      } catch (err) {
        await executeQuery(`DELETE FROM usuario WHERE id_usuario = ?`, [userId]);
      }
      return true;
    }

    mockStore.usuarios = mockStore.usuarios.filter((u) => u.id_usuario !== userId);
    mockStore.barberos = mockStore.barberos.filter((b) => b.id_usuario !== userId);
    mockStore.clientes = mockStore.clientes.filter((c) => c.id_usuario !== userId);
    mockStore.saveToFile();
    return true;
  }

  static async archive(id) {
    const userId = Number(id);

    if (isDatabaseConnected()) {
      const sql = `
        UPDATE usuario
        SET eliminado = 1,
            estado = 0,
            fecha_eliminacion = NOW(),
            token_invitacion = NULL,
            fecha_expiracion_invitacion = NULL
        WHERE id_usuario = ?
      `;
      await executeQuery(sql, [userId]);
      await executeQuery("UPDATE cliente SET estado = 0 WHERE id_usuario = ?", [userId]);
      await executeQuery("UPDATE barbero SET estado = 0 WHERE id_usuario = ?", [userId]);
      return true;
    }

    const user = mockStore.usuarios.find((u) => u.id_usuario === userId);
    if (user) {
      user.eliminado = 1;
      user.estado = 0;
      user.fecha_eliminacion = new Date().toISOString();
      user.token_invitacion = null;
      user.fecha_expiracion_invitacion = null;
      const cl = mockStore.clientes?.find((c) => c.id_usuario === userId);
      if (cl) cl.estado = 0;
      const ba = mockStore.barberos?.find((b) => b.id_usuario === userId);
      if (ba) ba.estado = 0;
      mockStore.saveToFile();
    }
    return true;
  }

  static async forceDeleteCascade(id) {
    const userId = Number(id);

    if (isDatabaseConnected()) {
      const pool = await getDatabaseConnection();
      const conn = await pool.getConnection();

      try {
        await conn.beginTransaction();

        // 1. Manejo si está vinculado como Cliente
        const [clientRows] = await conn.execute(
          "SELECT id_cliente FROM cliente WHERE id_usuario = ?",
          [userId]
        );
        for (const c of clientRows) {
          const clientId = c.id_cliente;
          // Eliminar detalles de venta del cliente
          await conn.execute(
            "DELETE FROM venta_detalle WHERE id_venta IN (SELECT id_venta FROM venta WHERE id_cliente = ?)",
            [clientId]
          );
          // Eliminar ventas del cliente
          await conn.execute("DELETE FROM venta WHERE id_cliente = ?", [clientId]);

          // Desvincular ventas asociadas a citas del cliente
          await conn.execute(
            "UPDATE venta SET id_cita = NULL WHERE id_cita IN (SELECT id_cita FROM cita WHERE id_cliente = ?)",
            [clientId]
          );
          // Eliminar detalles de citas del cliente
          await conn.execute(
            "DELETE FROM cita_detalle WHERE id_cita IN (SELECT id_cita FROM cita WHERE id_cliente = ?)",
            [clientId]
          );
          // Eliminar citas del cliente
          await conn.execute("DELETE FROM cita WHERE id_cliente = ?", [clientId]);
        }
        await conn.execute("DELETE FROM cliente WHERE id_usuario = ?", [userId]);

        // 2. Manejo si está vinculado como Barbero
        const [barberRows] = await conn.execute(
          "SELECT id_barbero FROM barbero WHERE id_usuario = ?",
          [userId]
        );
        for (const b of barberRows) {
          const barberId = b.id_barbero;
          // Eliminar detalles de abastecimiento del barbero
          await conn.execute(
            "DELETE FROM abastecimiento_detalle WHERE id_abastecimiento IN (SELECT id_abastecimiento FROM abastecimiento WHERE id_barbero = ?)",
            [barberId]
          );
          // Eliminar abastecimientos del barbero
          await conn.execute("DELETE FROM abastecimiento WHERE id_barbero = ?", [barberId]);

          // Desvincular ventas asociadas a citas del barbero
          await conn.execute(
            "UPDATE venta SET id_cita = NULL WHERE id_cita IN (SELECT id_cita FROM cita WHERE id_barbero = ?)",
            [barberId]
          );
          // Eliminar detalles de citas del barbero
          await conn.execute(
            "DELETE FROM cita_detalle WHERE id_cita IN (SELECT id_cita FROM cita WHERE id_barbero = ?)",
            [barberId]
          );
          // Eliminar citas del barbero
          await conn.execute("DELETE FROM cita WHERE id_barbero = ?", [barberId]);

          // Eliminar tablas secundarias del barbero
          await conn.execute("DELETE FROM estacion_barbero WHERE id_barbero = ?", [barberId]);
          await conn.execute("DELETE FROM historial_reposicion WHERE id_barbero = ?", [barberId]);
          await conn.execute("DELETE FROM novedad_horario WHERE id_barbero = ?", [barberId]);
          await conn.execute("DELETE FROM horario WHERE id_barbero = ?", [barberId]);
        }
        await conn.execute("DELETE FROM barbero WHERE id_usuario = ?", [userId]);

        // 3. Registros donde el usuario fue operador/cajero directo
        await conn.execute(
          "DELETE FROM venta_detalle WHERE id_venta IN (SELECT id_venta FROM venta WHERE id_usuario = ?)",
          [userId]
        );
        await conn.execute("DELETE FROM venta WHERE id_usuario = ?", [userId]);

        await conn.execute(
          "DELETE FROM detalle_compra WHERE id_compra IN (SELECT id_compra FROM compra WHERE id_usuario = ?)",
          [userId]
        );
        await conn.execute("DELETE FROM compra WHERE id_usuario = ?", [userId]);

        await conn.execute(
          "DELETE FROM abastecimiento_detalle WHERE id_abastecimiento IN (SELECT id_abastecimiento FROM abastecimiento WHERE id_usuario = ?)",
          [userId]
        );
        await conn.execute("DELETE FROM abastecimiento WHERE id_usuario = ?", [userId]);

        await conn.execute("DELETE FROM bitacora_acceso WHERE id_usuario = ?", [userId]);

        // 4. Eliminar el usuario definitivamente
        await conn.execute("DELETE FROM usuario WHERE id_usuario = ?", [userId]);

        await conn.commit();
        return true;
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    }

    // Mock fallback
    const client = mockStore.clientes?.find((c) => c.id_usuario === userId);
    if (client) {
      const cId = client.id_cliente;
      mockStore.ventas = (mockStore.ventas || []).filter((v) => v.id_cliente !== cId && v.id_usuario !== userId);
      mockStore.citas = (mockStore.citas || []).filter((c) => c.id_cliente !== cId);
      mockStore.clientes = (mockStore.clientes || []).filter((c) => c.id_usuario !== userId);
    }
    const barber = mockStore.barberos?.find((b) => b.id_usuario === userId);
    if (barber) {
      const bId = barber.id_barbero;
      mockStore.citas = (mockStore.citas || []).filter((c) => c.id_barbero !== bId);
      mockStore.abastecimientos = (mockStore.abastecimientos || []).filter((a) => a.id_barbero !== bId);
      mockStore.barberos = (mockStore.barberos || []).filter((b) => b.id_usuario !== userId);
    }
    mockStore.usuarios = (mockStore.usuarios || []).filter((u) => u.id_usuario !== userId);
    mockStore.saveToFile();
    return true;
  }
  static async findByInvitationToken(token) {
    if (!token) return null;
    const cleanToken = token.trim();

    if (isDatabaseConnected()) {
      const sql = `
        SELECT u.id_usuario, u.nombre, u.apellido, u.documento, u.correo, u.telefono, u.id_rol, u.estado,
               u.token_invitacion, u.fecha_expiracion_invitacion, u.cuenta_activada, r.nombre_rol as rol
        FROM usuario u
        JOIN rol r ON u.id_rol = r.id_rol
        WHERE u.token_invitacion = ?
        LIMIT 1
      `;
      const rows = await executeQuery(sql, [cleanToken]);
      return rows && rows.length > 0 ? rows[0] : null;
    }

    const user = mockStore.usuarios.find((u) => u.token_invitacion === cleanToken);
    if (!user) return null;
    const roleObj = mockStore.roles.find((r) => r.id_rol === user.id_rol);
    const { contrasena, ...safe } = user;
    return { ...safe, rol: roleObj ? roleObj.nombre_rol : "Sin Rol" };
  }

  static async updateInvitation(id, token, expirationDate) {
    const userId = Number(id);
    if (isDatabaseConnected()) {
      const sql = `
        UPDATE usuario
        SET token_invitacion = ?, fecha_expiracion_invitacion = ?, cuenta_activada = 0
        WHERE id_usuario = ?
      `;
      await executeQuery(sql, [token, expirationDate, userId]);
      return true;
    }

    const user = mockStore.usuarios.find((u) => u.id_usuario === userId);
    if (user) {
      user.token_invitacion = token;
      user.fecha_expiracion_invitacion = expirationDate;
      user.cuenta_activada = 0;
      mockStore.saveToFile();
    }
    return true;
  }

  static async activateAccount(id, hashedPassword) {
    const userId = Number(id);
    if (isDatabaseConnected()) {
      const sql = `
        UPDATE usuario
        SET contrasena = ?, token_invitacion = NULL, fecha_expiracion_invitacion = NULL, cuenta_activada = 1, estado = 1
        WHERE id_usuario = ?
      `;
      await executeQuery(sql, [hashedPassword, userId]);
      return true;
    }

    const user = mockStore.usuarios.find((u) => u.id_usuario === userId);
    if (user) {
      user.contrasena = hashedPassword;
      user.token_invitacion = null;
      user.fecha_expiracion_invitacion = null;
      user.cuenta_activada = 1;
      user.estado = 1;
      mockStore.saveToFile();
    }
    return true;
  }
}

export { UsersRepository as UsersModel };
export default UsersRepository;
