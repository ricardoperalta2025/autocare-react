import { capturar, expect, test } from './api-simulada.js';
import { ACEITE, CLAVE_FICTICIA, CUENTAS, ENTREGA, FILTRO, IDS, RUTAS } from './datos.js';

async function verificarAgregarEnTodoElAncho(page) {
    const tarjeta = page.getByRole('article').filter({ has: page.getByRole('heading', { name: ACEITE, exact: true }) });
    const agregar = tarjeta.getByRole('button', { name: 'Agregar ' + ACEITE + ' al carrito' });
    await expect(agregar).toBeEnabled();
    await expect(tarjeta.getByRole('link', { name: 'Ver detalle', exact: true })).toHaveCount(0);
    expect(await agregar.evaluate((boton) =>
        Math.abs(boton.offsetWidth - boton.parentElement.clientWidth))).toBeLessThanOrEqual(1);
}

test('INVITADO · explora catálogo, filtros, categorías, ofertas y detalle', async ({ page }, testInfo) => {
    await page.goto(RUTAS.catalogo);
    await expect(page.getByText('2 productos encontrados')).toBeVisible();
    await expect(page.getByText('Stock disponible: 4', { exact: true })).toBeVisible();
    const filtro = page.getByRole('article').filter({ has: page.getByRole('heading', { name: FILTRO, exact: true }) });
    await expect(filtro.getByText('Últimas unidades', { exact: true })).toBeVisible();
    await expect(filtro.getByText('Stock disponible: 1', { exact: true })).toBeVisible();
    await verificarAgregarEnTodoElAncho(page);
    await page.getByLabel('Ordenar productos').selectOption('precio-menor');
    const productos = page.getByRole('heading', { name: /Aceite de prueba|Filtro de prueba/ });
    await expect(productos).toHaveText([FILTRO, ACEITE]);
    const buscar = page.getByPlaceholder('Buscar productos por nombre, categoría o descripción...');
    await buscar.fill('Filtro');
    await expect(page.getByText(FILTRO, { exact: true })).toBeVisible();
    await expect(page.getByText(ACEITE, { exact: true })).toHaveCount(0);
    await buscar.fill('ningún resultado 123');
    await expect(page.getByText('0 productos encontrados')).toBeVisible();
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await page.getByRole('button', { name: 'TEST-Aceites' }).click();
    await expect(page.getByRole('button', { name: 'TEST-Aceites' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('1 producto encontrado')).toBeVisible();
    await capturar(page, testInfo, 'invitado-filtro-catalogo-simulado');

    const nav = page.getByRole('navigation');
    await nav.getByRole('link', { name: 'Categorías' }).click();
    await expect(page.getByRole('heading', { name: 'TEST-Aceites', level: 2 })).toBeVisible();
    await expect(page.getByText('Stock disponible: 4', { exact: true })).toBeVisible();
    await nav.getByRole('link', { name: 'Ofertas' }).click();
    await expect(page.getByText(ACEITE, { exact: true })).toBeVisible();
    await expect(page.getByText('Stock disponible: 4', { exact: true })).toBeVisible();
    await expect(page.getByText(FILTRO, { exact: true })).toHaveCount(0);
    await page.getByRole('link', { name: ACEITE, exact: true }).click();
    await expect(page.getByRole('heading', { name: ACEITE })).toBeVisible();
    await expect(page.getByText('Aceite sintético para motor')).toBeVisible();
});

test('INVITADO · pagina 50 productos y carga las imágenes del catálogo y su respaldo', async ({ page, api }) => {
    const archivos = ['aceites-lubricantes', 'filtros', 'frenos', 'encendido-electricidad',
        'iluminacion', 'refrigeracion', 'suspension-direccion', 'limpieza-cuidado'];
    const [base] = api.productos;
    const productos = Array.from({ length: 50 }, (_, indice) => ({
        ...base,
        id: String(100 + indice).padStart(24, '0'),
        nombre: `Repuesto demo ${indice + 1}`,
        imagen: `/images/catalogo-ev3/${archivos[indice % archivos.length]}.webp`
    }));
    const agotado = productos[9];
    agotado.stock = 0;
    agotado.imagen = '/images/catalogo-ev3/no-existe.webp';
    api.productos = productos;

    await page.goto(RUTAS.catalogo);
    await expect(page.getByText('Mostrando 1–9 de 50 productos')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explorar productos' }).filter({ has: page.locator('.bi-arrow-down') })).toBeVisible();
    const imagenes = page.locator('main img');
    await expect(imagenes).toHaveCount(9);
    await imagenes.evaluateAll((elementos) => Promise.all(elementos.map((imagen) => imagen.decode())));
    await expect(imagenes.first()).toHaveAttribute('src', productos[0].imagen);
    const primeraTarjeta = page.locator('.card').filter({ has: page.getByRole('img', { name: productos[0].nombre, exact: true }) });
    await primeraTarjeta.getByRole('link', { name: 'Ver imagen y detalle de ' + productos[0].nombre, exact: true }).click();
    const imagenDetalleValida = page.getByRole('img', { name: productos[0].nombre, exact: true });
    await expect(imagenDetalleValida).toHaveAttribute('src', productos[0].imagen);
    expect(await imagenDetalleValida.evaluate((imagen) => imagen.decode().then(() => imagen.naturalWidth))).toBeGreaterThan(0);
    await page.getByRole('link', { name: 'Volver', exact: true }).click();

    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Mostrando 10–18 de 50 productos')).toBeVisible();
    await expect(page.locator('.tienda-portada')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Catálogo de productos' })).toBeInViewport();
    const imagenAgotado = page.getByRole('img', { name: agotado.nombre, exact: true });
    await expect(imagenAgotado).toHaveAttribute('src', '/images/producto-sin-imagen.webp');
    await expect.poll(() => imagenAgotado.evaluate((imagen) => imagen.naturalWidth)).toBeGreaterThan(0);
    const tarjeta = page.locator('.card').filter({ has: imagenAgotado });
    await expect(tarjeta.getByText('Agotado', { exact: true })).toBeVisible();
    await expect(tarjeta.getByText('Stock disponible: 0', { exact: true })).toBeVisible();
    await expect(tarjeta.getByRole('button', { name: /al carrito/ })).toBeDisabled();
    await tarjeta.getByRole('link', { name: agotado.nombre, exact: true }).click();
    await expect(page.getByRole('heading', { name: agotado.nombre })).toBeVisible();
    await expect(page.getByText('Stock disponible: 0', { exact: true })).toBeVisible();
    await expect(imagenAgotado).toHaveAttribute('src', '/images/producto-sin-imagen.webp');
    await expect.poll(() => imagenAgotado.evaluate((imagen) => imagen.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled();

    await page.goBack();
    await expect(page.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Página 6' }).click();
    await expect(page.getByText('Mostrando 46–50 de 50 productos')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
    await expect(imagenes).toHaveCount(5);
});

test('INVITADO · abre una foto por SKU y pasa al respaldo de categoría si falla', async ({ page, api }) => {
    const [producto] = api.productos;
    producto.codigo = 'EV3-FRE-001';
    producto.imagen = '/images/catalogo-ev3/frenos.webp';
    const foto = '/images/catalogo-ev3/productos/pastillas-freno.webp';
    const imagen = page.getByRole('img', { name: producto.nombre, exact: true });

    await page.goto(RUTAS.catalogo);
    await expect(imagen).toHaveAttribute('src', foto);
    expect(await imagen.evaluate((elemento) => elemento.decode().then(() => elemento.naturalWidth))).toBeGreaterThan(0);
    await page.getByRole('link', { name: 'Ofertas' }).click();
    await expect(imagen).toHaveAttribute('src', foto);
    await page.getByRole('link', { name: 'Ver imagen y detalle de ' + producto.nombre, exact: true }).click();
    await expect(page.getByText('Imagen referencial', { exact: true })).toBeVisible();

    await page.route('**' + foto, (ruta) => ruta.fulfill({ status: 404, body: 'Imagen no encontrada' }));
    // Recarga el documento para que la foto ya decodificada no se reutilice en el navegador.
    await page.reload();
    await expect(imagen).toHaveAttribute('src', producto.imagen);
    expect(await imagen.evaluate((elemento) => elemento.decode().then(() => elemento.naturalWidth))).toBeGreaterThan(0);
    await page.route('**' + producto.imagen, (ruta) => ruta.fulfill({ status: 404, body: 'Imagen no encontrada' }));
    await page.reload();
    await expect(imagen).toHaveAttribute('src', '/images/producto-sin-imagen.webp');
    expect(await imagen.evaluate((elemento) => elemento.decode().then(() => elemento.naturalWidth))).toBeGreaterThan(0);
});

test('INVITADO · usa el menú móvil y agrega varias unidades sin mover el inventario', async ({ page, api }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(RUTAS.catalogo);
    const nav = page.getByRole('navigation', { name: 'Navegación principal' });
    const menu = nav.getByRole('button', { name: 'Abrir navegación' });
    await expect(nav.getByRole('link', { name: 'Categorías' })).toHaveCount(0);
    await menu.click();
    await expect(nav.getByRole('link', { name: 'Categorías' })).toBeVisible();
    await nav.getByRole('link', { name: 'Productos', exact: true }).click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await verificarAgregarEnTodoElAncho(page);
    await page.getByRole('link', { name: 'Ver imagen y detalle de ' + ACEITE, exact: true }).click();
    await expect(page.getByRole('heading', { name: ACEITE })).toBeVisible();
    const cantidad = page.getByRole('spinbutton', { name: 'Cantidad' });
    await expect(page.getByText('Stock disponible: 4', { exact: true })).toBeVisible();
    await cantidad.fill('5');
    await expect(page.getByRole('alert')).toContainText('No puedes agregar más unidades');
    await expect(cantidad).toHaveValue('1');
    await page.getByRole('button', { name: 'Aumentar cantidad de ' + ACEITE }).click();
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    const aviso = page.getByRole('status').filter({ hasText: 'Agregado al carrito' });
    await expect(aviso).toContainText(ACEITE + ' × 2');
    await expect(cantidad).toHaveAttribute('max', '2');
    await expect(page.getByText('Stock disponible: 4', { exact: true })).toBeVisible();
    await aviso.getByRole('link', { name: 'Ver carrito' }).click();
    await expect(page.getByText('Cantidad total: 2')).toBeVisible();
    const sumar = page.getByRole('button', { name: 'Aumentar cantidad de ' + ACEITE });
    await sumar.click();
    await sumar.click();
    await sumar.click();
    await expect(page.getByRole('alert')).toContainText('límite de unidades');
    await expect(page.getByRole('spinbutton')).toHaveValue('4');
    expect(api.productos.find((producto) => producto.id === IDS.aceite).stock).toBe(4);
    expect(api.compras).toHaveLength(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await capturar(page, testInfo, 'carrito-movil-simulado');
    await page.getByRole('link', { name: 'Seguir comprando', exact: true }).click();
    await page.getByRole('button', { name: 'Agregar ' + ACEITE + ' al carrito' }).click();
    await expect(page.getByRole('alert')).toContainText('todas las unidades disponibles');
    await expect(page.getByText('Agregado al carrito', { exact: true })).toHaveCount(0);
});

test('INVITADO · arma un carrito y debe iniciar sesión para comprar', async ({ page, api }) => {
    await page.goto(RUTAS.catalogo);
    await page.getByRole('button', { name: 'Agregar ' + ACEITE + ' al carrito' }).click();
    await page.getByRole('link', { name: 'Carrito', exact: true }).click();
    await expect(page.getByText('Cantidad total: 1')).toBeVisible();
    await page.getByRole('link', { name: 'Continuar al checkout' }).click();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    expect(api.compras).toHaveLength(0);
    await page.goto(RUTAS.admin);
    await expect(page).toHaveURL(new RegExp(RUTAS.login + '$'));

    await page.getByLabel('Correo electrónico').fill(CUENTAS.CLIENTE.correo);
    await page.getByLabel('Contraseña', { exact: true }).fill(CLAVE_FICTICIA);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('alert')).toContainText('Tu rol no tiene permiso');
    await page.getByRole('link', { name: 'Carrito', exact: true }).click();
    await page.getByRole('button', { name: 'Revisar importación del carrito sin sesión' }).click();
    await page.getByRole('button', { name: 'Confirmar importación' }).click();
    await expect(page.getByText('Cantidad total: 1')).toBeVisible();
});

test('INVITADO · se registra y edita nombre y apellido por separado', async ({ page }) => {
    await page.goto(RUTAS.registro);
    await page.getByLabel('Nombre', { exact: true }).fill('Paula');
    await page.getByLabel('Apellido', { exact: true }).fill('Demo');
    await page.getByLabel('Correo electrónico').fill('paula@example.test');
    await page.getByLabel('Contraseña', { exact: true }).fill(CLAVE_FICTICIA);
    await page.getByLabel('Confirmar contraseña').fill('ClaveDistinta123');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByText(/contraseñas no coinciden/i)).toBeVisible();
    await page.getByLabel('Confirmar contraseña').fill(CLAVE_FICTICIA);
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByText(/Cuenta creada/)).toBeVisible();

    await page.getByLabel('Correo electrónico').fill('paula@example.test');
    await page.getByLabel('Contraseña', { exact: true }).fill(CLAVE_FICTICIA);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    const navegacion = page.getByRole('navigation', { name: 'Navegación principal' });
    await navegacion.getByRole('link', { name: 'Paula Demo', exact: true }).click();
    const nombre = page.getByLabel('Nombre', { exact: true });
    const apellido = page.getByLabel('Apellido', { exact: true });
    await expect(nombre).toHaveValue('Paula');
    await expect(apellido).toHaveValue('Demo');

    await apellido.fill('Fuentes');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(navegacion.getByRole('link', { name: 'Paula Fuentes', exact: true })).toBeVisible();
    await page.reload();
    await expect(nombre).toHaveValue('Paula');
    await expect(apellido).toHaveValue('Fuentes');

    await navegacion.getByRole('link', { name: 'Productos', exact: true }).click();
    await page.getByRole('button', { name: 'Agregar ' + ACEITE + ' al carrito' }).click();
    await navegacion.getByRole('link', { name: 'Carrito', exact: true }).click();
    await page.getByRole('link', { name: 'Continuar al checkout' }).click();
    await expect(page.getByLabel('Nombre completo')).toHaveValue('Paula Fuentes');
});

test('INVITADO · compra local con rechazo simulado y acceso a boleta de invitado', async ({ page, api }, testInfo) => {
    await page.goto('/');
    const destacado = page.getByRole('article').filter({
        has: page.getByRole('heading', { name: 'Aceite Sintético 5W-30', exact: true })
    });
    await expect(destacado.getByText('Stock disponible: 24', { exact: true })).toBeVisible();
    const inicio = page.getByPlaceholder('Busca repuestos, aceites, accesorios...');
    await inicio.fill('Aceite Sintético');
    await inicio.press('Enter');
    await expect(page.getByText('Aceite Sintético 5W-30', { exact: true })).toBeVisible();
    await expect(page.getByText('Kit Detailing Básico', { exact: true })).toHaveCount(0);
    await page.getByRole('link', { name: 'Aceite Sintético 5W-30', exact: true }).click();
    await page.getByRole('button', { name: /agregar al carrito/i }).click();
    await page.getByRole('navigation').locator('a[href="/carrito"]').click();
    await page.getByRole('link', { name: 'Continuar al checkout' }).click();
    await page.getByLabel('Nombre completo').fill(ENTREGA.nombre);
    await page.getByLabel('Correo electrónico').fill(ENTREGA.correo);
    await page.getByLabel('Teléfono').fill(ENTREGA.telefono);
    await page.getByLabel('Comuna').fill(ENTREGA.comuna);
    await page.getByLabel('Dirección de entrega').fill(ENTREGA.direccion);
    await page.getByLabel('Método de entrega').selectOption(ENTREGA.tipo);
    await page.getByRole('button', { name: 'Continuar al pago' }).click();

    await page.getByRole('radio', { name: 'Tarjeta de crédito' }).check();
    await page.getByRole('button', { name: 'Pagar' }).click();
    await expect(page.getByText('Pago rechazado', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Volver a intentar el pago' }).click();
    await page.getByRole('radio', { name: 'Tarjeta de débito' }).check();
    await page.getByRole('button', { name: 'Pagar' }).click();
    await expect(page.getByRole('heading', { name: 'Compra realizada con éxito' })).toBeVisible();
    await page.getByRole('link', { name: 'Ver boleta' }).click();
    await expect(page.getByRole('heading', { name: 'Boleta AutoCarePro' })).toBeVisible();
    await capturar(page, testInfo, 'invitado-boleta-local');
    expect(api.compras).toHaveLength(0);
});

test('INVITADO · consulta el artículo y la información de la tienda', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Navegación principal' });
    await nav.getByRole('link', { name: 'Nosotros' }).click();
    await expect(page.getByRole('heading', { name: 'Sobre Nosotros' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Misión' })).toBeVisible();
    await nav.getByRole('link', { name: 'Blog', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Blog AutoCarePro' })).toBeVisible();
    const tarjeta = page.getByRole('article').first();
    const titulo = '5 consejos para cuidar tu vehículo';
    for (const nombre of [titulo, 'Abrir artículo: ' + titulo, 'Leer más']) {
        await tarjeta.getByRole('link', { name: nombre, exact: true }).click();
        await expect(page.getByRole('heading', { name: titulo, level: 1 })).toBeVisible();
        await expect(page).toHaveURL(/\/blog\/1$/);
        await page.getByRole('link', { name: 'Volver al blog' }).click();
    }
    await page.getByRole('contentinfo').getByRole('link', { name: 'Nosotros' }).click();
    await expect(page.getByRole('heading', { name: 'Sobre Nosotros' })).toBeVisible();
});

test('INVITADO · navega al blog desde el menú móvil y recarga las tres páginas', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/nosotros');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Sobre Nosotros' })).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Navegación principal' });
    const menu = nav.getByRole('button', { name: 'Abrir navegación' });
    await menu.click();
    await expect(nav.getByRole('link', { name: 'Nosotros' })).toBeVisible();
    await nav.getByRole('link', { name: 'Blog', exact: true }).click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await page.reload();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.getByRole('heading', { name: 'Blog AutoCarePro' })).toBeVisible();
    await page.getByRole('article').last().getByRole('link', { name: 'Leer más' }).click();
    await page.reload();
    await expect(page).toHaveURL(/\/blog\/2$/);
    await expect(page.getByRole('heading', { name: '¿Por qué es importante cambiar el aceite?' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver al blog' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
