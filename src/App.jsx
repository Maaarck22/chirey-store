
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Header from "./components/layout/Header";
import Hero from "./components/layout/Hero";
import Footer from "./components/layout/Footer";
import ProductSection from "./components/products/ProductSection";
import Cart from "./components/cart/Cart";

import Admin from "./pages/Admin";
import AdminLogin from "./pages/AdminLogin";

import { supabase } from "./services/supabase";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";

import "./styles/global.css";

const WHATSAPP_NUMBER = "593958850819";

// Orden fijo de tallas.
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "Única"];

// Orden fijo de colores.
const COLOR_ORDER = [
  "Negro",
  "Blanco",
  "Rojo",
  "Azul",
  "Gris",
  "Verde",
];

function Store() {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Consultar productos activos de Supabase.
  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select(`
            id,
            name,
            description,
            price,
            compare_at_price,
            tag,
            product_type,
            categories (
              name
            ),
            product_images (
              storage_path,
              alt_text,
              position
            ),
            product_variants (
              color_name,
              color_hex,
              size_label,
              is_active
            )
          `)
          .eq("status", "active")
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (!active) return;

        const formattedProducts = (data ?? []).map((product) => {
          // Obtener únicamente variantes activas.
          const variants = (product.product_variants ?? []).filter(
            (variant) => variant.is_active
          );

          // Obtener colores únicos.
          const colors = [
            ...new Map(
              variants.map((variant) => [
                variant.color_name,
                {
                  name: variant.color_name,
                  hex: variant.color_hex,
                },
              ])
            ).values(),
          ];

          // Ordenar colores según el orden establecido.
          colors.sort((a, b) => {
            const indexA = COLOR_ORDER.indexOf(a.name);
            const indexB = COLOR_ORDER.indexOf(b.name);

            const orderA = indexA === -1 ? Infinity : indexA;
            const orderB = indexB === -1 ? Infinity : indexB;

            return orderA - orderB;
          });

          // Obtener tallas únicas.
          const sizes = [
            ...new Set(
              variants.map((variant) => variant.size_label)
            ),
          ];

          // Ordenar tallas según el orden establecido.
          sizes.sort((a, b) => {
            const indexA = SIZE_ORDER.indexOf(a);
            const indexB = SIZE_ORDER.indexOf(b);

            const orderA = indexA === -1 ? Infinity : indexA;
            const orderB = indexB === -1 ? Infinity : indexB;

            return orderA - orderB;
          });

          // Ordenar imágenes por posición.
          const images = [...(product.product_images ?? [])].sort(
            (a, b) => a.position - b.position
          );

          const firstImage = images[0];

          let image = null;

          if (firstImage?.storage_path) {
            const { data: imageData } = supabase.storage
              .from("product-images")
              .getPublicUrl(firstImage.storage_path);

            image = imageData.publicUrl;
          }

          return {
            id: product.id,
            name: product.name,
            category: product.categories?.name ?? "Sin categoría",
            price: Number(product.price),
            oldPrice:
              product.compare_at_price != null
                ? Number(product.compare_at_price)
                : null,
            tag: product.tag,
            colors,
            sizes,
            type: product.product_type,
            image,
            description: product.description,
          };
        });

        setProducts(formattedProducts);
        setProductsError("");
      } catch (error) {
        console.error("Error cargando productos:", error);

        if (active) {
          setProductsError(
            "No se pudieron cargar los productos. Intenta nuevamente."
          );
        }
      } finally {
        if (active) {
          setLoadingProducts(false);
        }
      }
    };

    loadProducts();

    return () => {
      active = false;
    };
  }, []);

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const getCartItemKey = (item) =>
    `${item.id}-${item.selectedSize}-${item.selectedColor}`;

  const addToCart = (product) => {
    setCart((currentCart) => {
      const productKey = getCartItemKey(product);

      const existingProduct = currentCart.find(
        (item) => getCartItemKey(item) === productKey
      );

      if (existingProduct) {
        return currentCart.map((item) =>
          getCartItemKey(item) === productKey
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...currentCart, { ...product, quantity: 1 }];
    });

    setIsCartOpen(true);
  };

  const updateQuantity = (key, quantity) => {
    if (quantity < 1) return;

    setCart((currentCart) =>
      currentCart.map((item) =>
        getCartItemKey(item) === key
          ? { ...item, quantity }
          : item
      )
    );
  };

  const removeFromCart = (key) => {
    setCart((currentCart) =>
      currentCart.filter(
        (item) => getCartItemKey(item) !== key
      )
    );
  };

  const checkoutWhatsApp = () => {
    if (cart.length === 0) return;

    const subtotal = cart.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );

    const lines = cart.map(
      (item) =>
        `- ${item.name}\n  Talla: ${item.selectedSize}\n  Color: ${item.selectedColor}\n  Cantidad: ${item.quantity}\n  Precio: $${item.price.toFixed(2)}\n  Total: $${(item.price * item.quantity).toFixed(2)}`
    );

    const message = [
      "¡Hola CHIREY! Quiero consultar y realizar el siguiente pedido:",
      "",
      ...lines,
      "",
      `Subtotal: $${subtotal.toFixed(2)}`,
      "",
      "Quedo atento/a para confirmar disponibilidad y coordinar el envío.",
    ].join("\n");

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <Header
        cartCount={cartCount}
        onCartClick={() => setIsCartOpen(true)}
      />

      <main>
        <Hero />

        {loadingProducts ? (
          <section className="product-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">DESCUBRE CHIREY</span>
                <h2>
                  LO MÁS <span>NUEVO</span>
                </h2>
              </div>
            </div>

            <p>Cargando productos...</p>
          </section>
        ) : productsError ? (
          <section className="product-section">
            <p className="admin-alert" role="alert">
              {productsError}
            </p>
          </section>
        ) : (
          <ProductSection
            products={products}
            onAddToCart={addToCart}
          />
        )}
      </main>

      <Footer />

      <Cart
        isOpen={isCartOpen}
        cart={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={updateQuantity}
        onRemove={removeFromCart}
        onCheckout={checkoutWhatsApp}
        getCartItemKey={getCartItemKey}
      />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Store />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <Admin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/login"
            element={<AdminLogin />}
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
