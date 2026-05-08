"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Product = {
  id: number;
  slug: string;
  name: string;
  category: string;
  currency: string;
  price: number;
  rating: number;
  reviewCount: number;
  stock: number;
  image?: string;
  description: string;
  color: string;
};

type CmsSection = {
  id: number;
  key: string;
  title: string;
  body: string;
  cta: string;
  active: boolean;
};

type ApiState = "idle" | "loading" | "ready" | "fallback" | "error";

const fallbackProducts: Product[] = [
  {
    id: 1,
    slug: "aster-linen-jacket",
    name: "Aster Linen Jacket",
    category: "Apparel",
    currency: "USD",
    price: 128,
    rating: 4.8,
    reviewCount: 96,
    stock: 18,
    description: "A breathable tailored jacket with corozo buttons and a clean everyday drape.",
    color: "mint",
  },
  {
    id: 2,
    slug: "orbit-desk-lamp",
    name: "Orbit Desk Lamp",
    category: "Home",
    currency: "EUR",
    price: 86,
    rating: 4.6,
    reviewCount: 54,
    stock: 7,
    description: "A dimmable task lamp with warm light, a weighted base, and a quiet profile.",
    color: "amber",
  },
  {
    id: 3,
    slug: "vale-ceramic-set",
    name: "Vale Ceramic Set",
    category: "Kitchen",
    currency: "SAR",
    price: 310,
    rating: 4.9,
    reviewCount: 132,
    stock: 0,
    description: "Six satin-glaze bowls with hand-finished edges and dishwasher-safe clay.",
    color: "clay",
  },
  {
    id: 4,
    slug: "pulse-weekender",
    name: "Pulse Weekender",
    category: "Travel",
    currency: "USD",
    price: 164,
    rating: 4.7,
    reviewCount: 81,
    stock: 12,
    description: "A cabin-friendly canvas bag with a shoe tunnel, laptop sleeve, and side access.",
    color: "blue",
  },
  {
    id: 5,
    slug: "mira-skincare-kit",
    name: "Mira Skincare Kit",
    category: "Beauty",
    currency: "EUR",
    price: 72,
    rating: 4.5,
    reviewCount: 38,
    stock: 21,
    description: "A three-step set with cleanser, balancing serum, and featherweight moisturizer.",
    color: "rose",
  },
  {
    id: 6,
    slug: "forge-wireless-dock",
    name: "Forge Wireless Dock",
    category: "Tech",
    currency: "USD",
    price: 119,
    rating: 4.4,
    reviewCount: 43,
    stock: 5,
    description: "A fast multi-device dock with cable routing and magnetic phone alignment.",
    color: "slate",
  },
];

const fallbackSections: CmsSection[] = [
  {
    id: 1,
    key: "hero",
    title: "Fresh arrivals for fast-moving carts",
    body: "Curated essentials, live inventory, saved wishlists, and checkout in one polished shopping flow.",
    cta: "Shop new arrivals",
    active: true,
  },
  {
    id: 2,
    key: "banner",
    title: "Weekend edit",
    body: "Travel bags, ceramics, clean apparel, and desk upgrades selected from active vendors.",
    cta: "Explore collection",
    active: true,
  },
];

