import { useEffect, useMemo, useState, createContext, useContext } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useParams,
} from "react-router-dom";
import axios from "axios";
import "./App.css";

// Backend API URL
const API_URL = import.meta.env.VITE_API_URL;

// Cart Context
const CartContext = createContext();

function useCart() {
  return useContext(CartContext);
}

// Format price
function formatPrice(price) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(price);
}

// Convert backend product data into a common format
function formatProduct(product) {
  return {
    id: String(product.id ?? product._id ?? product.productId),
    name: product.name ?? product.title ?? "Product",
    price: Number(product.price ?? product.salePrice ?? 0),
    category:
      typeof product.category === "object"
        ? product.category?.name ?? "Other"
        : product.category ?? "Other",
    image: product.image ?? product.imageUrl ?? product.thumbnail ?? "",
    description: product.description ?? "No description available.",
  };
}

// Fetch products from backend
function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchProducts() {
      try {
        if (!API_URL) {
          throw new Error(
            "Backend API URL configure cheythittilla. .env file set cheyyanam."
          );
        }

        const response = await axios.get(
          `${API_URL.replace(/\/$/, "")}/products`
        );

        const data =
          response.data?.products ??
          response.data?.data?.products ??
          response.data?.data ??
          response.data;

        if (!Array.isArray(data)) {
          throw new Error("Backend-il ninnu valid product list labhichilla.");
        }

        if (active) {
          setProducts(data.map(formatProduct));
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Products load cheyyan kazhinjilla."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchProducts();

    return () => {
      active = false;
    };
  }, []);

  return { products, loading, error };
}

// Navbar
function Navbar() {
  const { cart } = useCart();

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        Shop<span>Nest</span>
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/products">Products</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/cart" className="cart-link">
          Cart ({cartCount})
        </Link>
      </div>
    </nav>
  );
}

// Product Card
function ProductCard({ product }) {
  const { addToCart } = useCart();

  return (
    <div className="product-card">
      <Link to={`/products/${product.id}`} className="product-image">
        {product.image ? (
          <img src={product.image} alt={product.name} />
        ) : (
          <div className="image-placeholder">No Image</div>
        )}
      </Link>

      <div className="product-info">
        <p className="product-category">{product.category}</p>

        <Link to={`/products/${product.id}`}>
          <h3>{product.name}</h3>
        </Link>

        <p className="product-price">{formatPrice(product.price)}</p>

        <button
          className="primary-button"
          onClick={() => addToCart(product)}
        >
          Add to Cart
        </button>
      </div>
    </div>
  );
}

