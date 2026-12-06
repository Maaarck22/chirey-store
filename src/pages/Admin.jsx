import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { supabase } from "../services/supabase";
import { useAuth } from "../context/AuthContext";

import CategoryManager from "../components/admin/CategoryManager";
import ProductManager from "../components/admin/ProductManager";

function Admin() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

const loadDashboard = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    const [productsResult, categoriesResult, imagesResult] =
      await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("categories")
          .select("*")
          .order("name", { ascending: true }),

        supabase
          .from("product_images")
          .select("product_id, storage_path, position")
          .order("position", { ascending: true }),
      ]);

    if (productsResult.error) throw productsResult.error;
    if (categoriesResult.error) throw categoriesResult.error;
    if (imagesResult.error) throw imagesResult.error;

    // Obtener la primera imagen de cada producto.
    const imageByProduct = new Map();

    for (const image of imagesResult.data ?? []) {
      if (!imageByProduct.has(image.product_id)) {
        const { data } = supabase.storage
          .from("product-images")
          .getPublicUrl(image.storage_path);

        imageByProduct.set(image.product_id, data.publicUrl);
      }
    }

    // Asociar la imagen correspondiente a cada producto.
    const productsWithImages = (productsResult.data ?? []).map(
      (product) => ({
        ...product,
        imageUrl: imageByProduct.get(product.id) || null,
      })
    );

    setProducts(productsWithImages);
    setCategories(categoriesResult.data ?? []);
  } catch (err) {
    console.error("Error cargando el dashboard:", err);
    setError("No se pudo cargar la información de Supabase.");
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadDashboard]);