function money(value: number, currency = "USD") {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function text(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function number(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function arrayFromPayload(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  const data = asRecord(payload);
  if (Array.isArray(data.results)) return data.results;
  if (Array.isArray(data.data)) return data.data;
  if (Array.isArray(data.items)) return data.items;
  return [];
}

function normalizeProduct(value: unknown, index: number): Product {
  const item = asRecord(value);
  const fallback = fallbackProducts[index % fallbackProducts.length];
  const category = asRecord(item.category);
  return {
    id: number(item.id, fallback.id),
    slug: text(item.slug, fallback.slug),
    name: text(item.name, fallback.name),
    category: text(category.name ?? item.category, fallback.category),
    currency: text(item.currency, fallback.currency),
    price: number(item.price, fallback.price),
    rating: number(item.average_rating ?? item.rating, fallback.rating),
    reviewCount: number(item.review_count ?? item.reviews_count ?? item.reviewCount, fallback.reviewCount),
    stock: number(item.stock ?? item.stock_quantity, fallback.stock),
    image: text(item.image ?? item.image_url, ""),
    description: text(item.description, fallback.description),
    color: fallback.color,
  };
}

function normalizeCmsSection(value: unknown, index: number): CmsSection {
  const item = asRecord(value);
  const fallback = fallbackSections[index % fallbackSections.length];
  return {
    id: number(item.id, fallback.id),
    key: text(item.key ?? item.section_type, fallback.key),
    title: text(item.title, fallback.title),
    body: text(item.body ?? item.content ?? item.description, fallback.body),
    cta: text(item.cta ?? item.button_text, fallback.cta),
    active: typeof item.active === "boolean" ? item.active : fallback.active,
  };
}

async function apiJson(path: string) {
  const response = await fetch(path, { headers: { "Content-Type": "application/json" } });

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<unknown>;
}

function Icon({ name }: { name: "search" | "heart" | "cart" | "spark" }) {
  const paths = {
    search: "M10.5 18a7.5 7.5 0 1 1 5.3-12.8 7.5 7.5 0 0 1-5.3 12.8Zm5.5-2 4 4",
    heart: "M20.4 5.6a5 5 0 0 0-7.1 0L12 6.9l-1.3-1.3a5 5 0 0 0-7.1 7.1L12 21l8.4-8.3a5 5 0 0 0 0-7.1Z",
    cart: "M6 6h15l-2 8H8L6 3H3m6 17a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
    spark: "M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z",
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="icon">
      <path d={paths[name]} />
    </svg>
  );
}

function StatusPill({ state, label }: { state: ApiState; label: string }) {
  return <span className={`status-pill ${state}`}>{label}</span>;
}

function ProductArt({ product }: { product: Product }) {
  return (
    <div className={`landing-product-art ${product.color}`}>
      <div className="art-shadow" />
      <div className="art-object" />
      <span>{product.category}</span>
    </div>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [sections, setSections] = useState<CmsSection[]>(fallbackSections);
  const [productState, setProductState] = useState<ApiState>("idle");
  const [cmsState, setCmsState] = useState<ApiState>("idle");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState<Product>(fallbackProducts[0]);
  const [notice, setNotice] = useState("Public landing page: customer dashboard is now separated at /dashboard.");

  useEffect(() => {
    let cancelled = false;

    async function loadCms() {
      setCmsState("loading");
      try {
        const payload = await apiJson("/api/cms/sections/");
        const nextSections = arrayFromPayload(payload).map(normalizeCmsSection).filter((item) => item.active);
        if (!cancelled && nextSections.length) {
          setSections(nextSections);
          setCmsState("ready");
        } else if (!cancelled) {
          setCmsState("fallback");
        }
      } catch {
        if (!cancelled) setCmsState("fallback");
      }
    }

    async function loadProducts() {
      setProductState("loading");
      try {
        const payload = await apiJson("/api/products/");
        const nextProducts = arrayFromPayload(payload).map(normalizeProduct);
        if (!cancelled && nextProducts.length) {
          setProducts(nextProducts);
          setSelectedProduct(nextProducts[0]);
          setProductState("ready");
        } else if (!cancelled) {
          setProductState("fallback");
        }
      } catch {
        if (!cancelled) setProductState("fallback");
      }
    }

    loadCms();
    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const hero = sections[0] ?? fallbackSections[0];
  const banner = sections[1] ?? fallbackSections[1];
  const categories = useMemo(() => ["All", ...Array.from(new Set(products.map((item) => item.category)))], [products]);
  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => product.name.toLowerCase().includes(query.toLowerCase()))
      .filter((product) => category === "All" || product.category === category);
  }, [category, products, query]);
  const featuredProducts = filteredProducts.slice(0, 4);

  async function loadDetail(product: Product) {
    setSelectedProduct(product);
    setProductState("loading");
    try {
      const payload = await apiJson(`/api/products/${product.slug}/`);
      setSelectedProduct(normalizeProduct(payload, products.findIndex((item) => item.id === product.id)));
      setProductState("ready");
      setNotice(`Loaded ${product.name} detail from /api/products/${product.slug}/.`);
    } catch {
      setProductState("fallback");
      setNotice(`${product.name} detail is showing from local fallback data.`);
    }
  }

  return (
    <main className="landing-shell">
      <nav className="landing-nav" aria-label="Primary navigation">
        <a className="landing-brand" href="#top">
          <span>O</span>
          <strong>Oghie</strong>
        </a>
        <div>
          <a href="#products">Products</a>
          <a href="#detail">Product detail</a>
          <Link href="/dashboard">Customer dashboard</Link>
        </div>
        <Link className="nav-cart" href="/dashboard" aria-label="Open customer dashboard">
          <Icon name="cart" />
        </Link>
      </nav>

      <section className="landing-hero" id="top">
        <div className="hero-copy">
          <StatusPill state={cmsState} label="/api/cms/sections/" />
          <h1>{hero.title}</h1>
          <p>{hero.body}</p>
          <div className="hero-actions">
            <a className="primary-action" href="#products">{hero.cta}</a>
            <Link className="secondary-action" href="/dashboard">Go to dashboard</Link>
          </div>
        </div>
        <div className="hero-market">
          <div className="market-header">
            <span>{banner.title}</span>
            <Icon name="spark" />
          </div>
          <div className="market-stack">
            {featuredProducts.slice(0, 3).map((product) => (
              <button className="market-row" key={product.id} type="button" onClick={() => loadDetail(product)}>
                <ProductArt product={product} />
                <span>
                  <strong>{product.name}</strong>
                  <small>{money(product.price, product.currency)}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="storefront-band">
        <div>
          <span>{banner.key}</span>
          <strong>{banner.body}</strong>
        </div>
        <button type="button" onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}>
          {banner.cta}
        </button>
      </section>

      <section className="product-section" id="products">
        <div className="section-title">
          <div>
            <StatusPill state={productState} label="/api/products/" />
            <h2>Shop products</h2>
          </div>
          <div className="search-bar">
            <Icon name="search" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search catalog" />
          </div>
        </div>

        <div className="category-tabs" aria-label="Product categories">
          {categories.map((item) => (
            <button className={category === item ? "active" : ""} key={item} type="button" onClick={() => setCategory(item)}>
              {item}
            </button>
          ))}
        </div>

        <div className="catalog-layout">
          <div className="landing-product-grid">
            {filteredProducts.map((product) => (
              <article className="landing-product-card" key={product.id}>
                <ProductArt product={product} />
                <div className="product-card-copy">
                  <div>
                    <h3>{product.name}</h3>
                    <p>{product.rating} rating - {product.reviewCount} reviews</p>
                  </div>
                  <strong>{money(product.price, product.currency)}</strong>
                </div>
                <div className="product-card-actions">
                  <button type="button" onClick={() => loadDetail(product)}>View detail</button>
                  <Link href="/dashboard">Save or buy</Link>
                </div>
              </article>
            ))}
          </div>

          <aside className="product-detail-card" id="detail">
            <StatusPill state={productState} label={`/api/products/${selectedProduct.slug}/`} />
            <ProductArt product={selectedProduct} />
            <h2>{selectedProduct.name}</h2>
            <strong>{money(selectedProduct.price, selectedProduct.currency)}</strong>
            <p>{selectedProduct.description}</p>
            <div className="detail-facts">
              <span>{selectedProduct.stock > 0 ? `${selectedProduct.stock} in stock` : "Out of stock"}</span>
              <span>{selectedProduct.rating} average</span>
              <span>{selectedProduct.reviewCount} reviews</span>
            </div>
            <div className="detail-actions">
              <Link className="primary-action" href="/dashboard">Continue in dashboard</Link>
              <Link className="secondary-action" href="/dashboard">Wishlist and cart</Link>
            </div>
          </aside>
        </div>
      </section>

      <footer className="landing-footer">
        <span>{notice}</span>
        <Link href="/dashboard">Customer dashboard</Link>
      </footer>
    </main>
  );
}
