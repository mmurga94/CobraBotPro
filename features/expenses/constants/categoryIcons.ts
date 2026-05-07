import { Ionicons } from '@expo/vector-icons';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export const DEFAULT_CATEGORY_ICON: IoniconName = 'pricetag';

// Curated list shown by default — useful labels in Spanish for finance app
export const CATEGORY_ICONS: { name: IoniconName; label: string }[] = [
  // Comida y bebidas
  { name: 'restaurant', label: 'Comida' },
  { name: 'pizza', label: 'Pizza' },
  { name: 'fast-food', label: 'Comida rápida' },
  { name: 'cafe', label: 'Café' },
  { name: 'wine', label: 'Vino' },
  { name: 'beer', label: 'Cerveza' },
  { name: 'nutrition', label: 'Mercado' },
  { name: 'ice-cream', label: 'Helado' },
  { name: 'fish', label: 'Pescado' },
  { name: 'leaf', label: 'Vegetariano' },

  // Transporte
  { name: 'car-sport', label: 'Auto deportivo' },
  { name: 'car', label: 'Auto' },
  { name: 'bus', label: 'Bus' },
  { name: 'bicycle', label: 'Bici' },
  { name: 'train', label: 'Tren' },
  { name: 'subway', label: 'Metro' },
  { name: 'airplane', label: 'Avión' },
  { name: 'boat', label: 'Barco' },
  { name: 'walk', label: 'Caminar' },

  // Hogar y servicios
  { name: 'home', label: 'Hogar' },
  { name: 'bed', label: 'Alojamiento' },
  { name: 'flame', label: 'Gas' },
  { name: 'flash', label: 'Electricidad' },
  { name: 'water', label: 'Agua' },
  { name: 'wifi', label: 'Internet' },
  { name: 'hammer', label: 'Herramientas' },
  { name: 'brush', label: 'Limpieza' },
  { name: 'flower', label: 'Jardín' },
  { name: 'key', label: 'Alquiler' },

  // Compras
  { name: 'cart', label: 'Compras' },
  { name: 'bag-handle', label: 'Shopping' },
  { name: 'shirt', label: 'Ropa' },
  { name: 'gift', label: 'Regalos' },
  { name: 'storefront', label: 'Tienda' },
  { name: 'basket', label: 'Canasta' },
  { name: 'ticket', label: 'Entradas' },

  // Salud y fitness
  { name: 'medical', label: 'Salud' },
  { name: 'fitness', label: 'Fitness' },
  { name: 'heart', label: 'Bienestar' },
  { name: 'bandage', label: 'Farmacia' },
  { name: 'pulse', label: 'Cardio' },
  { name: 'eye', label: 'Óptica' },
  { name: 'barbell', label: 'Gimnasio' },

  // Educación y trabajo
  { name: 'school', label: 'Educación' },
  { name: 'book', label: 'Libros' },
  { name: 'library', label: 'Biblioteca' },
  { name: 'briefcase', label: 'Trabajo' },
  { name: 'business', label: 'Oficina' },
  { name: 'calculator', label: 'Calculadora' },
  { name: 'document', label: 'Documento' },
  { name: 'newspaper', label: 'Periódico' },

  // Entretenimiento y deportes
  { name: 'game-controller', label: 'Juegos' },
  { name: 'musical-notes', label: 'Música' },
  { name: 'film', label: 'Cine' },
  { name: 'tv', label: 'TV' },
  { name: 'paw', label: 'Mascotas' },
  { name: 'camera', label: 'Cámara' },
  { name: 'headset', label: 'Audio' },
  { name: 'basketball', label: 'Básquet' },
  { name: 'football', label: 'Fútbol' },
  { name: 'tennisball', label: 'Tenis' },
  { name: 'trophy', label: 'Premios' },

  // Tecnología
  { name: 'phone-portrait', label: 'Teléfono' },
  { name: 'laptop', label: 'Tecnología' },
  { name: 'desktop', label: 'PC' },
  { name: 'watch', label: 'Reloj' },
  { name: 'globe', label: 'Web' },
  { name: 'cloud', label: 'Cloud' },

  // Familia y personas
  { name: 'people', label: 'Personas' },
  { name: 'person', label: 'Persona' },
  { name: 'woman', label: 'Mujer' },
  { name: 'man', label: 'Hombre' },
  { name: 'happy', label: 'Feliz' },

  // Comunicación
  { name: 'mail', label: 'Email' },
  { name: 'chatbubble', label: 'Chat' },
  { name: 'paper-plane', label: 'Mensajes' },
  { name: 'call', label: 'Llamadas' },
  { name: 'notifications', label: 'Notificaciones' },

  // Finanzas
  { name: 'card', label: 'Tarjeta' },
  { name: 'cash', label: 'Efectivo' },
  { name: 'wallet', label: 'Billetera' },
  { name: 'logo-bitcoin', label: 'Cripto' },
  { name: 'trending-up', label: 'Inversión' },
  { name: 'trending-down', label: 'Pérdida' },
  { name: 'pie-chart', label: 'Estadísticas' },
  { name: 'stats-chart', label: 'Análisis' },
  { name: 'diamond', label: 'Lujo' },

  // Servicios y otros
  { name: 'construct', label: 'Reparaciones' },
  { name: 'receipt', label: 'Servicios' },
  { name: 'pricetag', label: 'Otros' },
  { name: 'pricetags', label: 'Etiquetas' },
  { name: 'star', label: 'Favorito' },
  { name: 'flag', label: 'Bandera' },
  { name: 'bookmark', label: 'Marcador' },
  { name: 'time', label: 'Tiempo' },
  { name: 'calendar', label: 'Calendario' },
  { name: 'alarm', label: 'Alarma' },
  { name: 'sunny', label: 'Sol' },
  { name: 'moon', label: 'Luna' },
  { name: 'umbrella', label: 'Paraguas' },
  { name: 'lock-closed', label: 'Seguridad' },
  { name: 'shield-checkmark', label: 'Protección' },
  { name: 'settings', label: 'Configuración' },
  { name: 'send', label: 'Enviar' },
  { name: 'earth', label: 'Mundo' },
  { name: 'snow', label: 'Frío' },
  { name: 'thunderstorm', label: 'Tormenta' },
  { name: 'cube', label: 'Paquete' },
];

// All available Ionicons (~1300+) — used by the search to expand beyond the curated list
const CURATED_LOOKUP = new Map<string, string>(CATEGORY_ICONS.map((i) => [i.name, i.label]));

export function searchIcons(query: string): { name: IoniconName; label: string }[] {
  const q = query.trim().toLowerCase();

  // Empty query → show only curated list
  if (!q) return CATEGORY_ICONS;

  // With query → search across ALL Ionicons (1300+)
  const allIconNames = Object.keys(Ionicons.glyphMap) as IoniconName[];

  return allIconNames
    .filter((name) => {
      const label = CURATED_LOOKUP.get(name);
      return name.toLowerCase().includes(q) || (label && label.toLowerCase().includes(q));
    })
    .map((name) => ({
      name,
      label: CURATED_LOOKUP.get(name) ?? name.replace(/-/g, ' '),
    }));
}
