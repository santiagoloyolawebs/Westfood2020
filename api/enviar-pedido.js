export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Método no permitido' });
    }

    const pedidoWeb = req.body; 

    // Tus claves reales de Fudo
// Tus claves reales de Fudo traídas desde las variables de entorno
const API_KEY = process.env.FUDO_API_KEY; 
const API_SECRET = process.env.FUDO_API_SECRET;

    try {
        // ==========================================
        // PASO 1: AUTENTICACIÓN
        // ==========================================
        const authResponse = await fetch('https://auth.fu.do/api', {
            method: 'POST',
            headers: { 
                'Accept': 'application/json',
                'Content-Type': 'application/json' 
            },
            body: JSON.stringify({
                apiKey: API_KEY,
                apiSecret: API_SECRET
            })
        });

        const authText = await authResponse.text();
        let authData;
        try { authData = JSON.parse(authText); } catch (e) { throw new Error(`RESPUESTA RARA (Auth): ${authText}`); }
        
        if (!authResponse.ok) {
            throw new Error('Error al autenticar: ' + JSON.stringify(authData));
        }
        const token = authData.token;

        // ==========================================
        // PASO 2: CREAR LA VENTA (VACÍA)
        // ==========================================
        const salePayload = {
            data: {
                type: "Sale", 
                attributes: {
                    saleType: pedidoWeb.delivery === 'Envío a domicilio' ? 'DELIVERY' : 'TAKEAWAY',
                    people: 1, // Requisito del esquema de Fudo
                    customerName: "Cliente Web",
                    comment: pedidoWeb.delivery === 'Envío a domicilio' 
                        ? `🛵 DELIVERY a: ${pedidoWeb.address} | Pago: ${pedidoWeb.payment}` 
                        : `🛍️ RETIRA POR LOCAL | Pago: ${pedidoWeb.payment}`
                },
                relationships: {} // Requisito del esquema para no dar error de llaves faltantes
            }
        };

        const saleResponse = await fetch('https://api.fu.do/v1alpha1/sales', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(salePayload)
        });

        const saleText = await saleResponse.text();
        let saleData;
        try { saleData = JSON.parse(saleText); } catch (e) { throw new Error(`RESPUESTA RARA (Venta): ${saleText}`); }

        if (!saleResponse.ok) {
            throw new Error('Fudo rechazó la creación de la venta: ' + JSON.stringify(saleData));
        }

        // Fudo nos devuelve el ID de la comanda recién abierta
        const saleId = saleData.data.id;

        // ==========================================
        // PASO 3: INYECTAR CADA PRODUCTO A LA VENTA
        // ==========================================
        for (const item of pedidoWeb.cart) {
            const itemPayload = {
                data: {
                    type: "Item",
                    attributes: {
                        quantity: Number(item.qty),
                        price: Number(item.precio)
                    },
                    relationships: {
                        // Vinculamos el item con la Venta recién creada
                        sale: { data: { id: String(saleId), type: "Sale" } },
                        // Vinculamos el item con el Producto en la base de Fudo
                        product: { data: { id: String(item.id), type: "Product" } }
                    }
                }
            };

            const itemResponse = await fetch('https://api.fu.do/v1alpha1/items', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify(itemPayload)
            });

            if (!itemResponse.ok) {
                const itemText = await itemResponse.text();
                throw new Error(`Fudo rechazó el producto ${item.nombre} (ID Fudo: ${item.id}): ${itemText}`);
            }
        }

        return res.status(200).json({ success: true, message: 'Pedido enviado a la caja con éxito', fudoId: saleId });

    } catch (error) {
        console.error("🔥 ERROR DETECTADO:", error);
        return res.status(500).json({ success: false, error: error.message });
    }
}