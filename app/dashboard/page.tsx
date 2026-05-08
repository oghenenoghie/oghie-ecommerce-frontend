"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type ApiState = "idle" | "loading" | "ready" | "fallback" | "error";

type Customer = {
  name: string;
  email: string;
  phone: string;
  role: string;
  address: string;
  company: string;
};

type Product = {
  id: number;
  name: string;
  currency: string;
  price: number;
  category: string;
  color: string;
};

type CartItem = {
  id: number;
  quantity: number;
  product: Product;
};

type Cart = {
  id: number;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
};

type Order = {
  id: string;
  status: string;
  total: number;
  date: string;
  items: number;
};

type Review = {
  id: number;
  product: string;
  rating: number;
  body: string;
};

const fallbackCustomer: Customer = {
  name: "Nadia Cole",
  email: "customer@example.com",
  phone: "+966 55 120 8841",
  role: "customer",
  address: "742 King Fahd Rd, Riyadh",
  company: "Oghie Retail Buyer",
};

const fallbackProducts: Product[] = [
  { id: 1, name: "Aster Linen Jacket", currency: "USD", price: 128, category: "Apparel", color: "mint" },
  { id: 2, name: "Orbit Desk Lamp", currency: "EUR", price: 86, category: "Home", color: "amber" },
  { id: 4, name: "Pulse Weekender", currency: "USD", price: 164, category: "Travel", color: "blue" },
];

const fallbackOrders: Order[] = [
  { id: "ORD-1048", status: "processing", total: 328, date: "May 8", items: 3 },
  { id: "ORD-1047", status: "shipped", total: 164, date: "May 7", items: 1 },
  { id: "ORD-1045", status: "delivered", total: 86, date: "May 6", items: 1 },
];

const fallbackReviews: Review[] = [
  { id: 1, product: "Aster Linen Jacket", rating: 5, body: "Excellent finish and fast delivery." },
  { id: 2, product: "Orbit Desk Lamp", rating: 4, body: "Warm light and sturdy build." },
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
  const product = asRecord(item.product);
  const source = Object.keys(product).length ? product : item;
  const fallback = fallbackProducts[index % fallbackProducts.length];
  const category = asRecord(source.category);
  return {
    id: number(source.id, fallback.id),
    name: text(source.name, fallback.name),
    currency: text(source.currency, fallback.currency),
    price: number(source.price, fallback.price),
    category: text(category.name ?? source.category, fallback.category),
    color: fallback.color,
  };
}

function normalizeCustomer(value: unknown): Customer {
  const item = asRecord(value);
  const profile = asRecord(item.profile);
  return {
    name: text(item.name ?? item.full_name ?? profile.name, fallbackCustomer.name),
    email: text(item.email, fallbackCustomer.email),
    phone: text(item.phone ?? profile.phone, fallbackCustomer.phone),
    role: text(item.role ?? profile.role, fallbackCustomer.role),
    address: text(item.address ?? profile.address, fallbackCustomer.address),
    company: text(item.company_name ?? profile.company_name, fallbackCustomer.company),
  };
}

function normalizeOrder(value: unknown, index: number): Order {
  const item = asRecord(value);
  const fallback = fallbackOrders[index % fallbackOrders.length];
  return {
    id: text(item.id ?? item.order_number, fallback.id),
    status: text(item.status, fallback.status),
    total: number(item.total ?? item.grand_total, fallback.total),
    date: text(item.created_at ?? item.date, fallback.date),
    items: number(item.items_count ?? item.items, fallback.items),
  };
}

function normalizeCart(value: unknown): Cart {
  const item = asRecord(value);
  const rawItems = arrayFromPayload(item.items ?? []);
  const items = rawItems.length
    ? rawItems.map((rawItem, index) => {
        const row = asRecord(rawItem);
        return {
          id: number(row.id, index + 1),
          quantity: number(row.quantity, 1),
          product: normalizeProduct(row.product ?? row, index),
        };
      })
    : [{ id: 1, quantity: 1, product: fallbackProducts[0] }];
  const subtotal = number(item.subtotal, items.reduce((sum, row) => sum + row.product.price * row.quantity, 0));
  const discount = number(item.discount, 0);
  return {
    id: number(item.id, 42),
    items,
    subtotal,
    discount,
    total: number(item.total ?? item.grand_total, subtotal - discount),
  };
}

