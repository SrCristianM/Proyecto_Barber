import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { logger } from "../utils/logger.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function ensureDatabaseSync(pool) {
  if (!pool) return;

  try {
    // 1. Verificar si las columnas documento e imagen_url existen en la tabla usuario
    const [cols] = await pool.execute("DESCRIBE usuario");
    const colNames = cols.map((c) => c.Field);

    if (!colNames.includes("documento")) {
      logger.info("🔧 Agregando columna 'documento' a la tabla usuario...");
      await pool.query("ALTER TABLE usuario ADD COLUMN documento VARCHAR(20) NULL AFTER apellido");
    }
    if (!colNames.includes("imagen_url")) {
      logger.info("🔧 Agregando columna 'imagen_url' a la tabla usuario...");
      await pool.query("ALTER TABLE usuario ADD COLUMN imagen_url VARCHAR(255) NULL AFTER fecha_registro");
    }
    if (!colNames.includes("token_invitacion")) {
      logger.info("🔧 Agregando columna 'token_invitacion' a la tabla usuario...");
      await pool.query("ALTER TABLE usuario ADD COLUMN token_invitacion VARCHAR(128) NULL AFTER imagen_url");
    }
    if (!colNames.includes("fecha_expiracion_invitacion")) {
      logger.info("🔧 Agregando columna 'fecha_expiracion_invitacion' a la tabla usuario...");
      await pool.query("ALTER TABLE usuario ADD COLUMN fecha_expiracion_invitacion DATETIME NULL AFTER token_invitacion");
    }
    if (!colNames.includes("cuenta_activada")) {
      logger.info("🔧 Agregando columna 'cuenta_activada' a la tabla usuario...");
      await pool.query("ALTER TABLE usuario ADD COLUMN cuenta_activada TINYINT(1) NOT NULL DEFAULT 1 AFTER fecha_expiracion_invitacion");
    }
    if (!colNames.includes("eliminado")) {
      logger.info("🔧 Agregando columna 'eliminado' a la tabla usuario...");
      await pool.query("ALTER TABLE usuario ADD COLUMN eliminado TINYINT(1) NOT NULL DEFAULT 0 AFTER cuenta_activada");
    }
    if (!colNames.includes("fecha_eliminacion")) {
      logger.info("🔧 Agregando columna 'fecha_eliminacion' a la tabla usuario...");
      await pool.query("ALTER TABLE usuario ADD COLUMN fecha_eliminacion DATETIME NULL AFTER eliminado");
    }

    // Asegurar compatibilidad para imágenes Base64 modificando columnas imagen_url a LONGTEXT
    try {
      await pool.query("ALTER TABLE servicio MODIFY COLUMN imagen_url LONGTEXT NULL");
      await pool.query("ALTER TABLE producto MODIFY COLUMN imagen_url LONGTEXT NULL");
      await pool.query("ALTER TABLE barbero MODIFY COLUMN imagen_url LONGTEXT NULL");
      await pool.query("ALTER TABLE usuario MODIFY COLUMN imagen_url LONGTEXT NULL");
    } catch (_) {}

    // Asegurar estados y columnas de recordatorios WhatsApp en cita y cliente
    try {
      await pool.query(
        "ALTER TABLE cita MODIFY COLUMN estado ENUM('Programada', 'Confirmada', 'En Proceso', 'Completada', 'Cancelada', 'Cancelada por Cliente', 'Reprogramada') NOT NULL DEFAULT 'Programada'"
      );
      const [cCols] = await pool.execute("DESCRIBE cita");
      const cNames = cCols.map((c) => c.Field);
      if (!cNames.includes("recordatorio_whatsapp_enviado")) {
        await pool.query("ALTER TABLE cita ADD COLUMN recordatorio_whatsapp_enviado TINYINT(1) NOT NULL DEFAULT 0");
      }
      if (!cNames.includes("fecha_recordatorio_whatsapp")) {
        await pool.query("ALTER TABLE cita ADD COLUMN fecha_recordatorio_whatsapp DATETIME NULL");
      }
      if (!cNames.includes("token_reagendar")) {
        await pool.query("ALTER TABLE cita ADD COLUMN token_reagendar VARCHAR(64) NULL");
      }

      const [clCols] = await pool.execute("DESCRIBE cliente");
      const clNames = clCols.map((c) => c.Field);
      if (!clNames.includes("autoriza_whatsapp")) {
        await pool.query("ALTER TABLE cliente ADD COLUMN autoriza_whatsapp TINYINT(1) NOT NULL DEFAULT 0");
      } else {
        await pool.query("ALTER TABLE cliente MODIFY COLUMN autoriza_whatsapp TINYINT(1) NOT NULL DEFAULT 0");
      }
      if (!clNames.includes("fecha_autorizacion_whatsapp")) {
        await pool.query("ALTER TABLE cliente ADD COLUMN fecha_autorizacion_whatsapp DATETIME NULL DEFAULT CURRENT_TIMESTAMP");
      }
    } catch (_) {}

    // 2. Verificar columnas de novedad_horario
    try {
      await pool.query("ALTER TABLE novedad_horario MODIFY COLUMN tipo VARCHAR(60) NOT NULL");
      await pool.query("ALTER TABLE novedad_horario MODIFY COLUMN estado VARCHAR(60) NOT NULL");
    } catch (_) {}

    // 3. Eliminar restricción restrictiva de FK producto en abastecimiento_detalle para admitir insumos
    try {
      const [fkRows] = await pool.execute(`
        SELECT CONSTRAINT_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_NAME = 'abastecimiento_detalle'
          AND CONSTRAINT_NAME = 'fk_abastecimiento_detalle_producto'
          AND TABLE_SCHEMA = DATABASE()
      `);
      if (fkRows && fkRows.length > 0) {
        logger.info("🔧 Eliminando restricción 'fk_abastecimiento_detalle_producto' para permitir insumos en vales...");
        await pool.query("ALTER TABLE abastecimiento_detalle DROP FOREIGN KEY fk_abastecimiento_detalle_producto");
      }
    } catch (_) {}

    // 4. Sincronizar historial de reposiciones existentes a vales de abastecimiento si la tabla está vacía
    try {
      const [aCountRows] = await pool.execute("SELECT count(*) as count FROM abastecimiento");
      const aCount = aCountRows[0]?.count || 0;
      if (aCount === 0) {
        const [hrRows] = await pool.execute(`
          SELECT hr.*, ib.nombre as insumo_nombre, ib.costo_unitario
          FROM historial_reposicion hr
          LEFT JOIN insumo_bodega ib ON hr.id_insumo = ib.id_insumo
          ORDER BY hr.id_historial ASC
        `);
        if (hrRows && hrRows.length > 0) {
          logger.info(`📦 Migrando ${hrRows.length} despachos históricos a la tabla abastecimiento...`);
          for (const hr of hrRows) {
            const unitCost = Number(hr.costo_unitario || 0) > 0 ? Number(hr.costo_unitario) : 15000;
            const qty = Number(hr.cantidad_entregada || 1);
            const subtotal = qty * unitCost;
            const dateStr = new Date(hr.fecha_reposicion).toISOString().slice(0, 19).replace("T", " ");

            const [insRes] = await pool.execute(
              "INSERT INTO abastecimiento (id_barbero, id_usuario, fecha, observaciones, total_estimado, estado) VALUES (?, ?, ?, ?, ?, 'Registrado')",
              [
                hr.id_barbero,
                1,
                dateStr,
                hr.observaciones || `Reposición de insumo: ${qty} un. de ${hr.insumo_nombre || "Insumo"}`,
                subtotal
              ]
            );
            const newId = insRes.insertId;

            await pool.execute(
              "INSERT INTO abastecimiento_detalle (id_abastecimiento, id_producto, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?)",
              [newId, hr.id_insumo, qty, unitCost, subtotal]
            );
          }
          logger.info("✅ Despachos históricos sincronizados correctamente.");
        }
      }
    } catch (eSync) {
      logger.warn(`⚠️ Error sincronizando abastecimientos históricos: ${eSync.message}`);
    }

    // 5. Verificar y asegurar la tabla movimiento_bodega
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS movimiento_bodega (
          id_movimiento INT AUTO_INCREMENT PRIMARY KEY,
          id_insumo INT NOT NULL,
          tipo_movimiento VARCHAR(50) NOT NULL,
          cantidad INT NOT NULL,
          stock_anterior INT NOT NULL,
          stock_nuevo INT NOT NULL,
          observaciones TEXT NOT NULL,
          fecha_movimiento DATETIME NOT NULL,
          KEY fk_movimientobodega_insumo (id_insumo)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;
      `);
    } catch (eMov) {
      logger.warn(`⚠️ Error asegurando tabla movimiento_bodega: ${eMov.message}`);
    }

    // 6. Verificar y asegurar la tabla especialidad
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS especialidad (
          id_especialidad INT AUTO_INCREMENT PRIMARY KEY,
          nombre VARCHAR(100) NOT NULL UNIQUE,
          descripcion TEXT,
          estado TINYINT(1) DEFAULT 1,
          fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;
      `);

      const [espRows] = await pool.execute("SELECT count(*) as count FROM especialidad");
      if ((espRows[0]?.count || 0) === 0) {
        const defaultSpecialties = [
          ["Corte Clásico", "Técnicas tradicionales a tijera y máquina con acabados pulidos, limpios y peinados de salón."],
          ["Diseño y Color", "Decoloración profesional, matices, tintes de fantasía y líneas o grecas artísticas grabadas."],
          ["Barba Premium", "Perfilado milimétrico a navaja, ritual de toalla caliente, hidratación profunda con aceites y bálsamo."],
          ["Corte Moderno", "Degradados de tendencia (Low, Mid, High Fade, Taper Fade), Mullet, Buzz Cut y texturizado superior."],
          ["Barbería Completa", "Servicio integral con corte de cabello personalizado, lavado premium y perfilado de barba completo."],
          ["Afeitado Tradicional", "Afeitado clásico al ras con espuma cremosa caliente, masaje facial calmante y bálsamo anti-irritación."]
        ];
        for (const [nombre, descripcion] of defaultSpecialties) {
          await pool.execute(
            "INSERT INTO especialidad (nombre, descripcion, estado) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE descripcion=VALUES(descripcion)",
            [nombre, descripcion]
          );
        }
        logger.info("💈 Especialidades de barbería inicializadas con éxito.");
      }
    } catch (eEsp) {
      logger.warn(`⚠️ Error asegurando tabla especialidad: ${eEsp.message}`);
    }

    // 7. Comprobar si la base de datos requiere datos maestros iniciales
    const [userRows] = await pool.execute("SELECT count(*) as count FROM usuario");
    const userCount = userRows[0]?.count || 0;

    const [servRows] = await pool.execute("SELECT count(*) as count FROM servicio");
    const servCount = servRows[0]?.count || 0;

    const [estRows] = await pool.execute("SELECT count(*) as count FROM estacion_barbero");
    const estCount = estRows[0]?.count || 0;

    if (userCount === 0 || servCount === 0 || estCount === 0) {
      logger.info("⚠️ La base de datos MySQL requiere sincronización inicial de catálogo y maestros. Sincronizando desde db_store.json...");
      await seedFromDbStore(pool);
    }
  } catch (error) {
    logger.warn(`⚠️ Error durante sincronización automática de base de datos: ${error.message}`);
  }
}

