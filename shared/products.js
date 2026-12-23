/**
 * Canonical product catalog shared between Vercel Serverless Functions (/api/*)
 * and the Vite React frontend. Fixes the original mismatch between server.js
 * and src/data/ProductItems.js, and ensures only genuine .usdz files are set on iOSSrc.
 */
export const productItems = [
  {
    id: 1,
    name: 'Sheen Chair',
    slug: 'sheen-chair',
    modelSrc: '/models/sheenchair.glb',
    iOSSrc: '/models/sheenchair.usdz',
    imageSrc: '/images/sheenchair.png',
    category: 'Furniture',
    color: 'Orange',
    price: 1250,
    rating: 4.5,
    scale: 1.0,
    description:
      'A stylish and comfortable chair with a modern design. Perfect for any living room.',
    dimensions: '72 × 68 × 78 cm',
    material: 'Sheen fabric upholstery, hardwood frame',
    annotations: [
      {
        title: 'Comfortable Back',
        slot: 'hotspot-1',
        position: '0.011597651675006926m 0.5744572599492905m -0.1383899854988515m',
        normal: '0.028332494851243895m 0.2137467602998606m 0.9764781575625839m',
        orbit: '10.89188deg 119.9775deg 1.6m',
        target: '-0.1053838m 0.35m 0.1076345m',
      },
      {
        title: 'Comfortable Seat',
        slot: 'hotspot-2',
        position: '0.008754174027053235m 0.3513235856998005m 0.1658749505478343m',
        normal: '-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m',
        orbit: '10.89188deg 75deg 1.4m',
        target: '0m 0.35m 0.1m',
      },
    ],
  },
  {
    id: 2,
    name: 'Office Chair',
    slug: 'office-chair',
    modelSrc: '/models/OfficeChair.glb',
    iOSSrc: '/models/OfficeChair.usdz',
    imageSrc: '/images/OfficeChair.png',
    category: 'Furniture',
    color: 'Black',
    price: 2100,
    rating: 4.2,
    scale: 0.9,
    description:
      'Ergonomic office chair designed for long hours of comfort and support.',
    dimensions: '66 × 64 × 112 cm',
    material: 'Breathable mesh, molded foam, steel base',
    annotations: [
      {
        title: 'Comfortable Back',
        slot: 'hotspot-1',
        position: '0.011597651675006926m 0.5744572599492905m -0.1383899854988515m',
        normal: '0.028332494851243895m 0.2137467602998606m 0.9764781575625839m',
        orbit: '10.89188deg 119.9775deg 1.8m',
        target: '0m 0.5m 0m',
      },
      {
        title: 'Comfortable Seat',
        slot: 'hotspot-2',
        position: '0.008754174027053235m 0.3513235856998005m 0.1658749505478343m',
        normal: '-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m',
        orbit: '15deg 70deg 1.6m',
        target: '0m 0.35m 0.1m',
      },
    ],
  },
  {
    id: 3,
    name: 'Red Pot',
    slug: 'red-pot',
    modelSrc: '/models/pot.glb',
    iOSSrc: '/models/pot.usdz',
    imageSrc: '/images/pot.png',
    category: 'Environment',
    color: 'Red',
    price: 850,
    rating: 3.8,
    scale: 0.6,
    description: 'A vibrant red pot to brighten up your home or garden.',
    dimensions: '38 × 38 × 46 cm',
    material: 'Glazed ceramic finish',
    annotations: [
      {
        title: 'Pot Structure',
        slot: 'hotspot-1',
        position: '0.008754174027053235m 0.3513235856998005m 0.1658749505478343m',
        normal: '-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m',
        orbit: '25deg 72deg 1.4m',
        target: '0m 0.25m 0m',
      },
    ],
  },
  {
    id: 4,
    name: 'Painting',
    slug: 'painting',
    modelSrc: '/models/Painting.glb',
    iOSSrc: '/models/Painting.usdz',
    imageSrc: '/images/Painting.png',
    category: 'Art',
    color: 'Brown',
    price: 3200,
    rating: 4.8,
    scale: 0.8,
    description:
      'A beautiful piece of art with an elegant wooden frame. A masterpiece for your wall.',
    dimensions: '90 × 6 × 65 cm',
    material: 'Stretched canvas, solid oak frame',
    annotations: [
      {
        title: 'Wooden Frame',
        slot: 'hotspot-1',
        position: '0.011597651675006926m 0.5744572599492905m -0.1383899854988515m',
        normal: '0.028332494851243895m 0.2137467602998606m 0.9764781575625839m',
        orbit: '20deg 85deg 1.8m',
        target: '0m 0.45m 0m',
      },
      {
        title: 'Pure Canvas',
        slot: 'hotspot-2',
        position: '0.008754174027053235m 0.3513235856998005m 0.1658749505478343m',
        normal: '-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m',
        orbit: '0deg 90deg 1.4m',
        target: '0m 0.35m 0m',
      },
    ],
  },
  {
    id: 5,
    name: 'Modern Chair',
    slug: 'modern-chair',
    modelSrc: '/models/chair.glb',
    iOSSrc: null,
    imageSrc: '/images/chair.png',
    category: 'Furniture',
    color: 'Black',
    price: 1800,
    rating: 4.0,
    scale: 0.85,
    description: 'Sleek and modern chair that combines style with comfort.',
    dimensions: '62 × 60 × 82 cm',
    material: 'Matte walnut shell, cushioned upholstery',
    annotations: [
      {
        title: 'Comfortable Back',
        slot: 'hotspot-1',
        position: '0.011597651675006926m 0.5744572599492905m -0.1383899854988515m',
        normal: '0.028332494851243895m 0.2137467602998606m 0.9764781575625839m',
        orbit: '10.89188deg 119.9775deg 1.6m',
        target: '0m 0.4m 0m',
      },
      {
        title: 'Comfortable Seat',
        slot: 'hotspot-2',
        position: '0.008754174027053235m 0.3513235856998005m 0.1658749505478343m',
        normal: '-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m',
        orbit: '15deg 72deg 1.5m',
        target: '0m 0.35m 0.1m',
      },
    ],
  },
  {
    id: 6,
    name: 'Night Stand Lamp',
    slug: 'night-stand-lamp',
    modelSrc: '/models/night_stand_lamp.glb',
    iOSSrc: null,
    imageSrc: '/images/night_stand_lamp.png',
    category: 'Lighting',
    color: 'White',
    price: 950,
    rating: 3.9,
    scale: 0.7,
    description:
      'A minimalist night stand lamp that provides a warm and cozy light.',
    dimensions: '24 × 24 × 42 cm',
    material: 'Linen diffuser shade, brushed metal base',
    annotations: [
      {
        title: 'Lamp Shade',
        slot: 'hotspot-1',
        position: '0.011597651675006926m 0.5744572599492905m -0.1383899854988515m',
        normal: '0.028332494851243895m 0.2137467602998606m 0.9764781575625839m',
        orbit: '20deg 78deg 1.2m',
        target: '0m 0.4m 0m',
      },
      {
        title: 'Base',
        slot: 'hotspot-2',
        position: '0.008754174027053235m 0.3513235856998005m 0.1658749505478343m',
        normal: '-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m',
        orbit: '25deg 100deg 1.1m',
        target: '0m 0.2m 0m',
      },
    ],
  },
];

export const categories = ['All', ...new Set(productItems.map((p) => p.category))];

export function getProductById(id) {
  const numericId = Number.parseInt(id, 10);
  if (!Number.isInteger(numericId)) return null;
  return productItems.find((item) => item.id === numericId) || null;
}

export default productItems;