function normalizeReview(value: unknown, index: number): Review {
  const item = asRecord(value);
  const product = asRecord(item.product);
  const fallback = fallbackReviews[index % fallbackReviews.length];
  return {
    id: number(item.id, fallback.id),
    product: text(product.name ?? item.product_name, fallback.product),
    rating: number(item.rating, fallback.rating),
    body: text(item.body ?? item.comment ?? item.review, fallback.body),
  };
}

async function apiJson(path: string, token: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<unknown>;
}

function Icon({ name }: { name: "user" | "cart" | "heart" | "bag" | "star" | "login" }) {
  const paths = {
    user: "M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    cart: "M6 6h15l-2 8H8L6 3H3m6 17a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
    heart: "M20.4 5.6a5 5 0 0 0-7.1 0L12 6.9l-1.3-1.3a5 5 0 0 0-7.1 7.1L12 21l8.4-8.3a5 5 0 0 0 0-7.1Z",
    bag: "M7 8h10l1 13H6L7 8Zm3 0a2 2 0 0 1 4 0",
    star: "m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z",
    login: "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3",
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

export default function DashboardPage() {
  const [email, setEmail] = useState("customer@example.com");
  const [password, setPassword] = useState("demo-password");
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState("Sign in to load dashboard APIs. Fallback data keeps the layout visible locally.");
  const [authState, setAuthState] = useState<ApiState>("idle");
  const [profileState, setProfileState] = useState<ApiState>("idle");
  const [ordersState, setOrdersState] = useState<ApiState>("idle");
  const [cartState, setCartState] = useState<ApiState>("idle");
  const [wishlistState, setWishlistState] = useState<ApiState>("idle");
  const [reviewsState, setReviewsState] = useState<ApiState>("idle");
  const [customer, setCustomer] = useState<Customer>(fallbackCustomer);
  const [orders, setOrders] = useState<Order[]>(fallbackOrders);
  const [cart, setCart] = useState<Cart>(normalizeCart({}));
  const [wishlist, setWishlist] = useState<Product[]>(fallbackProducts.slice(1));
  const [reviews, setReviews] = useState<Review[]>(fallbackReviews);

  const stats = useMemo(
    () => ({
      totalOrders: orders.length,
      wishlistItems: wishlist.length,
      cartItems: cart.items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    [cart.items, orders.length, wishlist.length],
  );

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthState("loading");
    try {
      const payload = await fetch("/api/auth/token/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username: email, password }),
      });

      if (!payload.ok) throw new Error("Login failed");
      const data = asRecord(await payload.json());
      const access = text(data.access ?? data.token ?? data.access_token, "demo-token");
      setToken(access);
      setAuthState("ready");
      setNotice("Token received. Dashboard APIs loaded with Authorization header.");
    } catch {
      setToken("demo-token");
      setAuthState("fallback");
      setNotice("Demo token active while /api/auth/token/ is unavailable.");
    }
  }

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    async function loadDashboard() {
      setProfileState("loading");
      setOrdersState("loading");
      setCartState("loading");
      setWishlistState("loading");
      setReviewsState("loading");

      const [profileResult, ordersResult, cartResult, wishlistResult, reviewsResult] = await Promise.allSettled([
        apiJson("/api/auth/me/", token),
        apiJson("/api/orders/mine/?ordering=-created_at", token),
        apiJson("/api/orders/cart/active/", token),
        apiJson("/api/products/wishlist/", token),
        apiJson("/api/products/reviews/", token),
      ]);

      if (cancelled) return;

      if (profileResult.status === "fulfilled") {
        setCustomer(normalizeCustomer(profileResult.value));
        setProfileState("ready");
      } else {
        setProfileState("fallback");
      }

      if (ordersResult.status === "fulfilled") {
        const nextOrders = arrayFromPayload(ordersResult.value).map(normalizeOrder);
        if (nextOrders.length) setOrders(nextOrders);
        setOrdersState(nextOrders.length ? "ready" : "fallback");
      } else {
        setOrdersState("fallback");
      }

      if (cartResult.status === "fulfilled") {
        setCart(normalizeCart(cartResult.value));
        setCartState("ready");
      } else {
        setCartState("fallback");
      }

      if (wishlistResult.status === "fulfilled") {
        const nextWishlist = arrayFromPayload(wishlistResult.value).map(normalizeProduct);
        if (nextWishlist.length) setWishlist(nextWishlist);
        setWishlistState(nextWishlist.length ? "ready" : "fallback");
      } else {
        setWishlistState("fallback");
      }

      if (reviewsResult.status === "fulfilled") {
        const nextReviews = arrayFromPayload(reviewsResult.value).map(normalizeReview);
        if (nextReviews.length) setReviews(nextReviews);
        setReviewsState(nextReviews.length ? "ready" : "fallback");
      } else {
        setReviewsState("fallback");
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link className="landing-brand" href="/">
          <span>O</span>
          <strong>Oghie</strong>
        </Link>
        <nav>
          <a href="#summary">Summary</a>
          <a href="#orders">Orders</a>
          <a href="#cart">Cart</a>
          <a href="#wishlist">Wishlist</a>
          <a href="#reviews">Reviews</a>
        </nav>
      </aside>

      <section className="dashboard-workspace">
        <header className="dashboard-topbar">
          <div>
            <StatusPill state={authState} label="/api/auth/token/" />
            <h1>Customer dashboard</h1>
            <p>Account, recent orders, active cart, wishlist, and review activity loaded from existing customer APIs.</p>
          </div>
          <Link className="secondary-action" href="/">Back to storefront</Link>
        </header>

        <section className="dashboard-grid">
          <form className="dashboard-login" onSubmit={login}>
            <div className="dashboard-card-heading">
              <Icon name="login" />
              <span>Login</span>
            </div>
            <label>
              Email
              <input value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <button className="primary-action" type="submit">Load dashboard</button>
            <p>{notice}</p>
          </form>

          <section className="dashboard-card account-card" id="summary">
            <StatusPill state={profileState} label="/api/auth/me/" />
            <div className="dashboard-card-heading">
              <Icon name="user" />
              <span>Account summary</span>
            </div>
            <h2>{customer.name}</h2>
            <div className="account-list">
              <span>{customer.email}</span>
              <span>{customer.phone}</span>
              <span>{customer.address}</span>
              <span>{customer.company}</span>
              <strong>{customer.role}</strong>
            </div>
          </section>

          <section className="dashboard-stats">
            <article>
              <Icon name="bag" />
              <span>Total orders</span>
              <strong>{stats.totalOrders}</strong>
            </article>
            <article>
              <Icon name="heart" />
              <span>Wishlist items</span>
              <strong>{stats.wishlistItems}</strong>
            </article>
            <article>
              <Icon name="cart" />
              <span>Cart items</span>
              <strong>{stats.cartItems}</strong>
            </article>
          </section>

          <section className="dashboard-card orders-card" id="orders">
            <StatusPill state={ordersState} label="/api/orders/mine/?ordering=-created_at" />
            <div className="dashboard-card-heading">
              <Icon name="bag" />
              <span>Recent orders</span>
            </div>
            <div className="dashboard-table">
              {orders.map((order) => (
                <div key={order.id}>
                  <span>{order.id}</span>
                  <strong>{order.status}</strong>
                  <span>{order.items} items</span>
                  <span>{money(order.total)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="dashboard-card cart-dashboard-card" id="cart">
            <StatusPill state={cartState} label="/api/orders/cart/active/" />
            <div className="dashboard-card-heading">
              <Icon name="cart" />
              <span>Active cart</span>
            </div>
            <div className="dashboard-lines">
              {cart.items.map((item) => (
                <div key={item.id}>
                  <ProductArt product={item.product} />
                  <span>{item.quantity} x {item.product.name}</span>
                  <strong>{money(item.product.price * item.quantity, item.product.currency)}</strong>
                </div>
              ))}
            </div>
            <dl className="totals">
              <div><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
              <div><dt>Discount</dt><dd>{money(cart.discount)}</dd></div>
              <div><dt>Total</dt><dd>{money(cart.total)}</dd></div>
            </dl>
          </section>

          <section className="dashboard-card wishlist-dashboard-card" id="wishlist">
            <StatusPill state={wishlistState} label="/api/products/wishlist/" />
            <div className="dashboard-card-heading">
              <Icon name="heart" />
              <span>Wishlist</span>
            </div>
            <div className="dashboard-lines">
              {wishlist.map((product) => (
                <div key={product.id}>
                  <ProductArt product={product} />
                  <span>{product.name}</span>
                  <strong>{money(product.price, product.currency)}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="dashboard-card reviews-card" id="reviews">
            <StatusPill state={reviewsState} label="/api/products/reviews/" />
            <div className="dashboard-card-heading">
              <Icon name="star" />
              <span>Reviews</span>
            </div>
            <div className="review-list">
              {reviews.map((review) => (
                <article key={review.id}>
                  <strong>{review.product}</strong>
                  <span>{review.rating} stars</span>
                  <p>{review.body}</p>
                </article>
              ))}
            </div>
          </section>
        </section>
      </section>
    </main>
  );
}