async function seedFromDbStore(p) {
  const storePath = path.resolve(__dirname, "../../data/db_store.json");
  if (!fs.existsSync(storePath)) return;

  const rawStore = fs.readFileSync(storePath, "utf8");
  const store = JSON.parse(rawStore);

  await p.query("SET FOREIGN_KEY_CHECKS = 0;");

  try {
    // Roles
    if (store.roles?.length) {
      for (const r of store.roles) {
        await p.query(
          "INSERT INTO rol (id_rol, nombre_rol, descripcion, estado, fecha_creacion) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nombre_rol=VALUES(nombre_rol), descripcion=VALUES(descripcion), estado=VALUES(estado)",
          [r.id_rol, r.nombre_rol, r.descripcion || null, r.estado ?? 1, r.fecha_creacion || new Date()]
        );
      }
    }

    // Modulos
    if (store.modulos?.length) {
      for (const m of store.modulos) {
        await p.query(
          "INSERT INTO modulo (id_modulo, nombre_modulo) VALUES (?, ?) ON DUPLICATE KEY UPDATE nombre_modulo=VALUES(nombre_modulo)",
          [m.id_modulo, m.nombre_modulo]
        );
      }
    }

    // Permisos
    if (store.permisos?.length) {
      for (const pm of store.permisos) {
        await p.query(
          "INSERT INTO permiso (id_permiso, id_modulo, accion) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE id_modulo=VALUES(id_modulo), accion=VALUES(accion)",
          [pm.id_permiso, pm.id_modulo, pm.accion]
        );
      }
    }

    // Rol_Permiso
    if (store.rol_permisos?.length) {
      for (const rp of store.rol_permisos) {
        await p.query(
          "INSERT IGNORE INTO rol_permiso (id_rol, id_permiso) VALUES (?, ?)",
          [rp.id_rol, rp.id_permiso]
        );
      }
    }

    // Usuarios
    if (store.usuarios?.length) {
      for (const u of store.usuarios) {
        const img = u.imagen_url || u.avatar_url || null;
        await p.query(
          "INSERT INTO usuario (id_usuario, nombre, apellido, documento, correo, contrasena, telefono, id_rol, estado, fecha_registro, imagen_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), apellido=VALUES(apellido), documento=VALUES(documento), contrasena=VALUES(contrasena), telefono=VALUES(telefono), id_rol=VALUES(id_rol), estado=VALUES(estado), imagen_url=VALUES(imagen_url)",
          [
            u.id_usuario,
            u.nombre,
            u.apellido,
            u.documento || null,
            u.correo.toLowerCase().trim(),
            u.contrasena,
            u.telefono || null,
            u.id_rol,
            u.estado ?? 1,
            u.fecha_registro || new Date(),
            img
          ]
        );
      }
    }

    // Barberos
    if (store.barberos?.length) {
      for (const b of store.barberos) {
        await p.query(
          "INSERT INTO barbero (id_barbero, id_usuario, especialidad, imagen_url, estado) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE especialidad=VALUES(especialidad), imagen_url=VALUES(imagen_url), estado=VALUES(estado)",
          [b.id_barbero, b.id_usuario, b.especialidad || null, b.imagen_url || null, b.estado ?? 1]
        );
      }
    }

    // Clientes
    if (store.clientes?.length) {
      for (const c of store.clientes) {
        await p.query(
          "INSERT INTO cliente (id_cliente, id_usuario, nivel_fidelidad, direccion, estado) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nivel_fidelidad=VALUES(nivel_fidelidad), direccion=VALUES(direccion), estado=VALUES(estado)",
          [c.id_cliente, c.id_usuario, c.nivel_fidelidad || "Nuevo", c.direccion || null, c.estado ?? 1]
        );
      }
    }

    // Categoria Servicios
    if (store.categoria_servicios?.length) {
      for (const cs of store.categoria_servicios) {
        await p.query(
          "INSERT INTO categoria_servicio (id_categoria_servicio, nombre, estado) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), estado=VALUES(estado)",
          [cs.id_categoria_servicio, cs.nombre, cs.estado ?? 1]
        );
      }
    }

    // Servicios
    if (store.servicios?.length) {
      for (const s of store.servicios) {
        await p.query(
          "INSERT INTO servicio (id_servicio, nombre, id_categoria_servicio, precio, duracion_minutos, imagen_url, estado) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), id_categoria_servicio=VALUES(id_categoria_servicio), precio=VALUES(precio), duracion_minutos=VALUES(duracion_minutos), imagen_url=VALUES(imagen_url), estado=VALUES(estado)",
          [s.id_servicio, s.nombre, s.id_categoria_servicio, s.precio, s.duracion_minutos, s.imagen_url || null, s.estado ?? 1]
        );
      }
    }

    // Paquetes
    if (store.paquete_servicios?.length) {
      for (const pq of store.paquete_servicios) {
        await p.query(
          "INSERT INTO paquete_servicio (id_paquete, nombre, descuento_porcentaje, estado) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), descuento_porcentaje=VALUES(descuento_porcentaje), estado=VALUES(estado)",
          [pq.id_paquete, pq.nombre, pq.descuento_porcentaje || 0, pq.estado ?? 1]
        );
      }
    }
    if (store.paquete_servicio_detalles?.length) {
      for (const pqd of store.paquete_servicio_detalles) {
        await p.query(
          "INSERT INTO paquete_servicio_detalle (id_paquete_detalle, id_paquete, id_servicio) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE id_paquete=VALUES(id_paquete), id_servicio=VALUES(id_servicio)",
          [pqd.id_paquete_detalle, pqd.id_paquete, pqd.id_servicio]
        );
      }
    }

    // Categoria Productos
    if (store.categoria_productos?.length) {
      for (const cp of store.categoria_productos) {
        await p.query(
          "INSERT INTO categoria_producto (id_categoria_producto, nombre, estado) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), estado=VALUES(estado)",
          [cp.id_categoria_producto, cp.nombre, cp.estado ?? 1]
        );
      }
    }

    // Productos
    if (store.productos?.length) {
      for (const pr of store.productos) {
        await p.query(
          "INSERT INTO producto (id_producto, nombre, id_categoria_producto, precio, stock, imagen_url, estado) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), id_categoria_producto=VALUES(id_categoria_producto), precio=VALUES(precio), stock=VALUES(stock), imagen_url=VALUES(imagen_url), estado=VALUES(estado)",
          [pr.id_producto, pr.nombre, pr.id_categoria_producto, pr.precio, pr.stock, pr.imagen_url || null, pr.estado ?? 1]
        );
      }
    }

    // Proveedores
    if (store.proveedores?.length) {
      for (const pv of store.proveedores) {
        await p.query(
          "INSERT INTO proveedor (id_proveedor, nombre, nit, telefono, correo, direccion, estado) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), nit=VALUES(nit), telefono=VALUES(telefono), correo=VALUES(correo), direccion=VALUES(direccion), estado=VALUES(estado)",
          [pv.id_proveedor, pv.nombre, pv.nit || null, pv.telefono || null, pv.correo || null, pv.direccion || null, pv.estado ?? 1]
        );
      }
    }

    // Horarios
    if (store.horarios?.length) {
      for (const h of store.horarios) {
        await p.query(
          "INSERT INTO horario (id_horario, id_barbero, dia_semana, hora_inicio, hora_fin, estado) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE id_barbero=VALUES(id_barbero), dia_semana=VALUES(dia_semana), hora_inicio=VALUES(hora_inicio), hora_fin=VALUES(hora_fin), estado=VALUES(estado)",
          [h.id_horario, h.id_barbero, h.dia_semana, h.hora_inicio, h.hora_fin, h.estado ?? 1]
        );
      }
    }

    // Novedades
    if (store.novedades?.length) {
      for (const n of store.novedades) {
        await p.query(
          "INSERT INTO novedad_horario (id_novedad, id_barbero, tipo, fecha, descripcion, estado, fecha_registro) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE tipo=VALUES(tipo), fecha=VALUES(fecha), descripcion=VALUES(descripcion), estado=VALUES(estado)",
          [n.id_novedad, n.id_barbero, n.tipo, n.fecha, n.descripcion || null, n.estado, n.fecha_registro || new Date()]
        );
      }
    }

    // Citas y detalles
    if (store.citas?.length) {
      for (const ci of store.citas) {
        await p.query(
          "INSERT INTO cita (id_cita, id_cliente, id_barbero, fecha, hora, estado, fecha_registro) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE id_cliente=VALUES(id_cliente), id_barbero=VALUES(id_barbero), fecha=VALUES(fecha), hora=VALUES(hora), estado=VALUES(estado)",
          [ci.id_cita, ci.id_cliente, ci.id_barbero, ci.fecha, ci.hora, ci.estado, ci.fecha_registro || new Date()]
        );
      }
    }
    if (store.cita_detalles?.length) {
      for (const cd of store.cita_detalles) {
        await p.query(
          "INSERT INTO cita_detalle (id_cita_detalle, id_cita, id_servicio, precio) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE precio=VALUES(precio)",
          [cd.id_cita_detalle, cd.id_cita, cd.id_servicio, cd.precio]
        );
      }
    }

    // Compras
    if (store.compras?.length) {
      for (const com of store.compras) {
        await p.query(
          "INSERT INTO compra (id_compra, id_proveedor, id_usuario, fecha, total, estado) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE total=VALUES(total), estado=VALUES(estado)",
          [com.id_compra, com.id_proveedor, com.id_usuario, com.fecha || new Date(), com.total, com.estado || "Registrada"]
        );
      }
    }
    if (store.detalle_compras?.length) {
      for (const dcom of store.detalle_compras) {
        await p.query(
          "INSERT INTO detalle_compra (id_detalle_compra, id_compra, id_producto, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE cantidad=VALUES(cantidad), subtotal=VALUES(subtotal)",
          [dcom.id_detalle_compra, dcom.id_compra, dcom.id_producto, dcom.cantidad, dcom.precio_unitario, dcom.subtotal]
        );
      }
    }

    // Ventas
    if (store.ventas?.length) {
      for (const v of store.ventas) {
        await p.query(
          "INSERT INTO venta (id_venta, id_cita, id_cliente, id_usuario, fecha, total, estado) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE total=VALUES(total), estado=VALUES(estado)",
          [v.id_venta, v.id_cita || null, v.id_cliente, v.id_usuario, v.fecha || new Date(), v.total, v.estado || "Activa"]
        );
      }
    }
    if (store.venta_detalles?.length) {
      for (const vd of store.venta_detalles) {
        await p.query(
          "INSERT INTO venta_detalle (id_venta_detalle, id_venta, tipo_item, id_producto, id_servicio, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE subtotal=VALUES(subtotal)",
          [vd.id_venta_detalle, vd.id_venta, vd.tipo_item, vd.id_producto || null, vd.id_servicio || null, vd.cantidad, vd.precio_unitario, vd.subtotal]
        );
      }
    }

    // Insumos Bodega
    if (store.insumos_bodega?.length) {
      for (const ins of store.insumos_bodega) {
        await p.query(
          "INSERT INTO insumo_bodega (id_insumo, nombre, categoria, stock_actual, stock_minimo, unidad_medida, id_proveedor, costo_unitario, estado, fecha_registro) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), categoria=VALUES(categoria), stock_actual=VALUES(stock_actual), stock_minimo=VALUES(stock_minimo), unidad_medida=VALUES(unidad_medida), id_proveedor=VALUES(id_proveedor), costo_unitario=VALUES(costo_unitario), estado=VALUES(estado)",
          [
            ins.id_insumo,
            ins.nombre,
            ins.categoria || "General",
            ins.stock_actual || 0,
            ins.stock_minimo || 5,
            ins.unidad_medida || "Unidad",
            ins.proveedor_id || ins.id_proveedor || null,
            ins.costo_unitario || 0,
            ins.estado !== undefined ? ins.estado : 1,
            ins.fecha_creacion || new Date()
          ]
        );
      }
    }

    // Estaciones Barberos
    if (store.estaciones_barberos?.length) {
      for (const eb of store.estaciones_barberos) {
        await p.query(
          "INSERT INTO estacion_barbero (id_estacion_insumo, id_barbero, id_insumo, cantidad_asignada, estado_semaforo, fecha_ultima_reposicion, fecha_cambio_estado, notas) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE cantidad_asignada=VALUES(cantidad_asignada), estado_semaforo=VALUES(estado_semaforo), fecha_ultima_reposicion=VALUES(fecha_ultima_reposicion), notas=VALUES(notas)",
          [
            eb.id_estacion_insumo || eb.id_estacion_item,
            eb.id_barbero || eb.barbero_id,
            eb.id_insumo || eb.insumo_id,
            eb.cantidad_asignada || 1,
            eb.estado_semaforo || "VERDE",
            eb.fecha_ultima_reposicion || new Date(),
            eb.fecha_cambio_estado || new Date(),
            eb.notas || null
          ]
        );
      }
    }

    // Movimientos Bodega
    if (store.movimientos_bodega?.length) {
      for (const mb of store.movimientos_bodega) {
        await p.query(
          "INSERT INTO movimiento_bodega (id_movimiento, id_insumo, tipo_movimiento, cantidad, stock_anterior, stock_nuevo, observaciones, fecha_movimiento) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE observaciones=VALUES(observaciones)",
          [
            mb.id_movimiento,
            mb.id_insumo,
            mb.tipo_movimiento,
            mb.cantidad,
            mb.stock_anterior,
            mb.stock_nuevo,
            mb.observaciones || "Ajuste inicial de inventario",
            mb.fecha_movimiento || new Date()
          ]
        );
      }
    }

    logger.info("✅ Sincronización completa de MySQL con datos maestros finalizada con éxito.");
  } finally {
    await p.query("SET FOREIGN_KEY_CHECKS = 1;");
  }
}
