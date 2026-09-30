import axios from "axios";
import { useEffect, useState } from "react";
import HeroSection from "../../components/sections/home/HeroSection";
import CategoriesSection from "../../components/sections/home/CategoriesSection";
import NewArrivalsSection from "../../components/sections/home/NewArrivalsSection";
import BestSellersSection from "../../components/sections/home/BestSellersSection";
import PromoSection from "../../components/sections/home/PromoSection";
import ValuePropsSection from "../../components/sections/home/ValuePropsSection";
import JustForYouSection from "../../components/sections/home/JustForYouSection";
import { API_BASE_URL } from "../../api/base";
import { createCachedResource } from "../../utils/cachedResource";
import { getProductsResource } from "../../api/productApi";

const createHomeResource = (path, params) => createCachedResource(async () => {
  const response = await axios.get(`${API_BASE_URL}/${path}`, { params });
  if (!Array.isArray(response.data)) {
    throw new Error(`Invalid home ${path} response`);
  }
  return response.data;
});

const categoriesResource = createHomeResource("categories");
const productsResource = getProductsResource();
const bannersResource = createHomeResource("banners");

function useHomeResource(resource) {
  const [data, setData] = useState(() => resource.read() ?? []);

  useEffect(() => {
    let cancelled = false;
    resource.load().then((result) => {
      if (!cancelled) setData(result);
    }).catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [resource]);

  return data;
}

if (typeof document !== "undefined" && !document.getElementById("shopzo-fonts")) {
  const link = document.createElement("link");
  link.id = "shopzo-fonts";
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Sans:wght@300;400;500;600;700&family=Space+Mono:wght@400;700&display=swap";
  document.head.appendChild(link);
}

const FONT_STYLE = `
  .shopzo-root { font-family: 'DM Sans', sans-serif; }
  .shopzo-root .display-font { font-family: 'Playfair Display', serif; }
  .shopzo-root .mono-font { font-family: 'Space Mono', monospace; }
  .shopzo-root .section-eyebrow {
    font-family: 'Space Mono', monospace;
    font-size: 12px;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    color: var(--color-primary);
  }
`;

export default function Home() {
  const categories = useHomeResource(categoriesResource);
  const products = useHomeResource(productsResource);
  const promoBanners = useHomeResource(bannersResource);

  return (
    <div className="shopzo-root bg-[var(--bg-main)]">
      <style>{FONT_STYLE}</style>
      <HeroSection />
      <CategoriesSection categories={categories} />
      <NewArrivalsSection products={products} />
      <BestSellersSection products={products} />
      <PromoSection banners={promoBanners} />
      <ValuePropsSection />
      <JustForYouSection products={products} />
    </div>
  );
}
