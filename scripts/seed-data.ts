// Datos de demostración. Todo lo que no viene de la carpeta del cliente está marcado DEMO
// (precios, insumos, recetas, stock, promociones, contacto, horario y ventas). Ver docs/specs/X-datos-demo.md.

export type Unit = 'g' | 'ml' | 'unidad'

export const CATEGORIES = [
  { slug: 'sabores', name: 'Sabores' },
  { slug: 'conos-y-vasos', name: 'Conos y vasos' },
  { slug: 'copas', name: 'Copas' },
  { slug: 'frutas-con-crema', name: 'Frutas con crema' },
  { slug: 'granizados-y-frozen', name: 'Granizados y frozen' },
  { slug: 'cafeteria', name: 'Cafetería' },
  { slug: 'comida', name: 'Comida' },
  { slug: 'toppings', name: 'Toppings' },
] as const

// [clave, nombre, unidad, stock inicial, mínimo]
export const SUPPLIES: [string, string, Unit, number, number][] = [
  ['vainilla', 'Base de helado de vainilla', 'g', 40000, 3000],
  ['chocolate', 'Base de helado de chocolate', 'g', 40000, 3000],
  ['fresa', 'Base de helado de fresa', 'g', 40000, 3000],
  ['mora', 'Base de helado de mora', 'g', 40000, 3000],
  ['coco', 'Base de helado de coco', 'g', 30000, 2500],
  ['maracuya', 'Base de helado de maracuyá', 'g', 30000, 2500],
  ['cono', 'Cono de galleta', 'unidad', 600, 80],
  ['vaso', 'Vaso desechable', 'unidad', 900, 100],
  ['copa', 'Copa desechable', 'unidad', 600, 60],
  ['chantilly', 'Crema chantilly', 'g', 20000, 1500],
  ['salsa', 'Salsa de chocolate', 'ml', 10000, 800],
  ['chispas', 'Chispas de chocolate', 'g', 6000, 500],
  ['grageas', 'Grageas de colores', 'g', 6000, 500],
  ['fresas', 'Fresas frescas', 'g', 30000, 3000],
  ['duraznos', 'Duraznos en almíbar', 'g', 20000, 2000],
  ['banano', 'Banano', 'unidad', 150, 15],
  ['frutas', 'Frutas mixtas picadas', 'g', 30000, 3000],
  ['pulpa', 'Pulpa de fruta', 'ml', 30000, 3000],
  ['hielo', 'Hielo', 'g', 80000, 8000],
  ['leche', 'Leche', 'ml', 50000, 5000],
  ['espresso', 'Café espresso', 'ml', 15000, 1500],
  ['pan', 'Pan', 'unidad', 250, 25],
  ['jamon', 'Jamón', 'g', 8000, 800],
  ['queso', 'Queso', 'g', 8000, 800],
  ['crepe', 'Mezcla de crepe', 'g', 12000, 1000],
  ['waffle', 'Mezcla de waffle', 'g', 12000, 1000],
  ['huevos', 'Huevos', 'unidad', 240, 24],
  ['palo', 'Helado de palo empacado', 'unidad', 300, 40],
]

// Estado final buscado para la demo: dos insumos en stock bajo y uno casi agotado.
export const FINAL_ADJUSTMENTS: { key: string; target: number; note: string }[] = [
  { key: 'maracuya', target: 1800, note: 'Conteo físico de cierre (demo)' },
  { key: 'duraznos', target: 1500, note: 'Conteo físico de cierre (demo)' },
  { key: 'banano', target: 2, note: 'Conteo físico de cierre: quedan 2 bananos (demo)' },
]

type P = {
  slug: string; name: string; cat: (typeof CATEGORIES)[number]['slug']; price: number; featured?: boolean
  photo?: string; description: string; recipe: [string, number][]
}

