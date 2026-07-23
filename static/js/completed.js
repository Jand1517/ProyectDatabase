// ------------------ completed.js: Ventas completadas ------------------

async function renderCompletedTransactions() {
    const tbody = document.getElementById('completed-transactions-tbody');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" class="px-6 py-8 text-center text-on-surface-variant">Cargando ventas completadas...</td></tr>';

    try {
        const completados = await window.pywebview.api.obtener_completados();

        // CALCULAR TOTAL DE VENTAS
        let totalVentas = 0;

        if (!completados || completados.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="px-6 py-8 text-center text-on-surface-variant">No hay ventas completadas hoy.</td></tr>';
            document.getElementById('total-ventas-completadas').innerText = '$0.00';
            return;
        }

        // SUMAR TODAS LAS VENTAS
        completados.forEach(c => {
            totalVentas += parseFloat(c.total) || 0;
        });

        // MOSTRAR EL TOTAL
        document.getElementById('total-ventas-completadas').innerText = `$${totalVentas.toFixed(2)}`;

        // RENDERIZAR FILAS
        tbody.innerHTML = '';

        completados.forEach(c => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-surface-variant/10 transition-colors';

            const metodo = c.metodo_pago || 'N/A';
            const metodoBadge = metodo === 'Tarjeta'
                ? '<span class="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-label-sm font-bold">Tarjeta</span>'
                : metodo === 'Efectivo'
                    ? '<span class="px-3 py-1 bg-green-100 text-green-700 rounded-full text-label-sm font-bold">Efectivo</span>'
                    : `<span class="px-3 py-1 bg-gray-100 text-gray-500 rounded-full text-label-sm font-bold">${metodo}</span>`;

            tr.innerHTML = `
                <td class="px-6 py-5 font-label-lg text-primary font-bold">${c.id_Venta}</td>
                <td class="px-6 py-5 font-body-md text-on-surface-variant">${c.hora}</td>
                <td class="px-6 py-5 font-body-md text-on-surface">${c.nombre_cliente}</td>
                <td class="px-6 py-5 font-body-md text-on-surface">${metodoBadge}</td>
                <td class="px-6 py-5 font-headline-md text-on-surface text-right font-bold">$${parseFloat(c.total).toFixed(2)}</td>
                <td class="px-6 py-5 text-center">
                    <span class="px-3 py-1 bg-primary/10 text-primary rounded-full text-label-md font-bold inline-flex items-center gap-1">
                        <span class="material-symbols-outlined text-[14px]" style="font-variation-settings: 'FILL' 1;">check_circle</span>
                        Completado
                    </span>
                </td>
            `;

            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error("Error cargando ventas completadas:", error);
        tbody.innerHTML = '<tr><td colspan="6" class="px-6 py-8 text-center text-error">Error al cargar las ventas.</td></tr>';
        document.getElementById('total-ventas-completadas').innerText = '$0.00';
    }
}
