import { getDatabaseConnection } from "../Backend/src/config/db.js";
import fs from "fs";

async function run() {
  const p = await getDatabaseConnection();
  if (!p) {
    console.error("No MySQL pool connection");
    process.exit(1);
  }

  console.log("🧹 INICIANDO LIMPIEZA TOTAL Y RESTAURACIÓN DE LA BASE DE DATOS...");
  await p.query("SET FOREIGN_KEY_CHECKS = 0;");

  // 1. Limpiar todas las tablas para borrar cualquier dato de prueba residual
  const tablesToTruncate = [
    "bitacora_acceso",
    "cita_detalle",
    "cita",
    "venta_detalle",
    "venta",
    "detalle_compra",
    "compra",
    "abastecimiento_detalle",
    "abastecimiento",
    "historial_reposicion",
    "estacion_barbero",
    "movimiento_bodega",
    "entrada_mercancia",
    "insumo_bodega",
    "novedad_horario",
    "horario",
    "paquete_servicio_detalle",
    "paquete_servicio",
    "servicio",
    "categoria_servicio",
    "producto",
    "categoria_producto",
    "proveedor",
    "cliente",
    "barbero",
    "usuario",
    "rol_permiso",
    "permiso",
    "modulo",
    "rol",
    "especialidad"
  ];

  for (const table of tablesToTruncate) {
    try {
      await p.query(`TRUNCATE TABLE \`${table}\``);
    } catch (err) {
      console.warn(`Aviso al truncar tabla ${table}: ${err.message}`);
    }
  }
  console.log("✅ Tablas limpiadas exitosamente.");

  // 2. Leer archivo base db_store.json
  console.log("🌱 Insertando datos oficiales desde Backend/data/db_store.json...");
  const rawStore = fs.readFileSync("Backend/data/db_store.json", "utf8");
  const store = JSON.parse(rawStore);

  // Roles
  if (store.roles?.length) {
    for (const r of store.roles) {
      await p.query(
        "INSERT INTO rol (id_rol, nombre_rol, descripcion, estado, fecha_creacion) VALUES (?, ?, ?, ?, ?)",
        [r.id_rol, r.nombre_rol, r.descripcion || null, r.estado ?? 1, r.fecha_creacion || new Date()]
      );
    }
    console.log(`Seeded ${store.roles.length} roles`);
  }

  // Modulos
  if (store.modulos?.length) {
    for (const m of store.modulos) {
      await p.query(
        "INSERT INTO modulo (id_modulo, nombre_modulo) VALUES (?, ?)",
        [m.id_modulo, m.nombre_modulo]
      );
    }
    console.log(`Seeded ${store.modulos.length} modulos`);
  }

  // Permisos
  if (store.permisos?.length) {
    for (const pm of store.permisos) {
      await p.query(
        "INSERT INTO permiso (id_permiso, id_modulo, accion) VALUES (?, ?, ?)",
        [pm.id_permiso, pm.id_modulo, pm.accion]
      );
    }
    console.log(`Seeded ${store.permisos.length} permisos`);
  }

  // Rol_Permiso
  if (store.rol_permisos?.length) {
    for (const rp of store.rol_permisos) {
      await p.query(
        "INSERT IGNORE INTO rol_permiso (id_rol, id_permiso) VALUES (?, ?)",
        [rp.id_rol, rp.id_permiso]
      );
    }
    console.log(`Seeded ${store.rol_permisos.length} rol_permisos`);
  }

  // Usuarios
  if (store.usuarios?.length) {
    for (const u of store.usuarios) {
      const img = u.imagen_url || u.avatar_url || null;
      await p.query(
        "INSERT INTO usuario (id_usuario, nombre, apellido, documento, correo, contrasena, telefono, id_rol, estado, fecha_registro, imagen_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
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
    console.log(`Seeded ${store.usuarios.length} usuarios`);
  }

  // Barberos
  if (store.barberos?.length) {
    for (const b of store.barberos) {
      await p.query(
        "INSERT INTO barbero (id_barbero, id_usuario, especialidad, imagen_url, estado) VALUES (?, ?, ?, ?, ?)",
        [b.id_barbero, b.id_usuario, b.especialidad || null, b.imagen_url || null, b.estado ?? 1]
      );
    }
    console.log(`Seeded ${store.barberos.length} barberos`);
  }

  // Especialidades
  const especialidades = [
    [1, "Corte Clásico", "Técnicas tradicionales a tijera y máquina con acabados pulidos, limpios y peinados de salón.", 1],
    [2, "Diseño y Color", "Decoloración profesional, matices, tintes de fantasía y líneas o grecas artísticas grabadas.", 1],
    [3, "Barba Premium", "Perfilado milimétrico a navaja, ritual de toalla caliente, hidratación profunda con aceites y bálsamo.", 1],
    [4, "Corte Moderno", "Degradados de tendencia (Low, Mid, High Fade, Taper Fade), Mullet, Buzz Cut y texturizado superior.", 1],
    [5, "Barbería Completa", "Servicio integral con corte de cabello personalizado, lavado premium y perfilado de barba completo.", 1],
    [6, "Afeitado Tradicional", "Afeitado clásico al ras con espuma cremosa caliente, masaje facial calmante y bálsamo anti-irritación.", 1]
  ];
  for (const esp of especialidades) {
    await p.query(
      "INSERT INTO especialidad (id_especialidad, nombre, descripcion, estado, fecha_creacion) VALUES (?, ?, ?, ?, NOW())",
      esp
    );
  }
  console.log(`Seeded ${especialidades.length} especialidades`);

  // Clientes
  if (store.clientes?.length) {
    for (const c of store.clientes) {
      await p.query(
        "INSERT INTO cliente (id_cliente, id_usuario, nivel_fidelidad, direccion, estado) VALUES (?, ?, ?, ?, ?)",
        [c.id_cliente, c.id_usuario, c.nivel_fidelidad || "Nuevo", c.direccion || null, c.estado ?? 1]
      );
    }
    console.log(`Seeded ${store.clientes.length} clientes`);
  }

  // Categoria Servicios
  if (store.categoria_servicios?.length) {
    for (const cs of store.categoria_servicios) {
      await p.query(
        "INSERT INTO categoria_servicio (id_categoria_servicio, nombre, estado) VALUES (?, ?, ?)",
        [cs.id_categoria_servicio, cs.nombre, cs.estado ?? 1]
      );
    }
    console.log(`Seeded ${store.categoria_servicios.length} categoria_servicios`);
  }

  // Servicios
  if (store.servicios?.length) {
    for (const s of store.servicios) {
      await p.query(
        "INSERT INTO servicio (id_servicio, nombre, id_categoria_servicio, precio, duracion_minutos, imagen_url, estado) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [s.id_servicio, s.nombre, s.id_categoria_servicio, s.precio, s.duracion_minutos, s.imagen_url || null, s.estado ?? 1]
      );
    }
    console.log(`Seeded ${store.servicios.length} servicios`);
  }

  // Paquetes y detalles
  if (store.paquete_servicios?.length) {
    for (const pq of store.paquete_servicios) {
      await p.query(
        "INSERT INTO paquete_servicio (id_paquete, nombre, descuento_porcentaje, estado) VALUES (?, ?, ?, ?)",
        [pq.id_paquete, pq.nombre, pq.descuento_porcentaje || 0, pq.estado ?? 1]
      );
    }
  }
  if (store.paquete_servicio_detalles?.length) {
    for (const pqd of store.paquete_servicio_detalles) {
      await p.query(
        "INSERT INTO paquete_servicio_detalle (id_paquete_detalle, id_paquete, id_servicio) VALUES (?, ?, ?)",
        [pqd.id_paquete_detalle, pqd.id_paquete, pqd.id_servicio]
      );
    }
    console.log(`Seeded ${store.paquete_servicios.length} paquete_servicios`);
  }

  // Categoria Productos
  if (store.categoria_productos?.length) {
    for (const cp of store.categoria_productos) {
      await p.query(
        "INSERT INTO categoria_producto (id_categoria_producto, nombre, estado) VALUES (?, ?, ?)",
        [cp.id_categoria_producto, cp.nombre, cp.estado ?? 1]
      );
    }
    console.log(`Seeded ${store.categoria_productos.length} categoria_productos`);
  }

  // Productos
  if (store.productos?.length) {
    for (const pr of store.productos) {
      await p.query(
        "INSERT INTO producto (id_producto, nombre, id_categoria_producto, precio, stock, imagen_url, estado) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [pr.id_producto, pr.nombre, pr.id_categoria_producto, pr.precio, pr.stock, pr.imagen_url || null, pr.estado ?? 1]
      );
    }
    console.log(`Seeded ${store.productos.length} productos`);
  }

  // Proveedores
  if (store.proveedores?.length) {
    for (const pv of store.proveedores) {
      await p.query(
        "INSERT INTO proveedor (id_proveedor, nombre, nit, telefono, correo, direccion, estado) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [pv.id_proveedor, pv.nombre, pv.nit || null, pv.telefono || null, pv.correo || null, pv.direccion || null, pv.estado ?? 1]
      );
    }
    console.log(`Seeded ${store.proveedores.length} proveedores`);
  }

  // Horarios
  if (store.horarios?.length) {
    for (const h of store.horarios) {
      await p.query(
        "INSERT INTO horario (id_horario, id_barbero, dia_semana, hora_inicio, hora_fin, estado) VALUES (?, ?, ?, ?, ?, ?)",
        [h.id_horario, h.id_barbero, h.dia_semana, h.hora_inicio, h.hora_fin, h.estado ?? 1]
      );
    }
    console.log(`Seeded ${store.horarios.length} horarios`);
  }

  // Novedades
  if (store.novedades?.length) {
    for (const n of store.novedades) {
      await p.query(
        "INSERT INTO novedad_horario (id_novedad, id_barbero, tipo, fecha, descripcion, estado, fecha_registro) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [n.id_novedad, n.id_barbero, n.tipo, n.fecha, n.descripcion || null, n.estado, n.fecha_registro || new Date()]
      );
    }
    console.log(`Seeded ${store.novedades.length} novedades`);
  }

  // Citas y detalles
  if (store.citas?.length) {
    for (const ci of store.citas) {
      await p.query(
        "INSERT INTO cita (id_cita, id_cliente, id_barbero, fecha, hora, estado, fecha_registro) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [ci.id_cita, ci.id_cliente, ci.id_barbero, ci.fecha, ci.hora, ci.estado, ci.fecha_registro || new Date()]
      );
    }
  }
  if (store.cita_detalles?.length) {
    for (const cd of store.cita_detalles) {
      await p.query(
        "INSERT INTO cita_detalle (id_cita_detalle, id_cita, id_servicio, precio) VALUES (?, ?, ?, ?)",
        [cd.id_cita_detalle, cd.id_cita, cd.id_servicio, cd.precio]
      );
    }
    console.log(`Seeded ${store.citas.length} citas y ${store.cita_detalles.length} cita_detalles`);
  }

  // Compras y detalle_compras
  if (store.compras?.length) {
    for (const com of store.compras) {
      await p.query(
        "INSERT INTO compra (id_compra, id_proveedor, id_usuario, fecha, total, estado) VALUES (?, ?, ?, ?, ?, ?)",
        [com.id_compra, com.id_proveedor, com.id_usuario, com.fecha || new Date(), com.total, com.estado || 'Registrada']
      );
    }
  }
  if (store.detalle_compras?.length) {
    for (const dcom of store.detalle_compras) {
      await p.query(
        "INSERT INTO detalle_compra (id_detalle_compra, id_compra, id_producto, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?, ?)",
        [dcom.id_detalle_compra, dcom.id_compra, dcom.id_producto, dcom.cantidad, dcom.precio_unitario, dcom.subtotal]
      );
    }
    console.log(`Seeded ${store.compras.length} compras`);
  }

  // Ventas y venta_detalles
  if (store.ventas?.length) {
    for (const v of store.ventas) {
      await p.query(
        "INSERT INTO venta (id_venta, id_cita, id_cliente, id_usuario, fecha, total, estado) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [v.id_venta, v.id_cita || null, v.id_cliente, v.id_usuario, v.fecha || new Date(), v.total, v.estado || 'Activa']
      );
    }
  }
  if (store.venta_detalles?.length) {
    for (const vd of store.venta_detalles) {
      await p.query(
        "INSERT INTO venta_detalle (id_venta_detalle, id_venta, tipo_item, id_producto, id_servicio, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [vd.id_venta_detalle, vd.id_venta, vd.tipo_item, vd.id_producto || null, vd.id_servicio || null, vd.cantidad, vd.precio_unitario, vd.subtotal]
      );
    }
    console.log(`Seeded ${store.ventas.length} ventas`);
  }

  // Abastecimientos y detalles
  if (store.abastecimientos?.length) {
    for (const ab of store.abastecimientos) {
      await p.query(
        "INSERT INTO abastecimiento (id_abastecimiento, id_barbero, id_usuario, fecha, observaciones, total_estimado, estado) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [ab.id_abastecimiento, ab.id_barbero, ab.id_usuario, ab.fecha || new Date(), ab.observaciones || null, ab.total_estimado || 0, ab.estado || 'Registrado']
      );
    }
  }
  if (store.abastecimiento_detalles?.length) {
    for (const abd of store.abastecimiento_detalles) {
      await p.query(
        "INSERT INTO abastecimiento_detalle (id_abastecimiento_detalle, id_abastecimiento, id_producto, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?, ?)",
        [abd.id_abastecimiento_detalle, abd.id_abastecimiento, abd.id_producto, abd.cantidad, abd.precio_unitario || 0, abd.subtotal || 0]
      );
    }
    console.log(`Seeded ${store.abastecimientos.length} abastecimientos`);
  }

  // Insumos Bodega
  if (store.insumos_bodega?.length) {
    for (const ib of store.insumos_bodega) {
      await p.query(
        "INSERT INTO insumo_bodega (id_insumo, nombre, categoria, stock_actual, stock_minimo, unidad_medida, id_proveedor, costo_unitario, estado, fecha_registro) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
          ib.id_insumo,
          ib.nombre,
          ib.categoria || "General",
          ib.stock_actual ?? 0,
          ib.stock_minimo ?? 5,
          ib.unidad_medida || "Unidad",
          ib.id_proveedor || ib.proveedor_id || null,
          ib.costo_unitario ?? 0,
          ib.estado ?? 1,
          ib.fecha_registro || ib.fecha_creacion || new Date()
        ]
      );
    }
    console.log(`Seeded ${store.insumos_bodega.length} insumos_bodega`);
  }

  // Estaciones Barberos
  if (store.estaciones_barberos?.length) {
    for (const eb of store.estaciones_barberos) {
      const idBarbero = eb.id_barbero || eb.barbero_id;
      const idInsumo = eb.id_insumo || eb.insumo_id;
      const idEstacion = eb.id_estacion_insumo || eb.id_estacion_item;
      await p.query(
        "INSERT INTO estacion_barbero (id_estacion_insumo, id_barbero, id_insumo, cantidad_asignada, estado_semaforo, fecha_ultima_reposicion, fecha_cambio_estado, notas) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
          idEstacion,
          idBarbero,
          idInsumo,
          eb.cantidad_asignada ?? 1,
          eb.estado_semaforo || "VERDE",
          eb.fecha_ultima_reposicion || new Date(),
          eb.fecha_cambio_estado || new Date(),
          eb.notas || null
        ]
      );
    }
    console.log(`Seeded ${store.estaciones_barberos.length} estaciones_barberos`);
  }

  // Historial Reposiciones
  if (store.historial_reposiciones?.length) {
    for (const hr of store.historial_reposiciones) {
      const idBarbero = hr.id_barbero || hr.barbero_id;
      const idInsumo = hr.id_insumo || hr.insumo_id;
      await p.query(
        "INSERT INTO historial_reposicion (id_historial, id_barbero, id_insumo, cantidad_entregada, fecha_reposicion, dias_duracion_anterior, observaciones) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          hr.id_historial,
          idBarbero,
          idInsumo,
          hr.cantidad_entregada ?? 1,
          hr.fecha_reposicion || new Date(),
          hr.dias_duracion_anterior ?? 0,
          hr.observaciones || null
        ]
      );
    }
    console.log(`Seeded ${store.historial_reposiciones.length} historial_reposiciones`);
  }

  // Movimientos Bodega
  if (store.movimientos_bodega?.length) {
    for (const mb of store.movimientos_bodega) {
      await p.query(
        "INSERT INTO movimiento_bodega (id_movimiento, id_insumo, tipo_movimiento, cantidad, stock_anterior, stock_nuevo, observaciones, fecha_movimiento) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
          mb.id_movimiento,
          mb.id_insumo,
          mb.tipo_movimiento,
          mb.cantidad,
          mb.stock_anterior,
          mb.stock_nuevo,
          mb.observaciones || "",
          mb.fecha_movimiento || new Date()
        ]
      );
    }
    console.log(`Seeded ${store.movimientos_bodega.length} movimientos_bodega`);
  }

  // Entradas Mercancía
  if (store.entradas_mercancia?.length) {
    for (const em of store.entradas_mercancia) {
      await p.query(
        "INSERT INTO entrada_mercancia (id_entrada, id_insumo, id_proveedor, cantidad_ingresada, costo_unitario, fecha_ingreso, observaciones) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          em.id_entrada,
          em.id_insumo,
          em.id_proveedor,
          em.cantidad_ingresada,
          em.costo_unitario,
          em.fecha_ingreso || new Date(),
          em.observaciones || null
        ]
      );
    }
    console.log(`Seeded ${store.entradas_mercancia.length} entradas_mercancia`);
  }

  await p.query("SET FOREIGN_KEY_CHECKS = 1;");
  console.log("🎉 ¡BASE DE DATOS RESTAURADA CON ÉXITO A SU ESTADO ORIGINAL LIMPIO!");
  process.exit(0);
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