// Product Grid
function ProductGrid({ products, loading, error }) {
  if (loading) {
    return <div className="message">Loading products...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (products.length === 0) {
    return <div className="message">No products found.</div>;
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

// Category Filter
function CategoryFilter({ products, selectedCategory, setSelectedCategory }) {
  const categories = [
    ...new Set(products.map((product) => product.category)),
  ];

  return (
    <div className="category-filters">
      <button
        className={selectedCategory === "All" ? "active" : ""}
        onClick={() => setSelectedCategory("All")}
      >
        All
      </button>

      {categories.map((category) => (
        <button
          key={category}
          className={selectedCategory === category ? "active" : ""}
          onClick={() => setSelectedCategory(category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
}

// Home Page
function Home() {
  const { products, loading, error } = useProducts();
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filteredProducts =
    selectedCategory === "All"
      ? products
      : products.filter(
          (product) => product.category === selectedCategory
        );

  return (
    <main>
      <section className="hero">
        <div>
          <p className="hero-tag">WELCOME TO SHOPNEST</p>
          <h1>Find Your Everyday Essentials</h1>
          <p>
            Discover amazing products and enjoy a simple shopping
            experience.
          </p>
          <Link to="/products" className="primary-button hero-button">
            Shop Now
          </Link>
        </div>
      </section>

      <section className="section-container">
        <div className="section-heading">
          <p className="section-tag">EXPLORE OUR COLLECTION</p>
          <h2>Featured Products</h2>
        </div>

        <CategoryFilter
          products={products}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
        />

        <ProductGrid
          products={filteredProducts}
          loading={loading}
          error={error}
        />
      </section>
    </main>
  );
}

// Products Page
function Products() {
  const { products, loading, error } = useProducts();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" ||
        product.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, selectedCategory]);

  return (
    <main className="section-container page-container">
      <div className="section-heading">
        <p className="section-tag">SHOP YOUR FAVOURITES</p>
        <h1>All Products</h1>
      </div>

      <input
        className="search-input"
        type="text"
        placeholder="Search products..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <CategoryFilter
        products={products}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
      />

      <ProductGrid
        products={filteredProducts}
        loading={loading}
        error={error}
      />
    </main>
  );
}

// Product Detail Page
function ProductDetail() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchProduct() {
      try {
        if (!API_URL) {
          throw new Error("Backend API URL configure cheyyanam.");
        }

        const response = await axios.get(
          `${API_URL.replace(/\/$/, "")}/products/${id}`
        );

        const data =
          response.data?.product ??
          response.data?.data ??
          response.data;

        if (active) {
          setProduct(formatProduct(data));
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Product load cheyyan kazhinjilla."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchProduct();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="message">Loading product...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!product) {
    return <div className="message">Product not found.</div>;
  }

  return (
    <main className="section-container page-container">
      <div className="detail-container">
        <div className="detail-image">
          {product.image ? (
            <img src={product.image} alt={product.name} />
          ) : (
            <div className="image-placeholder">No Image</div>
          )}
        </div>

        <div className="detail-info">
          <p className="product-category">{product.category}</p>
          <h1>{product.name}</h1>
          <h2 className="product-price">
            {formatPrice(product.price)}
          </h2>
          <p>{product.description}</p>

          <button
            className="primary-button"
            onClick={() => addToCart(product)}
          >
            Add to Cart
          </button>
        </div>
      </div>
    </main>
  );
}

// Cart Item
function CartItem({ item }) {
  const { updateQuantity, removeFromCart } = useCart();

  return (
    <div className="cart-item">
      <div className="cart-item-image">
        {item.image ? (
          <img src={item.image} alt={item.name} />
        ) : (
          <div className="image-placeholder">No Image</div>
        )}
      </div>

      <div className="cart-item-details">
        <h3>{item.name}</h3>
        <p>{formatPrice(item.price)}</p>

        <div className="quantity-controls">
          <button onClick={() => updateQuantity(item.id, -1)}>
            -
          </button>
          <span>{item.quantity}</span>
          <button onClick={() => updateQuantity(item.id, 1)}>
            +
          </button>
        </div>

        <button
          className="remove-button"
          onClick={() => removeFromCart(item.id)}
        >
          Remove
        </button>
      </div>

      <strong>
        {formatPrice(item.price * item.quantity)}
      </strong>
    </div>
  );
}

// Cart Page
function Cart() {
  const { cart } = useCart();

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  return (
    <main className="section-container page-container">
      <div className="section-heading">
        <p className="section-tag">YOUR SHOPPING BAG</p>
        <h1>Shopping Cart</h1>
      </div>

      {cart.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty</h2>
          <p>Start adding products to your cart.</p>
          <Link to="/products" className="primary-button">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.map((item) => (
              <CartItem key={item.id} item={item} />
            ))}
          </div>

          <div className="cart-summary">
            <h2>Order Summary</h2>

            <div>
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>

            <div>
              <span>Estimated Tax (5%)</span>
              <span>{formatPrice(tax)}</span>
            </div>

            <div className="cart-total">
              <strong>Total</strong>
              <strong>{formatPrice(total)}</strong>
            </div>

            <p className="tax-note">
              Tax is an estimate and may change at checkout.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

// Contact Page
function Contact() {
  function handleSubmit(event) {
    event.preventDefault();
    alert("Thank you! Your message has been received.");
    event.target.reset();
  }

  return (
    <main className="section-container page-container">
      <div className="section-heading">
        <p className="section-tag">WE ARE HERE TO HELP</p>
        <h1>Contact Us</h1>
      </div>

      <form className="contact-form" onSubmit={handleSubmit}>
        <label htmlFor="name">Your Name</label>
        <input id="name" type="text" required placeholder="Enter your name" />

        <label htmlFor="email">Email Address</label>
        <input
          id="email"
          type="email"
          required
          placeholder="Enter your email"
        />

        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          rows="5"
          required
          placeholder="Write your message..."
        />

        <button type="submit" className="primary-button">
          Send Message
        </button>
      </form>
    </main>
  );
}

// Footer
function Footer() {
  return (
    <footer className="footer">
      <h2>ShopNest</h2>
      <p>Your everyday shopping destination.</p>
      <p>© {new Date().getFullYear()} ShopNest. All rights reserved.</p>
    </footer>
  );
}

// Main App
function App() {
  const [cart, setCart] = useState([]);

  function addToCart(product) {
    setCart((currentCart) => {
      const existingItem = currentCart.find(
        (item) => item.id === product.id
      );

      if (existingItem) {
        return currentCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...currentCart, { ...product, quantity: 1 }];
    });
  }

  function updateQuantity(id, change) {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(id) {
    setCart((currentCart) =>
      currentCart.filter((item) => item.id !== id)
    );
  }

  const cartValues = {
    cart,
    addToCart,
    updateQuantity,
    removeFromCart,
  };

  return (
    <CartContext.Provider value={cartValues}>
      <BrowserRouter>
        <div className="app">
          <Navbar />

          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>

          <Footer />
        </div>
      </BrowserRouter>
    </CartContext.Provider>
  );
}

export default App;