export const PRODUCTS: P[] = [
  // Copas (fotos del cliente)
  { slug: 'copa-rosinelda', name: 'Copa Rosinelda', cat: 'copas', price: 450, featured: true, photo: '01 copa rosinelda', description: 'La copa de la casa: vainilla, fresa y mora con fresas, crema y salsa de chocolate.', recipe: [['vainilla', 80], ['fresa', 80], ['mora', 80], ['chantilly', 40], ['salsa', 20], ['fresas', 60], ['copa', 1]] },
  { slug: 'copa-tropical', name: 'Copa tropical', cat: 'copas', price: 400, photo: '02 copa tropical', description: 'Maracuyá y coco con frutas picadas y crema.', recipe: [['maracuya', 80], ['coco', 80], ['frutas', 120], ['chantilly', 30], ['copa', 1]] },
  { slug: 'copa-amor', name: 'Copa amor', cat: 'copas', price: 400, photo: '03 copa amor', description: 'Fresa y vainilla con fresas frescas y crema.', recipe: [['fresa', 80], ['vainilla', 80], ['fresas', 80], ['chantilly', 30], ['copa', 1]] },
  { slug: 'copa-mix', name: 'Copa mix', cat: 'copas', price: 375, photo: '04 copa mix', description: 'Chocolate y vainilla con chispas y salsa de chocolate.', recipe: [['chocolate', 80], ['vainilla', 80], ['chispas', 15], ['salsa', 20], ['copa', 1]] },
  { slug: 'copa-payaso', name: 'Copa payaso', cat: 'copas', price: 300, photo: '05 copa payaso', description: 'La infantil: vainilla con grageas, crema y su gorrito de cono.', recipe: [['vainilla', 80], ['grageas', 15], ['chantilly', 20], ['cono', 1], ['copa', 1]] },
  { slug: 'banana-split', name: 'Banana split', cat: 'copas', price: 425, featured: true, photo: '06 banana split', description: 'Banano con tres bolas, crema y salsa de chocolate.', recipe: [['banano', 1], ['vainilla', 80], ['chocolate', 80], ['fresa', 80], ['chantilly', 30], ['salsa', 20], ['copa', 1]] },
  { slug: 'copa-frisky', name: 'Copa frisky', cat: 'copas', price: 375, photo: '10 copa frisky', description: 'Mora y chocolate con chispas y crema.', recipe: [['mora', 80], ['chocolate', 80], ['chispas', 15], ['chantilly', 30], ['copa', 1]] },
  // Frutas con crema
  { slug: 'fresas-con-crema', name: 'Fresas con crema', cat: 'frutas-con-crema', price: 325, featured: true, photo: '07 fresas con crema', description: 'Fresas frescas con abundante crema.', recipe: [['fresas', 150], ['chantilly', 60], ['vaso', 1]] },
  { slug: 'duraznos-con-crema', name: 'Duraznos con crema', cat: 'frutas-con-crema', price: 325, photo: '08 duraznos con crema', description: 'Duraznos en almíbar con crema.', recipe: [['duraznos', 150], ['chantilly', 60], ['vaso', 1]] },
  { slug: 'ensalada-de-frutas', name: 'Ensalada de frutas', cat: 'frutas-con-crema', price: 350, photo: '09 ensalada de frutas', description: 'Frutas de temporada con crema y una bola de vainilla.', recipe: [['frutas', 200], ['chantilly', 40], ['vainilla', 80], ['copa', 1]] },
  // Granizados y frozen
  { slug: 'frozen-de-sabores', name: 'Frozen de sabores', cat: 'granizados-y-frozen', price: 300, featured: true, photo: '11 frozen de sabores', description: 'Batido helado de fruta con vainilla.', recipe: [['pulpa', 120], ['hielo', 150], ['vainilla', 80], ['vaso', 1]] },
  { slug: 'granizado-de-sabores', name: 'Granizado de sabores', cat: 'granizados-y-frozen', price: 225, photo: '12 granizados de sabores', description: 'Hielo raspado con jarabe de fruta.', recipe: [['hielo', 200], ['pulpa', 60], ['vaso', 1]] },
  { slug: 'granizado-natural', name: 'Granizado natural', cat: 'granizados-y-frozen', price: 250, photo: '13 granizado natural', description: 'Hielo raspado con pulpa de fruta natural.', recipe: [['hielo', 200], ['pulpa', 120], ['vaso', 1]] },
  // Sabores
  { slug: 'helado-de-palo', name: 'Helado de palo', cat: 'sabores', price: 125, photo: '14 helados de palo', description: 'Paleta de helado para llevar.', recipe: [['palo', 1]] },
  ...(['vainilla', 'chocolate', 'fresa', 'mora', 'coco', 'maracuya'] as const).map((s) => ({
    slug: `bola-de-${s}`,
    name: `Bola de ${s === 'maracuya' ? 'maracuyá' : s}`,
    cat: 'sabores' as const,
    price: 100,
    description: 'Una bola de helado. Sírvela en cono o vaso.',
    recipe: [[s, 80]] as [string, number][],
  })),
  // Conos y vasos
  { slug: 'cono-de-galleta', name: 'Cono de galleta', cat: 'conos-y-vasos', price: 35, description: 'Cono crocante para tus bolas de helado.', recipe: [['cono', 1]] },
  { slug: 'vaso', name: 'Vaso', cat: 'conos-y-vasos', price: 20, description: 'Vaso para tus bolas de helado.', recipe: [['vaso', 1]] },
  // Toppings
  { slug: 'topping-chispas', name: 'Chispas de chocolate', cat: 'toppings', price: 35, description: 'Topping.', recipe: [['chispas', 15]] },
  { slug: 'topping-salsa', name: 'Salsa de chocolate', cat: 'toppings', price: 35, description: 'Topping.', recipe: [['salsa', 20]] },
  { slug: 'topping-chantilly', name: 'Crema chantilly', cat: 'toppings', price: 35, description: 'Topping.', recipe: [['chantilly', 30]] },
  { slug: 'topping-grageas', name: 'Grageas', cat: 'toppings', price: 35, description: 'Topping.', recipe: [['grageas', 15]] },
  // Comida
  { slug: 'sanduche', name: 'Sánduche', cat: 'comida', price: 300, photo: '15 sanduches', description: 'Sánduche de jamón y queso.', recipe: [['pan', 2], ['jamon', 40], ['queso', 40]] },
  { slug: 'crepe', name: 'Crepe', cat: 'comida', price: 375, photo: '16 crepes', description: 'Crepe con fresas, crema y salsa de chocolate.', recipe: [['crepe', 120], ['fresas', 60], ['salsa', 20], ['chantilly', 30]] },
  { slug: 'waffle', name: 'Waffle', cat: 'comida', price: 375, featured: true, photo: '17 waffles', description: 'Waffle con helado de vainilla y salsa de chocolate.', recipe: [['waffle', 120], ['vainilla', 80], ['salsa', 20]] },
  { slug: 'desayuno', name: 'Desayuno', cat: 'comida', price: 450, photo: '18 desayuno', description: 'Pan, huevos, queso, leche y café.', recipe: [['pan', 1], ['huevos', 2], ['queso', 30], ['leche', 150], ['espresso', 60]] },
  // Cafetería
  { slug: 'affogato', name: 'Affogato', cat: 'cafeteria', price: 275, photo: '19 afogato', description: 'Bola de vainilla bañada en espresso.', recipe: [['vainilla', 80], ['espresso', 60], ['vaso', 1]] },
  { slug: 'latte-frio', name: 'Latte frío', cat: 'cafeteria', price: 250, featured: true, photo: '20 late frio', description: 'Espresso con leche y hielo.', recipe: [['espresso', 60], ['leche', 200], ['hielo', 100], ['vaso', 1]] },
]

export const USERS = [
  { name: 'Administración (demo)', email: 'admin@rosinelda.demo', password: 'Admin2026!', role: 'admin' as const },
  { name: 'Cajero (demo)', email: 'cajero@rosinelda.demo', password: 'Cajero2026!', role: 'cajero' as const },
]

// Popularidad relativa para las ventas históricas (DEMO).
export const POPULARITY: Record<string, number> = {
  'copa-rosinelda': 10, 'banana-split': 7, 'fresas-con-crema': 9, 'latte-frio': 8, 'frozen-de-sabores': 7, 'copa-mix': 5,
  'copa-amor': 4, 'copa-tropical': 4, 'copa-payaso': 4, 'copa-frisky': 3, 'duraznos-con-crema': 3, 'ensalada-de-frutas': 4,
  'granizado-de-sabores': 5, 'granizado-natural': 4, 'helado-de-palo': 6, 'sanduche': 4, 'crepe': 4, 'waffle': 5,
  'desayuno': 3, 'affogato': 4, 'cono': 9,
}
