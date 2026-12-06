
import { useEffect, useState } from "react";
import { supabase } from "../../services/supabase";

const initialForm = {
  name: "",
  description: "",
  price: "",
  compare_at_price: "",
  category_id: "",
  tag: "",
  product_type: "Unisex",
  status: "draft",
};

const availableSizes = ["XS", "S", "M", "L", "XL", "XXL", "Única"];

const availableColors = [
  { name: "Negro", hex: "#171717" },
  { name: "Blanco", hex: "#FFFFFF" },
  { name: "Rojo", hex: "#E32636" },
  { name: "Azul", hex: "#2457A7" },
  { name: "Gris", hex: "#808080" },
  { name: "Verde", hex: "#27834A" },
];

const NEW_DRAFT_KEY = "chirey-product-draft-new";

const getDraftKey = (productId) =>
  productId
    ? `chirey-product-draft-${productId}`
    : NEW_DRAFT_KEY;

const readDraft = (key) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

function ProductManager({ editingProduct, onSaved, onCancelEdit }) {
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const initialDraft = readDraft(NEW_DRAFT_KEY);  


  const [form, setForm] = useState(
    initialDraft?.form ?? initialForm
  );

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [selectedSizes, setSelectedSizes] = useState(
    initialDraft?.selectedSizes ?? []
  );

  const [selectedColors, setSelectedColors] = useState(
    initialDraft?.selectedColors ?? []
  );

  const [loadingProduct, setLoadingProduct] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [existingImagePath, setExistingImagePath] = useState("");

  const resetForm = () => {
    setForm(initialForm);
    setSelectedImage(null);
    setImagePreview("");
    setSelectedSizes([]);
    setSelectedColors([]);
    setEditingId(null);
    setExistingImagePath("");

    const input = document.getElementById("product-image");
    if (input) input.value = "";
  };

  // Cargar categorías
  useEffect(() => {
    const loadCategories = async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (error) {
        setError("No se pudieron cargar las categorías: " + error.message);
      } else {
        setCategories(data ?? []);
      }

      setLoadingCategories(false);
    };

    loadCategories();
  }, []);

  useEffect(() => {
    if (loadingProduct) return;

    const draftKey = getDraftKey(editingProduct?.id);

    const draft = {
      form,
      selectedSizes,
      selectedColors,
    };

    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch (err) {
      console.error("No se pudo guardar el borrador:", err);
    }
  }, [
    form,
    selectedSizes,
    selectedColors,
    editingProduct,
    loadingProduct,
  ]);



  // Cargar información del producto seleccionado
  useEffect(() => {
    let cancelled = false;

    const loadProductForEdit = async () => {
      if (!editingProduct) {
        setEditingId(null);
        setExistingImagePath("");
        setForm(initialForm);
        setSelectedImage(null);
        setImagePreview("");
        setSelectedSizes([]);
        setSelectedColors([]);

        return;
      }

      setError("");
      setSuccess("");
      setLoadingProduct(true);
      setSaving(true);

      try {
        const [imageResult, variantsResult] = await Promise.all([
          supabase
            .from("product_images")
            .select("storage_path")
            .eq("product_id", editingProduct.id)
            .order("position", { ascending: true })
            .limit(1),

          supabase
            .from("product_variants")
            .select("color_name, color_hex, size_label")
            .eq("product_id", editingProduct.id)
            .eq("is_active", true),
        ]);

        if (imageResult.error) throw imageResult.error;
        if (variantsResult.error) throw variantsResult.error;

        if (cancelled) return;

        setEditingId(editingProduct.id);

        setForm({
          name: editingProduct.name ?? "",
          description: editingProduct.description ?? "",
          price: String(editingProduct.price ?? ""),
          compare_at_price:
            editingProduct.compare_at_price == null
              ? ""
              : String(editingProduct.compare_at_price),
          category_id: editingProduct.category_id ?? "",
          tag: editingProduct.tag ?? "",
          product_type: editingProduct.product_type ?? "Unisex",
          status: editingProduct.status ?? "draft",
        });

        const imagePath = imageResult.data?.[0]?.storage_path ?? "";
        setExistingImagePath(imagePath);

        if (imagePath) {
          const { data } = supabase.storage
            .from("product-images")
            .getPublicUrl(imagePath);

          setImagePreview(data.publicUrl);
        } else {
          setImagePreview("");
        }

        const variants = variantsResult.data ?? [];

        setSelectedSizes([
          ...new Set(variants.map((variant) => variant.size_label)),
        ]);

        setSelectedColors(
          variants.map((variant) => ({
            name: variant.color_name,
            hex:
              availableColors.find(
                (color) => color.name === variant.color_name
              )?.hex ?? variant.color_hex,
          })).filter(
            (color, index, array) =>
              array.findIndex((item) => item.name === color.name) === index
          )
        );
      } catch (err) {
        if (!cancelled) {
          console.error("Error cargando producto:", err);
          setError("No se pudo cargar el producto: " + err.message);
        }
      } finally {
        if (!cancelled) {
          setSaving(false);
          setLoadingProduct(false);
        }
      }
    };

    loadProductForEdit();

    return () => {
      cancelled = true;
    };
  }, [editingProduct]);

  // Liberar únicamente las vistas previas locales
  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const createSlug = (value) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

