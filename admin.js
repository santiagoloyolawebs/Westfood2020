async function loadOrders() {
    // Usamos supabaseClient para buscar los pedidos
    const { data, error } = await supabaseClient
        .from('pedidos')
        .select('*')
        .eq('estado', 'pendiente')
        .order('created_at', { ascending: false });

    if (error) console.error('Error:', error);
    renderOrders(data);
}

function renderOrders(orders) {
    const container = document.getElementById('orders-list');
    if (!orders || orders.length === 0) {
        container.innerHTML = '<p>No hay pedidos pendientes por ahora.</p>';
        return;
    }

    container.innerHTML = orders.map(order => `
        <div class="order-card" id="order-${order.id}">
            <div class="order-info">
                <h3># ${order.id.slice(0, 5)} - ${order.cliente_nombre || 'Cliente Web'}</h3>
                <p>📍 ${order.cliente_direccion || 'Retira por local'}</p>
                <p>💰 $${order.total.toLocaleString('es-AR')} | 💳 ${order.metodo_pago}</p>
                <ul style="font-size: 0.9rem; color: #aaa;">
                    ${order.carrito.map(i => `<li>${i.qty}x ${i.nombre}</li>`).join('')}
                </ul>
            </div>
            <div class="order-actions">
                <button class="btn-accept" onclick="confirmarPedido('${order.id}')">Confirmar y Enviar a Fudo</button>
                <button class="btn-reject" onclick="rechazarPedido('${order.id}')">Rechazar</button>
            </div>
        </div>
    `).join('');
}

// Escuchar pedidos nuevos en vivo
supabaseClient
    .channel('pedidos')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pedidos' }, (payload) => {
        console.log('¡Nuevo pedido recibido!', payload.new);
        new Audio('https://assets.mixkit.co/sfx/preview/mixkit-software-interface-start-2574.mp3').play();
        loadOrders();
    })
    .subscribe();

async function confirmarPedido(orderId) {
    const { data: order } = await supabaseClient.from('pedidos').select('*').eq('id', orderId).single();

    try {
        const res = await fetch('/api/enviar-pedido', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cart: order.carrito,
                address: order.cliente_direccion,
                payment: order.metodo_pago,
                delivery: order.metodo_envio
            })
        });

        if (res.ok) {
            await supabaseClient.from('pedidos').update({ estado: 'aceptado' }).eq('id', orderId);
            document.getElementById(`order-${orderId}`).remove();
            alert("Pedido enviado a Fudo con éxito.");
        } else {
            alert("Fudo rechazó la conexión. Revisá la consola.");
        }
    } catch (err) {
        alert("Error al conectar con Fudo.");
    }
}

async function rechazarPedido(orderId) {
    if (confirm("¿Estás seguro de rechazar este pedido?")) {
        await supabaseClient.from('pedidos').update({ estado: 'rechazado' }).eq('id', orderId);
        document.getElementById(`order-${orderId}`).remove();
    }
}

// Carga inicial al abrir la página
loadOrders();