const handleDeleteProduct = async (product) => {
  const confirmed = window.confirm(
    `¿Estás seguro de que deseas eliminar "${product.name}"?\n\nSe eliminarán también sus variantes e imágenes. Esta acción no se puede deshacer.`
  );

  if (!confirmed) return;

  setDeletingId(product.id);
  setError("");

  try {
    // 1. Obtener las rutas de las imágenes antes de borrar sus registros.
    const { data: images, error: imagesQueryError } = await supabase
      .from("product_images")
      .select("storage_path")
      .eq("product_id", product.id);

    if (imagesQueryError) throw imagesQueryError;

    // 2. Eliminar las variantes.
    const { error: variantsError } = await supabase
      .from("product_variants")
      .delete()
      .eq("product_id", product.id);

    if (variantsError) throw variantsError;

    // 3. Eliminar los registros de imágenes.
    const { error: imagesDeleteError } = await supabase
      .from("product_images")
      .delete()
      .eq("product_id", product.id);

    if (imagesDeleteError) throw imagesDeleteError;

    // 4. Eliminar el producto.
    const { error: productDeleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (productDeleteError) throw productDeleteError;

    // 5. Eliminar los archivos físicos de Storage.
    const imagePaths = (images ?? [])
      .map((image) => image.storage_path)
      .filter(Boolean);

    let storageWarning = "";

    if (imagePaths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("product-images")
        .remove(imagePaths);

      if (storageError) {
        console.error("Error eliminando imágenes de Storage:", storageError);
        storageWarning =
          " El producto fue eliminado, pero no se pudieron eliminar todos sus archivos de imagen.";
      }
    }

    if (editingProduct?.id === product.id) {
      setEditingProduct(null);
    }

    await loadDashboard();

    if (storageWarning) {
      setError(storageWarning);
    }
  } catch (err) {
    console.error("Error eliminando producto:", err);

    await loadDashboard();

    setError(
      "No se pudo completar la eliminación: " +
        (err.message || "Error desconocido.")
    );
  } finally {
    setDeletingId(null);
  }
};


  const handleLogout = async () => {
    try {
      await signOut();
      navigate("/admin/login", { replace: true });
    } catch (err) {
      console.error("Error cerrando sesión:", err);
      setError("No se pudo cerrar la sesión.");
    }
  };

  const activeProducts = products.filter(
    (product) => product.status === "active"
  ).length;

  const draftProducts = products.filter(
    (product) => product.status === "draft"
  ).length;

  const formatPrice = (price) =>
    `$${Number(price ?? 0).toFixed(2)}`;

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <h1>CHIREY</h1>
          <span>ADMINISTRATION</span>
        </div>

        <nav className="admin-navigation">
          <span className="admin-nav-label">GENERAL</span>

          <a href="#dashboard" className="admin-nav-item active">
            <span>▦</span>
            Dashboard
          </a>

          <a href="#products" className="admin-nav-item">
            <span>□</span>
            Productos
          </a>

          <a href="#categories" className="admin-nav-item">
            <span>◇</span>
            Categorías
          </a>
        </nav>

        <div className="admin-sidebar-bottom">
          <span>
            {profile?.display_name || profile?.role || "Administrador"}
          </span>
          <button onClick={handleLogout}>Cerrar sesión</button>
        </div>
      </aside>

      <main className="admin-main" id="dashboard">
        <header className="admin-topbar">
          <div>
            <span className="admin-eyebrow">CHIREY / ADMIN</span>
            <h2>Dashboard</h2>
          </div>

          <span className="admin-role">Administrador</span>
        </header>

        <section className="admin-welcome">
          <div>
            <h2>Bienvenido al panel de CHIREY</h2>
            <p>Administra tu catálogo y la información de tu tienda.</p>
          </div>
        </section>

        {error && (
          <div className="admin-alert" role="alert">
            {error}
          </div>
        )}

        <section className="admin-stats">
          <article className="admin-stat-card">
            <span>Total de productos</span>
            <strong>{loading ? "..." : products.length}</strong>
            <small>Registrados en Supabase</small>
          </article>

          <article className="admin-stat-card">
            <span>Productos activos</span>
            <strong>{loading ? "..." : activeProducts}</strong>
            <small>Visibles según su estado</small>
          </article>

          <article className="admin-stat-card">
            <span>Borradores</span>
            <strong>{loading ? "..." : draftProducts}</strong>
            <small>Pendientes de publicación</small>
          </article>

          <article className="admin-stat-card">
            <span>Categorías</span>
            <strong>{loading ? "..." : categories.length}</strong>
            <small>Registradas en Supabase</small>
          </article>
        </section>

        <ProductManager
          editingProduct={editingProduct}
          onSaved={async () => {
            await loadDashboard();
            setEditingProduct(null);
          }}
          onCancelEdit={() => setEditingProduct(null)}
        />

        <section className="admin-content-section" id="products">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow">CATÁLOGO</span>
              <h2>Productos</h2>
              <p>Consulta los productos registrados en tu base de datos.</p>
            </div>
          </div>

          {loading ? (
            <p className="admin-empty">Cargando productos...</p>
          ) : products.length === 0 ? (
            <div className="admin-empty">
              <h3>Tu catálogo está vacío</h3>
              <p>
                Todavía no tienes productos registrados en Supabase.
                En el siguiente paso habilitaremos su creación desde este panel.
              </p>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Imagen</th>
                    <th>Producto</th>
                    <th>Precio</th>
                    <th>Estado</th>
                    <th>Fecha de registro</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="admin-product-image"
                            loading="lazy"
                          />
                        ) : (
                          <div className="admin-product-image-placeholder">
                            Sin imagen
                          </div>
                        )}
                      </td>

                      <td>
                        <strong>{product.name}</strong>
                        <small>{product.slug}</small>
                      </td>

                      <td>{formatPrice(product.price)}</td>

                      <td>
                        <span className={`admin-status ${product.status}`}>
                          {product.status}
                        </span>
                      </td>

                      <td>
                        {new Date(product.created_at).toLocaleDateString("es-EC")}
                      </td>

                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            document
                              .getElementById("new-product")
                              ?.scrollIntoView({ behavior: "smooth" });
                          }}
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          disabled={deletingId === product.id}
                          onClick={() => handleDeleteProduct(product)}
                        >
                          {deletingId === product.id ? "Eliminando..." : "Eliminar"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <CategoryManager />
      </main>
    </div>
  );
}

export default Admin;
