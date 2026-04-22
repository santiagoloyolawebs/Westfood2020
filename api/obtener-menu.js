export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Método no permitido' });
    }

    // Tus credenciales de Fudo
 // Tus claves reales de Fudo traídas desde las variables de entorno
const API_KEY = process.env.FUDO_API_KEY; 
const API_SECRET = process.env.FUDO_API_SECRET;

    try {
        // 1. AUTENTICACIÓN
        const authResponse = await fetch('https://auth.fu.do/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: API_KEY, apiSecret: API_SECRET })
        });
        const { token } = await authResponse.json();

        // 2. OBTENER PRODUCTOS ACTIVOS
        const prodResponse = await fetch('https://api.fu.do/v1alpha1/products?filter[active]=eq.true', {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!prodResponse.ok) {
            throw new Error('Error al consultar los productos en Fudo');
        }
        
        const prodData = await prodResponse.json();

        // 3. FORMATEAR PARA LA PÁGINA WEB
        const itemsFormateados = prodData.data.map(p => ({
            id: Number(p.id),
            nombre: p.attributes.name,
            precio: p.attributes.price,
            descripcion: p.attributes.description || "Deliciosa especialidad de la casa.",
            imagen: p.attributes.imageUrl || "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=800&auto=format&fit=crop"
        }));

        // Envolvemos los productos en una categoría general
        const menuDinamico = [
            {
                categoria: "Nuestros Productos",
                items: itemsFormateados
            }
        ];

        return res.status(200).json(menuDinamico);

    } catch (error) {
        console.error("Error obteniendo el menú:", error);
        return res.status(500).json({ error: error.message });
    }
}