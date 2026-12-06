
import { useEffect, useMemo, useState } from "react";

function ProductSection({ products, onAddToCart }) {
  const [category, setCategory] = useState("Todo");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [sort, setSort] = useState("featured");
  const [selectedVariants, setSelectedVariants] = useState({});

  const categories = [
    "Todo",
    ...new Set(products.map((product) => product.category)),
    "Ofertas",
  ];

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      if (category === "Todo") return true;
      if (category === "Ofertas") return Boolean(product.oldPrice);
      return product.category === category;
    });

    if (sort === "ascending") {
      result = [...result].sort((a, b) => a.price - b.price);
    }

    if (sort === "descending") {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [products, category, sort]);

  const getColorInfo = (color) => {
    const colorNames = {
      "#0b0b0b": "Negro",
      "#7f1d1d": "Rojo oscuro",
      "#2563eb": "Azul",
      "#1b1b1b": "Negro",
      "#c9a24b": "Dorado",
      "#6b7280": "Gris",
      "#111827": "Negro",
      "#ec4899": "Rosa",
      "#10b981": "Verde",
      "#f97316": "Naranja",
      "#a855f7": "Morado",
      "#a78bfa": "Lavanda",
      "#f5f5f2": "Blanco",
    };

    if (typeof color === "object") {
      return {
        name: color.name,
        value: color.hex || color.value || color.name,
      };
    }

    const normalizedColor = color.toLowerCase();

    return {
      name: colorNames[normalizedColor] || color,
      value: color,
    };
  };

  const updateVariant = (productId, field, value) => {
    setSelectedVariants((current) => ({
      ...current,
      [productId]: {
        ...current[productId],
        [field]: value,
      },
    }));
  };

  const handleAddToCart = (product) => {
    const variant = selectedVariants[product.id] || {};

    const selectedSize =
      variant.size ||
      (product.sizes?.length === 0 ? "Única" : "");

    if (!variant.color || !selectedSize) {
      return;
    }

    onAddToCart({
      ...product,
      selectedSize,
      selectedColor: variant.color,
    });
  };

  useEffect(() => {
    if (!selectedProduct) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedProduct(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedProduct]);

  return (
    <section className="product-section" id="tienda">
      <div className="section-heading">
        <div>
          <span className="eyebrow">DESCUBRE CHIREY</span>
          <h2>
            LO MÁS <span>NUEVO</span>
          </h2>
        </div>

        <select
          aria-label="Ordenar productos"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
        >
          <option value="featured">Destacados</option>
          <option value="ascending">Precio: menor a mayor</option>
          <option value="descending">Precio: mayor a menor</option>
        </select>
      </div>

      <div className="category-list">
        {categories.map((item) => (
          <button
            key={item}
            className={category === item ? "category active" : "category"}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="product-grid">
        {filteredProducts.map((product) => {
          const variant = selectedVariants[product.id] || {};
          const colors = product.colors || [];
          const sizes = product.sizes || [];

          const availableSizes = sizes.length > 0 ? sizes : ["Única"];

          const selectedSize =
            variant.size || (sizes.length === 0 ? "Única" : "");

          const isValid = Boolean(variant.color) && Boolean(selectedSize);

          return (
            <article className="product-card" key={product.id}>
              <div className="product-visual">
                {product.tag && (
                  <span className="product-tag">{product.tag}</span>
                )}

                <span className="product-symbol" aria-hidden="true">
                  {product.type === "cap" ? "◒" : "✳"}
                </span>

                {product.image && (
                  <img
                    className="product-image"
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                )}
              </div>

              <div className="product-info">
                <small>{product.category}</small>
                <h3>{product.name}</h3>

                <div className="product-price">
                  ${Number(product.price).toFixed(2)}
                  {product.oldPrice && (
                    <del>${Number(product.oldPrice).toFixed(2)}</del>
                  )}
                </div>

                <div className="product-variants">
                  <div className="variant-group">
                    <span className="variant-label">
                      Color: {variant.color || "Seleccionar"}
                    </span>

                    <div className="color-options">
                      {colors.map((color) => {
                        const colorInfo = getColorInfo(color);
                        const isSelected = variant.color === colorInfo.name;

                        return (
                          <button
                            key={colorInfo.name}
                            type="button"
                            className={`color-option ${
                              isSelected ? "selected" : ""
                            }`}
                            style={{
                              "--swatch-color": colorInfo.value,
                            }}
                            title={colorInfo.name}
                            aria-label={`Seleccionar color ${colorInfo.name}`}
                            aria-pressed={isSelected}
                            onClick={() =>
                              updateVariant(
                                product.id,
                                "color",
                                colorInfo.name
                              )
                            }
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="variant-group">
                    <span className="variant-label">
                      Talla: {selectedSize || "Seleccionar"}
                    </span>

                    <div className="size-options">
                      {availableSizes.map((size) => (
                        <button
                          key={size}
                          type="button"
                          className={`size-option ${
                            selectedSize === size ? "selected" : ""
                          }`}
                          aria-pressed={variant.size === size}
                          onClick={() =>
                            updateVariant(product.id, "size", size)
                          }
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="view-details-button"
                  onClick={() => setSelectedProduct(product)}
                >
                  VER DETALLE
                </button>

                <button
                  className="add-to-cart-button"
                  disabled={!isValid}
                  onClick={() => handleAddToCart(product)}
                >
                  AGREGAR AL CARRITO
                </button>

                {!isValid && (
                  <p className="variant-hint">
                    Selecciona un color y una talla.
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {selectedProduct &&
        (() => {
          const product = selectedProduct;
          const variant = selectedVariants[product.id] || {};
          const colors = product.colors || [];
          const sizes = product.sizes?.length
            ? product.sizes
            : ["Única"];

          const selectedSize =
            variant.size || (product.sizes?.length ? "" : "Única");

          const isValid = Boolean(variant.color) && Boolean(selectedSize);

          return (
            <div
              className="product-detail-overlay"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setSelectedProduct(null);
                }
              }}
            >
              <div
                className="product-detail-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="product-detail-title"
              >
                <button
                  type="button"
                  className="product-detail-close"
                  onClick={() => setSelectedProduct(null)}
                  aria-label="Cerrar detalle del producto"
                >
                  ×
                </button>

                <div className="product-detail-image">
                  {product.image ? (
                    <img src={product.image} alt={product.name} />
                  ) : (
                    <span className="product-symbol" aria-hidden="true">
                      {product.type === "cap" ? "◒" : "✳"}
                    </span>
                  )}

                  {product.tag && (
                    <span className="product-tag">{product.tag}</span>
                  )}
                </div>

                <div className="product-detail-content">
                  <small className="product-detail-category">
                    {product.category}
                  </small>

                  <h2 id="product-detail-title">{product.name}</h2>

                  <div className="product-price product-detail-price">
                    ${Number(product.price).toFixed(2)}

                    {product.oldPrice && (
                      <del>${Number(product.oldPrice).toFixed(2)}</del>
                    )}
                  </div>

                  <p className="product-detail-description">
                    {product.description?.trim() ||
                      "Descubre este producto de CHIREY. Selecciona el color y la talla que prefieras para agregarlo a tu carrito."}
                  </p>

                  <div className="product-variants">
                    <div className="variant-group">
                      <span className="variant-label">
                        Color: {variant.color || "Seleccionar"}
                      </span>

                      <div className="color-options">
                        {colors.map((color) => {
                          const colorInfo = getColorInfo(color);
                          const isSelected = variant.color === colorInfo.name;

                          return (
                            <button
                              key={colorInfo.name}
                              type="button"
                              className={`color-option ${
                                isSelected ? "selected" : ""
                              }`}
                              style={{
                                "--swatch-color": colorInfo.value,
                              }}
                              title={colorInfo.name}
                              aria-label={`Seleccionar color ${colorInfo.name}`}
                              aria-pressed={isSelected}
                              onClick={() =>
                                updateVariant(
                                  product.id,
                                  "color",
                                  colorInfo.name
                                )
                              }
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="variant-group">
                      <span className="variant-label">
                        Talla: {selectedSize || "Seleccionar"}
                      </span>

                      <div className="size-options">
                        {sizes.map((size) => (
                          <button
                            key={size}
                            type="button"
                            className={`size-option ${
                              selectedSize === size ? "selected" : ""
                            }`}
                            aria-pressed={selectedSize === size}
                            onClick={() =>
                              updateVariant(product.id, "size", size)
                            }
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="add-to-cart-button"
                    disabled={!isValid}
                    onClick={() => {
                      handleAddToCart(product);
                      setSelectedProduct(null);
                    }}
                  >
                    AGREGAR AL CARRITO
                  </button>

                  {!isValid && (
                    <p className="variant-hint">
                      Selecciona un color y una talla.
                    </p>
                  )}

                  <p className="product-detail-note">
                    Tu pedido se podrá confirmar mediante WhatsApp.
                  </p>
                </div>
              </div>
            </div>
          );
        })()}
    </section>
  );
}

export default ProductSection;
