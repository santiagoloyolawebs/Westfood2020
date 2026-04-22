// Tus claves reales de Fudo traídas desde las variables de entorno
const API_KEY = process.env.FUDO_API_KEY; 
const API_SECRET = process.env.FUDO_API_SECRET;

async function importarTodo() {
    try {
        // 1. AUTENTICACIÓN
        const authResponse = await fetch('https://auth.fu.do/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: API_KEY, apiSecret: API_SECRET })
        });
        const { token } = await authResponse.json();
        console.log("✅ Autenticados con éxito.");

        // 2. CATEGORÍA EXISTENTE
        const categoryId = 6;
        console.log(`📂 Usando Categoría existente ID: ${categoryId}`);

        // 3. PRODUCTOS FALTANTES (Le agregamos un código único a cada uno)
        const productos = [
            { nombre: "Burguer Cheddar y Beacon", precio: 7500, desc: "Doble medallón, mucho cheddar y panceta crocante.", codigo: "WEB-002" },
            { nombre: "Tasty Burguer", precio: 8000, desc: "Especialidad con salsa tasty y cebolla grillada.", codigo: "WEB-003" },
            { nombre: "Burguer Cuarto", precio: 7000, desc: "Cebolla picada, pepinillos y mostaza.", codigo: "WEB-004" }
        ];

        for (const p of productos) {
            const payload = {
                data: {
                    type: "Product",
                    attributes: {
                        name: p.nombre,
                        price: p.precio,
                        description: p.desc,
                        stockControl: false,
                        code: p.codigo // 👉 Le pasamos el código único para que no choque
                    },
                    relationships: {
                        productCategory: {
                            data: { id: String(categoryId), type: "ProductCategory" }
                        }
                    }
                }
            };

            const prodResponse = await fetch('https://api.fu.do/v1alpha1/products', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const responseText = await prodResponse.text();
            
            if (!prodResponse.ok) {
                console.log(`❌ Fudo rechazó "${p.nombre}". El error exacto es:`, responseText);
            } else {
                const prodData = JSON.parse(responseText);
                console.log(`🚀 Producto cargado: ${p.nombre} (ID Fudo: ${prodData.data.id})`);
            }
        }

        console.log("¡Proceso terminado!");

    } catch (error) {
        console.error("❌ Error en el código:", error);
    }
}

importarTodo();