const toggleSize = (size) => {
  setSelectedSizes((previous) => {
    const updated = previous.includes(size)
      ? previous.filter((item) => item !== size)
      : [...previous, size];

    return availableSizes.filter((item) => updated.includes(item));
  });
};

const toggleColor = (color) => {
  setSelectedColors((previous) => {
    const exists = previous.some(
      (item) => item.name === color.name
    );

    const updated = exists
      ? previous.filter((item) => item.name !== color.name)
      : [...previous, color];

    return availableColors.filter((item) =>
      updated.some((selected) => selected.name === item.name)
    );
  });
};

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    setError("");
    setSuccess("");

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Selecciona una imagen JPG, PNG o WEBP.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen no puede superar los 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!categories.length) {
      setError("Primero debes crear al menos una categoría activa.");
      return;
    }

    if (
      (selectedSizes.length > 0 && selectedColors.length === 0) ||
      (selectedSizes.length === 0 && selectedColors.length > 0)
    ) {
      setError(
        "Para crear variantes debes seleccionar al menos un color y una talla."
      );
      return;
    }

    const price = Number(form.price);

    const compareAtPrice =
      form.compare_at_price === ""
        ? null
        : Number(form.compare_at_price);

    if (!Number.isFinite(price) || price <= 0) {
      setError("Ingresa un precio válido mayor que cero.");
      return;
    }

    if (
      compareAtPrice !== null &&
      (!Number.isFinite(compareAtPrice) || compareAtPrice <= 0)
    ) {
      setError("El precio anterior debe ser mayor que cero.");
      return;
    }

    if (!form.category_id) {
      setError("Selecciona una categoría.");
      return;
    }

    const slug = createSlug(form.name);

    if (!slug) {
      setError("El nombre del producto no es válido.");
      return;
    }

    setSaving(true);

    try {
      // 1. Preparar información del producto
      const productData = {
        name: form.name.trim(),
        slug,
        description: form.description.trim() || null,
        price,
        compare_at_price: compareAtPrice,
        category_id: form.category_id,
        tag: form.tag || null,
        product_type: form.product_type,
        status: form.status,
      };

      // 2. Crear o actualizar
      let product;

      if (editingId) {
        const { data, error: updateError } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId)
          .select("id")
          .single();

        if (updateError) throw updateError;

        product = data;
      } else {
        const { data, error: insertError } = await supabase
          .from("products")
          .insert(productData)
          .select("id")
          .single();

        if (insertError) throw insertError;

        product = data;
      }

      // 3. Subir imagen nueva si se seleccionó
      if (selectedImage) {
        const safeFileName = selectedImage.name
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9.-]/g, "-");

        const filePath =
          `${product.id}/${Date.now()}-${safeFileName}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(filePath, selectedImage, {
            contentType: selectedImage.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { error: imageRecordError } = await supabase
          .from("product_images")
          .insert({
            product_id: product.id,
            storage_path: filePath,
            alt_text: form.name.trim(),
            position: 0,
          });

        if (imageRecordError) {
          await supabase.storage
            .from("product-images")
            .remove([filePath]);

          throw imageRecordError;
        }

        // 4. Limpiar imagen anterior si estamos editando
        if (editingId && existingImagePath) {
          const { error: oldRecordError } = await supabase
            .from("product_images")
            .delete()
            .eq("product_id", product.id)
            .eq("storage_path", existingImagePath);

          if (oldRecordError) {
            console.error("Error eliminando registro anterior:", oldRecordError);
          } else {
            const { error: oldStorageError } = await supabase.storage
              .from("product-images")
              .remove([existingImagePath]);

            if (oldStorageError) {
              console.error("Error eliminando imagen anterior:", oldStorageError);
            }
          }
        }
      }

      // 5. Reemplazar variantes si estamos editando
      if (editingId) {
        const { error: deleteVariantsError } = await supabase
          .from("product_variants")
          .delete()
          .eq("product_id", product.id);

        if (deleteVariantsError) throw deleteVariantsError;
      }

      // 6. Guardar nuevas variantes
      if (selectedSizes.length > 0 && selectedColors.length > 0) {
        const variants = selectedColors.flatMap((color) =>
          selectedSizes.map((size) => ({
            product_id: product.id,
            color_name: color.name,
            color_hex: color.hex,
            size_label: size,
            is_active: true,
          }))
        );

        const { error: variantsError } = await supabase
          .from("product_variants")
          .insert(variants);

        if (variantsError) throw variantsError;
      }

      setSuccess(
        editingId
          ? "Producto actualizado correctamente."
          : selectedImage
            ? "Producto, imagen y variantes registrados correctamente."
            : "Producto y variantes registrados correctamente."
      );

      resetForm();

      if (onSaved) {
        await onSaved();
      }
    } catch (err) {
      console.error("Error guardando producto:", err);

      if (err.code === "23505") {
        setError("Ya existe un producto con ese nombre o dirección web.");
      } else {
        setError("No se pudo guardar el producto: " + err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    resetForm();
    setError("");
    setSuccess("");

    if (onCancelEdit) {
      onCancelEdit();
    }
  };

  return (
    <section className="admin-content-section" id="new-product">
      <div className="admin-section-heading">
        <div>
          <span className="admin-eyebrow">CATÁLOGO</span>
          <h2>{editingId ? "Editar producto" : "Registrar producto"}</h2>
          <p>
            {editingId
              ? "Modifica la información del producto seleccionado."
              : "Agrega nuevos productos al catálogo de CHIREY."}
          </p>
        </div>
      </div>

      {error && (
        <div className="admin-alert" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="category-success" role="status">
          {success}
        </div>
      )}

      <form className="product-form" onSubmit={handleSubmit}>
        <div className="product-form-grid">
          <div className="product-field">
            <label htmlFor="product-name">Nombre del producto *</label>
            <input
              id="product-name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Ej. Camiseta deportiva Pro"
              maxLength={120}
              required
            />
          </div>

          <div className="product-field">
            <label htmlFor="product-category">Categoría *</label>
            <select
              id="product-category"
              name="category_id"
              value={form.category_id}
              onChange={handleChange}
              required
              disabled={loadingCategories || categories.length === 0}
            >
              <option value="">
                {loadingCategories
                  ? "Cargando categorías..."
                  : "Seleccionar categoría"}
              </option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="product-field">
            <label htmlFor="product-price">Precio de venta ($) *</label>
            <input
              id="product-price"
              name="price"
              type="number"
              min="0.01"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              placeholder="29.99"
              required
            />
          </div>

          <div className="product-field">
            <label htmlFor="product-compare-price">Precio anterior ($)</label>
            <input
              id="product-compare-price"
              name="compare_at_price"
              type="number"
              min="0.01"
              step="0.01"
              value={form.compare_at_price}
              onChange={handleChange}
              placeholder="39.99"
            />
          </div>

          <div className="product-field">
            <label htmlFor="product-type">Tipo de producto</label>
            <select
              id="product-type"
              name="product_type"
              value={form.product_type}
              onChange={handleChange}
            >
              <option value="Unisex">Unisex</option>
              <option value="Hombre">Hombre</option>
              <option value="Mujer">Mujer</option>
            </select>
          </div>

          <div className="product-field">
            <label htmlFor="product-tag">Etiqueta</label>
            <select
              id="product-tag"
              name="tag"
              value={form.tag}
              onChange={handleChange}
            >
              <option value="">Sin etiqueta</option>
              <option value="Nuevo">Nuevo</option>
              <option value="Oferta">Oferta</option>
              <option value="Destacado">Destacado</option>
            </select>
          </div>

          <div className="product-field">
            <label htmlFor="product-status">Estado</label>
            <select
              id="product-status"
              name="status"
              value={form.status}
              onChange={handleChange}
            >
              <option value="draft">Borrador</option>
              <option value="active">Activo</option>
              <option value="archived">Archivado</option>
            </select>
          </div>

          <div className="product-field product-field-full">
            <label htmlFor="product-description">Descripción</label>
            <textarea
              id="product-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe las características del producto..."
              rows={4}
              maxLength={2000}
            />
          </div>

          <div className="product-field product-field-full">
            <label>Colores disponibles</label>

            <div className="variant-options">
              {availableColors.map((color) => (
                <label className="variant-option" key={color.name}>
                  <input
                    type="checkbox"
                    checked={selectedColors.some(
                      (item) => item.name === color.name
                    )}
                    onChange={() => toggleColor(color)}
                  />

                  <span
                    className="variant-color-circle"
                    style={{ backgroundColor: color.hex }}
                  />

                  {color.name}
                </label>
              ))}
            </div>
          </div>

          <div className="product-field product-field-full">
            <label>Tallas disponibles</label>

            <div className="variant-options">
              {availableSizes.map((size) => (
                <label className="variant-option variant-size" key={size}>
                  <input
                    type="checkbox"
                    checked={selectedSizes.includes(size)}
                    onChange={() => toggleSize(size)}
                  />
                  {size}
                </label>
              ))}
            </div>

            <small className="variant-help">
              Selecciona Única para productos que no utilizan tallas.
            </small>
          </div>

          <div className="variant-summary">
            <strong>
              Combinaciones seleccionadas:{" "}
              {selectedColors.length * selectedSizes.length}
            </strong>
            <span>
              {selectedColors.length} colores × {selectedSizes.length} tallas
            </span>
          </div>

          <div className="product-field product-field-full">
            <label htmlFor="product-image">
              Fotografía principal (JPG, PNG o WEBP; máximo 5 MB)
            </label>

            <input
              id="product-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
            />

            {imagePreview && (
              <div className="product-image-preview">
                <img src={imagePreview} alt="Vista previa del producto" />
                {selectedImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImage(null);
                      setImagePreview(
                        existingImagePath
                          ? supabase.storage
                              .from("product-images")
                              .getPublicUrl(existingImagePath).data.publicUrl
                          : ""
                      );

                      const input = document.getElementById("product-image");
                      if (input) input.value = "";
                    }}
                  >
                    Quitar nueva imagen
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="product-form-footer">
          <p>* Campos obligatorios</p>

          <button type="submit" disabled={saving || loadingCategories}>
            {saving
              ? "Guardando..."
              : editingId
                ? "Guardar cambios"
                : "Registrar producto"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={saving}
            >
              Cancelar edición
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export default ProductManager;
