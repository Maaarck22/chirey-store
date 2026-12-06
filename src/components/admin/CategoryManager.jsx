import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../services/supabase";

function CategoryManager() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

const loadCategories = useCallback(async () => {
  setLoading(true);
  setError("");

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    setError("No se pudieron cargar las categorías: " + error.message);
  } else {
    setCategories(data ?? []);
  }

  setLoading(false);
}, []);

useEffect(() => {
  const timer = setTimeout(() => {
    loadCategories();
  }, 0);

  return () => clearTimeout(timer);
}, [loadCategories]);

  const createSlug = (value) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanName = name.trim();

    if (!cleanName) {
      setError("Ingresa el nombre de la categoría.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const slug = createSlug(cleanName);

    const duplicate = categories.find(
      (category) =>
        category.slug === slug && category.id !== editingId
    );

    if (duplicate) {
      setError("Ya existe una categoría con ese nombre.");
      setSaving(false);
      return;
    }

    const result = editingId
      ? await supabase
          .from("categories")
          .update({ name: cleanName, slug })
          .eq("id", editingId)
      : await supabase
          .from("categories")
          .insert({ name: cleanName, slug, is_active: true });

    if (result.error) {
      setError("No se pudo guardar: " + result.error.message);
    } else {
      setSuccess(
        editingId
          ? "Categoría actualizada correctamente."
          : "Categoría creada correctamente."
      );

      setName("");
      setEditingId(null);
      await loadCategories();
    }

    setSaving(false);
  };

  const handleEdit = (category) => {
    setName(category.name);
    setEditingId(category.id);
    setError("");
    setSuccess("");
  };

  const handleCancel = () => {
    setName("");
    setEditingId(null);
    setError("");
    setSuccess("");
  };

  const toggleCategory = async (category) => {
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("categories")
      .update({ is_active: !category.is_active })
      .eq("id", category.id);

    if (error) {
      setError("No se pudo actualizar el estado: " + error.message);
      return;
    }

    setSuccess("Estado de la categoría actualizado.");
    await loadCategories();
  };

  return (
    <section className="admin-section" id="categories">
      <div className="admin-section-heading">
        <div>
          <h2>Categorías</h2>
          <p>Organiza las categorías de productos de CHIREY.</p>
        </div>
      </div>

      <form className="category-form" onSubmit={handleSubmit}>
        <div className="category-form-field">
          <label htmlFor="category-name">Nombre de la categoría</label>
          <input
            id="category-name"
            type="text"
            placeholder="Ej. Camisetas"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
          />
        </div>

        <div className="category-form-actions">
          <button type="submit" disabled={saving}>
            {saving
              ? "Guardando..."
              : editingId
                ? "Guardar cambios"
                : "Crear categoría"}
          </button>

          {editingId && (
            <button
              type="button"
              className="category-cancel"
              onClick={handleCancel}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      {error && <p className="admin-alert">{error}</p>}
      {success && <p className="category-success">{success}</p>}

      <div className="category-list">
        <h3>Categorías registradas ({categories.length})</h3>

        {loading ? (
          <p>Cargando categorías...</p>
        ) : categories.length === 0 ? (
          <p className="admin-empty">
            Todavía no hay categorías. Crea la primera utilizando el
            formulario.
          </p>
        ) : (
          categories.map((category) => (
            <div className="category-item" key={category.id}>
              <div>
                <strong>{category.name}</strong>
                <span>{category.slug}</span>
                <small
                  className={
                    category.is_active
                      ? "category-status active"
                      : "category-status inactive"
                  }
                >
                  {category.is_active ? "Activa" : "Inactiva"}
                </small>
              </div>

              <div className="category-item-actions">
                <button
                  type="button"
                  className="category-edit"
                  onClick={() => handleEdit(category)}
                >
                  Editar
                </button>

                <button
                  type="button"
                  className="category-toggle"
                  onClick={() => toggleCategory(category)}
                >
                  {category.is_active ? "Desactivar" : "Activar"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default CategoryManager;
